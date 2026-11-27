export type Stage = "dev" | "prod";

export interface StageConfig {
  stage: Stage;
  /** AWS region for every resource in the stage. */
  region: string;
  /**
   * Availability zones for the VPC (2). Set explicitly so `cdk synth` needs no
   * AWS lookups and the template doesn't change depending on who runs it.
   */
  availabilityZones: string[];
  /**
   * Cognito hosted-UI domain prefix. Must be globally unique across AWS.
   * Leave undefined to use `svgmap-<stage>-<account id>`.
   */
  cognitoDomainPrefix?: string;
  /**
   * Origins allowed to PUT files to the uploads bucket with presigned URLs.
   * The presigned URL is the real authorization, so "*" is acceptable; narrow
   * it once you have a custom domain.
   */
  uploadCorsOrigins: string[];
  /** Extra app origins (besides the CloudFront URL) allowed as Cognito callbacks. */
  extraAppOrigins: string[];
  /** Aurora Serverless v2 maximum capacity in ACUs. Minimum is 0 (auto-pause). */
  dbMaxCapacity: number;
  /** Keep stateful resources (database, buckets, user pool) when the stack is deleted. */
  retainData: boolean;
}

const configs: Record<Stage, StageConfig> = {
  dev: {
    stage: "dev",
    region: "us-east-2",
    availabilityZones: ["us-east-2a", "us-east-2b"],
    uploadCorsOrigins: ["*"],
    extraAppOrigins: ["http://localhost:3000"],
    dbMaxCapacity: 2,
    retainData: false,
  },
  prod: {
    stage: "prod",
    region: "us-east-2",
    availabilityZones: ["us-east-2a", "us-east-2b"],
    uploadCorsOrigins: ["*"],
    extraAppOrigins: [],
    dbMaxCapacity: 4,
    retainData: true,
  },
};

export function getConfig(stage: string): StageConfig {
  if (stage !== "dev" && stage !== "prod") {
    throw new Error(`Unknown stage "${stage}". Use -c stage=dev or -c stage=prod.`);
  }
  return configs[stage];
}
