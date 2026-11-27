import * as fs from "node:fs";
import * as path from "node:path";
import { Annotations, Duration, RemovalPolicy, Stack } from "aws-cdk-lib";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";

/** https://github.com/aws/aws-lambda-web-adapter#zip-packages */
const WEB_ADAPTER_LAYER_VERSION = 30;

export interface WebAppProps {
  vpc: ec2.IVpc;
  securityGroup: ec2.ISecurityGroup;
  /** Output of scripts/build-web.sh. */
  buildDir: string;
  environment: Record<string, string>;
}

/**
 * The Next.js app as a single Lambda, behind CloudFront.
 *
 *   CloudFront ─┬─ /_next/static/*  → S3 (hashed assets, cached for 1 year)
 *               ├─ /_config/*       → S3 (runtime config for the browser)
 *               └─ everything else  → Lambda function URL
 *
 * The Lambda runs Next's standalone server through AWS Lambda Web Adapter,
 * which turns Lambda invocations into plain HTTP requests, so there's no
 * Next.js-specific adapter to maintain.
 */
export class WebApp extends Construct {
  readonly server: lambda.Function;
  readonly distribution: cloudfront.Distribution;
  readonly assetsBucket: s3.Bucket;
  /** e.g. https://d1234.cloudfront.net */
  readonly url: string;

  constructor(scope: Construct, id: string, props: WebAppProps) {
    super(scope, id);
    const region = Stack.of(this).region;
    const serverDir = path.join(props.buildDir, "server");
    const staticDir = path.join(props.buildDir, "static");
    const hasBuild = fs.existsSync(path.join(serverDir, "run.sh"));

    if (!hasBuild) {
      Annotations.of(this).addWarning(
        `No web build at ${props.buildDir}. Using a placeholder function. Run "npm run build:web" before deploying.`,
      );
    }

    this.server = new lambda.Function(this, "Server", {
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 1024,
      // Long enough to ride out an Aurora resume (~15s) on the first request.
      timeout: Duration.seconds(30),
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [props.securityGroup],
      logGroup: new logs.LogGroup(this, "ServerLogs", {
        retention: logs.RetentionDays.TWO_WEEKS,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
      ...(hasBuild
        ? {
            code: lambda.Code.fromAsset(serverDir),
            handler: "run.sh",
            layers: [
              lambda.LayerVersion.fromLayerVersionArn(
                this,
                "WebAdapter",
                `arn:aws:lambda:${region}:753240598075:layer:LambdaAdapterLayerArm64:${WEB_ADAPTER_LAYER_VERSION}`,
              ),
            ],
          }
        : {
            code: lambda.Code.fromInline(
              'exports.handler = async () => ({ statusCode: 503, body: "Run npm run build:web, then redeploy." });',
            ),
            handler: "index.handler",
          }),
      environment: {
        AWS_LAMBDA_EXEC_WRAPPER: "/opt/bootstrap",
        AWS_LWA_PORT: "8080",
        PORT: "8080",
        HOSTNAME: "127.0.0.1",
        // Only wait for the port to open; an HTTP check on "/" would wake the database.
        AWS_LWA_READINESS_CHECK_PROTOCOL: "tcp",
        NODE_ENV: "production",
        ...props.environment,
      },
    });

    const functionUrl = this.server.addFunctionUrl({
      // OAC for function URLs needs clients to sign POST bodies, which breaks
      // ordinary fetch/form posts. See the hardening plan for locking this down.
      authType: lambda.FunctionUrlAuthType.NONE,
    });

    this.assetsBucket = new s3.Bucket(this, "AssetsBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    const assetsOrigin = origins.S3BucketOrigin.withOriginAccessControl(this.assetsBucket);

    // Next uses Host for absolute URLs and Server Action origin checks, but
    // CloudFront must send the function URL's own host to Lambda.
    const forwardHost = new cloudfront.Function(this, "ForwardHost", {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(`
function handler(event) {
  var req = event.request;
  req.headers["x-forwarded-host"] = { value: req.headers.host.value };
  return req;
}`),
    });

    const staticBehavior: cloudfront.BehaviorOptions = {
      origin: assetsOrigin,
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      compress: true,
    };

    this.distribution = new cloudfront.Distribution(this, "Distribution", {
      comment: "SVG Map app",
      defaultBehavior: {
        origin: new origins.FunctionUrlOrigin(functionUrl),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
        cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        functionAssociations: [
          { function: forwardHost, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
        ],
        compress: true,
      },
      additionalBehaviors: {
        "_next/static/*": staticBehavior,
        "_config/*": { ...staticBehavior, cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED },
      },
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });

    if (fs.existsSync(staticDir)) {
      new s3deploy.BucketDeployment(this, "StaticAssets", {
        sources: [s3deploy.Source.asset(staticDir)],
        destinationBucket: this.assetsBucket,
        // Keep old hashed files so pages loaded before a deploy keep working.
        prune: false,
        cacheControl: [s3deploy.CacheControl.fromString("public, max-age=31536000, immutable")],
        memoryLimit: 512,
      });
    }

    this.url = `https://${this.distribution.distributionDomainName}`;
  }

  /**
   * Publishes values the browser needs but the server can't be given without a
   * dependency cycle (e.g. the Cognito client ID, whose callback URLs depend on
   * this distribution's domain). Served at /_config/runtime.json.
   */
  publishRuntimeConfig(config: Record<string, string>): void {
    new s3deploy.BucketDeployment(this, "RuntimeConfig", {
      sources: [s3deploy.Source.jsonData("_config/runtime.json", config)],
      destinationBucket: this.assetsBucket,
      prune: false,
      cacheControl: [s3deploy.CacheControl.fromString("no-cache")],
    });
  }
}
