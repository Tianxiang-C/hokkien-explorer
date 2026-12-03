# 闽南语探索 · Hokkien Explorer

An open-source Hokkien learning platform for vocabulary exploration, pronunciation, contextual learning, and spaced repetition.

## v0.5 开发预览

- 18 条独立编写的台湾台语示例词，以及可生成的 iTaigi CC0 扩展词典（上游约19,000条记录）；不代表真实词频排名。
- 扩展词典支持检索、词条来源展示和 AI 学习提示；官方真人录音通过词典搜索链接查阅，扩展词条支持收藏（云端需配置）。
- 简繁汉字、台罗拼音及释义搜索、分类、随机探索。
- 当前浏览器本地收藏及 JSON 导出。
- 结合词条生成学习提示，可复制到 ChatGPT。已编写 DeepSeek、Gemini、OpenAI API 适配器，需登录、服务器配置和真实凭据验证后使用；SIWC 未启用。
- GitHub OAuth、D1 会话与收藏同步、版本冲突处理、账号删除 API。尚未配置实际云端资源；游客功能独立运行。
- GitHub Actions 单元测试及构建检查；Cloudflare 静态部署配置，尚未绑定生产环境。

- 例句：14条独立自编、待母语者审校的练习句，覆盖18个基础词；台罗、译文、场景、隐藏译文及 AI 例句生成任务。
- 学习路径、掌握状态、简易间隔复习及个人笔记/例句；学习记录在浏览器按账号保存，登录后可手动同步笔记、例句和复习进度，冲突须用户选择。扩展词复习需先载入词典。

- AI 多轮对话：最多携带最近三组完整问答（总长度受限）；切换供应商或词条清空对话，不自动跨供应商发送历史。
- 例句收藏与随机翻译练习，明确标注 AI 生成与个人例句；官方原始例句、真人音频仍通过词典链接查阅。

## 本地运行

Node.js 22:
```sh
npm install
python3 scripts/import_dictionary.py
npm test
npm run dev
npm run build
```

## 计划

账户登录及云端同步、多模型 AI、真实词典音频、词频与复习。应用账号与模型授权相互独立。ChatGPT 订阅授权（SIWC）仍需验证；远程托管应用须按官方流程提交意向申请。Plus 不包含普通 API 赠送额度；不使用非官方接口或共享订阅凭据。

- [技术架构](docs/architecture.md)
- [数据来源与授权](docs/data-sources.md)
- [Cloudflare 开发部署说明](docs/cloudflare-setup.md)

代码与第三方词典、音频的授权分别管理。游客模式不要求登录。云端 AI 启用后，API Key 可仅用于当前请求，也可在配置独立主密钥后选择 AES-GCM 加密存储；不要将任何真实凭据提交至仓库。当前没有生产部署。
