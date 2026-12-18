# 《How to evaluate new models: four best practices from six teams》中文内容拆解（c0–c13）

> 用途：基于英文原文唯一权威来源 `evals6-source.md` 结构化提炼，供后续制作"零基础中文图解教程"使用。忠实原文，保留术语英文名、模型名与数字；引言保留说话人姓名与头衔；比喻仅为本 digest 提出的建议，均已标注"建议"。

---

## c0｜开篇导览：这篇文章是什么、六团队是谁

**官方依据**：原文文件头部元信息（标题、作者、日期、Organizations cited）+「引言」两段（含四条最佳实践总起句）。

**本课要点**：
- 文章标题《How to evaluate new models: four best practices from six teams》（如何评测新模型：来自六个团队的四条最佳实践），作者 Sara Mote，发布于 2026 年 12 月 17 日，官方标注阅读时长 12 分钟。
- 六个团队分属三类行业：Optiver（交易公司 trading firm）、Walleye Capital（对冲基金 hedge fund）、Deloitte（咨询公司 consultancy），以及三家软件公司 Rogo、Factory、Box。
- 核心主张一句话：光看公开跑分不够了——六家公司的共同做法是"用真实工作搭评测、新模型落地时扫遍每个 effort 档位、在准确率之外同时给速度/成本/一致性打分、并持续检查评测本身"。
- 引言说明：Anthropic 另有《evals for AI agents》指南，讲 grader（评分器）、trial（试验）、pass rate（通过率）等机制；本文讲的是评测"在实践中长什么样"。
- 四条最佳实践即正文四章：①从真实工作搭评测；②新模型落地时重测每个 effort 档位；③打分不止"通过/不通过"；④检查评测本身而不只是模型。

**原文真实案例与数字**：
- 六团队名单（Organizations cited）：Optiver (trading firm), Walleye Capital (hedge fund), Deloitte (consultancy), Rogo / Factory / Box (three software companies)。
- 四条最佳实践原文表述：build evals from real work / run every effort setting / score speed, cost, and consistency next to accuracy / keep checking the eval itself。

**大白话比喻（建议）**：把新模型当成"来应聘的实习生"——公开跑分像简历上的高分；本文教的是六家公司各自设计的"真实上岗试用方案"。

**自测题素材**：
1. 文章引用了哪六家组织？各属什么行业？（答案：Optiver 交易公司、Walleye Capital 对冲基金、Deloitte 咨询公司，以及三家软件公司 Rogo、Factory、Box）
2. 文章总结的四条最佳实践是什么？（答案：①评测建自真实工作；②新模型落地时重测每个 effort 档位；③打分不止任务通过率，还包括速度、成本、一致性；④持续检查评测本身）

**术语（中英对照）**：eval 评测；benchmark 公开基准/跑分；effort setting 推理档位；grader 评分器；trial 试验；pass rate 通过率。

---

## c1｜为什么公开跑分不够了

**官方依据**：引言第一段（"Public benchmarks are a useful starting place..."至"...not performance"）。

**本课要点**：
- 公开跑分（public benchmarks）是了解模型能力的有用起点；但在今天的能力水平上，仅凭跑分差距（benchmark margins）讲不完整个故事。
- 先进模型开始在许多跑分上饱和（saturate benchmarks）——分数挤到天花板附近，差距失去区分度。
- 有时跑分间的小差距来自"基础设施噪声"（infrastructure noise），而非模型真实性能差异。
- 所以要看模型在"你的真实工作"里的表现，这正是后文六团队做法的出发点。

**原文真实案例与数字**：
- SWE-bench Pro 的一个子集：Claude Opus 5.5 解出 89.9% 的任务；Claude Fable 5.2 解出 93%。
- 原文明确：这些小差距"有时"（sometimes）由基础设施噪声造成，不是性能。

**大白话比喻（建议）**：两个学生考试平均分都接近满分，卷面差 3 分未必说明谁更会干活——得看真项目表现；"基础设施噪声"就像考场空调忽冷忽热，影响发挥但不代表水平。

**自测题素材**：
1. 在 SWE-bench Pro 的一个子集上，Opus 5.5 与 Claude Fable 5.2 各解出多少比例的任务？（答案：Opus 5.5 解出 89.9%，Claude Fable 5.2 解出 93%）
2. 原文说跑分间的小差距有时由什么造成？（答案：基础设施噪声 infrastructure noise，而不是性能）

**术语**：saturate benchmarks 跑分饱和；benchmark margins 跑分差距；infrastructure noise 基础设施噪声；SWE-bench Pro 软件工程基准（专有基准名）。

---

## c2｜实践一总览 + Rogo：把模型按分析师同一条标准要求

**官方依据**：第 1 章开头段（"To understand how a model will perform on your work..."）+「Rogo: hold the model to the same bar as analysts」小节。

**本课要点**：
- 实践一：用真实世界的任务搭评测，并按"自己人要达到的标准"来评分。Rogo 与 Walleye Capital 都是和真正做这项工作的领域专家（domain experts）一起制作任务、参考答案（reference answers）和评分量规（rubrics）。
- 公开金融跑分通常只测某个子技能或最终数字，而且把原文材料直接递到模型手里。
- Rogo 认为"金融对人要求更高"：在核心分析开始之前判断力就已登场——判断该用哪些来源（filing 文件、transcript 电话会纪要还是市场数据），并调和每家公司、每笔交易的特有细节。
- Rogo 评测中模型"开放书带工具"（open-book with tools）工作，就像金融从业者一样。
- 评分设计：不只看最终答案对不对，而是逐步打分——考察底层研究质量、金融概念的应用、分析的严谨性（rigor），这样对模型真实表现看得更清楚。
- 名言：错答案但推导干净，一分钟就能修正；答案对但没有推导，不能信也不能用（Alex Wang）。

**原文真实案例与数字**（BigFinance Bench）：
- 928 个开放式研究任务（open-ended research tasks），由金融从业者（finance professionals）撰写。
- 任务覆盖：估值（valuation）、可比公司（comparables）、并购（M&A）、盈利质量（earnings quality）、筛选（screening）。
- 全基准共 15,656 条独立评分标准（grading criteria）；由 52 名金融专业人士撰写；12 名资深评审（senior reviewers）独立复核（independently audited）。
- 每个任务平均 17 条加权标准（weighted criteria）。
- Rogo 是为投行、私募股权公司及其他金融机构服务的 AI 平台。

**原文引言（保留姓名与头衔）**：
- Alex Wang（Applied AI at Rogo）："Finance holds its people to a higher bar... Judgment in finance is exercised even before the core analysis begins, from determining the appropriate sources, whether filings, transcripts or market data, to reconciling the nuances specific to each company or transaction."（金融对人要求更高……在核心分析开始之前，判断力就已登场：从确定该用哪些来源——文件、电话会纪要还是市场数据——到调和每家公司或每笔交易特有的细节。）
- Wang："A wrong answer with a clean derivation gets fixed in a minute, while a right answer with no derivation cannot be trusted and so cannot be used."（错答案但推导干净，一分钟就能修正；答案对但没有推导，不能信也不能用。）

**大白话比喻（建议）**：逐步打分像"批改过程分"的数学老师——只写答案不给过程最多得 1 分，过程对答案错还能得 9 分；"开放书带工具"像开卷考试还允许查资料、用计算器，考的是真实工作方式。

**自测题素材**：
1. BigFinance Bench 有多少个任务、多少条评分标准？由谁撰写、谁复核？（答案：928 个开放式研究任务；15,656 条评分标准；52 名金融专业人士撰写、12 名资深评审独立复核）
2. 按 Alex Wang 的说法，为什么"答案对但没有推导"不能用？（答案：没有推导就不能信任，因此不能使用；而错答案但推导干净只需一分钟就能修正）

**术语**：open-book with tools 开放书带工具；rubric 评分量规；grading criteria 评分标准；weighted criteria 加权标准；reference answer 参考答案；domain expert 领域专家；valuation 估值；comparables 可比公司；M&A 并购；earnings quality 盈利质量；screening 筛选。

---

## c3｜Walleye Capital：在真实工作发生的地方测试

**官方依据**：「Walleye Capital: test where the work happens」小节。

**本课要点**：
- 对冲基金 Walleye Capital 把评测建在自家研究员真实在做的同类任务上，并放在他们真实使用的环境里运行。
- 智能体在 Walleye 代码的真实 checkout（检出副本）里工作，并可访问真实市场数据。
- 任务范围：从常规数据分析到 alpha 建模（alpha modeling）与组合优化（portfolio optimization）。
- 评测帮团队定位工作流中哪里能靠模型、哪里仍需要人更紧密介入。
- 评测还帮 Walleye 决定模型外围的指令（instructions）、工具（tools）和 harness（运行框架/骨架）该如何改进。

**原文真实案例与数字**：
- 发言人：Frank Corrao，头衔 Head of Central Equity Quant Research Engineering at Walleye Capital。
- 引言："Public benchmarks can't tell us much here, because they don't run against our data, our code, or our conventions."（公开跑分在这里说明不了什么，因为它们不会对着我们的数据、我们的代码和我们的约定来跑。）

**大白话比喻（建议）**：公开跑分像在驾校考场考科目二；Walleye 的做法是让"学员"直接开自家车队、走自家通勤路线，才知道哪段路能放手、哪段路必须有人坐副驾盯着。

**自测题素材**：
1. Walleye 的评测里，智能体在什么环境和数据上运行？（答案：在 Walleye 代码的真实 checkout 中工作，可访问真实市场数据）
2. 按 Frank Corrao 的说法，公开跑分为什么帮不上忙？（答案：因为它们不对着 Walleye 自己的数据、代码和约定来跑）

**术语**：checkout 代码检出；alpha modeling alpha 建模；portfolio optimization 组合优化；harness （评测）运行框架/骨架；conventions 约定/惯例。

---

## c4｜实践二总览 + Optiver 实习生考试：同样的准确率，一半的推理预算

**官方依据**：第 2 章开头段（"When a new model lands..."）+「Optiver: same accuracy, half the reasoning budget」小节前半。

**本课要点**：
- 实践二：新模型落地时，要重新测试每个 effort 档位。effort 设置决定模型在回答之前推理（reasons）、检查（checks）、探索（explores）的程度。
- effort 越高通常消耗越多 token；为你的工作找到合适的默认档位，就是在平衡质量与成本。
- Optiver、Deloitte、Factory 三家都发现：新模型在较低档位追平甚至超过旧模型在较高档位的表现。
- Optiver 用"给交易实习生的考试"测新模型：88 题，覆盖市场机制（market mechanics）、衍生品定价（derivatives pricing）、风险与对冲（risk and hedging）；每个模型在每个档位（从 low 到 extra-high）完整考 5 次，不用工具。
- 结论：Opus 5.5 在 medium 档得 75.7%，追平 Opus 5 在 extra-high 档的 75.0%，且输出 token 少 53%——用更低档位、约一半推理预算达到旧模型最高档成绩。

**原文真实案例与数字**（成绩表；Optiver 内部测试，2026 年 9 月）：

| Effort | Claude Opus 5.5 | Claude Opus 5 |
| --- | --- | --- |
| Low | 74.3% | 68.4% |
| Medium | 75.7% | 72.0% |
| High | 75.9% | 73.4% |
| Extra-high | 76.8% | 75.0% |

**大白话比喻（建议）**：effort 档位像学生的"检查遍数"：只做一遍（low）还是做完反复验算、多方探索（extra-high）；新模型像更聪明的学生——只检查一遍就考出老学生反复验算才有的分数，还更省时间（token）。

**自测题素材**：
1. Optiver 的考试有多少题、覆盖什么内容、每个模型每个档位跑几次、是否用工具？（答案：88 题；市场机制、衍生品定价、风险与对冲；每个档位跑 5 次；不用工具）
2. Opus 5.5 在哪个档位追平了 Opus 5 的哪个档位？分数与 token 差异各是多少？（答案：medium 档 75.7% 追平 extra-high 档的 75.0%；输出 token 少 53%）

**术语**：effort setting 推理档位；output tokens 输出 token；default setting 默认档位；market mechanics 市场机制；derivatives pricing 衍生品定价；risk and hedging 风险与对冲。

---

## c5｜Optiver 智能体编码套件：智能体场景波动更大

**官方依据**：「Optiver: same accuracy, half the reasoning budget」小节后半段（"On Optiver's agentic coding suite..."）。

**本课要点**：
- Optiver 还有一套智能体编码套件（agentic coding suite）；原文指出这类评测"每次运行之间的结果波动更大"（results vary more from run to run）。
- 在这套件上两个模型都跑 high 档：Opus 5.5 以少 31% 的智能体轮次（agent turns）和少 21% 的输出 token，追平 Opus 5 的评定质量（judged quality）。
- 说明"少花多办"的效率优势不只出现在考试型任务，也出现在多步骤智能体任务。

**原文真实案例与数字**：
- 31% fewer agent turns；21% fewer output tokens；两模型均为 high effort；结果为"评定质量追平"。

**大白话比喻（建议）**：考试是"一次性答卷"，智能体任务是"连续跑腿办十件事"——每条路线上都有随机性，成绩单天生抖动更大，要多跑几次才看得清。

**自测题素材**：
1. 在 Optiver 的智能体编码套件上，两个模型用什么档位？Opus 5.5 省了多少轮次和 token？（答案：两模型均为 high 档；Opus 5.5 少 31% 智能体轮次、少 21% 输出 token，评定质量追平 Opus 5）
2. 为什么智能体场景的成绩波动更大？（答案：原文说这类评测 results vary more from run to run——每次运行之间的结果差异更大）

**术语**：agentic coding suite 智能体编码套件；agent turns 智能体轮次；judged quality 评定质量。

---

## c6｜Deloitte：找出能扛住的最低档位

**官方依据**：「Deloitte: find the lowest setting that holds up」小节。

**本课要点**：
- Deloitte 在其咨询师日常做的两类工作上测 Opus 5.5：一是代码查 bug（reviewing code for bugs）；二是分析业务问题并给出建议（business analysis）。
- 方法：对每类任务先设质量标准（quality standard），再找"能稳定达标（consistently meets it）的最低 effort 档位"。
- 看平均分，也看错在哪："漏一个 bug 或算错一笔都可能有影响"（Carl Bennett）。
- 代码审查结果：Opus 5.5 在最低档抓到 72% 已知 bug，Opus 5 在 high 档为 56%。
- 业务分析三问：①算得对吗？②证据显示什么、模型假设了什么，分得清楚吗？③分析撑得起建议吗？
- Opus 5.5 在所测的许多任务上以 low 档就达到该标准；每来一种新类型的工作，Deloitte 都会重跑评测。
- 还要算人工复查与修正的时间账："答案便宜了，但要重跑或花更多时间修，这活儿仍然可能更贵。"（Carl Bennett）

**原文真实案例与数字**：
- 72%（Opus 5.5 最低档抓到已知 bug 的比例）vs 56%（Opus 5 high 档）。
- 发言人：Carl Bennett，头衔 CIO of Deloitte Consulting LLP。

**原文引言**：
- Bennett："We look at the average, but we also look at what the model got wrong. One missed bug or one bad calculation can matter."（我们看平均，但也看模型错在哪。漏掉一个 bug 或算错一笔，都可能有影响。）
- Bennett："If we pay less for an answer but have to run it again or spend more time fixing it, the job can still cost us more."（如果我们为答案付的钱少了，但必须重跑一遍或花更多时间修，这活儿仍然可能让我们花更多钱。）

**大白话比喻（建议）**：像给新员工定"最低上岗档位"：不是越省越好，而是先画一条质量及格线，再找稳定过线的最省档；省下的人工钱要跟"返工成本"一起算总账。

**自测题素材**：
1. Deloitte 测试的两类工作是什么？代码审查的对比数字是多少？（答案：代码查 bug 与业务分析建议；Opus 5.5 最低档抓到 72% 已知 bug，Opus 5 high 档为 56%）
2. Deloitte 给业务分析定的三个问题是什么？（答案：算得对吗；证据与模型假设分清了吗；分析撑得起建议吗）

**术语**：quality standard 质量标准；consistently 稳定/持续达标；code review 代码审查；known bugs 已知 bug；missed bug 漏掉的 bug。

---

## c7｜Factory：奖励是一个新默认值

**官方依据**：「Factory: the payoff is a new default」小节。

**本课要点**：
- Factory 为企业构建 AI 编码智能体（AI coding agents）；effort 设置直接影响客户付多少钱、等多久。
- Factory 的原则："我们默认使用成本与结果最平衡的那个推理档位。"（Zimu Li）
- 历史上这个默认档位一直是 high；Factory 在内部评测中发现 Opus 5.5 的 medium 档追平 Opus 5 的 high 档，且输出 token 少 20–25%。
- 结果：Opus 5.5 成为 Factory 第一个会默认用 medium 档的 Anthropic 模型。

**原文真实案例与数字**：
- 输出 token 少 20–25%（原文：20 to 25% fewer output tokens）；medium 追平 high；"first Anthropic model Factory would default to at medium effort"。

**原文引言**：Zimu Li（Member of Technical Staff at Factory）："We default to the reasoning level that best balances cost and results."

**大白话比喻（建议）**：默认档位像餐厅的"默认辣度"：以前只有"重辣"才够味，现在新厨子"微辣"就有同样口碑——菜单默认就该改微辣，顾客省钱又少等。

**自测题素材**：
1. Factory 为什么关心 effort 设置？（答案：它影响客户付多少钱和等多久；Factory 默认用成本与结果最平衡的档位）
2. Opus 5.5 在 Factory 内部评测的表现与意义是什么？（答案：medium 追平 Opus 5 的 high，输出 token 少 20–25%；成为 Factory 第一个默认用 medium 档的 Anthropic 模型）

**术语**：AI coding agent AI 编码智能体；default 默认值/默认档位；internal evals 内部评测。

---

## c8｜实践三总览 + Box：不止及格率

**官方依据**：第 3 章开头段（"Choosing the right effort level..."）+「Box: repeated runs reveal consistency」小节。

**本课要点**：
- 实践三：打分要超越简单的"通过/不通过"（pass or fail）。Box 和 Deloitte 同时测量：模型花了多久、工作花了多少钱、结果的可重复性、过程中哪里出了错。
- Box（智能内容管理平台，Intelligent Content Management）的模型评测：用专家编写的测例（expert-built test cases）给 AI 智能体产出的交付物（deliverables）打分，不使用真实客户内容。
- 专家为每个任务写一份含加权标准的 rubric，其中包括"陷阱项"（traps）——专门罚那些自信地说出文档里没有的内容的模型。
- 同一次运行还记录：token、成本、完成时间、调用了哪些工具。
- 重复运行测一致性（consistency），因为客户会对每一份合同、每张发票跑同样的任务。
- Box 评测中：Opus 5.5 用 Opus 5 三分之一的 token 达到同等质量。

**原文真实案例与数字**：
- "a third of the tokens"（三分之一的 token）；其余记录维度如上，无其他数字。

**原文引言（Yashodha Bhavnani，VP of AI Products at Box）**：
- "One run tells you what a model can do, repeated runs tell you what it will do."（一次运行告诉你模型能做什么，重复运行告诉你它一定会做什么。）
- "Inconsistency doesn't just cost you the bad deliverable; it costs you the ability to trust the good ones."（不一致不只让你损失那份差的交付物，还让你失去对好交付物的信任。）

**大白话比喻（建议）**：一次性 90 分可能是运气；让同一个"外卖员"连送 20 单都准时，你才敢天天点他。陷阱项像试卷里的"送分陷阱题"——专抓不懂装懂、把书上没有的说得头头是道的人。

**自测题素材**：
1. Box 的 rubric 中的"陷阱项"惩罚什么行为？（答案：惩罚模型自信地陈述文档不支持的内容）
2. Box 为什么测重复运行的一致性？同一次运行还记录哪些指标？（答案：因为客户会对每份合同/发票跑同样的任务；同次运行还记录 token、成本、完成时间、调用了哪些工具）

**术语**：deliverable 交付物；trap 陷阱项；consistency 一致性；repeated runs 重复运行；test case 测例；Intelligent Content Management 智能内容管理。

---

## c9｜Deloitte 双指标：漏报与误报一起数

**官方依据**：「Deloitte: count misses and false alarms together」小节。

**本课要点**：
- Deloitte 评测代码审查时，构造含已知缺陷（known defects）的用例，从而看清：模型抓到了哪些 bug、漏了哪些（misses）、以及多常把不存在的问题报出来（false alarms）。
- 只数"抓到的 bug"会奖励"什么都报"的模型；只数"误报"会让"少说话"的模型显得不错、却漏掉重要缺陷（Carl Bennett）。
- 双指标结论：Opus 5.5 抓到更多已知 bug，同时给复查者的噪声（noise）更少。

**原文真实案例与数字**：
- 本小节无新数字；引用 Bennett 的双向解释与"更多 bug、更少噪声"的结论。

**原文引言**：Bennett："If you measure only bugs caught, you can reward a model for raising every possible concern. If you measure only false alarms, a model that says very little can look good while missing important defects."（如果只数抓到的 bug，等于奖励"把每个可能的疑点都报上来"的模型；如果只数误报，一个几乎不说话的模型也能显得很好，同时漏掉重要缺陷。）

**大白话比喻（建议）**：像考核安检员：只数"拦下多少"会养出乱拦人的；只数"拦错了多少"会养出懒得拦的——两个数必须一起看，才既不冤枉好人也不放过坏人。

**自测题素材**：
1. 只测"抓到的 bug"有什么副作用？只测"误报"呢？（答案：前者会奖励什么都报的模型；后者会让少说话的模型看着不错，却漏掉重要缺陷）
2. Deloitte 的双指标结论是什么？（答案：Opus 5.5 抓到更多已知 bug，同时给复查者更少噪声）

**术语**：misses 漏报；false alarms 误报；known defects 已知缺陷；noise 噪声（干扰复查的无效报警）。

---

## c10｜实践四总览 + Optiver 市场数据评测：一个此前没有模型抓到的陷阱

**官方依据**：第 4 章开头段（"An eval needs upkeep like any other tool..."）+「Optiver: a pitfall no earlier model caught」小节。

**本课要点**：
- 实践四：评测本身也要检查——它像任何工具一样需要维护（upkeep）。观察模型如何处理你最难的任务，能看出评测是否还在测你当初想测的东西、什么时候该提高门槛。
- Optiver 的市场数据评测：给模型来自多条数据源（data feeds）的交易消息（trade messages），问哪些值得合并。
- 消息带纳秒时间戳（nanosecond timestamps），分析时不能丢精度。
- 人和模型都常把这些时间戳转成标准浮点类型（floating-point），导致舍入（rounding），用一种不真实的时序模式扭曲下游分析。
- Opus 5.5 的表现链路：发现首次计算出现异常规律的 pattern → 回查原始时间戳 → 找到舍入 → 全精度重跑对比。
- 成绩：96.3% 对 93.2%，输出 token 少 39%，在 Optiver 测试的 8 个模型里排第一。
- 此前没有任何模型在任何评测中抓到过这个陷阱；它是模型持续失败的最后几项之一，该基准已接近饱和，Optiver 计划在同一领域造更难的评测。

**原文真实案例与数字**：
- 96.3%（Opus 5.5 所得，占可得分数 available marks 之比）vs 93.2%（Opus 5）；39% fewer output tokens；8 个模型中排第一（ranked first of the eight models）。

**原文引言**：Rohan Mirchandani（Senior AI Engineer at Optiver）："We knew that it was a specific item that no prior model had picked up on during any eval, so it was interesting and exciting to see a model find it and handle it correctly."（我们知道这是一个此前任何模型在任何评测中都没抓到过的特定考点，所以看到模型找到它并正确处理，既有趣又令人兴奋。）

**大白话比喻（建议）**：评测像"体检仪器"，仪器本身也要年检——仪器精度不够（浮点舍入）会把好身体测出假毛病；Opus 5.5 相当于第一位发现"仪器本身不准"的考生。

**自测题素材**：
1. 交易消息里的时间戳为什么容易引发问题？（答案：纳秒时间戳常被人和模型转成标准浮点类型而舍入，产生不真实的时序模式、扭曲下游分析）
2. Opus 5.5 在该评测的成绩、效率与排名？（答案：96.3% vs Opus 5 的 93.2%；输出 token 少 39%；在 Optiver 所测 8 个模型中排第一）

**术语**：trade messages 交易消息；data feeds 数据源/行情源；nanosecond timestamps 纳秒时间戳；floating-point 浮点类型；rounding 舍入；precision 精度。

---

## c11｜Rogo：退役全员通过的任务

**官方依据**：「Rogo: retire what every model passes」小节，并承接 Optiver 小节末段（接近饱和→造更难）。

**本课要点**：
- 评测饱和（saturation）：当每个模型都能通过某些任务时，这些任务不再有区分度，该退役了。
- Rogo 的做法：随产品每获得一项新能力（capability），就加入能证明该能力的任务；同时退役（retire）那些现在每个模型都通过的任务。
- Optiver 同样把评测当长期维护的东西：接近饱和就在同一领域造更难的评测。
- 名言："把评测当产品，而不是一次性报告。"（Alex Wang）

**原文真实案例与数字**：
- 本小节无新数字；承接 c10 的"接近饱和→造更难评测"。

**原文引言**：Wang："Treat the eval as a product, not a one-time report."（把评测当产品对待，而不是一次性报告。）

**大白话比喻（建议）**：像游戏关卡：全员满分的关卡就该下架、换更难的关卡上线，否则排行榜永远看不出谁强——评测是"持续运营的游戏"，不是"一场考完就扔的卷子"。

**自测题素材**：
1. Rogo 什么时候加任务、什么时候退役任务？（答案：产品每获得一项新能力，就加入能证明它的任务；每个模型现在都能通过的任务则退役）
2. Alex Wang 关于评测运营的名言是？（答案："把评测当产品，而不是一次性报告"）

**术语**：retire 退役（任务）；saturation 饱和；capability 能力；one-time report 一次性报告。

---

## c12｜官方 checklist 四条

**官方依据**：「A checklist for your next model eval」一节。

**本课要点**（原文四条，逐条）：
1. 从真实工作的输入与标准出发（Start from the inputs and standards of the real work）。
2. 扫遍每个 effort 档位、设一个默认值，并随每个新模型重访（Sweep every effort level, set a default, and revisit with each new model）。
3. 评分不止任务通过率，还要包括延迟（latency）、成本（cost）与方差（variance）（Score more than the task pass rate, including latency, cost, and variance）。
4. 当评测接近饱和，退役任务并造更难的（Retire tasks and build harder ones as your eval nears saturation）。

**原文真实案例与数字**：
- checklist 原文四条（如上），无额外数字。

**大白话比喻（建议）**：像"新员工入职评估四件套"：用真活儿考（①）、各档努力程度都试一遍再定默认工作强度（②）、不只看干完没干完，还看快慢花钱稳不稳（③）、卷子被全员考穿就升级卷子（④）。

**自测题素材**：
1. 官方 checklist 第三条要求评分包含哪三项？（答案：延迟 latency、成本 cost、方差 variance）
2. checklist 第二条的完整动作是什么？（答案：扫遍每个 effort 档位、设默认值，并随每个新模型重访）

**术语**：latency 延迟；cost 成本；variance 方差；checklist 检查清单。

---

## c13｜综合收尾：六团队方法拼图与起步路径

**官方依据**：全文综述 + checklist 节 + 结尾段（"Evals should be an obsession..."及延伸资源）。

**本课要点**：
- 方法拼图（哪家贡献了哪个实践）：
  - 实践一"从真实工作搭评测"：Rogo（BigFinance Bench，与领域专家共建任务/参考答案/rubric）+ Walleye Capital（真实代码 checkout + 真实市场数据环境）。
  - 实践二"扫遍 effort 档位"：Optiver（实习生考试 + 智能体编码套件）、Deloitte（找最低能扛住的档位）、Factory（把结果变成新默认档）。
  - 实践三"打分不止通过率"：Box（重复运行测一致性、陷阱项 rubric、token/成本/时间/工具）+ Deloitte（漏报与误报一起数）。
  - 实践四"检查评测本身"：Optiver（纳秒时间戳陷阱、接近饱和即造更难）+ Rogo（退役全员通过的任务、评测当产品）。
- 给零基础读者的三步起步路径（建议，由官方 checklist 归纳）：第一步——从自己真实工作中挑一小批任务，写下人类要达到的标准；第二步——用这些任务扫一遍各 effort 档位，记录通过率之外的延迟/成本/一致性，定下默认档位；第三步——定期复查评测：退役饱和任务、补更难的新任务，新模型来了就重测。
- 名言："Evals should be an obsession for any company that builds AI."（评测应该是任何造 AI 的公司的执念。）——Rogo 的 Alex Wang。
- 官方延伸资源：点播课程（on-demand session）《Evals for AI agents》，用于构建你的第一套评测；引言另提及 Anthropic 的《evals for AI agents》指南（讲 grader、trial、pass rate 机制）。

**原文真实案例与数字**：
- 六团队 × 四实践的对应关系（如上）；延伸资源名称 Evals for AI agents。

**大白话比喻（建议）**：四条实践像"盖房子的四根柱子"：真材料（真实工作）、试户型（各档位）、验质量（多维打分）、年检房子（检查评测本身）。

**自测题素材**：
1. 四条最佳实践分别主要由哪些团队示范？（答案：实践一——Rogo、Walleye Capital；实践二——Optiver、Deloitte、Factory；实践三——Box、Deloitte；实践四——Optiver、Rogo）
2. Alex Wang 的收尾名言与官方推荐的延伸资源是什么？（答案："Evals should be an obsession for any company that builds AI"；点播课程 Evals for AI agents）

**术语**：obsession 执念；on-demand session 点播课程；eval suite 评测套件。

---

## 全书术语表素材（中英对照 + 一句话解释）

1. **eval（评测）**：为检验模型在真实工作上的表现而设计的任务与打分体系。
2. **benchmark（公开基准/跑分）**：公开的标准化测试集，用来粗略比较模型能力。
3. **saturate / saturation（饱和）**：模型分数挤到基准天花板附近，基准失去区分度。
4. **infrastructure noise（基础设施噪声）**：非模型能力差异造成的跑分波动。
5. **effort setting（推理档位）**：决定模型回答前推理、检查、探索程度的设置（low 至 extra-high）。
6. **default setting（默认档位）**：为某类工作选定的常用档位，用于平衡质量与成本。
7. **token / output tokens（令牌/输出 token）**：模型处理文本的基本计量单位；输出 token 数量直接影响成本与速度。
8. **rubric（评分量规）**：按加权标准逐条给模型输出打分的评分方案。
9. **grading criteria（评分标准）**：rubric 中一条条具体的判分依据。
10. **weighted criteria（加权标准）**：按重要性分配分值的评分标准。
11. **reference answer（参考答案）**：与领域专家一起制作的标准答案。
12. **trial（试验）**：同一任务的一次独立运行，可重复多次（如 Optiver 每档位跑 5 次）。
13. **grader（评分器）**：对模型输出自动或人工打分的组件。
14. **pass rate（通过率）**：任务通过的比例；原文主张打分不止于此。
15. **latency（延迟）**：从发出请求到拿到结果的时间。
16. **cost（成本）**：运行任务的花费，通常与 token 数量挂钩。
17. **variance / consistency（方差/一致性）**：多次运行结果之间的波动程度；越一致越可信任。
18. **false alarm（误报）**：模型把不存在的问题当成问题报出来（如代码审查中报假 bug）。
19. **miss（漏报）**：模型漏掉真实存在的问题（如漏掉已知 bug）。
20. **open-book with tools（开放书带工具）**：允许模型像从业者一样查阅资料并使用工具作答。
21. **agent turns（智能体轮次）**：智能体多步工作中"动一次手"的计数，轮次越少通常越高效。
22. **harness（运行框架/骨架）**：围绕模型的指令、工具与执行环境的组合。
23. **SWE-bench Pro（软件工程基准）**：评测真实软件工程任务的公开基准（原文引用其子集）。
24. **agentic coding suite（智能体编码套件）**：Optiver 用多步骤编码智能体任务组成的评测。
25. **trap（陷阱项）**：rubric 中专门惩罚"自信说出文档里没有的内容"的扣分项。
26. **deliverable（交付物）**：智能体产出的最终工作成果（如 Box 场景的文档处理结果）。
27. **retired task（退役任务）**：因所有模型都能通过而撤下、并替换为更难任务的评测题。
28. **domain expert（领域专家）**：真正做这项工作、参与出题与定标准的人。
29. **nanosecond timestamp（纳秒时间戳）**：精确到十亿分之一秒的时间标记，分析时不能丢精度。
30. **floating-point（浮点类型）**：标准数值类型；用它转换时间戳会舍入并扭曲时序分析。
31. **checkout（代码检出）**：仓库代码在本地的一份真实工作副本（Walleye 评测的运行环境）。

---

## 可出题事实清单（数字与事实均与原文一致）

**文章元信息**
1. 标题：How to evaluate new models: four best practices from six teams；作者 Sara Mote；日期 2026 年 12 月 17 日；阅读时长 12 分钟；来源链接 claude.com/resources/articles/how-teams-evaluate-new-models。
2. 六团队：Optiver（交易公司）、Walleye Capital（对冲基金）、Deloitte（咨询）、Rogo / Factory / Box（三家软件公司）。

**跑分与背景（引言）**
3. SWE-bench Pro 子集：Claude Opus 5.5 解出 89.9% 的任务；Claude Fable 5.2 解出 93%。
4. 小差距有时源于基础设施噪声（infrastructure noise），不是性能。
5. 《evals for AI agents》指南讲 grader、trial、pass rate 机制。

**Rogo / BigFinance Bench（实践一）**
6. 928 个开放式研究任务，由金融从业者撰写；覆盖估值、可比公司、并购、盈利质量、筛选。
7. 15,656 条独立评分标准；52 名金融专业人士撰写；12 名资深评审独立复核。
8. 每任务平均 17 条加权标准；模型开放书带工具；评分考察底层研究质量、金融概念应用、分析严谨性，而非只看最终答案。
9. 发言人 Alex Wang（Applied AI at Rogo）："错答案但推导干净，一分钟就能修正；答案对但没有推导，不能信也不能用。"

**Walleye Capital（实践一）**
10. 智能体在 Walleye 代码的真实 checkout 中工作，可访问真实市场数据；任务从常规数据分析到 alpha 建模与组合优化。
11. 发言人 Frank Corrao（Head of Central Equity Quant Research Engineering）："公开跑分跑不了我们的数据、代码和约定。"
12. 评测还用于决定指令、工具与 harness 如何改进。

**Optiver 实习生考试（实践二；内部测试，2026 年 9 月）**
13. 88 题；覆盖市场机制、衍生品定价、风险与对冲；每个模型每个档位完整考 5 次；不用工具。
14. 成绩表（Opus 5.5 / Opus 5）：Low 74.3% / 68.4%；Medium 75.7% / 72.0%；High 75.9% / 73.4%；Extra-high 76.8% / 75.0%。
15. Opus 5.5 medium 75.7% 追平 Opus 5 extra-high 75.0%，输出 token 少 53%（约一半推理预算）。

**Optiver 智能体编码套件（实践二）**
16. 两模型均为 high 档；Opus 5.5 少 31% 智能体轮次、少 21% 输出 token，评定质量追平 Opus 5；该评测逐次运行波动更大。

**Deloitte（实践二）**
17. 两类工作：代码查 bug、业务分析建议；发言人 Carl Bennett（CIO of Deloitte Consulting LLP）。
18. 代码审查：Opus 5.5 最低档抓到 72% 已知 bug，Opus 5 high 档为 56%。
19. 业务分析三问：算得对吗；证据与模型假设分清了吗；分析撑得起建议吗。
20. Opus 5.5 在所测许多任务上 low 档达标；每来一种新类型工作都重跑评测；还要计入人工复查与返工时间（"答案便宜但重跑或返工，总成本反而更高"）。

**Factory（实践二）**
21. Opus 5.5 medium 在内部评测追平 Opus 5 high，输出 token 少 20–25%；成为 Factory 第一个默认用 medium 档的 Anthropic 模型；发言人 Zimu Li（Member of Technical Staff at Factory）。

**Box（实践三）**
22. 专家编写含加权标准的 rubric 测例，不用真实客户内容；含陷阱项——罚自信陈述文档不支持内容的模型。
23. 同一次运行记录 token、成本、完成时间、调用了哪些工具；重复运行测一致性（客户对每份合同/发票跑同样任务）。
24. Opus 5.5 用 Opus 5 三分之一的 token 达到同等质量；发言人 Yashodha Bhavnani（VP of AI Products at Box）。

**Deloitte（实践三）**
25. 用含已知缺陷的用例同时数：抓到哪些 bug、漏了哪些、多常误报；只数抓到会奖励"什么都报"，只数误报会让"少说话"的模型显得不错却漏掉重要缺陷。
26. 结论：Opus 5.5 抓到更多已知 bug，且给复查者的噪声更少。

**Optiver 市场数据评测（实践四）**
27. 多条数据源的交易消息；纳秒时间戳不能丢精度；人与模型常转成标准浮点类型→舍入→不真实的时序模式扭曲下游分析。
28. Opus 5.5 链路：发现首次计算出现异常规律的 pattern→回查原始时间戳→找到舍入→全精度重跑对比。
29. 成绩：96.3% vs Opus 5 的 93.2%；输出 token 少 39%；Optiver 所测 8 个模型中排第一。
30. 发言人 Rohan Mirchandani（Senior AI Engineer at Optiver）：此前没有任何模型在任何评测中抓到过这个陷阱。
31. 该陷阱是模型持续失败的最后一项之一→基准接近饱和→Optiver 计划在同领域造更难的评测。

**Rogo（实践四）**
32. 产品每获得一项新能力就加入能证明它的任务；退役每个模型都能通过的任务；"把评测当产品，不是一次性报告"（Alex Wang）。

**官方 checklist 与收尾**
33. 四条：①从真实工作的输入与标准出发；②扫遍每个 effort 档位、设默认值、随每个新模型重访；③评分不止任务通过率，含延迟、成本、方差；④评测接近饱和时退役任务并造更难的。
34. 名言："Evals should be an obsession for any company that builds AI."（Rogo 的 Alex Wang）。
35. 延伸资源：点播课程（on-demand session）Evals for AI agents。
