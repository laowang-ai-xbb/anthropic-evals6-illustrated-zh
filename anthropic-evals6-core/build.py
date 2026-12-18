# -*- coding: utf-8 -*-
"""把 Anthropic《How to evaluate new models: four best practices from six teams》
   组装成单文件中文图解 HTML。复用既有教程的交互骨架，
   内容、图解与品牌符号均切换为 Anthropic 六团队评测版（陶土橙官方视觉）。"""
import io, os, re, json, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(os.path.dirname(ROOT), 'Anthropic大企业AI落地指南.html')
OUT = os.path.join(os.path.dirname(ROOT), 'Anthropic六团队评测-零基础图解教程.html')
sys.path.insert(0, ROOT)
from lessons import LESSONS
from content import ANSWERS
from extra_bank import CH1, CH2, CH3
from mobile_figs import make_mobile_figure

TITLE = 'Anthropic 教你评测新模型｜六团队实战零基础图解教程'
SHORT = 'Anthropic 教你评测新模型'
DESC = ('Anthropic 官方文章《How to evaluate new models: four best practices from six teams》中文零基础图解版：'
        'Optiver、Rogo、Deloitte、Walleye Capital、Factory、Box 六家顶尖团队的新模型评测实战，'
        '四大实践 + 官方 checklist 重组为 14 课。')
SRC_URL = 'https://claude.com/resources/articles/how-teams-evaluate-new-models'

s = io.open(BASE, encoding='utf-8').read()
orig = len(s)

# ---------- 1. head 元信息 ----------
s = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', s, count=1)
s = re.sub(r'<meta name="description" content="[^"]*"',
           '<meta name="description" content="' + DESC + '"', s, count=1)
s = re.sub(r'<meta name="keywords" content="[^"]*"',
           '<meta name="keywords" content="Anthropic,Claude,评测,Evals,模型评测,effort 档位,评分标准,一致性,误报,漏报,评测饱和,Optiver,Rogo,Deloitte,Factory,Box,零基础图解教程"',
           s, count=1)
s = re.sub(r'<meta property="og:title" content="[^"]*"',
           '<meta property="og:title" content="' + SHORT + '"', s, count=1)
s = re.sub(r'<meta property="og:description" content="[^"]*"',
           '<meta property="og:description" content="14 节中文图解课，把 Anthropic 六团队评测实战讲成零基础也能懂的方法指南。"', s, count=1)

# ---------- 2. JSON-LD ----------
ld_start = s.index('<script type="application/ld+json">')
ld_end = s.index('</script>', ld_start) + len('</script>')
chapters = []
for i, lv in enumerate(LESSONS):
    m = re.search(r'<h2>(.*?)<span class="lesson-tag"', lv)
    name = re.sub('<[^>]+>', '', m.group(1)).strip() if m else '第 %d 课' % i
    chapters.append({'@type': 'Chapter', 'name': '第 %d 课 %s' % (i, name), 'position': i + 1})
chapters.append({'@type': 'Chapter', 'name': '术语速查表', 'position': 15})
ld = {
    '@context': 'https://schema.org', '@type': 'LearningResource',
    'name': TITLE, 'description': DESC, 'inLanguage': 'zh-CN',
    'learningResourceType': 'tutorial', 'educationalLevel': 'beginner',
    'teaches': ['从真实工作构建评测', 'Effort 档位扫描与默认值选择',
                '延迟、成本、一致性等多维评分', '漏报与误报一起数', '评测维护与任务退役'],
    'isAccessibleForFree': True,
    'author': [
        {'@type': 'Organization', 'name': 'Anthropic（原文 How to evaluate new models: four best practices from six teams，作者 Sara Mote）'},
        {'@type': 'Person', 'name': '老王AI瞎bb（中文图解版）', 'url': 'https://github.com/laowang-ai-xbb'}
    ],
    'isBasedOn': SRC_URL, 'hasPart': chapters
}
s = s[:ld_start] + '<script type="application/ld+json">\n' + json.dumps(ld, ensure_ascii=False, indent=2) + '\n</script>' + s[ld_end:]

# ---------- 3. 侧边栏目录 ----------
nav_groups = [
    ('起步 · 为什么要换尺子', [(0, '评测新模型，先懂这件事'), (1, '公开跑分为什么失灵')]),
    ('实践一 · 从真实工作出题', [(2, 'Rogo：拿分析师的标准考'), (3, 'Walleye：在真战场考试')]),
    ('实践二 · 扫遍每个档位', [(4, 'Optiver：一场 88 题的考试'), (5, 'Optiver：智能体编码实战场'), (6, 'Deloitte：找最低能扛的档'), (7, 'Factory：换出新的默认档')]),
    ('实践三 · 评分不止过/挂', [(8, 'Box：重复运行见真章'), (9, 'Deloitte：漏报误报一起数')]),
    ('实践四 · 检查评测本身', [(10, 'Optiver：一个纳秒级的陷阱'), (11, 'Rogo：让考卷保持锋利')]),
    ('收尾 · 拿去就用', [(12, '官方四条 checklist'), (13, '六团队方法拼图')]),
]
nav = '<aside class="sidebar" aria-label="课程目录">\n'
nav += ('  <div class="brand">\n    <div class="brand-top">\n      <div class="logo"><span class="dot">✦</span><span class="logo-text">' + SHORT + '</span></div>\n'
        '      <button class="drawer-close" data-act="close" aria-label="关闭目录">×</button>\n    </div>\n'
        '    <p>六团队评测实战 中文图解版<br>重组为 14 课 + 1 张术语表</p>\n  </div>\n  <nav>\n')
for gt, items in nav_groups:
    nav += '    <div class="nav-group">\n      <div class="gt">' + gt + '</div>\n'
    for n, label in items:
        nav += '      <a href="#c%d"><span class="n">%d</span><span class="lbl">%s</span></a>\n' % (n, n, label)
    nav += ('    </div>\n')
nav += ('    <div class="nav-group">\n      <div class="gt">附录 · 查与练</div>\n'
        '      <a href="#gloss"><span class="n">★</span><span class="lbl">术语速查表</span></a>\n'
        '      <a href="#exams"><span class="n">✎</span><span class="lbl">章节测试</span></a>\n'
        '      <a href="#finalexam"><span class="n">🏁</span><span class="lbl">全书测试</span></a>\n'
        '    </div>\n  </nav>\n</aside>')
a = s.index('<aside class="sidebar"')
b = s.index('</aside>', a) + len('</aside>')
s = s[:a] + nav + s[b:]

# ---------- 4. hero 区 ----------
s = s.replace('<b>20</b><span>节课程</span>', '<b>14</b><span>节课程</span>')
s = s.replace('<b>20</b><span>张原创图解</span>', '<b>14</b><span>张原创图解</span>')
s = s.replace('<b>60</b><span>张术语卡</span>', '<b>48</b><span>张术语卡</span>')
s = re.sub(r'<p class="lead">.*?</p>',
           '<p class="lead">把 Anthropic 2026 年 12 月刚发布的六团队评测实战拆成一条零基础学习路线：'
           'Optiver、Rogo、Deloitte、Walleye Capital、Factory、Box 六家顶尖团队，'
           '从「用真实工作出考卷」讲到「给考卷本身体检」，四大实践 + 官方 checklist，不需要编程基础。</p>',
           s, count=1, flags=re.S)
s = s.replace('目标 · 从 0 到看懂大企业怎么落地 AI Agent',
              '目标 · 从 0 到看懂顶尖团队怎么评测 AI 模型')
s = s.replace('目标 · 从 0 到看懂AI大厂怎么落地 AI Agent',
              '目标 · 从 0 到看懂顶尖团队怎么评测 AI 模型')
s = re.sub(r'(<h1[^>]*>).*?(</h1>)', r'\1Anthropic 教你评测新模型\2', s, count=1, flags=re.S)

# ---------- 5. 课程正文 ----------
a = s.index('<section class="lesson" id="c0">')
b = s.index('<section class="lesson" id="exams">')
body = '\n<!-- ==================== 正文：Anthropic 六团队评测实战 ==================== -->\n'
body += '\n\n'.join(LESSONS) + '\n\n'
s = s[:a] + body + s[b:]
if len(LESSONS) != len(ANSWERS):
    raise RuntimeError('LESSONS 与 ANSWERS 数量不一致')
for _qi, _answer in enumerate(ANSWERS):
    _old = '<div class="quiz" data-quiz="%d">' % _qi
    _new = '<div class="quiz" data-quiz="%d" data-correct="%d">' % (_qi, _answer)
    if s.count(_old) != 1:
        raise RuntimeError('课内自测序号异常: %d' % _qi)
    s = s.replace(_old, _new, 1)

# ---------- 6. 术语表 ----------
GLOSS = [
 ('评测','Eval','给 AI 出的考试：给输入、定标准、看输出好不好'),
 ('公开跑分','Benchmark','厂商统一考卷的分数，只能帮你挑模型'),
 ('跑分饱和','Benchmark saturation','模型把公开考卷快考满分了，分数差距没意义'),
 ('基础设施噪声','Infrastructure noise','跑分差异可能来自机器环境抖动，不是模型变强'),
 ('SWE-bench Pro','SWE-bench Pro','真实软件工程任务的公开评测集'),
 ('Effort 档位','Effort setting','模型答题前花多少功夫推理、检查、探索的设置'),
 ('推理预算','Reasoning budget','模型花在「想」上的 token，档位越高花得越多'),
 ('Token','Token','模型计费和计量的文字单位，约等于一个词的碎片'),
 ('输出 token','Output tokens','模型回答产出的 token 数，直接决定成本'),
 ('智能体轮次','Agent turns','智能体干活时「想一步、动一手」的回合数'),
 ('评测套件','Eval suite','为一类能力出的一整套考题'),
 ('任务','Task','一道有明确输入和成功标准的考题'),
 ('尝试','Trial','同一道题跑一次；模型输出有随机性，要多跑几次'),
 ('评分器','Grader','给模型表现打分的逻辑'),
 ('评分标准','Grading criteria','判「好」的具体条款，一道题配一堆'),
 ('加权评分','Weighted criteria','每条标准带权重，重要的占分多'),
 ('评分量规','Rubric','专家写好的打分规则清单'),
 ('陷阱项','Trap','量规里专门罚「自信编造」的条款'),
 ('参考答案','Reference answer','出题人写的标准答案'),
 ('领域专家','Domain expert','真正干这行的人，出题和定标准靠他们'),
 ('独立复核','Independent audit','另一批资深人士交叉检查评分标准'),
 ('开放书评测','Open-book eval','允许模型带工具查资料作答，像真实上班'),
 ('通过率','Pass rate','考过的比例，最基础也最不够用的指标'),
 ('延迟','Latency','模型出结果要等多久'),
 ('成本','Cost','这次调用花了多少钱'),
 ('一致性','Consistency','同一题重复跑，结果稳不稳定'),
 ('方差','Variance','结果的波动幅度，方差大就不可信'),
 ('漏报','Miss','有 bug 没抓到'),
 ('误报','False alarm','没 bug 却喊有 bug'),
 ('默认档位','Default effort','日常干活时给模型设的常用档位'),
 ('质量标准','Quality bar','你的工作能接受的最低水准'),
 ('业务分析三问','Three questions','算得对吗／证据与假设分清了吗／撑得起建议吗'),
 ('纳秒时间戳','Nanosecond timestamp','精确到十亿分之一秒的交易时间标记'),
 ('浮点数','Floating-point','编程里存小数的格式，大整数会丢精度'),
 ('舍入误差','Rounding error','转浮点时丢掉的精度，会造出假规律'),
 ('数据源','Data feed','持续推送的市场数据流'),
 ('Alpha 建模','Alpha modeling','研究怎么从市场数据里找赚钱规律'),
 ('组合优化','Portfolio optimization','决定资金怎么分配到各类资产'),
 ('评测饱和','Eval saturation','考题人人满分，考卷失去区分度'),
 ('任务退役','Retire tasks','把全员通过的题撤下考场'),
 ('Harness','Harness','让模型当上智能体的脚手架：指令＋工具＋循环'),
 ('交付物','Deliverable','模型产出的最终成果物，比如审阅报告'),
 ('判定质量','Judged quality','由评审按标准打分得出的质量'),
 ('评测维护','Eval upkeep','像养工具一样定期修考评测本身'),
 ('BigFinance Bench','BigFinance Bench','Rogo 出的 928 道金融研究大考卷'),
 ('估值','Valuation','算一家公司值多少钱'),
 ('可比公司','Comparables','拿相似公司做参照的估值方法'),
 ('并购','M&A','收购与合并交易的分析'),
]
rows = '\n'.join('        <tr><td>%s</td><td>%s</td><td>%s</td></tr>' % r for r in GLOSS)
gloss_new = ('<section class="lesson" id="gloss">\n  <div class="lesson-head">\n'
             '    <span class="lesson-num">附录</span>\n'
             '    <div><h2>术语速查表：一张表看懂所有黑话<span class="lesson-tag">收藏</span></h2>'
             '<p class="lesson-sub">忘了哪个词，回来查。</p></div>\n  </div>\n\n'
             '  <div class="tbl-wrap">\n    <table>\n      <thead><tr><th>中文</th><th>英文</th><th>大白话</th></tr></thead>\n'
             '      <tbody>\n' + rows + '\n      </tbody>\n    </table>\n  </div>\n'
             '</section>')
a = s.index('<section class="lesson" id="gloss">')
b = s.index('</section>', a) + len('</section>')
s = s[:a] + gloss_new + s[b:]

# ---------- 6b. 术语卡词典：骨架旧术语整体替换为本教程 48 条 ----------
terms_obj = {zh: {'en': en, 'df': df} for zh, en, df in GLOSS}
terms_json = json.dumps(terms_obj, ensure_ascii=False, separators=(',', ':'))
s = re.sub(r'var TERMS=\{.*?\};', 'var TERMS=' + terms_json + ';', s, count=1, flags=re.S)

# ---------- 7. 题库 ----------
quiz_items = []
for i, lv in enumerate(LESSONS):
    m = re.search(r'<div class="quiz" data-quiz="\d+">(.*?)</div><!-- src:', lv, re.S)
    if not m:
        continue
    chunk = m.group(1)
    qm = re.search(r'<div class="quiz-q"><span class="quiz-n">[^<]*</span>(.*?)</div>', chunk, re.S)
    opts = re.findall(r'data-i="\d+">[A-D]\. ([^<]*)</button>', chunk)
    exp = re.search(r'<div class="quiz-exp"[^>]*>(.*?)</div>', chunk, re.S)
    srcm = re.search(r'<!-- src:([^ ]+) -->', lv)
    if not (qm and len(opts) == 4 and exp):
        print('WARN quiz parse fail at', i)
        continue
    qq = re.sub('<[^>]+>', '', qm.group(1)).strip()
    e = re.sub('<[^>]+>', '', exp.group(1)).strip()
    quiz_items.append({'q': qq, 'o': opts, 'a': ANSWERS[i % len(ANSWERS)],
                       'e': e, 's': (srcm.group(1) if srcm else '课程自测')})

boards2 = {}
for i, item in enumerate(quiz_items):
    key = 'board%d' % (i // 5 + 1)
    boards2.setdefault(key, {'chapters': [], 'items': []})
    boards2[key]['chapters'].append(i)
    boards2[key]['items'].append(item)
boards = {}
for bname, items in [('board1', CH1), ('board2', CH2), ('board3', CH3)]:
    boards.setdefault(bname, {'chapters': [], 'items': []})
    boards[bname]['items'].extend(items)
extra_mix = CH1[:5] + CH2[:6] + CH3[:6]
boards.setdefault('board4', {'chapters': [], 'items': []})['items'].extend(extra_mix)

for k, v in boards2.items():
    v['chapters'] = sorted(set(v['chapters']))
    if k in boards:
        boards[k]['chapters'] = v['chapters'] + boards[k]['chapters']
        boards[k]['items'] = v['items'] + boards[k]['items']
    else:
        boards[k] = v

# 重排补充题选项，让整体答案分布均匀
_target = [1, 2, 0, 3, 2, 0, 3, 1, 0, 3, 1, 2, 3, 1, 2, 0]
for _bi, (_bk, _bv) in enumerate(sorted(boards.items())):
    for _ii, _q in enumerate(_bv['items']):
        if _ii < 5:
            continue
        _want = _target[(_bi * 5 + _ii) % len(_target)]
        if _q['a'] == _want:
            continue
        _corr = _q['o'][_q['a']]
        _rest = [o for j, o in enumerate(_q['o']) if j != _q['a']]
        _new, _ri = [], 0
        for _j in range(4):
            if _j == _want: _new.append(_corr)
            else: _new.append(_rest[_ri]); _ri += 1
        _q['o'] = _new
        _q['a'] = _want

bank = 'var QUIZ_BANK=' + json.dumps(boards, ensure_ascii=False, separators=(',', ':')) + ';'
s = re.sub(r'var QUIZ_BANK=\{.*?\};\n', lambda m: bank + '\n', s, count=1, flags=re.S)

# ---------- 8. 品牌口径：FDE 骨架残留 → 六团队评测版 ----------
s = s.replace('Anthropic FDE教你在大厂落地 AI 智能体', SHORT)
s = s.replace('Anthropic 工程师教你落地 AI Agent', SHORT)
s = s.replace('Anthropic 教你造 AI Agent', SHORT)
s = s.replace('Building Effective Agents 中文图解版', '六团队评测实战 中文图解版')
s = s.replace("ctx.fillText('Anthropic 工程师',W/2,235);", "ctx.fillText('六团队评测实战',W/2,235);")
s = s.replace("{min:19, name:'FDE 预备役', sub:'FDE Ready'}",
              "{min:13, name:'评测内行', sub:'Evals Insider'}")
s = s.replace("{min:13, name:'Agent 架构师预备役', sub:'Agent Architect Ready'}",
              "{min:13, name:'评测内行', sub:'Evals Insider'}")
s = s.replace('满分！你已经摸到 FDE 的门了', '满分！你已经摸到评测内行的门了')
s = s.replace('满分！你已经摸到 Agent 架构师的门了', '满分！你已经摸到评测内行的门了')
s = s.replace("title:\'看懂大厂落地 AI · \'+courseName(id)", "title:\'看懂评测新模型 · \'+courseName(id)")
s = s.replace("title:\'看懂怎么造 Agent · \'+courseName(id)", "title:\'看懂评测新模型 · \'+courseName(id)")
s = s.replace('· Anthropic FDE 落地课', '· Anthropic 评测图解课')
s = s.replace('· Anthropic 造 Agent 图解课', '· Anthropic 评测图解课')
s = s.replace("title:'我看懂了大厂怎么落地 AI'", "title:'我看懂了怎么评测新模型'")
s = s.replace("title:'我看懂了怎么造 AI Agent'", "title:'我看懂了怎么评测新模型'")
s = s.replace('段位：FDE 预备役', '段位：评测内行')
s = s.replace('段位：Agent 架构师预备役', '段位：评测内行')
s = s.replace('我看到你在读《Anthropic FDE教你在大厂落地 AI 智能体》', '我看到你在读《Anthropic 教你评测新模型》')
s = s.replace('我看到你在读《Anthropic 教你造 AI Agent》', '我看到你在读《Anthropic 教你评测新模型》')
s = s.replace("'Anthropic FDE 团队'", "'Anthropic 六团队'")
s = s.replace('你距离Anthropic团队更近了', '你离评测内行更近了')
s = s.replace('你离 Agent 架构师更近了', '你离评测内行更近了')
s = s.replace('class="wm" aria-hidden="true">Anthropic FDE · 大厂落地 AI 智能体',
              'class="wm" aria-hidden="true">Anthropic · 六团队评测实战')
s = s.replace('class="wm" aria-hidden="true">Anthropic · Building Effective Agents',
              'class="wm" aria-hidden="true">Anthropic · 六团队评测实战')
s = s.replace('https://github.com/laowang-ai-xbb/anthropic-fde-agent-field-guide',
              'https://github.com/laowang-ai-xbb/anthropic-evals6-illustrated-zh')
s = s.replace('https://github.com/laowang-ai-xbb/effective-agents-illustrated',
              'https://github.com/laowang-ai-xbb/anthropic-evals6-illustrated-zh')
s = s.replace("内容原作：Anthropic FDE 团队《How Anthropic's engineers turn ideas into AI agents》",
              '内容原作：Anthropic《How to evaluate new models: four best practices from six teams》（Sara Mote）')
s = s.replace('内容原作：Anthropic《Building Effective Agents》（Erik S. & Barry Zhang）',
              '内容原作：Anthropic《How to evaluate new models: four best practices from six teams》（Sara Mote）')
s = s.replace("h1.innerHTML='Anthropic FDE教你<br><span class=\"grad\">大厂落地 AI 智能体</span>';",
              "h1.innerHTML='Anthropic 教你<br><span class=\"grad\">评测新模型</span>';")
s = s.replace("h1.innerHTML='Anthropic 教你<br><span class=\"grad\">造 AI Agent</span>';",
              "h1.innerHTML='Anthropic 教你<br><span class=\"grad\">评测新模型</span>';")
s = s.replace('正文：Anthropic 5 阶段 13 步', '正文：Anthropic 六团队评测实战')
s = s.replace("ctx.fillText('Anthropic FDE 团队实战手册中文图解版 · 已在 GitHub 开源',W/2+25,",
              "ctx.fillText('六团队评测实战中文图解版 · 已在 GitHub 开源',W/2+25,")
s = s.replace('Anthropic FDE 团队实战手册中文图解版', '六团队评测实战中文图解版')
s = s.replace("ctx.fillText('造 AI Agent',W/2,305)", "ctx.fillText('评测新模型',W/2,305)")
s = s.replace("ctx.fillText('大厂落地 AI 智能体',W/2,305)", "ctx.fillText('评测新模型',W/2,305)")
s = s.replace("ctx.fillText('大厂怎么落地 AI',W/2,580)", "ctx.fillText('六团队实战',W/2,580)")
s = s.replace('<div class="cert-star" aria-hidden="true">✦</div>',
              '<div class="cert-star" aria-hidden="true">A</div>')
s = s.replace('<div class="cert-star" aria-hidden="true">E</div>',
              '<div class="cert-star" aria-hidden="true">A</div>')
s = s.replace('<div class="cert-star" aria-hidden="true">M</div>',
              '<div class="cert-star" aria-hidden="true">A</div>')
s = s.replace('✦ 满分 · 金卡 ✦', '满分 · 金卡')
s = s.replace('段位：我学会造了 AI 智能体', '段位：评测内行')

# ---------- 8b. 文案清理：不出现「原文」，统一为官方文章口径 ----------
_COPY_RULES = [
    ('阅读原文', '阅读官方文章'),
    ('原文原话：', '官方文章里的话：'),
    ('原文明确说：', '官方文章明确说：'),
    ('原文出处：', '官方文章出处：'),
    ('原文总结', '官方文章总结'),
    ('原文原话', '官方文章原话'),
    ('原文认为', '官方文章认为'),
    ('原文观察到的', '官方文章观察到的'),
    ('原文给的核心提醒', '核心提醒'),
    ('原文恰恰说', '有意思的是'),
    ('原文：', ''),
    ('原文', '官方文章'),
]
for _old2, _new2 in _COPY_RULES:
    s = s.replace(_old2, _new2)
s = s.replace('官方文章出处：官方文章出处：', '官方文章出处：')
s = s.replace('官方文章：官方文章：', '官方文章：')

# ---------- 8b2. Anthropic 官网风视觉增强：衬线标题 + 纸感细节（保留陶土橙令牌） ----------
# 清掉共享骨架遗留的 --gemini CSS 变量名（最早 Google 版骨架残留）
s = s.replace('--gemini:', '--brandgrad:').replace('var(--gemini)', 'var(--brandgrad)')
_ANTHROPIC_CSS = '''
/* ---------- Anthropic 官网风：衬线大标题、纸感底、器物感细节 ---------- */
body{
  background-image:radial-gradient(rgba(217,119,87,.028) 1px,transparent 1px);
  background-size:22px 22px;
}
html[data-theme="dark"] body{
  background-image:radial-gradient(rgba(224,138,107,.05) 1px,transparent 1px);
  background-size:22px 22px;
}
.hero h1,.lesson h2,.gloss-title,.cert-card h3{
  font-family:Georgia,'Times New Roman','Noto Serif SC','Source Han Serif SC',serif;
  letter-spacing:.01em;
}
.hero .tag{font-family:Georgia,'Noto Serif SC',serif}
.brand .logo .dot{border-radius:10px;background:var(--brand)}
.hero-stats b{font-variant-numeric:tabular-nums}
.lesson-num{font-family:Georgia,'Noto Serif SC',serif}
.diagram{border:1px solid rgba(217,119,87,.16)}
blockquote,.oneline{border-left:3px solid rgba(217,119,87,.45)}
html[data-theme="dark"] blockquote,html[data-theme="dark"] .oneline{border-left-color:rgba(224,138,107,.5)}
'''
_labs = s.rindex('</style>')
s = s[:_labs] + '\n' + _ANTHROPIC_CSS + '\n' + s[_labs:]

# ---------- 8c. 移动端竖版图解：一屏看全，不横滑 ----------
import re as _re2
s = _re2.sub(r'\n?<figure class="mobile-only".*?</figure>', '', s, flags=_re2.S)
_figs = _re2.findall(r'<figure aria-label=.*?</figure>', s, _re2.S)
print('mobile figures generated:', len(_figs))
for _i, _fig in enumerate(_figs, 1):
    _mf = make_mobile_figure(_fig, _i)
    if _mf:
        s = s.replace(_fig, _fig + '\n' + _mf, 1)

_MOBILE_CSS = '''
/* ---------- 图解双版本：PC 横版 / 手机竖版 ---------- */
figure.mobile-only{display:none}
@media (max-width:640px){
  figure:not(.mobile-only){display:none}
  figure.mobile-only{display:block}
  .diagram{overflow:visible!important}
  .diagram .wm+svg{min-width:0!important;width:100%!important;height:auto!important}
  .diagram svg{width:100%!important;height:auto!important;max-width:100%!important}
}
'''
_l2 = s.rindex('</style>')
s = s[:_l2] + '\n' + _MOBILE_CSS + '\n' + s[_l2:]

# ---------- 9. 无障碍课程地图 ----------
s = re.sub(r'(<nav data-a11y-map[^>]*>).*?(</nav>)',
           lambda m: m.group(1) + ''.join('<a href="#c%d">第%d课</a>' % (i, i) for i in range(14)) +
           '<a href="#gloss">术语表</a><a href="#exams">章节测试</a><a href="#finalexam">全书测试</a>' + m.group(2),
           s, count=1, flags=re.S)

io.open(OUT, 'w', encoding='utf-8').write(s)
print('OUT:', OUT)
print('size:', len(s), 'bytes (was', orig, ')')
print('lessons:', len(LESSONS), 'quiz items:', len(quiz_items), 'gloss:', len(GLOSS))
print('boards:', {k: len(v['items']) for k, v in boards.items()})
