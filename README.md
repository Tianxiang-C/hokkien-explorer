# 闽南语探索 · Hokkien Explorer

面向台湾闽南语（Taiwanese Hokkien）的词典探索、AI 辅助学习和复习工作台。

**应用版本：v0.9.2** · [测试站点](https://hokkien-explorer-staging.cuitxpsy.workers.dev/)

## 当前功能
- 18 个独立基础示例词、19,775 条 iTaigi CC0 对照词，统一检索汉字、台罗和普通话释义；无真实词频或正式分级。
- 探索、学习、我的、AI 四个工作区；词条详情折叠，统一收藏词汇、例句和笔记。
- GitHub OAuth 登录、D1 云端收藏、学习记录按账号本地保存及自动同步、断网补传、冲突处理及 JSON 导出（v0.8.5 已部署）。
- 自编练习句、AI 生成例句、笔记、简易间隔复习；官方词典原文面板支持按需播放官网主音读和已匹配例句。
- 自由提问及词条学习，DeepSeek、Gemini、OpenAI API 适配，用户自有密钥可加密保存。AI 回答安全 Markdown 排版；结构化例句以可收藏卡片展示，原始 JSON 默认折叠；外部 ChatGPT 提示词功能默认折叠。
- AI 整句翻译可显示台湾闽南语和带调台罗。有合适本机语音时可播放整句。AI 多会话列表、重命名、删除、完成问答自动云端保存、本地待同步草稿、冲突另存副本及导出。
- 项目自编与 AI 生成内容遵守一个中国原则，正式来源名称与原始引文保留。
- 自由提问本地关键词候选；输入框旁联网开关与统一发送，联网问答在同一聊天区按顺序展示（默认供应商 DeepSeek Flash，可选 Gemini；可能计费；DeepSeek 联网与同供应商普通问答共用历史并自动同步，Gemini 联网仍临时）。来源和建议由供应商实际返回。
- PWA 公开资源离线缓存；不缓存私人 API 响应。

测试环境已部署并验证登录、云端记录写入及 Gemini 实际回答。v0.7.4 Python 3/3、JavaScript 49/49、编译与 HTTP smoke 已通过且已部署，浏览器排版、其他模型真实调用等仍待验证。v0.8.0 接入多会话前端与跨设备历史恢复，Python 3/3、JS 53/53、编译及 HTTP smoke 已通过并部署；真实登录后的会话交互和跨设备恢复待验证；v0.8.5 已部署学习资料自动同步，真实账号待验收。v0.8.1 已部署，Python 3/3、JS 57/57、编译及 HTTP smoke 通过；真实联网核查和 Google 搜索建议展示待验收。v0.8.2 已部署，Python 3/3、JS 59/59、编译及 HTTP smoke 通过；用户截图已确认 DeepSeek 原生联网返回来源及引用。v0.8.3 已部署，Python 3/3、JS 62/62、编译及 HTTP smoke 通过；新版聊天交互待真实浏览器验收。v0.8.4 已部署，Python 3/3、JS 66/66、编译及 HTTP smoke 通过；DeepSeek 真实连续追问与跨设备恢复待验收。v0.8.5 第二次构建成功，Python 3/3、JS 73/73、编译与 HTTP smoke 通过；真实登录、断网补传及跨设备冲突验收待补。完整状态请查看 PROJECT_STATE.md。

## 本地运行
Node.js 22、Python 3：
```sh
npm install
python3 -m unittest discover -s test -p 'test_*.py'
python3 scripts/import_dictionary.py
npm test
npm run dev
npm run build
```

## 开发与交接
每次新开发对话先阅读：
- [AGENTS.md](AGENTS.md)：长期开发规范与安全约束
- [PROJECT_STATE.md](PROJECT_STATE.md)：实际状态、验证边界和下一步
- [CHANGELOG.md](CHANGELOG.md)：变更记录
- [技术架构](docs/architecture.md)
- [数据来源与授权](docs/data-sources.md)
- [Cloudflare 部署说明](docs/cloudflare-setup.md)

主分支推送触发 Cloudflare Workers Builds；仅测试白名单用户可登录与使用站内 AI。不要将真实凭据提交至仓库。ChatGPT 订阅官方直连尚未实现，普通 API 独立计费。v0.8.6 已部署，Python 3/3、JS 74/74、Vite 编译、PWA 及线上 HTTP smoke 通过，真实问题与浏览器验收待补。增强本地自由提问连续短语匹配和候选来源说明；不引入未授权词典全文，不改写词条，不调用付费模型。v0.8.7 词汇探索与 AI 本地候选支持简繁字形匹配，保留原始字段及原字形优先，不做地域词汇替换。两次构建均通过 Python 3/3、JS 77/77、Vite/PWA、HTTP smoke；精简构建前端 gzip 122.35 KB，真实词典「学校」「學校」均匹配 3 条并有共同 ID；上游授权文件已部署。真实浏览器性能、真实登录及 AI 回答仍待验收。v0.9.0 增加独立《台灣白話基礎語句》（1956，CC BY-SA 4.0）历史参考，按需载入、保留原文及页码，不自动收藏或发送给 AI；现代官方词典仍外链。已部署：实际导入 5,429 条，含白话字例句的记录 1,745 条；Python 5/5、JS 79/79、Vite/PWA 和线上 HTTP smoke 通过，真实浏览器交互待验收。


v0.9.1 使用 2026-12-04 从官方网站获取的 ODS 固定快照（严格 SHA256 校验），按原始 ID 关联词目、义项、例句三张表，独立只读检索与展示，原文不翻译、不改作，不自动传 AI 或写入学习记录；音档仍通过官方外链。已部署并通过 Python 8/8、JS 81/81、Vite/PWA、线上 HTTP smoke。原始三表含 29,592 词目记录、23,298 义项、17,907 例句记录；真实「知影」查询命中 3 个候选。独立数据资产约 12.65 MB（未压缩，按需加载）。真实浏览器交互、其他辅助表及站内播放待后续。


v0.9.1 图标修复：沿用深绿色书本标识，补齐浏览器 SVG/PNG/ICO favicon、Apple touch icon 及 PWA 离线缓存；版本号不变（图标补丁），已于 2026-12-04 12:24 UTC+8 部署，Python 8/8、JS 81/81、图标及线上 HTTP smoke 通过；实际浏览器缓存刷新待用户确认。

图标外观更新：按用户要求移除书本，改用深绿底米白对话气泡与三段声波，统一 SVG、PNG、ICO、PWA 图标；新文件名促进浏览器更新，旧路径保留同款图标。2026-12-04 12:29 UTC+8 已部署，Python 8/8、JS 81/81、Vite/PWA、图标及完整 HTTP smoke 通过，真实浏览器缓存刷新待确认。

用户确认采用「闽」字、对话气泡与声波图标。由确认的生成图提取矢量轮廓、保留原构图并统一纯色及透明圆角，所有尺寸基于同一 SVG 生成，新 min 路径促使缓存刷新；不变更应用 ID。2026-12-04 12:43 UTC+8 已部署，Python 8/8、JS 81/81、Vite/PWA、图标及完整 HTTP smoke 通过；实际浏览器缓存刷新待确认。
