import { App } from "aws-cdk-lib";
import { AccountStack } from "../lib/account-stack";
import { getConfig } from "../lib/config";
import { MapAppStack } from "../lib/map-app-stack";

const app = new App();
const config = getConfig(app.node.tryGetContext("stage") ?? "dev");
const account = process.env.CDK_DEFAULT_ACCOUNT;

new MapAppStack(app, `MapApp-${config.stage}`, {
  env: { account, region: config.region },
  description: `SVG Map Builder (${config.stage})`,
  config,
});

// Deploy once per account: npm run deploy:account -- -c alertEmail=you@example.com
const alertEmail: string | undefined = app.node.tryGetContext("alertEmail");
if (alertEmail) {
  new AccountStack(app, "MapApp-Account", {
    env: { account, region: config.region },
    description: "SVG Map Builder account guardrails",
    alertEmail,
    monthlyLimitUsd: Number(app.node.tryGetContext("budgetUsd") ?? 10),
  });
}
