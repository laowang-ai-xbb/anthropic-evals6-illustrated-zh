<div align="center">

# Anthropic 教你评测新模型

**基于 Anthropic 官方文章《How to evaluate new models: four best practices from six teams》（Sara Mote, 2026-12-17），把 Optiver、Rogo、Deloitte、Walleye Capital、Factory、Box 六家顶尖团队的新模型评测实战，拆成一条零基础也能跟走的中文图解学习路线。**

[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![format](https://img.shields.io/badge/format-Interactive%20HTML-orange)](https://laowang-ai-xbb.github.io/anthropic-evals6-illustrated-zh/)
[![lang](https://img.shields.io/badge/语言-简体中文-blue)](#)
[![level](https://img.shields.io/badge/难度-零基础-success)](#)
[![source](https://img.shields.io/badge/来源-Anthropic%20官方文章-lightgrey)](https://claude.com/resources/articles/how-teams-evaluate-new-models)

<img src="assets/cover-anthropic-evals-a.png" alt="Anthropic 教你评测新模型：六团队实战中文图解课封面" width="720">

[在线阅读](https://laowang-ai-xbb.github.io/anthropic-evals6-illustrated-zh/) ·
[下载单文件 HTML](https://github.com/laowang-ai-xbb/anthropic-evals6-illustrated-zh/releases) ·
[小红书 @老王AI瞎bb](https://www.xiaohongshu.com/user/profile/56fe2edf4775a72b03563fdc)

</div>

---

## 一句话说明

这是一份**零基础中文图文教程**：把 Anthropic 2026 年 12 月刚发布的六团队评测实战文章改写成 14 节循序渐进的图解课。它回答的是一个具体问题——**新模型发布了，怎么科学地判断它对你的工作到底好不好、值不值**。

## 你会学到什么

- **实践一 · 从真实工作出考卷**：Rogo 用 928 道金融研究题、15,656 条专家评分标准考模型；Walleye Capital 直接在真实代码和真实市场数据里考。
- **实践二 · 扫遍每个档位**：Optiver 用 88 题交易员考试测遍 low 到 extra-high，发现新模型 medium 档追平旧模型 extra-high 档还省 53% token；Deloitte 找「最低能扛住的档位」；Factory 因此换了默认档。
- **实践三 · 评分不止过/挂**：Box 重复运行测一致性；Deloitte 把漏报和误报一起数。
- **实践四 · 给考卷本身体检**：Optiver 的纳秒时间戳陷阱案例；Rogo 退役全员通过的旧题。

## 产品形态

- **单文件 HTML**：双击即读，无依赖、可离线；PC 横版 + 手机竖版双套图解。
- **交互学习**：14 道课内自测、4 个章节题库（共 82 题）、章节测试与全书测试、段位证书。
- **术语体系**：48 张术语白话卡 + 术语速查表，点词弹卡。
- **小红书小工具**：`Anthropic六团队评测-小红书小工具.zip`，含手势相册写入合规与顶部胶囊避让。

## 目录

| 组 | 课 |
| --- | --- |
| 起步 · 为什么要换尺子 | c0 评测新模型先懂这件事 / c1 公开跑分为什么失灵 |
| 实践一 · 从真实工作出题 | c2 Rogo：拿分析师的标准考 / c3 Walleye：在真战场考试 |
| 实践二 · 扫遍每个档位 | c4 Optiver：88 题考试 / c5 Optiver：智能体编码 / c6 Deloitte：最低能扛的档 / c7 Factory：新默认档 |
| 实践三 · 评分不止过/挂 | c8 Box：重复运行见真章 / c9 Deloitte：漏报误报一起数 |
| 实践四 · 检查评测本身 | c10 Optiver：纳秒级陷阱 / c11 Rogo：让考卷保持锋利 |
| 收尾 · 拿去就用 | c12 官方四条 checklist / c13 六团队方法拼图 |

## 生成工程

```bash
python anthropic-evals6-core/build.py     # 生成单文件 HTML
node anthropic-evals6-core/verify.cjs     # 99 项专项回归
python anthropic-evals6-core/pack.py      # 打包小红书小工具
```

## 授权说明

- 教程代码与中文图解版式：MIT License。
- 原文内容版权归 Anthropic 所有，本仓库为署名改写的学习资料，原文出处：[How to evaluate new models: four best practices from six teams](https://claude.com/resources/articles/how-teams-evaluate-new-models)。
