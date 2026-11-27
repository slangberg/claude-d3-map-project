# 3. Accounts with Cognito

Add sign-up and sign-in with Cognito (decision D4), give every map an owner, and enforce ownership in every write path.

**Prerequisite:** [01-database.md](01-database.md), so the `userId` columns are added in Postgres migrations.

## Infrastructure: ✅ done

`infra/lib/constructs/auth.ts`:
- User pool (Essentials tier): email sign-in, self sign-up, email verification, and email-only account recovery
- Hosted UI domain, plus a public web client (no secret) using the authorization code flow, with callback `/auth/callback` on the CloudFront URL and `localhost:3000`
- `COGNITO_USER_POOL_ID` in the Lambda environment. The Lambda reaches Cognito's public keys (JWKS) through the NAT instance
- `/_config/runtime.json` on CloudFront, with `region`, `userPoolId`, `userPoolClientId`, `cognitoDomain` and `assetBaseUrl` for the browser

## How sign-in works

The browser does the sign-in (a standard public-client flow), and the server only verifies tokens:

1. Browser loads `/_config/runtime.json` and redirects to the Cognito hosted UI (authorization code + PKCE)
2. Cognito redirects to `/auth/callback?code=…`, and the browser exchanges the code at Cognito's token endpoint
3. Browser POSTs the ID token to `/api/auth/session`. The server verifies it with `aws-jwt-verify` (which downloads and caches the JWKS), then sets an httpOnly, Secure, SameSite=Lax session cookie
4. Server components and API routes read the cookie and verify it again (signature, expiry, issuer, `token_use: id`)
5. Refresh: when the ID token is close to expiring (1 h), the browser uses its refresh token at Cognito and POSTs the new ID token to step 3

## Security gaps today (all fixed by this plan)

| Route | Problem |
|---|---|
| `GET /api/maps`, home page | Lists every map in the database |
| `PUT` / `DELETE /api/maps/[id]` | Anyone can rename or delete any map |
| `POST` / `PUT` / `DELETE /api/pins` | Anyone can change any map's pins. The pin routes take only a pin ID, so the owning map has to be looked up |
| `/maps/[id]/edit` | The editor opens for anyone |
| Upload routes | Anonymous uploads |

## App tasks

### Auth plumbing
- [ ] `npm i aws-jwt-verify`, and use `oidc-client-ts` (or `aws-amplify/auth`) in the browser for the PKCE flow
- [ ] `src/lib/auth.ts`: `CognitoJwtVerifier.create({ userPoolId, tokenUse: "id", clientId: null })`, created once at module level so the JWKS stays cached across requests. `clientId: null` is safe because the pool has only our own client
- [ ] Local dev: put `COGNITO_USER_POOL_ID` from the dev stack in `.env`
- [ ] Routes: `/auth/callback` (client page), `POST /api/auth/session` (set cookie), `POST /api/auth/logout` (clear cookie, then redirect to Cognito `/logout`)

### Data model
- [ ] Store users in our database, keyed by Cognito's `sub`: `User { id (= sub), email, createdAt }`, upserted on first session
- [ ] `Map.userId` → `User` (`onDelete: Cascade`), `@@index([userId])`; `Asset.userId`

### Authorization helpers (`src/lib/authz.ts`)
- [ ] `requireUser()`: 401 in API routes; redirect to sign-in in pages
- [ ] `requireMapOwner(mapId)` and `requirePinOwner(pinId)`: return 404 (not 403) if the caller doesn't own it, so map IDs can't be probed

### Apply to routes
- [ ] `GET /api/maps` and home page: `where: { userId }`. Reading the cookie also makes `/` dynamic, which fixes the build-time prerender
- [ ] `POST /api/maps`: `userId` from the session, never from the body
- [ ] `PUT` / `DELETE /api/maps/[id]`: `requireMapOwner`
- [ ] `POST /api/pins`: `requireMapOwner(body.mapId)`. `PUT` / `DELETE`: `requirePinOwner(id)`, and whitelist the fields `PUT` accepts (it currently spreads the body)
- [ ] Upload presign and complete: `requireUser()`
- [ ] `/maps/new`, `/maps/[id]/edit`: check in the server component. `/maps/[id]` shows Edit only to the owner. `/embed/[id]` is unchanged
- [ ] `src/proxy.ts` (Next.js 16's replacement for `middleware.ts`): cookie-presence redirects only. The real checks stay in the routes

### UI
- [ ] Sign in and sign up buttons (both go to the hosted UI), and a user menu with sign out
- [ ] A signed-out landing page at `/`
- [ ] Delete account: delete the user's maps, pins and S3 objects server-side, then delete the Cognito user. Either the browser calls `DeleteUser` with its access token, or the server calls `AdminDeleteUser` (grant that one IAM action to the Lambda in CDK)

### Later
- [ ] Google federation (`UserPoolIdentityProviderGoogle` in CDK, with the client secret in Secrets Manager)
- [ ] SES for Cognito email once real users sign up (decision 0, still open)

## Tests
- [ ] As user A, `PUT`, `DELETE` and pin-edit user B's map through the API: each must return 404
- [ ] Signed out: write routes return 401, and editor pages redirect
- [ ] An expired or tampered cookie is rejected
- [ ] User B's embed still loads signed out, inside a cross-origin iframe

## Done when
- [ ] Two accounts can't see or change each other's maps, through the UI or the API
- [ ] Sign-up (with email verification), sign-in, refresh and sign-out work on the deployed dev stack
- [ ] Deleting an account removes all of the user's data and files
