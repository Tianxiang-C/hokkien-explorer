# Gemini 联网核查（v0.8.1）
 
- 官方 generateContent 搜索工具：https://ai.google.dev/gemini-api/docs/generate-content/google-search
- 价格：https://ai.google.dev/gemini-api/docs/pricing/
- 条款：https://ai.google.dev/gemini-api/terms
- 2026-12-03 核查：目前界面选择的 Gemini 3.5 Flash-Lite / 3.8 Flash 支持 Google Search。3.x 搜索通常需要已开通计费项目，付费层共享每月 5,000 次搜索额度，超出 $14/1,000 次；以账户实际计费为准。一次提问可能产生多次查询。免费层不保证可用。未授权不发真实请求。
- 设计为独立、默认收起的单次核查：不自动切换模型，不传历史，不写 D1 / 本地草稿 / 知识库 / 笔记 / 收藏。不更改既有普通会话功能。Google 可能保留请求及输出 30 天。
- 只使用返回的 groundingMetadata（而非模型正文生成的链接）展示来源；缺少元数据时无法确认是否联网；有检索信号无来源时不得标注为已核实。链接只允许 HTTPS、无凭据，不由 Worker 抓取；Google 原始搜索建议通过受限 DOM 节点及 shadow root 展示，禁脚本、事件、任意外链与远程资源；无法安全展示则不展示核查回答。实际浏览器样式、真实搜索建议兼容性仍须测试。
- 对照词候选由本地匹配得出，不代表官方词典已在线查阅。优先权威来源是提示约束，尚未限定搜索域，也未导入官方全文/真实语料。
- 继续遵循 AGENTS.md 的项目内容规范，尊重资料原文；生成结果仍需复核。

## 实际验收记录
- 2026-12-03：a311e7f，Cloudflare build 1dfdeca3-8fec-4e11-b476-2e78fccdf98b success；Python 3/3、JS 57/57、Vite 编译与线上 HTTP smoke 通过。Worker f794800d-8021-4c70-8d24-6cefe2abbdcd 100% 流量。未发真实计费请求；真实 Google 搜索结果、搜索建议兼容性及回答准确性仍需登录验收。
