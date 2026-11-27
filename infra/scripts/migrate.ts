/**
 * Applies prisma/migrations/* to Aurora through the RDS Data API.
 *
 * The database is in an isolated VPC, so `prisma migrate deploy` can't reach it
 * from a laptop. The Data API runs SQL over HTTPS with your AWS credentials.
 * Prisma still *creates* migrations locally (`prisma migrate dev` against a
 * local or dev Postgres); this script only applies them.
 *
 * Usage: npm run migrate:dev   (or: tsx scripts/migrate.ts MapApp-dev)
 */
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { CloudFormationClient, DescribeStacksCommand } from "@aws-sdk/client-cloudformation";
import {
  BeginTransactionCommand,
  CommitTransactionCommand,
  ExecuteStatementCommand,
  RDSDataClient,
  RollbackTransactionCommand,
} from "@aws-sdk/client-rds-data";
import { getConfig } from "../lib/config";

const MIGRATIONS_DIR = path.resolve(__dirname, "../../prisma/migrations");
const TABLE = "_app_migrations";

async function main() {
  const stackName = process.argv[2];
  if (!stackName?.startsWith("MapApp-")) throw new Error("Usage: tsx scripts/migrate.ts MapApp-<stage>");
  const { region } = getConfig(stackName.slice("MapApp-".length));

  const lock = fs.readFileSync(path.join(MIGRATIONS_DIR, "migration_lock.toml"), "utf8");
  if (!/provider\s*=\s*"postgresql"/.test(lock)) {
    throw new Error("prisma/migrations was generated for a different provider. Re-baseline for Postgres first (launch-plan/01-database.md).");
  }

  const outputs = await stackOutputs(region, stackName);
  const db = new RDSDataClient({ region });
  const target = {
    resourceArn: outputs.DbClusterArn,
    secretArn: outputs.DbSecretArn,
    database: outputs.DbName,
  };

  const run = (sql: string, transactionId?: string, parameters?: ExecuteStatementCommand["input"]["parameters"]) =>
    withResumeRetry(() => db.send(new ExecuteStatementCommand({ ...target, sql, transactionId, parameters })));

  await run(
    `CREATE TABLE IF NOT EXISTS ${TABLE} (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`,
  );
  const applied = new Map(
    ((await run(`SELECT name, checksum FROM ${TABLE}`)).records ?? []).map((r) => [r[0].stringValue!, r[1].stringValue!]),
  );

  const migrations = fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  let count = 0;
  for (const name of migrations) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, name, "migration.sql"), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");

    if (applied.has(name)) {
      if (applied.get(name) !== checksum) console.warn(`⚠️  ${name} was edited after it was applied`);
      continue;
    }

    console.log(`→ ${name}`);
    const { transactionId } = await withResumeRetry(() => db.send(new BeginTransactionCommand(target)));
    try {
      for (const statement of splitStatements(sql)) await run(statement, transactionId);
      await run(`INSERT INTO ${TABLE} (name, checksum) VALUES (:name, :checksum)`, transactionId, [
        { name: "name", value: { stringValue: name } },
        { name: "checksum", value: { stringValue: checksum } },
      ]);
      await db.send(new CommitTransactionCommand({ resourceArn: target.resourceArn, secretArn: target.secretArn, transactionId }));
      count++;
    } catch (err) {
      await db.send(new RollbackTransactionCommand({ resourceArn: target.resourceArn, secretArn: target.secretArn, transactionId }));
      throw err;
    }
  }
  console.log(count ? `✅ Applied ${count} migration(s)` : "✅ Database is up to date");
}

/** The Data API runs one statement per call. Prisma's Postgres output is plain DDL, so splitting on `;` is safe. */
function splitStatements(sql: string): string[] {
  return sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Aurora scaled to zero throws DatabaseResumingException while it wakes (~15s). */
async function withResumeRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if ((err as Error).name !== "DatabaseResumingException" || attempt >= 12) throw err;
      if (attempt === 1) console.log("… database is resuming from pause");
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

async function stackOutputs(region: string, stackName: string): Promise<Record<string, string>> {
  const cfn = new CloudFormationClient({ region });
  const { Stacks } = await cfn.send(new DescribeStacksCommand({ StackName: stackName }));
  return Object.fromEntries((Stacks?.[0]?.Outputs ?? []).map((o) => [o.OutputKey!, o.OutputValue!]));
}

main().catch((err) => {
  console.error("❌", err.message ?? err);
  process.exit(1);
});
