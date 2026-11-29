import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";
import { appleConfigFromEnv, generateAppleClientSecret } from "@/lib/apple";

/**
 * Sign-in methods are enabled by env vars, so the same code runs locally, on
 * previews and in production:
 *   AUTH_EMAIL_PASSWORD=true                                      → email + password form
 *     (the current sign-in method; no email verification or password reset
 *     until an email provider is added)
 *   GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET                       → "Continue with Google"
 *   APPLE_CLIENT_ID + APPLE_TEAM_ID + APPLE_KEY_ID + APPLE_PRIVATE_KEY → "Continue with Apple"
 *     (not set up yet; see launch-plan/02-accounts.md)
 */

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }
    : undefined;
const apple = appleConfigFromEnv();
const emailPassword = process.env.AUTH_EMAIL_PASSWORD === "true";

export const signInMethods = { google: !!google, apple: !!apple, emailPassword };

// Origins allowed to call the auth API besides BETTER_AUTH_URL: on Vercel,
// this deployment's own URLs (deployment, branch alias, production domain);
// Apple, which POSTs its sign-in result back to us; plus any in
// BETTER_AUTH_TRUSTED_ORIGINS (comma-separated).
const trustedOrigins = [
  ...[process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
    .filter((host): host is string => !!host)
    .map((host) => `https://${host}`),
  ...(apple ? ["https://appleid.apple.com"] : []),
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
];

// In local development, also trust the app itself on any localhost port, so
// `npm run dev -- -p 4000` etc. just work. Never applies to production builds
// (on Vercel or any other host), where the list above is exact.
const isLocal = !process.env.VERCEL && process.env.NODE_ENV !== "production";
function localhostOrigin(request?: Request): string[] {
  const origin = request?.headers.get("origin");
  if (!isLocal || !origin) return [];
  try {
    const url = new URL(origin);
    const isLoopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "http:" && isLoopback && url.origin === origin ? [origin] : [];
  } catch {
    return [];
  }
}

export const auth = betterAuth({
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3001"),
  // Called per request; Better Auth also always trusts its own baseURL.
  trustedOrigins: async (request) => [...trustedOrigins, ...localhostOrigin(request)],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  socialProviders: {
    ...(google && { google }),
    ...(apple && {
      // Async so the client secret JWT is signed from the private key at startup.
      apple: async () => ({
        clientId: apple.clientId,
        clientSecret: await generateAppleClientSecret(apple),
      }),
    }),
  },
  emailAndPassword: { enabled: emailPassword },
  user: {
    deleteUser: {
      enabled: true,
      // Maps and pins cascade from the user; uploaded files need explicit cleanup.
      beforeDelete: async (user) => {
        const { deleteUserUploads } = await import("@/lib/assets");
        await deleteUserUploads(user.id);
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
