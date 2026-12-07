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

## v0.9.0 historical reference (first phase)

The upstream pinned README explicitly licenses 《台灣白話基礎語句》 (A Basic Vocabulary for a Beginner in Taiwanese, 1956) under CC BY-SA 4.0: https://github.com/ChhoeTaigi/ChhoeTaigiDatabase/blob/b33c6a1fcc2d11a2962e76b6055d528d11677c3b/README.md . Authors Ko Chek-hoàn（高積煥）, Tân Pang-tìn（陳邦鎮）; digitization/editing Lîm Bûn-cheng, Tēⁿ Tì-têng, Tân Kim-hoa, Chiúⁿ Ji̍t-êng. Original CSV `ChhoeTaigi_TaioanPehoeKichhooGiku.csv`, Git blob 3f2fd79dc89bf053640ca927e8d50410ea6ade05. License https://creativecommons.org/licenses/by-sa/4.0/ . Separate `public/data/basic-vocabulary-1956.json` retains all 20 original fields; format conversion only, search projection kept in memory. No mixing with CC0 or app code license. Read-only historical material, not modern official definitions; no automatic AI transfer or saved IDs. Source examples and translations shown separately without guessed alignment. Default dictionary import also imports this asset. Official dictionary text/audio CC BY-ND 3.0 TW verified https://sutian.moe.edu.tw/zh-hant/piantsip/pankhuan-singbing/ ; retain links only pending reviewed original-content display design. Noncommercial historical translations not imported.

Deployment verification 2026-12-04: 5,429 source rows, of which 1,745 have nonempty LekuPoj; pinned CSV SHA-256 16e9c0e20b08a6e46eeb3c49f8181f4973c1bd4a36a2bb6adf40eef39ab8c6a5. Counts are rows, not unique words or individual sentences. HTTP smoke validated source metadata, schema and actual query. No audio imported.

## v0.9.1 official dictionary original-text integration

Official copyright statement https://sutian.moe.edu.tw/zh-hant/piantsip/pankhuan-singbing/ licenses text and audio CC BY-ND 3.0 TW (https://creativecommons.org/licenses/by-nd/3.0/tw/); the source explicitly permits use subject to the license. Sharing original material and format-only conversion are permitted; no adapted text or modified audio redistributed. Official download https://sutian.moe.edu.tw/media/senn/ods/kautian.ods . The build downloads the original ODS directly from the official site. The advertised 2026-10-19 mirror ODS path returned 404; the second build downloaded the official ODS but correctly rejected the older mirror hash. Pin the actual official download obtained on 2026-12-04, SHA256 c6b317291702b4328fe06c40b67be79b065b15d811c6ed419d621de583c3f63c; further source changes must fail closed until reviewed. No mirror-generated CSV/JSON used. Three relational sheets 詞目、義項、例句 preserved with all original cells; grouping by original IDs is presentation only. Separate JSON under original CC BY-ND, not project code license, searchable via transient aliases. Original title and attribution, source, license, snapshot links in UI. Other sheets and audio not imported. No automated model transmission, training, modified definitions or modified recordings. Build rejects unknown schema, SHA, duplicate IDs or relation mismatches, validates live retrieval. Next: audit original audio file names and capacity; evaluate additional sheets.

Verification 2026-12-04: official ODS three sheets imported successfully, 29,592 headword records, 23,298 senses, 17,907 example records; 12,652,887 bytes JSON. Cloudflare build 9b650411-6ad4-4750-bc6e-eba35f2f411f succeeded; live smoke validated all relationships and the actual 知影 query. These counts are rows, not unique words. Source ODS is downloaded directly and pinned by SHA-256; if changed upstream, release must fail until reviewed. Browser latency and audio playback not yet verified.

## 官方真人音档与整句合成

- 教育部《臺灣台語常用詞辭典》[版权声明](https://sutian.moe.edu.tw/zh-hant/piantsip/pankhuan-singbing/)将辞典原始文字与音档按 CC BY-ND 3.0 TW 提供。本站播放官网 MP3 原件，保留署名、词条入口和许可链接。
- [官方下载](https://sutian.moe.edu.tw/und-hani/siongkuantsuguan/)提供词条和例句 MP3/WAV。通过 HTTP 范围请求读取两个 MP3 ZIP 的中心目录，核实词目读音 22,298 个（ZIP 305,543,303 字节）和例句 17,907 个（ZIP 527,926,292 字节）。两套 ZIP 的 MP3 文件名均与对应 ODS 音档列逐一吻合。本站运行时无需下载压缩包。
- 主音读例：ODS 的 `4408(1)` 对应 ZIP 的 `4/4408(1).mp3`，官网播放器路径为 `/media/senn/mp3/imtong/subak/4/4408.mp3`。例句 `4408-1-1` 对应 ZIP 的 `4/4408-1-1.mp3`，同例句官网播放器使用 `/media/senn/mp3/imtong/leku/50/50301.mp3`。两段 MP3 抽查均返回 HTTP 206 和 audio/mpeg。例句网页编号单独分配，须在指定官网词目下按汉字和台罗唯一匹配。缺少匹配时可从官方词条打开查阅。
- 使用官网直接传输 MP3，本站仅按需获取公开词目页的例句播放地址。当前无需 R2。另建 R2 会增加存储与请求用量，并受账户尚未启用服务所限。
- 站内优先使用设备提供的明确标记台湾地区的本机南部闽语语音，覆盖取决于浏览器及已安装声音。没有合适声音时，手动试听入口指向[写台文](https://taigi.anatomind.com/convert/)，其浏览器内置 MMS-TTS 使用白话字输入，模型适用 CC BY-NC 4.0，模型首载约 30 MB，另有约 11 MB 引擎，并有变调和鼻化限制。该站由用户自行粘贴台罗。
- [Gua Hang Taigi TTS](https://huggingface.co/Ryanjelly/gua-hang-taigi-tts)的模型卡标示 CC BY-SA 4.0，已说明 CPU 推理与台罗处理，可作为独立候选，需验证浏览器可移植性、权重分发及台湾闽南语母语者听审。第三方公开演示的配额和部署条款不能作为站内服务承诺。
