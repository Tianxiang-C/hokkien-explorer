# Cloudflare staging deployment

This repository now has an explicitly triggered staging workflow. It does not deploy automatically on push or pull request. No Cloudflare resources or secrets have been created by the repository.

## Phase 1: guest preview (no database or OAuth needed)

1. In Cloudflare, activate the free workers.dev subdomain if necessary. The staging Worker name is fixed to hokkien-explorer-staging. Confirm the exact HTTPS origin https://hokkien-explorer-staging.<your-workers-subdomain>.workers.dev .
2. Create a Cloudflare API token scoped to the account, with Workers Scripts Edit and any required account read permissions. Add D1 Edit only when deploying the database. Do not use a global API key or paste the token into chat.
3. In GitHub repository Settings > Environments create staging. Restrict deployment to main and, if available, enable required reviewers. Add environment secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Add environment variable STAGING_ORIGIN (no trailing slash). Leave STAGING_D1_ID, STAGING_TESTER_IDS, STAGING_EXPECT_LOGIN, STAGING_ENABLE_AI unset for guest preview.
4. Actions > Deploy staging > Run workflow > main. It builds and tests the app, generates isolated config, deploys the staging Worker and checks live HTTP endpoints. The URL is not live until deployment succeeds. A guest preview is publicly accessible, but account routes are disabled.
5. Verify on a browser: search, example cards, manual ChatGPT prompt export, PWA install, offline guest reload. Do not enter actual AI keys yet.

## Phase 2: restricted account testing

Create a dedicated D1 database named hokkien-explorer-staging (not the existing databases from other projects). Set STAGING_D1_ID to its UUID and STAGING_TESTER_IDS to comma-separated numeric GitHub IDs for authorized testers. Create a dedicated GitHub OAuth app (not another project's OAuth app); homepage STAGING_ORIGIN, callback STAGING_ORIGIN/api/auth/callback. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET as **runtime Worker secrets** on the staging Worker via Cloudflare dashboard. Set STAGING_EXPECT_LOGIN=true and rerun workflow to bind D1 and apply both migrations. Do not put OAuth credentials into repository variables.

Verify sign in, session expiry, logout, account deletion, cross-account isolation, bookmark and learning sync conflict handling. The allowlist is enforced at login and for existing sessions. Add only testers who consent to testing. Configure Cloudflare infrastructure rate limiting for OAuth endpoints before opening registrations.

## Phase 3: AI testing

After account tests, optionally set VAULT_MASTER_KEY as a separate runtime secret (random 32-byte hex, e.g. openssl rand -hex 32, generated locally). Keep a secure backup; never commit or disclose the master key. Set STAGING_ENABLE_AI=true, rerun workflow and test user-owned DeepSeek/Gemini API keys. No shared service key; AI requests are limited to 20/hour/user. ChatGPT subscription stays disabled pending official web integration eligibility.

## Release gates

Before production: verify two-account data isolation, session and deletion behavior, secret rotation/backup, privacy notice, local data removal UI, browser installation and offline behavior, usage budgets, and official data rights. User records can remain locally after logout; use a private device or clear site data. The Worker avoids caching private API responses. The PWA caches only public static content and the dictionary on first use; external audio and AI need connectivity.

## Alternative local setup

Build with npm install, python3 scripts/import_dictionary.py, npm test, npm run build. Run npx wrangler@4 deploy --dry-run and npx wrangler@4 dev --local, then node scripts/smoke.mjs http://127.0.0.1:8787 . For remote deploy use the GitHub staging workflow above or generate config with scripts/staging-config.mjs, authorize Wrangler locally, apply migrations if a staging DB is configured, and deploy with --config wrangler.staging.generated.json. Generated config and .dev.vars are ignored by Git. Do not use the unbound default wrangler.jsonc for production.

Official references:
- https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/
- https://developers.cloudflare.com/d1/wrangler-commands/
- https://developers.cloudflare.com/workers/static-assets/binding/
