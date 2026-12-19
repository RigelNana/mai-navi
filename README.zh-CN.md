# MaiNavi · 舞萌选曲导航

**[English](./README.md)** · 简体中文

[![Deploy to GitHub Pages](https://github.com/RigelNana/mai-navi/actions/workflows/deploy.yml/badge.svg)](https://github.com/RigelNana/mai-navi/actions/workflows/deploy.yml)
[![Sync Song Catalog](https://github.com/RigelNana/mai-navi/actions/workflows/sync-catalog.yml/badge.svg)](https://github.com/RigelNana/mai-navi/actions/workflows/sync-catalog.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](./LICENSE)

> 帮你算清楚舞萌 DX 机台从「当前这首歌」切到「下一首想打的歌」**最少需要按几下键**。

🔗 **在线访问**：[https://rigelnana.github.io/mai-navi/](https://rigelnana.github.io/mai-navi/)

---

## 这是什么？

在舞萌 DX 机台上选歌时，曲目分布在「流派 / 曲名 / 等级 / 版本 / 全部」5 种分类和「曲名序 / 等级 / 日期 / BPM」4 种排序里。如果两首歌离得很远，一直往右翻往往要按几十下；但如果切一下排序、跨一下分类、或者顺手借一下难度/谱型，可能只需要 4～6 个键就能直接落到目标上。

**MaiNavi** 把整台机台的选曲规则建成了状态图，在浏览器本地直接算最短切歌按键方案：

- 不用翻表格、不用背曲序，选好「起点」和「目标」即出最优步骤
- 纯前端本地计算，不上传个人数据，首次加载后支持 PWA 离线使用

## 核心功能

- **实机规则最短路计算**：在 Web Worker 中运行 Dial 分桶最短路算法，综合计算左右翻曲、跨分类、调难度、切换 STD/DX 谱型与切菜单的真实按键开销，并严格遵循实机约束（例如仅紫谱的曲目无法直接提升到 Re:MASTER、无白谱时降低难度直落 EXPERT 等）。
- **国服与日服 / 国际服双曲库**：默认国服 CN1.60（1,307 首 / 5,611 张谱面），一键切换日服 / 国际服完整曲库（1,467 首 / 6,295 张谱面），全曲库展示等级与定数。
- **动态社区别名模糊搜索**：运行时从落雪（LXNS）与柚子厨（Yuzuchan）公开 API 动态拉取并本地缓存 1,280+ 首曲目的 9,000+ 条社区别名（零硬编码，支持随时手动刷新），同时支持简繁/日文汉字折叠、假名转罗马音、曲师名、国服 ID、`#编号`、等级与定数检索。
- **跟机操作引导**：每一步可展开查看途经曲目与位置并一键「停在这」，也可进入「开始引导」按组或逐键跟走，支持一键复制文本路线。
- **极简日夜模式与 PWA**：默认日间模式，一键切换夜间模式；手机端可安装到主屏幕离线使用。

## 快捷键

| 按键 | 功能 |
| --- | --- |
| `S` | 打开起点选曲弹窗 |
| `T` / `/` / `Ctrl + K` | 打开目标选曲弹窗 |
| `↑` / `↓` / `Enter` | 在选曲列表中上下选择并确认 |
| `←` / `→` / `Space` / `Enter` | 在「开始引导」中切换上一步 / 下一步 |
| `Esc` | 关闭当前弹窗 |

## 本地开发

环境要求：**Node.js >= 22.18**。

```bash
npm ci
npm run dev      # 启动本地开发服务器（http://localhost:5173）
npm run check    # 类型检查 + 曲库校验 + 12,000+ 组最短路与搜索测试
npm run build    # 生产构建（dist/）
npm run preview  # 本地预览生产构建
```

自动同步命令（CI 也会定时运行）：

```bash
npm run fetch:catalog  # 拉取最新落雪 & 水鱼曲库并重建 src/cn.json
npm run fetch:aliases  # 拉取最新落雪 & 柚子厨社区别名兜底快照
```

## 数据来源与协议

- 曲目数据与曲序参考整理自 [OTOGE DB](https://github.com/zvuc/otoge-db/tree/main/maimai)、[落雪咖啡屋 maimai API](https://maimai.lxns.net/) 与 [水鱼查分器公开数据](https://www.diving-fish.com/maimaidx/prober/)；社区曲目别名动态拉取自落雪与 [柚子厨公开 API](https://www.yuzuchan.moe/)。
- 第三方开源许可见 [`notices/`](./notices)。本项目基于 [MIT License](./LICENSE) 开源，与 SEGA / 华立科技无官方关联。
