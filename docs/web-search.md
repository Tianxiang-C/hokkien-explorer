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

## v0.8.2 DeepSeek 原生联网
- 用户指定默认使用 DeepSeek。独立联网选择器默认 deepseek-flash，Gemini 保留；普通会话不变。使用现有密钥，无需独立搜索 API。
- 官方说明：https://api-docs.deepseek.com/zh-cn/guides/web_tools/ ；https://api-docs.deepseek.com/zh-cn/quick_start/pricing/ 。2026-11-13 发布，11-18 12:00 UTC+8 起模型触发的服务端搜索和抓取不再单独计费，结果纳入 Token 计费。直接调用 Search & Fetch API 仍另计费，本项目不使用。
- Chat Completions：tools=[{type:deepseek_web_search}]，thinking disabled，模型自行决定搜索；仅采集完成的工具来源和实际 annotations 引用，拒绝不安全 URL 与无效偏移；不传历史、不持久化。暂不接入深度思考搜索，以减少延迟和费用。真实账户待验收。

- 验收记录：2026-12-03，f18ea4d，Cloudflare build f76349f8-ff72-4cb6-ba55-8f4ff0da8954 success；Python 3/3、JS 59/59、编译、HTTP smoke 通过；Worker 9c184a2d-ec0d-477a-92cc-e24c001bcf9b 100% 流量。未发真实付费请求，实际联网、引用来源及浏览器仍待用户验收。

## v0.8.3 统一聊天交互
- 同一输入框旁的联网开关控制唯一发送按钮和快捷键；默认关闭，用户开启后使用独立联网配置，不自动回退普通发送。设置移至模型设置。
- 普通会话持久化机制不变；临时联网问答最多 40 轮，以当前普通轮次位置为锚点，在同一聊天区按顺序展示。成功后清空输入，失败保留；切换会话或关闭页面提示临时内容将丢失。联网不携带普通或联网历史，不自动保存、导出或跨供应商传送。
- DeepSeek 使用安全 Markdown 渲染，基于原文 Unicode 码点引用偏移定位到内容块，保留格式及真实来源；Gemini 原文和搜索建议保持既有处理。2026-12-03 用户截图确认 v0.8.2 实际 DeepSeek 返回来源及引用。v0.8.3 真实浏览器待验收。

- v0.8.3 部署验收：2026-12-03，e07f750，Cloudflare build 179d3f6e-b49a-41c1-8911-9d68520cc1ad success；Python 3/3、JS 62/62、Vite 编译及 HTTP smoke 通过；Worker 8f83f62f-9f75-4229-a562-b89e1407ce02 100% 流量。未发计费请求，真实页面交互待复验。

## v0.8.4 DeepSeek 多轮历史
- 官方 Web Tools https://api-docs.deepseek.com/zh-cn/guides/web_tools/ 说明历史搜索结果和思考不进入后续上下文，缺少 server_tool_calls 仍可使用正文；开放平台条款 https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-service.html §4 允许合法使用输出，尊重第三方权益。
- 同一 DeepSeek 自由会话保存普通与联网轮次，发送近期正文（最多三轮、9000 字符），不回传原始工具块、签名或来源元数据。需要重新核实时模型须重新搜索，不将过去引用视为本轮证据。保留来源标题、链接与角标偏移供历史显示。Google 联网仍临时。历史不同供应商时确认新建，成功后切换；失败不清除原会话。未发真实计费请求。

- v0.8.4 验收：2026-12-03 23:06 UTC+8，f4030d7，Cloudflare build de150e00-c84d-43b7-9845-b6c84dbadaa5 success；Python 3/3、JS 66/66、编译及 HTTP smoke 通过，Worker 2f33f874-1ef0-47e7-aceb-aab23b14f0f4 100% 流量。未发真实计费请求；真实连续追问、历史恢复及跨设备体验待用户验收。
