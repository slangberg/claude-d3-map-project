# Phase 2: Accounts

Sign-in with Better Auth, an owner on every map, and ownership enforced in every route.

## Security gaps (all closed)

| Route | Was | Now |
|---|---|---|
| `GET /api/maps`, home page | Listed every map | Signed-in user's maps only; signed-out visitors see a landing page |
| `PUT` / `DELETE /api/maps/[id]` | Anyone could rename or delete any map | Owner only (others get 404) |
| `POST` / `PUT` / `DELETE /api/pins` | Anyone could change any map's pins | Owner of the pin's map only; `PUT` only accepts known fields |
| `/maps/[id]/edit` | Editor opened for anyone | Owner only; signed out → sign-in page |
| Upload routes | Anonymous uploads | Signed-in only; maps and pins can only use the same user's uploads |

## Done
- [x] Better Auth (`src/lib/auth.ts`), Prisma adapter, route `src/app/api/auth/[...all]`
- [x] Sign-in methods switch on by env vars: email + password (`AUTH_EMAIL_PASSWORD=true`, on now), Google and Apple (code ready, not set up)
- [x] Auth tables plus `Map.userId` and `Asset.userId` (migration `accounts`). Ownership is optional only because maps from before accounts exist; those are view-only
- [x] `src/lib/authz.ts`: `getCurrentUser`, `findOwnedMap`, `findOwnedPin`. Other users' things return 404, not 403
- [x] Every API route and editor page checks ownership; `src/proxy.ts` only redirects signed-out visitors
- [x] Sign-in page, user menu (sign out, delete account), signed-out landing page, owner-only Edit button
- [x] Account deletion removes the user's maps, pins and uploaded files
- [x] 39-check two-user test passes locally (signed out → 401, other user → 404, deletion cleanup)

## Sign-in in production: email + password (current)
- [x] `BETTER_AUTH_SECRET` set for Production and Preview
- [x] `BETTER_AUTH_URL` set for Production (`https://www.pinscape.io`), with the old `claude-d3-map-project.vercel.app` address kept in `BETTER_AUTH_TRUSTED_ORIGINS`; previews use their own URL automatically
- [x] `AUTH_EMAIL_PASSWORD=true` for Production and Preview

Limits until an email provider (e.g. Resend) is added:
- **Email addresses aren't verified**, so someone could sign up with an address that isn't theirs.
- **No "forgot password".** A user who forgets their password can't recover the account; you'd reset it manually.
- **Rate limiting** is Better Auth's default in-memory limiter, which is per server instance on Vercel. A shared store comes in phase 3.

## Later: third-party sign-in (Google, Apple)
The code is ready; each provider appears on the sign-in page as soon as its env vars are set.

### Google sign-in
1. [Google Cloud console](https://console.cloud.google.com/) → create (or pick) a project.
2. **APIs & Services → OAuth consent screen** (Google Auth Platform → Branding/Audience): user type **External**, app name, support email. Scopes: `openid`, `email`, `profile` (non-sensitive, so no Google review needed). Publish the app when you're ready for anyone to sign in; while it's in *Testing*, only listed test users can.
3. **Credentials → Create credentials → OAuth client ID → Web application**:
   - Authorized JavaScript origins: `https://www.pinscape.io`, `http://localhost:3000`
   - Authorized redirect URIs: `https://www.pinscape.io/api/auth/callback/google`, `http://localhost:3000/api/auth/callback/google`
4. Add the client ID and secret to Vercel (each command asks for the value):

```bash
npx vercel@latest env add GOOGLE_CLIENT_ID --environment production --sensitive
npx vercel@latest env add GOOGLE_CLIENT_SECRET --environment production --sensitive
```

For local Google sign-in, put the same two values in `.env` (Google allows `localhost` redirect URIs).

### Apple sign-in
Needs a paid [Apple Developer Program](https://developer.apple.com/programs/) membership ($99/year). In **Certificates, Identifiers & Profiles**:

1. **Identifiers → App IDs → +**: an App ID (e.g. `com.<you>.svgmap`) with **Sign in with Apple** enabled. Apple requires one as the "primary" ID even for a website.
2. **Identifiers → Services IDs → +**: e.g. `com.<you>.svgmap.web`. This is the `APPLE_CLIENT_ID`. Enable **Sign in with Apple → Configure**:
   - Primary App ID: the one from step 1
   - Domains: `www.pinscape.io`
   - Return URLs: `https://www.pinscape.io/api/auth/callback/apple`
3. **Keys → +**: enable **Sign in with Apple** (configure it with the primary App ID), then **download the `.p8` file**. Apple only lets you download it once. Note the **Key ID**.
4. Your **Team ID** is in the top-right of the developer portal (Membership details).
5. Add to Vercel. The private key is read straight from the downloaded file, so it's never shown:

```bash
npx vercel@latest env add APPLE_CLIENT_ID --environment production --no-sensitive
npx vercel@latest env add APPLE_TEAM_ID --environment production --no-sensitive
npx vercel@latest env add APPLE_KEY_ID --environment production --no-sensitive
npx vercel@latest env add APPLE_PRIVATE_KEY --environment production --sensitive < ~/Downloads/AuthKey_<KEY_ID>.p8
```

The app signs Apple's client secret from this key at startup (`src/lib/apple.ts`, valid 150 days, re-signed on every deploy and cold start), so there's no secret to rotate by hand.

Things to know about Apple:
- **No localhost.** Apple only accepts HTTPS return URLs on real domains, so Apple sign-in can only be tested on production (or a domain you add to the Services ID).
- **Name only once.** Apple sends the user's name on their first sign-in only. If that sign-in fails partway, the account may be created without a name.
- **Hidden email.** Users can choose "Hide My Email"; their address is then a `@privaterelay.appleid.com` relay. Sign-in works the same.

### Previews
An OAuth app allows only fixed callback URLs, and every preview has a different URL, so Google and Apple sign-in won't work on previews; email + password does. Later option: Better Auth's OAuth proxy plugin, which routes preview sign-ins through production. Note that previews currently share production's database, so accounts made on a preview are production accounts.

## Deploy production
Production builds from `main`. Merge `launch/vercel` into `main`; the build runs the `accounts` migration. Email + password is configured, so once this is merged, people can sign up on the production site.

## Known limits
- The map created on a preview before accounts ("My Map") has no owner, so it's view-only. Delete it, or assign it to your user once you've signed in:

```sql
UPDATE "Map" SET "userId" = (SELECT id FROM "user" WHERE email = '<your email>') WHERE "userId" IS NULL;
```
