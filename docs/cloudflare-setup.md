# Cloudflare setup (development only)

Do not deploy until the D1 integration tests, UI wiring and security review are complete.

1. Create a D1 database in your Cloudflare account. Add its real database ID to a d1_databases binding named DB in wrangler.jsonc. Apply migrations with Wrangler.
2. Choose an HTTPS deployment origin, e.g. a workers.dev URL. Set APP_ORIGIN to exactly that origin, without trailing slash.
3. Create a GitHub OAuth app using this origin and callback APP_ORIGIN/api/auth/callback. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET as Worker secrets; never commit real credentials. OAuth state is one-use and PKCE S256 is used.
4. Deploy build assets and Worker. Check /api/status, sign in, verify account isolation using two accounts, test expired sessions, logout and deletion.
5. Only after tests enable ENABLE_AI=true. AI routes require login, same origin and a user-provided API key for each request. No keys are stored server-side or in browser persistent storage. The initial model lists are candidates; real model access depends on each provider and must be live tested. Requests are non-streaming and limited to 20/hour/user. ChatGPT plan stays disabled until official approval and real tests.
6. Configure infrastructure rate limiting for public OAuth endpoints; set up privacy notice, recovery/backup and monitoring before public launch.

No resources have been provisioned by this commit. The D1 binding and secrets deliberately remain absent from tracked config. User notes, reviews, full offline sync and AI credential persistence are later tasks. Initial bookmark API uses per-item revisions and returns 409 on stale changes; client reconciliation and integration tests are required.
