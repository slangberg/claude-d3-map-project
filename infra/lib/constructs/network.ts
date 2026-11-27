import * as ec2 from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";

/**
 * VPC with three tiers of subnets across 2 availability zones:
 *
 *   public    NAT instance (has a public IP; route to the internet gateway)
 *   private   App Lambda (outbound internet through the NAT instance)
 *   isolated  Aurora (no route to the internet at all)
 *
 * Outbound internet uses a NAT *instance* (t4g.nano, ~$3/mo + ~$3.60/mo for its
 * public IPv4) instead of a managed NAT Gateway (~$32+/mo per AZ, before data).
 * Tradeoff: it's a single instance in one AZ that we're responsible for. If it
 * stops, the Lambda loses internet access (Secrets Manager, Cognito JWKS), but
 * Aurora and S3 keep working (the S3 gateway endpoint doesn't go through NAT).
 */
export interface NetworkProps {
  availabilityZones: string[];
}

export class Network extends Construct {
  readonly vpc: ec2.Vpc;
  /** Attached to the app Lambda; the database allows Postgres traffic from it. */
  readonly appSecurityGroup: ec2.SecurityGroup;
  readonly natProvider: ec2.NatInstanceProviderV2;

  constructor(scope: Construct, id: string, props: NetworkProps) {
    super(scope, id);

    this.natProvider = ec2.NatProvider.instanceV2({
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.NANO),
      machineImage: ec2.MachineImage.latestAmazonLinux2023({ cpuType: ec2.AmazonLinuxCpuType.ARM_64 }),
      associatePublicIpAddress: true,
      // Standard credits: CPU is throttled under sustained load instead of
      // billing for burst ("unlimited" is the T4g default).
      creditSpecification: ec2.CpuCredits.STANDARD,
      defaultAllowedTraffic: ec2.NatTrafficDirection.OUTBOUND_ONLY,
    });

    this.vpc = new ec2.Vpc(this, "Vpc", {
      availabilityZones: props.availabilityZones,
      natGateways: 1,
      natGatewayProvider: this.natProvider,
      subnetConfiguration: [
        { name: "public", subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
        { name: "app", subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS, cidrMask: 24 },
        { name: "data", subnetType: ec2.SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
      gatewayEndpoints: {
        // Free, and keeps upload traffic off the NAT instance.
        S3: { service: ec2.GatewayVpcEndpointAwsService.S3 },
      },
    });

    // The NAT instance only accepts traffic that starts inside the VPC.
    this.natProvider.connections.allowFrom(
      ec2.Peer.ipv4(this.vpc.vpcCidrBlock),
      ec2.Port.allTraffic(),
      "Forward traffic from private subnets",
    );

    this.appSecurityGroup = new ec2.SecurityGroup(this, "AppSecurityGroup", {
      vpc: this.vpc,
      description: "SVG Map app Lambda",
      allowAllOutbound: true,
    });
  }
}
