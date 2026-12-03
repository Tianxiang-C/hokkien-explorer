# Hokkien Explorer — initial architecture

Status: proposed implementation baseline, 2026-12-03. No production service or AI integration is claimed to be operational.

## Product

An open-source, local-first Hokkien learning platform. Initial language variety: Taiwanese Hokkien; dialect identifiers allow future Xiamen, Quanzhou and Zhangzhou resources. Traditional Chinese, Simplified Chinese and Tai-lo search; authentic dictionary audio; core vocabulary, contextual exploration, reviews and AI tutoring. Guest users can use the basic dictionary; signed-in users can sync their learning state.

## Deployment and accounts

- Vue 3 + TypeScript + Vite responsive PWA; Cloudflare Workers static assets and same-origin API; D1 for user-scoped data; IndexedDB for offline learning.
- Initial account provider: GitHub OAuth, separate from AI authorization. Further identity providers can be added without changing the user ID. No mandatory AI account for basic use.
- Server verifies OAuth state, issues secure HttpOnly SameSite session cookies, enforces authorization on every data operation, and supports logout, export and account deletion. Never auto-link identities by email.
- Sync bookmarks, notes, vocabulary status, review events, preferences and optionally AI conversations. Stable IDs, idempotent event writes, versioned records, tombstones, conflict handling and per-user ownership checks. Offline changes queue until connectivity returns.
- Public source, private user data. No actual credentials or personal data in Git. Use environment secrets for service credentials; per-user provider credentials require encrypted server-side storage, access controls and revocation. Never return secrets to the browser or include them in logs.

## AI architecture

Separate app identity, provider authorization and model selection. Define a provider adapter that exposes connection status, listModels, streamText and normalized errors. Use provider-specific implementation, not a single assumed OpenAI-compatible protocol.

Initial providers:
- ChatGPT plan (official Sign in with ChatGPT, SIWC): **experimental, gated until validated**. Official open-source flow uses a local loopback callback; supported self-hosted VM setup is documented. A public multi-tenant Cloudflare Worker web app is not established as eligible by those docs alone. Test a local-client proof of concept; investigate official web partner approval and a ChatGPT plugin as alternative integration paths. Do not scrape chatgpt.com, extract session cookies or reuse unofficial endpoints. No shared subscription tokens across users.
- DeepSeek API (user-provided key).
- Gemini API (user-provided key).
- OpenAI API (optional user-provided key, separate billing).
- Future providers via explicit adapters and allowlisted service endpoints.

SIWC reference: https://developers.openai.com/siwc/token-sharing-open-source
Web sign-in: https://developers.openai.com/siwc/quickstart
Preview limits: https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations

SIWC proof-of-concept acceptance: user consents to plan usage, model discovery works, eligible Responses API streams a text response without an API key, errors/limits are surfaced, credentials are stored securely and revocable. Use store:false, stream:true and client-managed history. Audio input/transcription are not supported by this preview route. No claim that every GPT model or consumer feature is available.

Users may choose a default provider and model per conversation, manually switch, and opt into ordered fallbacks. Never silently fall back to a paid provider; show provider, model, and billing route. Reject or ask before fallback to a different data recipient unless explicitly configured. Rate limits and authentication errors remain distinct; no aggressive retry loops.

## AI learning features

Ground AI tutoring in verified dictionary entries and corpus evidence. Keep original source text, citations, independent explanations and generated examples distinct; identify the dialect. AI may explain usage, compare synonyms, construct sentences and quizzes, review user answers, and analyze user-supplied lyrics/text. Treat generated pronunciations and tone changes as uncertain unless verified. Official recordings are the default pronunciation reference. No generated frequency ranks without corpus statistics. No unattended AI requests by default.

## Data rights and security

Code licensing is separate from source dictionaries and audio. Check license and redistribution conditions per dataset before import or publishing; preserve attribution, version and original data. Do not publish transformed no-derivatives content without permission. Keep authored learning notes separate. No copying full copyrighted song lyrics into shared datasets.

For hosted service: deny unauthenticated AI requests, rate-limit per user, validate input size, isolate D1 data by user, protect against CSRF/XSS, avoid arbitrary user-provided upstream URLs (SSRF), provide privacy notice and data deletion. No public project-wide API key usable by arbitrary visitors. No provider tokens in localStorage, browser bundles, logs, or exported study records.

## Milestones

1. Repository setup, license inventory, schema and sample dictionary, UI and test skeleton.
2. Login, session security, D1 migration and cross-device sync tests.
3. AI provider abstraction, DeepSeek/Gemini connections, grounded word tutoring; SIWC feasibility spike in parallel.
4. Verified data import, authentic audio and core vocabulary sequence, search and study modes.
5. Review scheduling, learning statistics, PWA cache, exports, security review and deployment.

Release gate: tested local and deployed functionality, successful per-user isolation tests, documented data rights, no secret leakage, and no unverified provider displayed as available.

## Terminology

Use 台湾闽南语 (Taiwanese Hokkien) consistently in our interface, documentation and AI-generated explanations. Preserve upstream source identifiers, official URLs, original source records and existing machine-readable dialect IDs for compatibility.
