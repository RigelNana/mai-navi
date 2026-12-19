# MaiNavi · 舞萌选曲导航

[![Deploy to GitHub Pages](https://github.com/RigelNana/mai-navi/actions/workflows/deploy.yml/badge.svg)](https://github.com/RigelNana/mai-navi/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](./LICENSE)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

> 帮你算清楚舞萌 DX 机台从「当前这首歌」切到「下一首想打的歌」**最少需要按几下键**。

🔗 **在线访问**：[https://rigelnana.github.io/mai-navi/](https://rigelnana.github.io/mai-navi/)

---

## 这是什么？

在舞萌 DX 机台上选歌时，曲目分布在「流派 / 曲名 / 等级 / 版本 / 全部」5 种分类和「曲名序 / 等级 / 日期 / BPM」4 种排序里。如果两首歌离得很远，一直往右翻往往要按几十下；但如果切一下排序、跨一下分类、或者顺手借一下难度/谱型，可能只需要 4～6 个键就能直接落到目标上。

**MaiNavi** 把整台机台的选曲规则建成了状态图，在浏览器本地直接算最短切歌按键方案：

- 不用翻表格、不用背曲序，直接选好「起点」和「目标」就出最优步骤
- 纯前端本地计算，不上传任何数据，首次加载后支持 PWA 离线使用

## 核心功能

- **实机规则最短路计算**
  在 Web Worker 中运行 Dial 分桶最短路算法，综合计算左右翻曲、跨分类、调难度、切换 STD/DX 谱型、打开菜单改分类/排序的真实按键开销，并严格遵循实机约束（例如仅紫谱的曲目无法直接提升到 Re:MASTER、无白谱时降低难度直落 EXPERT 等）。
- **国服与日服 / 国际服双曲库**
  - 默认 **国服 CN1.60**（1,307 首 / 5,611 张谱面），支持一键切换到 **日服 / 国际服** 完整曲库（1,467 首 / 6,295 张谱面）。
  - 全曲库展示难度等级与定数，支持版本排序方向切换（旧→新 / 新→旧）、隐藏需解锁谱面等细项设置。
- **好用的多字段模糊搜索**
  运行时直接从落雪（LXNS）与柚子厨（Yuzuchan）公开别名 API 动态拉取并本地缓存 1,280+ 首曲目的 9,000+ 条社区常用别名（零硬编码，可在设置中随时刷新），同时支持曲名、简繁/日文汉字兼容、假名自动转罗马音、曲师名、国服曲目 ID、`#本地编号`、等级与定数检索，多关键词空格组合自动高亮匹配片段。
- **跟机操作引导**
  - 每一步路线均可展开查看途经曲目、分组序号，并可点击「停在这」随时把中途位置设为新起点。
  - 点击「开始引导」进入大字号分步视图，支持「按组步骤」和「逐键引导」两种节奏，也支持一键复制文本路线。
- **清爽的日夜主题与 PWA**
  默认日间模式，一键切换深色模式；手机端可直接「添加到主屏幕」，进机厅没信号也能用。

## 快捷键

| 按键 | 功能 |
| --- | --- |
| `S` | 打开起点选曲弹窗 |
| `T` / `/` / `Ctrl + K` | 打开目标选曲弹窗 |
| `↑` / `↓` / `Enter` | 在选曲列表中上下选择并确认 |
| `←` / `→` / `Space` / `Enter` | 在「开始引导」中切换上一步 / 下一步 |
| `Esc` | 关闭当前弹窗 |

## 本地开发

环境要求：**Node.js >= 22.18**（项目测试与构建脚本直接运行原生 `.ts` 文件）。

```bash
# 安装依赖
npm ci

# 启动本地开发服务器（默认 http://localhost:5173）
npm run dev
```

常用命令：

```bash
# 完整检查：TypeScript 类型检查 + 曲库校验 + 索引一致检查 + 12,000+ 组最短路与搜索测试
npm run check

# 生产构建（输出到 dist/）
npm run build

# 本地预览生产构建产物
npm run preview
```

### 更新曲库数据（可选）

如果后续需要同步新版本国服数据，可替换 `data/lx.json`（落雪曲库）与 `data/df.json`（水鱼曲库）后执行：

```bash
npm run data
npm run check
```

> 社区别名无需手动维护：前端访问时会自动从公开 API 拉取并缓存，GitHub Actions 部署时也会通过 `npm run fetch:aliases` 自动生成最新离线兜底快照。

## 目录结构

```text
.
├── .github/workflows/deploy.yml  # GitHub Actions CI 检查与 GitHub Pages 自动部署
├── public/                       # PWA manifest、图标与 Service Worker
├── data/                         # 原始曲库快照、国服数据源与实测曲序参考
├── scripts/                      # 曲库生成、一致性核对与 CSV 导出脚本
├── tests/                        # 图最短路、国服配置与搜索引擎单元测试
└── src/
    ├── graph.ts                  # Dial 分桶最短路引擎
    ├── engine.worker.ts          # 后台计算 Web Worker
    ├── model.ts / order.ts       # 机台状态模型与排序规则
    ├── profiles.ts               # 国服 / 国际服曲库配置与状态迁移
    ├── lib/                      # 模糊搜索引擎、曲库上下文与主题控制
    └── components/               # 选曲面板、路线视图、搜索弹窗、引导弹窗与基础 UI
```

## 技术栈

- **框架与构建**：Vite 8 · React 19 · TypeScript 7
- **样式与动效**：Tailwind CSS 4 · Radix UI · Motion · Lucide Icons
- **数据与渲染**：TanStack Query · TanStack Virtual · Web Worker

## 数据来源与声明

- 曲目基础信息、曲序与参考数据综合整理自 [OTOGE DB](https://github.com/zvuc/otoge-db/tree/main/maimai)、[落雪咖啡屋 maimai API](https://maimai.lxns.net/) 与 [水鱼查分器公开数据](https://www.diving-fish.com/maimaidx/prober/)；社区曲目别名实时获取自 [落雪咖啡屋别名 API](https://maimai.lxns.net/api/v0/maimai/alias/list) 与 [柚子厨别名 API](https://www.yuzuchan.moe/api/maimaidx/maimaidxalias)。
- 曲绘默认从公开 CDN 按需加载，可在右上角「导航设置」中关闭在线曲绘；应用不会读取或上传个人成绩与解锁进度。
- 第三方开源依赖的许可声明见 [`notices/`](./notices) 目录。
- 本项目为玩家社区工具，与 SEGA / 华立科技无官方关联。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
