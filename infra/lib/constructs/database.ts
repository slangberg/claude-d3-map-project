import { Duration, RemovalPolicy } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as rds from "aws-cdk-lib/aws-rds";
import * as secretsmanager from "aws-cdk-lib/aws-secretsmanager";
import { Construct } from "constructs";

export interface DatabaseProps {
  vpc: ec2.IVpc;
  /** Security group allowed to connect on 5432. */
  appSecurityGroup: ec2.ISecurityGroup;
  maxCapacity: number;
  retain: boolean;
}

// CDK's default RDS exclusions. start.cjs URL-encodes the password, so other
// special characters are fine.
const PASSWORD_EXCLUDE_CHARS = " %+~`#$&*()|[]{}:;<>?!'/@\"\\";

/**
 * Aurora PostgreSQL Serverless v2 that scales to 0 ACUs (pauses) when idle.
 * The first query after a pause takes ~15s while it resumes.
 *
 * The Data API is enabled so migrations and ad-hoc queries can run from a
 * laptop over HTTPS + IAM, without a bastion host or VPN into the isolated VPC.
 */
export class Database extends Construct {
  static readonly DATABASE_NAME = "mapapp";
  static readonly USERNAME = "mapadmin";

  readonly cluster: rds.DatabaseCluster;
  readonly secret: secretsmanager.ISecret;

  constructor(scope: Construct, id: string, props: DatabaseProps) {
    super(scope, id);

    const securityGroup = new ec2.SecurityGroup(this, "SecurityGroup", {
      vpc: props.vpc,
      description: "SVG Map Aurora cluster",
      allowAllOutbound: false,
    });
    securityGroup.addIngressRule(props.appSecurityGroup, ec2.Port.tcp(5432), "App Lambda to Postgres");

    this.cluster = new rds.DatabaseCluster(this, "Cluster", {
      engine: rds.DatabaseClusterEngine.auroraPostgres({
        version: rds.AuroraPostgresEngineVersion.VER_16_13,
      }),
      credentials: rds.Credentials.fromGeneratedSecret(Database.USERNAME, {
        excludeCharacters: PASSWORD_EXCLUDE_CHARS,
      }),
      defaultDatabaseName: Database.DATABASE_NAME,
      writer: rds.ClusterInstance.serverlessV2("Writer"),
      serverlessV2MinCapacity: 0,
      serverlessV2MaxCapacity: props.maxCapacity,
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      securityGroups: [securityGroup],
      enableDataApi: true,
      storageEncrypted: true,
      backup: { retention: Duration.days(props.retain ? 7 : 1) },
      deletionProtection: props.retain,
      removalPolicy: props.retain ? RemovalPolicy.SNAPSHOT : RemovalPolicy.DESTROY,
    });

    this.secret = this.cluster.secret!;
  }
}
