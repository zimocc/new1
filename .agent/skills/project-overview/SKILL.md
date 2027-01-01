# 📖 背单词 H5 应用 — 项目 Skills 总纲

> **最后更新**: 2027-01-01
> **维护者**: 瑾恒/瑾言's Dad

本文档是项目 AI 辅助开发的"知识库入口"。后续所有对话均可引用此文档及同目录下的子文件，快速获取项目全貌。

---

## 一、项目概述

- **项目名称**: 背单词 (new1)
- **定位**: 面向儿童（小学 & 新概念英语）的移动端优先 H5 单词学习工具
- **线上部署**: Cloudflare Pages（含 Functions Serverless API 代理）
- **核心功能**包括多教材进度、听写、英美发音、自动显示答案和四款学习背景。
- `master` 的学习页、弹窗和设置页统一采用「彩色贴纸」。本地分支 `neo-brutalism` 保留旧版新丑风，`light-blue-green` 保留「轻盈蓝绿」学习页与「彩色贴纸」设置页的组合版。

---

## 二、子文档索引

| 文件 | 内容 |
|------|------|
| [ARCHITECTURE](../architecture/SKILL.md) | 技术架构、目录结构、依赖关系 |
| [DESIGN_STYLE](../design-style/SKILL.md) | 四宫格、单词卡、弹窗、设置页和背景的设计规范 |
| [FEATURES](../features/SKILL.md) | 功能清单、交互逻辑、业务规则 |
| [DATA_PIPELINE](../data-pipeline/SKILL.md) | 词汇数据格式、转换脚本、新教材接入流程 |
| [TTS_ENGINE](../tts-engine/SKILL.md) | TTS 发音引擎架构、降级链路、Cloudflare 部署 |
| [DEVELOPMENT](../development/SKILL.md) | 本地开发、构建部署、Git 规范 |
