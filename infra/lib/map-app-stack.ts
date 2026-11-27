import * as path from "node:path";
import { CfnOutput, Stack, StackProps, Tags } from "aws-cdk-lib";
import { Construct } from "constructs";
import type { StageConfig } from "./config";
import { Auth } from "./constructs/auth";
import { Database } from "./constructs/database";
import { Network } from "./constructs/network";
import { Uploads } from "./constructs/uploads";
import { WebApp } from "./constructs/web-app";

export interface MapAppStackProps extends StackProps {
  config: StageConfig;
}

/** Everything for one stage (dev or prod) of SVG Map Builder. */
export class MapAppStack extends Stack {
  private readonly azs: string[];

  constructor(scope: Construct, id: string, props: MapAppStackProps) {
    super(scope, id, props);
    const { config } = props;
    this.azs = config.availabilityZones;

    const network = new Network(this, "Network", {
      availabilityZones: config.availabilityZones,
    });

    const database = new Database(this, "Database", {
      vpc: network.vpc,
      appSecurityGroup: network.appSecurityGroup,
      maxCapacity: config.dbMaxCapacity,
      retain: config.retainData,
    });

    const uploads = new Uploads(this, "Uploads", {
      corsOrigins: config.uploadCorsOrigins,
      retain: config.retainData,
    });

    const auth = new Auth(this, "Auth", {
      stage: config.stage,
      domainPrefix: config.cognitoDomainPrefix,
      retain: config.retainData,
    });

    const web = new WebApp(this, "Web", {
      vpc: network.vpc,
      securityGroup: network.appSecurityGroup,
      buildDir: path.join(__dirname, "..", ".build", "web"),
      environment: {
        // start.cjs reads this secret on cold start and builds DATABASE_URL.
        // Only the ARN is in the environment, never the password.
        DB_SECRET_ARN: database.secret.secretArn,
        UPLOADS_BUCKET: uploads.bucket.bucketName,
        ASSET_PUBLIC_BASE_URL: uploads.publicBaseUrl,
        COGNITO_USER_POOL_ID: auth.userPool.userPoolId,
      },
    });
    database.secret.grantRead(web.server);
    uploads.bucket.grantReadWrite(web.server);
    uploads.bucket.grantDelete(web.server);

    const client = auth.addWebClient([web.url, ...config.extraAppOrigins]);

    web.publishRuntimeConfig({
      region: this.region,
      userPoolId: auth.userPool.userPoolId,
      userPoolClientId: client.userPoolClientId,
      cognitoDomain: auth.domain.baseUrl(),
      assetBaseUrl: uploads.publicBaseUrl,
    });

    Tags.of(this).add("app", "svg-map");
    Tags.of(this).add("stage", config.stage);

    const outputs: Record<string, string> = {
      WebUrl: web.url,
      UploadsCdnUrl: uploads.publicBaseUrl,
      UploadsBucketName: uploads.bucket.bucketName,
      UserPoolId: auth.userPool.userPoolId,
      UserPoolClientId: client.userPoolClientId,
      CognitoDomain: auth.domain.baseUrl(),
      DbClusterArn: database.cluster.clusterArn,
      DbSecretArn: database.secret.secretArn,
      DbName: Database.DATABASE_NAME,
      ServerFunctionName: web.server.functionName,
    };
    for (const [name, value] of Object.entries(outputs)) {
      new CfnOutput(this, name, { value });
    }
  }

  /** Use the configured AZs instead of looking them up in the account at synth time. */
  override get availabilityZones(): string[] {
    return this.azs;
  }
}
