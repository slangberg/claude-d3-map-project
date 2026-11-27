// Lambda entrypoint (run.sh → node start.cjs). Copied into the bundle by
// scripts/build-web.sh.
//
// On cold start: read the Aurora secret from Secrets Manager (reached through
// the NAT instance), build DATABASE_URL for Prisma, then start Next's server.
// This keeps the password out of the Lambda configuration, and lets a rotated
// password take effect on the next cold start, without a redeploy.

async function loadDatabaseUrl() {
  // Local preview sets DATABASE_URL directly, and skips Secrets Manager.
  if (process.env.DATABASE_URL || !process.env.DB_SECRET_ARN) return;

  // Preinstalled in the Lambda Node.js runtime (found through NODE_PATH), so
  // it isn't bundled. Required here so local runs don't need it.
  const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");
  const client = new SecretsManagerClient({});
  const { SecretString } = await client.send(
    new GetSecretValueCommand({ SecretId: process.env.DB_SECRET_ARN }),
  );
  // Written by the RDS secret attachment: username, password, host, port, dbname, …
  const secret = JSON.parse(SecretString);
  const params = new URLSearchParams({
    sslmode: "require",
    connection_limit: "1",
    connect_timeout: "30", // Aurora can take ~15s to resume from 0 ACU
    pool_timeout: "30",
  });
  process.env.DATABASE_URL =
    `postgresql://${encodeURIComponent(secret.username)}:${encodeURIComponent(secret.password)}` +
    `@${secret.host}:${secret.port}/${secret.dbname}?${params}`;
}

loadDatabaseUrl()
  .then(() => require("./server.js"))
  .catch((err) => {
    console.error("Startup failed:", err);
    process.exit(1);
  });
