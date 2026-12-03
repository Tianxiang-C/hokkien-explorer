# Cloudflare setup (development only)

Do not deploy until the D1 integration tests, UI wiring and security review are complete.

1. Create a D1 database in your Cloudflare account. Add its real database ID to a d1_databases binding named DB in wrangler.jsonc. Apply migrations with Wrangler.
2. Choose an HTTPS deployment origin, e.g. a workers.dev URL. Set APP_ORIGIN to exactly that origin, without trailing slash.
3. Create a GitHub OAuth app using this origin and callback APP_ORIGIN/api/auth/callback. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET as Worker secrets; never commit real credentials. OAuth state is one-use and PKCE S256 is used.
4. Deploy build assets and Worker. Check /api/status, sign in, verify account isolation using two accounts, test expired sessions, logout and deletion.
5. Only after tests enable ENABLE_AI=true. AI routes require login, same origin and a user-provided API key for each request. By default keys are request-only. Optional vault stores ciphertext only; set VAULT_MASTER_KEY to a cryptographically random 32-byte hex secret using Wrangler secrets. Keep an offline secure backup and never commit or disclose this secret. Changing it without migration makes saved keys unreadable. The browser never receives saved key material. Apply both 0001 and 0002 migrations. The initial model lists are candidates; real model access depends on each provider and must be live tested. Requests are non-streaming and limited to 20/hour/user. ChatGPT plan stays disabled until official approval and real tests.
6. Configure infrastructure rate limiting for public OAuth endpoints; set up privacy notice, recovery/backup and monitoring before public launch.

No resources have been provisioned by this commit. The D1 binding and secrets deliberately remain absent from tracked config. User notes, examples and reviews support manual revisioned sync; test conflict resolution and account deletion before launch. Fully automatic offline sync and key rotation are later tasks. Initial bookmark API uses per-item revisions and returns 409 on stale changes; client reconciliation and integration tests are required.

Local browser records may survive logout and account deletion; disclose this on shared devices and add local-data removal UI before public launch. Protect the Worker master secret, restrict operational access, disable request-body logging, and test vault with separate accounts before enabling real keys.

## PWA validation

Build with npm run build; the output includes manifest.webmanifest, PNG icons and generated sw.js. On the HTTPS staging origin, test install on Edge/Chrome and Safari, warm dictionary cache, offline reload and new build activation. Verify /api/* is never stored in Cache Storage and offline reload does not restore a previously signed-in identity. The staging account, vault and D1 tests remain required before public deployment. No official audio is cached by this implementation.
