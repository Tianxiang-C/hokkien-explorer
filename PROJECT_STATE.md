# 项目状态 / Project State

更新日期：2026-12-04（UTC+8）

## 1. 项目与部署
- 仓库：Tianxiang-C/hokkien-explorer，主分支 main。
- 产品：闽南语探索 / Hokkien Explorer，以台湾闽南语词汇、例句、复习及 AI 辅助学习为核心。
- 当前代码及已部署版本：v0.8.6（本地词典短语候选与匹配证据）。修复提交 0ca7f361eea95ecf5e04a7ce4ab4e8dbe8988491；Cloudflare build 67c1cb24-2ad5-47a5-b6b4-48a119932cce success，2026-12-04 10:07 UTC+8；Worker version fae6bd77-44f9-4909-8256-eb2703ee36d8，流量 100%。Python 3/3、JS 74/74、Vite/PWA 及线上 HTTP smoke（19,775 条词典、严格版本检查及未登录 API）通过。此次验收文档提交可能另触发构建，不预先声明成功。上一已确认部署版本 v0.8.5。2026-12-04 核实文档提交 c490116 的构建 3956fa35-ff91-4876-a8d1-04c0a365ed49 success，Worker 54f46262-0100-4f80-a040-204cd407012e 流量 100%，12月3日23:19 UTC+8。
- 最新功能及上线修复提交：bf1eae598786825963a1c7661c9120c23001a806；Cloudflare build c00d278d-90ac-4c63-ba10-61de1571eff5，2026-12-03 23:18 UTC+8，success。Worker version 9c1da54b-e569-4d76-a181-975a04ec48df，流量 100%。Python 3/3、JavaScript 73/73、Vite 编译及线上 HTTP smoke 均通过。真实账号自动同步、断网补传、双设备冲突及未保存笔记交互仍待验收；未修改用户实际记录。
- v0.8.4 功能提交：f4030d73e02bdb5915350c7771aab912027a0718；Cloudflare build de150e00-c84d-43b7-9845-b6c84dbadaa5，2026-12-03 23:06 UTC+8，success。Worker version 2f33f874-1ef0-47e7-aceb-aab23b14f0f4，流量 100%。Python 3/3、JavaScript 66/66、Vite 编译及线上 HTTP smoke 通过；真实 DeepSeek 连续追问、刷新和跨设备恢复仍待登录用户验收，未发起真实计费请求。
- v0.8.3 功能提交：e07f7509d89cb27c3e7da560f0cdad1286e4fc22；Cloudflare build 179d3f6e-b49a-41c1-8911-9d68520cc1ad，2026-12-03 21:50 UTC+8，success。Worker version 8f83f62f-9f75-4229-a562-b89e1407ce02，流量 100%。Python 3/3、JavaScript 62/62、Vite 编译及线上 HTTP smoke 通过；真实浏览器的新版联网开关、消息顺序与引用排版待用户验收。未发起真实计费请求。
- v0.8.2 功能提交：f18ea4d31d27868b80af3f18416b1fca0583513a；Cloudflare build f76349f8-ff72-4cb6-ba55-8f4ff0da8954，2026-12-03 21:36 UTC+8，success。Worker version 9c184a2d-ec0d-477a-92cc-e24c001bcf9b，流量 100%。Python 3/3、JavaScript 59/59、Vite 编译及 HTTP smoke（含默认联网供应商及来源界面）通过。当次构建未发起计费模型请求；其后用户截图确认真实 DeepSeek 联网来源返回及引用角标显示，回答正确性与实际费用未独立核实。
- v0.8.1 功能提交：a311e7f79b15022fd86f2d66e2ac6ae34c67cfed；Cloudflare build 1dfdeca3-8fec-4e11-b476-2e78fccdf98b，2026-12-03 21:29 UTC+8，success。Worker version f794800d-8021-4c70-8d24-6cefe2abbdcd，流量 100%。Python 3/3、JavaScript 57/57、Vite 编译及 HTTP smoke（含联网入口、来源界面文案与版本检查）通过。真实计费账户联网、Google 搜索建议浏览器兼容及回答准确性仍待验收。
- v0.8.0 功能提交：4e202aa4f0f6502a6d954c4f51a5969d34d34373；Cloudflare build 42e3da20-a329-467f-a555-63ce8d33c9a4，2026-12-03 20:43 UTC+8，success。Worker version 1b26a232-d440-4899-aded-591d20106725，流量 100%。Python 3/3、JavaScript 53/53、Vite 编译和线上 HTTP smoke（含新界面文案、版本及未登录 API）通过。真实登录、付费模型及双设备验收未进行。
- v0.7.4 功能提交：05f12e3ebe49de219af4c1c39fadb221b1212bcd（v0.7.4）；构建 ID 0fcb6e19-eddf-4ba9-98fb-a21cf957f3bd，2026-12-03 20:32 UTC+8，success。Python 3/3、JavaScript 49/49、Vite 编译、线上 HTTP smoke（含新 JS 版本与文案检查）均通过。实际 Worker version 9c0049b8-b3dd-4b52-8ed5-8ff827896ff2，流量 100%。真实登录后的例句卡片交互仍待用户复验。本次验收未发起模型请求。
- 此前多会话后端提交 10389a4，v0.7.3 阅读体验提交 0d76525 均已部署。
- 测试站点：https://hokkien-explorer-staging.cuitxpsy.workers.dev/
- Cloudflare Worker 与独立 D1 均名为 hokkien-explorer-staging；Workers Builds 连接 main 自动构建部署。尚未建立面向公众的生产环境。
- v0.7.3 构建 ID：1ef0dff9-53c0-437a-bf62-e91059b80061，已查询确认 success；JavaScript 自动测试 44/44，线上 HTTP smoke 通过（词典 19,775 条、静态资源、PWA、OAuth 入口与未登录 API 安全检查）。真实浏览器验收不能以此替代。
- 文档提交 8a9b9de 的构建 4c4b855a-56f7-48a2-a4b6-eebf28b1e60f 已核验 success，18:45 UTC+8 部署。
- 多会话后端提交 10389a4 的构建 382d795c-6131-4b7f-9969-a863f97116da 已核验 success，18:52 UTC+8；Python 3/3、JavaScript 47/47、Vite 编译与 HTTP smoke（含未登录会话 API）全部通过。实际部署 Worker version 279b3469-eab5-4546-afea-6ada27ac359e，流量 100%。
- 文档提交 c5af228 的构建 3eacb364-6a3e-4f27-8cbf-6a90e973286b 已核验 success。
- 独立 staging D1 已执行 0003_ai_conversations.sql，核验表、索引、用户外键 ON DELETE CASCADE；迁移后初始会话数为 0。原有表未修改。文档提交 0ff1be0 的构建 307fb3ac-b45d-4801-92b3-b0aec22facb7、ab674af 的构建 de1c7c5a-48d8-40bd-b1c5-6c99822a48f4 均已核验 success；文档提交 06b0cfe 的构建 ebfb5619-c3f0-4cf7-9041-a50857988ea4 已核验 success；文档提交 ba68471 的构建 51310d60-9c39-4b71-a156-9de5a1c2255a 已核验 success；文档提交 0608c1f 的构建 b268984a-3c87-46d2-b4d0-fe017b624813 已核验 success；文档提交 24ee031 的构建 86e9ac4e-b891-409a-925c-e7ea3f931cec 已核验 success；此次状态文档提交可能另触发构建，不预先声明该构建成功。

## 2. 已实现与验证状态

- v0.8.6：本地自由提问候选在原有指定词、引号与分词匹配基础上增加有界连续汉字分词组合，精确短语优先于普通分词；不跨标点、空白或停用词拼接。候选展示数据来源及匹配类型，AI 提示携带匹配元数据，仍非权威释义。未修改词典原始字段、ID、D1、模型或同步机制。首次构建 4762a96f-d32c-40b7-b172-5202b35696ab fail：JS 73/74，同级精确短语较短词可能先于完整词。修正同等级同字段按匹配长度优先，保留失败回归测试，第二次构建已通过 74/74 及上线 HTTP smoke；真实浏览器与词典覆盖率未验收。当前未获得真实登录测试会话，不代替用户完成付费或跨设备验收。

- v0.8.5：收藏词汇本地缓存及待上传操作，笔记/例句/复习记录保存后自动同步；登录、恢复网络、返回页面触发刷新，800ms 防抖、最多四次自动退避重试；冲突显式选择本地/云端，二次核对 revision，旧缓存原样保留。新账号独立缓存原子写入，检测其他标签页改动后停止覆盖；旧登录标签页携带预期账号，Worker 拒绝会话账号变化。不改变 D1 结构；访客资料不自动合并，离线重开仍为游客模式。笔记未保存输入不自动持久化，编辑时远端更新保留输入并提示核对。首次构建 564df044-c441-4560-85a4-55f6019b47ae：Python 3/3、JS 73/73、Vite 编译通过，Worker 已更新为 5b9ca033-dce8-4f21-9717-7b191bc68e3b（100%），但 HTTP smoke 首次获取 JS 未包含 v0.8.5，构建结果 fail。仓库版本号正确，发布传播/缓存为待核实原因；修复为 HTML no-cache 及有界重试，仍严格要求新版本。第二次构建 c00d278d 已通过全部测试、严格版本断言与 HTTP smoke；首次版本不匹配的确切原因未单独证实。

- v0.8.4：DeepSeek 自由提问联网与同供应商普通问答共用历史，最近至多 3 对/9000 字符正文上下文；保存来源标题/HTTPS URL/引用偏移，使用原 D1 JSON payload 与 revision 保护，无 SQL 迁移。另一供应商的会话不发送给 DeepSeek，需明确确认新建独立会话（空白会话可直接开始）；成功后才切换，失败保留旧会话。Gemini 联网仍临时且不传历史。仅保存生成正文及精简来源元数据（最多 64KB），不保存原始网页、工具签名、推理或密钥。依据官方 Web Tools 文档，搜索结果不会进入后续上下文；本版仅复用历史正文，不宣称恢复已阅读网页。自动测试、构建及 HTTP smoke 已通过；真实浏览器及模型追问待验收。旧 Worker 不接受新增可选字段，回退不能盲目切换。

- 用户截图（2026-12-03）确认 v0.8.2 真实 DeepSeek 联网返回来源与引用角标；内容正确性未独立核实。发现回答位于聊天区之外、Markdown 星号未渲染及重复发送入口。
- v0.8.3：输入框旁联网开关、单一发送按钮/快捷键；联网供应商及计费设置移至模型设置；临时联网问答按发送顺序和普通问答同区展示；成功清空输入、失败保留；DeepSeek 安全 Markdown 排版，真实引用按对应内容块展示。临时联网轮次不进入 D1、普通历史/草稿/导出或模型上下文，切换会话提示丢弃，默认关闭联网。当前仅自由提问支持联网。自动测试、构建及线上 HTTP smoke 已通过，真实浏览器待验收。

- v0.8.2：独立联网核查默认使用 DeepSeek Flash，保留 Gemini 手动切换；复用已有加密密钥或本次临时联网密钥，不改变普通会话模型、不携带历史、不保存核查结果。服务端使用官方 deepseek_web_search 工具，非思考模式；根据实际 server_tool_calls 和 annotations 展示来源及引用角标，无法确认搜索时提示。2026-11-18 起 DeepSeek 服务端搜索/抓取不单独计费，检索结果计入 Token。构建、部署及 HTTP smoke 已通过；真实模型与浏览器交互待验收。

- v0.8.1：自由提问新增默认关闭的 Gemini Google Search 单次联网核查（当前选中 3.5 Flash-Lite 或 3.8 Flash），真实 groundingMetadata 来源、无来源/无搜索证据状态、Google 搜索建议安全展示、明确计费及隐私说明。不携带历史、不自动保存或切换供应商。优先权威词典/学术资料的提示约束；本地词典从整句检索改为引号、指定词及分词精确匹配，候选可手动打开官方词典核查入口。自动测试与线上 HTTP smoke 已通过并部署；实际模型、账户计费及 Google 搜索建议真实展示待验收。尚无权威词典全文自动抓取、独立搜索供应商或 RAG。

- v0.8.0：云端历史列表、新建/切换、改名/删除、完成问答自动保存、按账号独立本地待同步草稿、重试/另存副本、导出、固定供应商与词条上下文恢复。未发送输入暂不持久化，切换前确认。新增自动测试与线上资源检查已通过；真实登录浏览器、双设备冲突和恢复待验证。
- 长期内容规范：遵守一个中国原则；共用 content-policy.mjs 接入站内三供应商系统提示、自由问答、词条任务及外部提示；保留官方来源名称与原始引文。模型结果非确定性，需人工复核；未逐条审校外部词典及全部历史生成内容。

- v0.7.4 修复：界面与 AI 提示统一「普通话」对「台湾闽南语」，保留正式来源名称。词条例句按原始请求逐条识别，成功解析时仅在对应 AI 回复中展示可收藏卡片，原始 JSON 折叠；无有效例句时显示原文与提示，部分无效或重复时提示；复制和笔记使用易读文本。外部导入单独显示。自动测试与线上 HTTP smoke 已通过；真实浏览器例句显示、收藏与失败回退待复验。

- AI 多会话第一阶段：0003 迁移与会话 CRUD API 已部署，固定供应商/词条上下文、revision 冲突保护、容量与消息校验、SQLite 集成测试通过；真实登录后的会话 API CRUD 和跨设备验收尚未进行。多会话前端 v0.8.0 已部署；真实交互验收尚未进行。详见 docs/ai-conversations.md。

| 模块 | 当前状态 |
|---|---|
| GitHub OAuth（PKCE）、D1 用户和会话、测试者白名单 | 已部署，真实登录成功；退出、跨账号隔离等完整验收待补 |
| 词典 | 18 个独立示例词，19,775 条 iTaigi CC0 对照词；完整词典自动载入、统一搜索、精确匹配优先。真实数据「你好」查询匹配 10 条，不代表 10 种直接翻译 |
| 收藏与学习记录 | 词汇收藏、笔记、例句及复习记录按账号本地保存，保存后自动同步，版本冲突显式处理；v0.8.5 已部署且自动测试通过，真实账号验收待补。实际云端写入已验证；跨设备完整验收待补 |
| 学习内容 | 14 条独立自编练习句（待审校）；4 个基础主题单元、简易间隔重复；官方词典及语料库外链 |
| 界面 | 探索 / 学习 / 我的 / AI 四工作区；词条折叠、收藏例句和笔记统一入口；桌面和移动端响应式布局 |
| PWA | 公开资源缓存；首页规范化和重定向兼容修复已部署；真实 Safari/Edge 登录后首屏及离线安装待复验 |
| AI | 自由提问、词条学习、词典参考、有限多轮上下文、结构化例句收藏、解析追加词条笔记；站内对话优先，外部 ChatGPT 工具折叠 |
| 模型调用 | DeepSeek、Gemini、OpenAI API 适配器；AI 已在白名单测试环境启用。Gemini gemini-3.5-flash-lite 已由用户截图确认真实返回；DeepSeek 联网已由用户截图确认，OpenAI 实际请求尚未确认 |
| 密钥 | OAuth 凭据与 VAULT_MASTER_KEY 均已配置为运行时 Secret；DeepSeek、Gemini 的加密保存记录已核验，Gemini 实际使用已成功；不记录或读取明文 |
| AI 阅读体验 | v0.7.3 安全 Markdown 子集、表格/列表/标题、展开阅读、最新回答定位、复制回答及台罗字体调整；44 项自动测试通过，真实 Safari/Edge 字形与排版待验收 |

## 3. 技术入口
- src/App.vue：四工作区、搜索、学习记录同步和 AI 交互；src/StudyCard.vue：词条例句与复习；src/dictionary.mjs：统一搜索、自由提问提示。
- src/markdown.mjs、src/MarkdownAnswer.vue：安全 Markdown 子集，以 Vue 文本节点渲染，不执行原始 HTML，不自动生成模型链接。
- worker/index.mjs：OAuth、会话、收藏、学习记录、AI 与密钥 API；worker/ai.mjs：固定供应商请求适配；worker/vault.mjs：AES-GCM 加解密。
- scripts/import_dictionary.py：固定上游版本的 CC0 数据导入；scripts/build-pwa.mjs、scripts/sw-template.js：离线公开资源；scripts/staging-config.mjs、scripts/smoke.mjs：部署配置及线上验收。
- migrations/0001_initial.sql、0002_learning.sql、0003_ai_conversations.sql：已在独立 D1 应用；已有表结构必须保留。曾通过 D1 API 执行迁移，Wrangler 迁移历史未必有对应记录，不能盲目重置。
- API 请求使用 redirect: manual 并拒绝 3xx，不转发供应商凭据。v0.7.2 首次构建失败是旧测试仍要求 redirect: error，已在 cd1d3b1 修正并补回归测试。
- 本地 Node.js 22；npm test、npm run build；Python 导入测试与线上 smoke 见部署文档。

## 4. 重要限制
- 词典为对照词而非完整释义；无真实词频、正式分级、站内真人音频或已授权官方例句全文。自编/AI 示例需人工核查。
- ChatGPT Plus 官方直接接入未实现，Plus 不等同普通 API 额度；外部提示为备用。
- 现有模型选择项不是供应商账户可用性的保证，新增或替换模型需核对官方文档并实测。
- v0.8.0 前端完成问答后尝试同步云端；未同步草稿按账号留在浏览器，冲突不覆盖远端。未发送问题不持久化；本地草稿不是加密保险库。v0.8.5 学习记录自动同步已部署，真实账号验收待补；多标签页并发本地写入仅有尽力检测，仍建议同一设备只打开一个编辑标签页。
- 暂不开放公众注册；不触碰其他 Cloudflare 项目。密钥主密钥不可随意轮换，否则已有加密凭据不可解密。
- 详见 AGENTS.md；不得记录个人数据内容、凭据或私密标识。

## 5. 下一阶段（计划，尚未实现）
1. 验收 v0.7.4 例句卡片、原文折叠和解析失败回退；继续验收：Safari/Edge Markdown、台罗组合声调符号、长回答滚动、登录首屏；分别确认 DeepSeek 和 Gemini 实际模型请求。
2. 多会话 AI 对话历史：v0.8.0 前端已部署且自动测试通过；接下来进行真实登录、刷新恢复、双设备冲突、断网重试及删除验收；之后优化未发送输入草稿与历史界面。
3. 优先验收 v0.8.4 多轮联网历史与 v0.8.3 统一联网交互、DeepSeek 与 Gemini 可选联网（真实来源、费用、无结果提示及浏览器兼容），再接入授权权威词典全文或独立检索工具；v0.8.5 学习资料自动同步已实现，先完成真实账号双设备和断网验收，再推进授权权威词典/语料。
4. v0.8.6 已实现有限连续短语匹配和匹配证据展示，已部署、自动测试通过，待真实问题验证；继续评估完整简繁转换、权威词典授权与来源映射，再做真实频率与合法语料资源整合。
5. 真人音频与听说训练、个性化复习、移动端/PWA 验收及正式发布安全检查。

开新对话时，先读取 README.md、AGENTS.md、本文件与 CHANGELOG.md，并核对实际 main 和最新 Cloudflare 构建，不把上述计划误当已完成。
