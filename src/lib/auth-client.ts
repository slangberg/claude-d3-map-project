import { createAuthClient } from "better-auth/react";

// Same-origin: talks to /api/auth on whatever host the app is served from.
export const authClient = createAuthClient();
