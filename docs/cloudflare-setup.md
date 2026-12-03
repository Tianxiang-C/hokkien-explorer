# Cloudflare staging deployment

## Current status (2026-12-03)

The independent hokkien-explorer-staging Worker and D1 database are provisioned. The three SQL migrations were applied via D1 API; the seven original application tables were verified, and the new ai_conversations table, index and cascade foreign key were confirmed. The compiled v0.8.2 application is deployed at https://hokkien-explorer-staging.cuitxpsy.workers.dev/ . GitHub OAuth and AI are enabled for allowlisted testers. Preview URLs are disabled. Runtime secrets GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and VAULT_MASTER_KEY exist; never document their values. See PROJECT_STATE.md for verification status.

Workers Builds is already connected to main. Current build command:

```sh
python3 -m unittest discover -s test -p 'test_*.py' && python3 scripts/import_dictionary.py && npm test && npm run build && STAGING_ORIGIN=https://hokkien-explorer-staging.cuitxpsy.workers.dev node scripts/staging-config.mjs
```

Current deploy command:

```sh
npx wrangler@4.170.0 deploy --config wrangler.staging.generated.json --keep-vars && node scripts/smoke.mjs https://hokkien-explorer-staging.cuitxpsy.workers.dev
```

Existing build variables: NODE_VERSION=22, STAGING_D1_ID (existing D1 binding), STAGING_TESTER_IDS (existing allowlist), STAGING_ENABLE_AI=true, EXPECT_LOGIN=true, EXPECT_AI=true. Do not replace IDs, allowlist or runtime secrets on routine deployments. Keep existing D1 and preserve --keep-vars. The setup instructions below are historical/provisioning guidance only; do not repeat provisioning for the existing test environment.

## AI conversation migration (phase 1)

The staging D1 migration `migrations/0003_ai_conversations.sql` has already been applied and verified; the corresponding API build succeeded. For new environments apply the migration before deploying the conversation API. It is additive and idempotent. Verify the table/index and cascade foreign key; do not reset the database or replay old migrations blindly. Native Workers Builds does not apply SQL migrations. Keep the new table on Worker rollback. See `docs/ai-conversations.md` and PROJECT_STATE.md for actual status.

## Recommended: connect existing Worker to GitHub via Workers Builds

The Cloudflare MCP connection can create Workers and D1 resources but does not expose the custom Authorization header required by the direct static assets upload session. Native Workers Builds can build and upload the complete application without manually transferring its assets or adding a deployment token to GitHub. The GitHub connection requires the user's one-time authorization in Cloudflare. Do not alter the existing unrelated Workers.

1. Cloudflare dashboard > Workers & Pages > hokkien-explorer-staging > Settings > Build > Connect repository. Authorize the Cloudflare Workers & Pages GitHub App for **only** Tianxiang-C/hokkien-explorer if possible. Select the main branch, repository root, and disable non-production branch builds if offered.
2. Build command: `python3 scripts/import_dictionary.py && npm test && npm run build && STAGING_ORIGIN=https://hokkien-explorer-staging.cuitxpsy.workers.dev node scripts/staging-config.mjs`
3. Deploy command: `npx wrangler@4 deploy --config wrangler.staging.generated.json --keep-vars`
4. Leave STAGING_D1_ID, STAGING_TESTER_IDS and STAGING_ENABLE_AI unset for first guest build. The guest deployment may remove the bootstrap D1 binding; the database itself remains intact. Cloudflare's build environment installs npm dependencies; if dependency installation is disabled, prefix the build command with `npm install --ignore-scripts --no-audit --no-fund &&`.
5. Review the deployment and smoke test using `node scripts/smoke.mjs https://hokkien-explorer-staging.cuitxpsy.workers.dev`. The status response must not include provisioning:true. Validate PWA in real browsers.

## Restricted login and AI after the guest deployment

Use the existing dedicated D1 database; set STAGING_D1_ID to its UUID in build variables, STAGING_TESTER_IDS to comma-separated numeric GitHub IDs, and leave STAGING_ENABLE_AI=false. Create a dedicated GitHub OAuth App with homepage equal to the staging origin and callback at /api/auth/callback. Configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET as Worker runtime secrets, not build variables or repository plaintext. Re-run build. Validate login, logout, account deletion, per-user isolation, revision conflicts and the two existing database migrations. Do not reuse another project's OAuth app.

After login tests, optionally configure VAULT_MASTER_KEY as a random 32-byte hexadecimal runtime secret with a secure offline backup. Enable AI only after the relevant tests; use user-owned provider credentials and check actual billing and model availability. ChatGPT subscription integration remains pending official web authorization.

## Alternative: GitHub Actions

The existing manually dispatched Deploy staging workflow remains an alternative. Use GitHub environment staging, environment secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, and variables STAGING_ORIGIN, optionally STAGING_D1_ID and STAGING_TESTER_IDS, STAGING_EXPECT_LOGIN, STAGING_ENABLE_AI. The workflow generates staging config, applies D1 migrations if configured, deploys and checks HTTP endpoints. Do not configure both deployment mechanisms to deploy automatically to the same Worker. Never share actual credentials in chat or commit them.

## Release gates

Before production: test two-account isolation, session expiry and deletion, shared-device local data removal, key rotation and backup, privacy notice, infrastructure rate limiting for OAuth, actual browser installation, offline behavior and official data rights. User records can remain locally after logout; clear site data on a shared device. The PWA caches public assets only, not private API responses. External audio and AI require connectivity.

Official references: https://developers.cloudflare.com/workers/ci-cd/builds/ ; https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/ ; https://developers.cloudflare.com/workers/static-assets/direct-upload/
