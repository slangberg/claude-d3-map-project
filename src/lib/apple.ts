import { importPKCS8, SignJWT } from "jose";

/**
 * Sign in with Apple doesn't use a fixed client secret: it's a JWT signed with
 * the private key (.p8) from your Apple Developer account, valid for at most
 * 6 months. Generating it from the key at startup means there's no secret to
 * rotate by hand.
 */

export interface AppleConfig {
  /** Services ID, e.g. com.example.svgmap.web */
  clientId: string;
  teamId: string;
  keyId: string;
  /** Contents of the .p8 file (PEM). Literal "\n" sequences are accepted. */
  privateKey: string;
}

export function appleConfigFromEnv(env = process.env): AppleConfig | undefined {
  const { APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = env;
  if (!APPLE_CLIENT_ID || !APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return undefined;
  return {
    clientId: APPLE_CLIENT_ID,
    teamId: APPLE_TEAM_ID,
    keyId: APPLE_KEY_ID,
    // Env var UIs often store a multi-line PEM with escaped newlines.
    privateKey: APPLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  };
}

const VALIDITY_SECONDS = 150 * 24 * 60 * 60; // under Apple's 6-month maximum

export async function generateAppleClientSecret(config: AppleConfig): Promise<string> {
  const key = await importPKCS8(config.privateKey, "ES256");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: config.keyId })
    .setIssuer(config.teamId)
    .setSubject(config.clientId)
    .setAudience("https://appleid.apple.com")
    .setIssuedAt(now)
    .setExpirationTime(now + VALIDITY_SECONDS)
    .sign(key);
}
