# Security

## Who can do what

| | Signed out | Signed in (not owner) | Owner |
|---|---|---|---|
| View a map page or embed | ✅ | ✅ | ✅ |
| List maps | — | Own maps only | Own maps only |
| Create a map / upload | ❌ 401 | ✅ (own) | ✅ |
| Edit, rename, delete a map or its pins | ❌ 401 | ❌ 404 | ✅ |
| Open the editor | → sign-in | ❌ 404 | ✅ |

Maps are **public by link**: the IDs are random UUIDs, and the map pages and embeds are meant to be shared.

## Authorization lives in every route

All checks go through three helpers in [`src/lib/authz.ts`](../src/lib/authz.ts):

```ts
const user = await getCurrentUser();          // validates the session against the database
if (!user) return unauthorized();             // 401
const map = await findOwnedMap(id, user.id);  // WHERE id = ? AND userId = ?
if (!map) return notFound();                  // 404, whether it doesn't exist or isn't theirs
```

- **404, not 403.** Someone else's map answers exactly like a missing one, so IDs can't be probed for existence.
- **Ownership is part of the query** (`findFirst({ where: { id, userId } })`), not a check after loading, so there's no window where another user's data is in hand.
- **Pins are checked through their map** (`where: { id, map: { userId } }`), since pin requests only carry a pin ID.
- **Requests can't choose their owner.** `userId` always comes from the session, never the request body. Pin updates only accept known fields, so a request can't move a pin to another map or set its `order`.
- **`proxy.ts` is not a security boundary.** It only redirects visitors with no session cookie. A forged cookie gets past it and is then rejected by the real check.

This was verified with a two-user end-to-end test. Signed-out requests get 401 on every write; a second user gets 404 on every attempt to read-for-edit, change or delete the first user's maps, pins and uploads.

## Uploads

Uploads are the riskiest input: arbitrary files from the internet, which other people's browsers will later load.

| Threat | Defense |
|---|---|
| Huge files, wrong types | Checked when presigning: backgrounds are PNG/JPG/WebP/SVG ≤ 20 MB; icons are SVG ≤ 2 MB. The presigned URL is bound to the declared content type and expires in 5 minutes. |
| Lying about the type | `complete` reads the file back and checks its **magic bytes** (PNG signature, JPEG `FF D8 FF`, `RIFF…WEBP`, `<svg`). Mismatches are deleted. Size is re-checked on the actual file. |
| Malicious SVG (scripts) | SVGs containing `<script>`, `on*=` event handlers, `javascript:` URLs, `<foreignObject>`, embedded `<iframe>`/`<object>`, or XML entity declarations are **rejected**. Rejecting is simpler and safer than trying to clean them. |
| Script from a file opened directly | Files are served from a different origin from the app (`cdn.pinscape.io`, not `www.pinscape.io`), so they can't touch the app's cookies. The local-dev route adds `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff`. |
| Path tricks in filenames | Storage keys are generated server-side (`backgrounds/<uuid>.<ext>`), with the extension taken from the validated type, never the user's filename. Keys are validated against a strict pattern before any file access. |
| Using someone else's image, or any URL | Maps and pins only accept URLs that resolve to a **ready Asset owned by the same user**. Arbitrary URLs and other users' uploads are refused. |
| Trusting client-reported dimensions | The map's width and height come from the server's measurement of the file, ignoring what the browser sends. |

## Sessions and passwords

- Sessions are httpOnly cookies backed by a server-side `session` table (Better Auth). Signing out or deleting the account invalidates them immediately.
- Passwords are hashed by Better Auth and never stored in plain text. The sign-up form requires at least 8 characters and a matching confirmation.
- Better Auth checks the `Origin` header on its POST endpoints, accepting only the app's own URLs (plus `appleid.apple.com` when Apple sign-in is on).
- The sign-in page's `?next=` redirect only accepts same-site paths, so it can't be used to bounce users to another site.

## Embedding

Embed routes send `Content-Security-Policy: frame-ancestors *`, which explicitly lets any site frame them. Other routes don't send framing headers yet, so browsers would allow framing them too (a clickjacking risk for the editor and sign-in). Adding `frame-ancestors 'self'` to non-embed routes is part of the security-headers item in the hardening plan.

## Secrets

- Server secrets (`BETTER_AUTH_SECRET`, the R2 keys, the Apple private key) live in Vercel as **sensitive** environment variables, which can't be read back, and in a gitignored `.env` locally.
- They were added with prompts or piped from generators and files, never pasted into code, chat or shell history.
- `.env.example` documents every variable with placeholder values only.

## Known gaps

Tracked in [launch-plan/03-launch.md](../launch-plan/03-launch.md):
- **Email isn't verified, and there's no password reset**, until an email provider is added.
- **Rate limiting** uses Better Auth's default in-memory limiter, which is per serverless instance. A shared store (e.g. Upstash Redis) is planned.
- **`npm audit`** reports advisories in dependencies to work through, starting with a Next.js patch upgrade.
