# 闽南语探索 · Hokkien Explorer

An open-source Hokkien learning platform for vocabulary exploration, pronunciation, contextual learning, and spaced repetition.

## v0.1.0 开发预览

- 18 条独立编写的台湾台语示例词；不代表真实词频排名。
- 简繁汉字、台罗拼音及释义搜索、分类、随机探索。
- 当前浏览器本地收藏及 JSON 导出。
- 结合词条生成学习提示，可复制到 ChatGPT；尚未直接调用任何 AI 服务。
- GitHub Actions 单元测试及构建检查；Cloudflare 静态部署配置，尚未绑定生产环境。

## 本地运行

Node.js 22:
```sh
npm install
npm test
npm run dev
npm run build
```

## 计划

账户登录及云端同步、多模型 AI、真实词典音频、词频与复习。应用账号与模型授权相互独立。ChatGPT 订阅授权（SIWC）仍需验证；远程托管应用须按官方流程提交意向申请。Plus 不包含普通 API 赠送额度；不使用非官方接口或共享订阅凭据。

- [技术架构](docs/architecture.md)
- [数据来源与授权](docs/data-sources.md)

代码与第三方词典、音频的授权分别管理。当前不接收用户 API Key，不要求登录，不进行远程同步。
