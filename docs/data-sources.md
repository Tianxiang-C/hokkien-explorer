# Data source inventory

The v0.1 sample contains 18 independently authored demonstration entries, not a redistributed official dictionary or a statistical frequency ranking. No source audio is bundled. The official dictionary homepage is provided for manual verification.

Candidate sources:
- Ministry of Education Taiwanese Hokkien dictionary: https://sutian.moe.edu.tw/ ; downloads https://sutian.moe.edu.tw/zh-hant/siongkuantsuguan/
- ChhoeTaigiDatabase: https://github.com/ChhoeTaigi/ChhoeTaigiDatabase
- Taiwanese Hokkien corpus: https://tggl.naer.edu.tw/

Before distributing data, record the exact source, version, license, attribution, permission to redistribute/transform and audio-specific terms. Keep source records unaltered where required; do not redistribute adapted ND data without permission. Link to original material if rights are unresolved. Core lists must be explicitly distinguished from corpus-derived frequency rankings, which require documentation of corpus, unit, counts and method.

## v0.3 source decisions (2026-12-03)

- iTaigi 華台辭典, CC0 1.0, via ChhoeTaigiDatabase: https://github.com/ChhoeTaigi/ChhoeTaigiDatabase ; original project https://itaigi.tw/ . Pinned upstream revision b33c6a1fcc2d11a2962e76b6055d528d11677c3b. Upstream README reports 19,046 records. The importer preserves source IDs and original fields, records SHA-256 and revision, and excludes rows without usable text. Source correspondence is not a full definition or a frequency rank.
- 台文華文線頂辭典: CC BY-SA 4.0; not imported yet; keep derived dataset separately licensed and credited.
- Ministry of Education official dictionary text/audio: CC BY-ND 3.0 TW, https://sutian.moe.edu.tw/zh-hant/piantsip/pankhuan-singbing/ . Original ODS and MP3/WAV archives are available at https://sutian.moe.edu.tw/zh-hant/siongkuantsuguan/ . This release links directly to the official search query, not to guessed audio files. No bulk redistribution or AI training on this ND source is performed.
- NAER corpus: https://tggl.naer.edu.tw/instructions ; consult its application process for bulk use. No corpus-based frequencies claimed yet.

Run `python3 scripts/import_dictionary.py` before `npm run build`. Generated public/data/itaigi.json is a separate CC0 dataset (not MIT), lazy loaded on request. CI verifies the pinned real CSV. The expanded entries are currently read/search/AI-only; synced bookmarks remain limited to the original core sample list. In-app official recording playback and full definitions require a reviewed source mapping.

## v0.4 sentence sources

The 14 authored practice sentences are independent teaching examples, explicitly pending native-speaker review, not corpus citations or Ministry of Education examples. Each has citation-tone romanization, translation, topic and stable word links. Official dictionary examples/audio remain linked, not republished. AI examples must be labelled generated and unverified. Users can store their own example and source notes locally. A future corpus example importer requires explicit redistribution permission and per-sentence provenance. The generated ID manifest is used to validate expanded cloud bookmarks. Expanded bookmarks are now supported in code; live D1 verification remains pending.

## v0.8.7 search normalization

opencc-js 1.4.2 (https://github.com/nk2028/opencc-js, https://www.npmjs.com/package/opencc-js/v/1.4.2), MIT AND Apache-2.0, bundles OpenCC conversion dictionaries. Only used for in-memory search aliases (tw2s, not regional vocabulary substitution); original source records, readings and links remain unaltered. The `opencc-js/t2cn` entry avoids bundling unused conversion directions. Build recursively copies upstream license files (including license directories and third-party notices) and a separate project notice to `/licenses/opencc-js/`. This is not a Hokkien orthography or semantic mapping and may collapse distinct words. No official ND data imported.
