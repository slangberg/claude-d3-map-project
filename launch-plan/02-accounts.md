# Phase 2: Accounts

Add sign-in with Better Auth, give every map an owner, and enforce ownership in every route.

## Security gaps today

| Route | Problem |
|---|---|
| `GET /api/maps`, home page | Lists every map |
| `PUT` / `DELETE /api/maps/[id]` | Anyone can rename or delete any map |
| `POST` / `PUT` / `DELETE /api/pins` | Anyone can change any map's pins |
| `/maps/[id]/edit` | The editor opens for anyone |
| Upload routes | Anonymous uploads |

## Tasks
- [ ] `npm i better-auth`. Env: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, GitHub and Google client ID/secret
- [ ] `src/lib/auth.ts` (Prisma adapter, GitHub + Google), `src/app/api/auth/[...all]/route.ts` (`toNextJsHandler`), `src/lib/auth-client.ts`
- [ ] Generate the auth tables (`npx @better-auth/cli generate`), then migrate
- [ ] `Map.userId` and `Asset.userId` → `User`, cascading on delete
- [ ] `src/lib/authz.ts`: `requireUser()`, `requireMapOwner()`, `requirePinOwner()`. Return 404 (not 403) for other users' maps
- [ ] Apply to every API route and editor page; set `userId` from the session, never from the request body; whitelist the fields pin updates accept
- [ ] `src/proxy.ts` (Next 16's `middleware.ts`) for sign-in redirects only; the real checks stay in routes
- [ ] UI: sign-in page, user menu, signed-out landing page, delete account (removes maps, pins, files)
- [ ] `/maps/[id]` and `/embed/[id]` stay public; Edit shows only for the owner

## Done when
- [ ] Two accounts can't see or change each other's maps through the UI or API
- [ ] Signed out: write routes return 401, and editor pages redirect to sign-in
