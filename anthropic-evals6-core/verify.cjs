/* Anthropic《六团队评测实战》中文图解教程专项回归：node anthropic-evals6-core/verify.cjs */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'Anthropic六团队评测-零基础图解教程.html'), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok, extra) => {
  if (ok) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
};

/* ---------- 静态结构 ---------- */
console.log('\n[1] 静态结构');
t('文件存在且非空', HTML.length > 200000, HTML.length);
t('14 节课', (HTML.match(/<section class="lesson" id="c\d+">/g) || []).length === 14);
t('14 张宽版图解 + 14 张移动版', (HTML.match(/<figure aria-label=/g) || []).length === 14 &&
  (HTML.match(/<figure class="mobile-only"/g) || []).length === 14,
  [(HTML.match(/<figure aria-label=/g) || []).length, (HTML.match(/<figure class="mobile-only"/g) || []).length]);
t('图解都有 role=img + aria-label', (HTML.match(/<svg role="img" aria-label="图解：/g) || []).length >= 28);
t('术语表 48 行', (HTML.match(/<tr><td>/g) || []).length === 48, (HTML.match(/<tr><td>/g) || []).length);
t('含 JSON-LD LearningResource', /"@type": "LearningResource"/.test(HTML));
t('JSON-LD 指向官方文章', /claude\.com\/resources\/articles\/how-teams-evaluate-new-models/.test(HTML));
t('标题与 lead 新文案', HTML.includes('Anthropic 教你评测新模型') &&
  HTML.includes('六家顶尖团队') && !HTML.includes('大厂落地 AI 智能体'));
t('无障碍课程地图', /data-a11y-map/.test(HTML));
t('键盘跳转链接', /skip-link/.test(HTML));
t('aria-live 播报区', /id="a11yLive"/.test(HTML));
t('陶土橙主题保留', /#D97757/.test(HTML) && /rgba\(217,119,87/.test(HTML));
t('衬线标题已注入', /Source Han Serif SC/.test(HTML) && /Georgia/.test(HTML));
t('页面文案不出现"原文"', !HTML.includes('原文'));
t('移动端双版本 CSS', /figure\.mobile-only\{display:none\}/.test(HTML) && /@media \(max-width:640px\)/.test(HTML));

/* ---------- 品牌口径 ---------- */
console.log('\n[1b] 品牌口径');
t('无 Hamel / Shreya / 硅谷大牛 残留', !/Hamel|Shreya|硅谷大牛/.test(HTML));
t('无微软 / fast.ai 残留', !/微软|fast\.ai|深度学习|Jeremy Howard/.test(HTML));
t('无 Google / Gemini / Fluent 蓝残留', !/Google|谷歌|Gemini|gemini|#0F6CBD|#6D5AE0/.test(HTML));
t('无旧仓库名', !/anthropic-fde-agent-field-guide|effective-agents-illustrated|evals-illustrated|fastai-illustrated|ms-genai-illustrated-zh|ms-agents-illustrated-zh/.test(HTML));
t('FDE 旧口径清零', !/FDE|预备役|大厂怎么落地/.test(HTML));
t('证书使用 A 标记', /cert-star[^>]*>A</.test(HTML) && !/cert-star[^>]*>E</.test(HTML) && !/cert-star[^>]*>M</.test(HTML));
t('新仓库名', HTML.includes('anthropic-evals6-illustrated-zh'));
t('水印统一 Anthropic 品牌', (HTML.match(/Anthropic · 六团队评测实战/g) || []).length >= 14,
  (HTML.match(/Anthropic · 六团队评测实战/g) || []).length);
t('品牌标题在页面中出现', (HTML.match(/Anthropic 教你评测新模型/g) || []).length >= 3);
t('出处署名 Sara Mote', /Sara Mote/.test(HTML));

/* ---------- 内容对齐官方文章 ---------- */
console.log('\n[2] 内容对齐官方文章');
const zhPoints = [
  'Optiver', 'Rogo', 'Deloitte', 'Walleye Capital', 'Factory', 'Box',
  'BigFinance Bench', '928', '15,656', '52', '12', '17 条',
  '88 题', '74.3%', '75.7%', '76.8%', '53%', '31%', '21%',
  '72%', '56%', '20', '三分之一', '96.3%', '93.2%', '39%', '8 个模型',
  '89.9%', 'SWE-bench Pro', 'Effort 档位', '评分量规', '陷阱项',
  '开放书', '一致性', '误报', '漏报', '评测饱和', '任务退役',
  'Claude Opus 5.5', 'Claude Opus 5', 'Claude Fable 5.2',
  '纳秒', '浮点', 'alpha 建模', '组合优化',
];
zhPoints.forEach(k => t('覆盖文章要点 ' + k, HTML.includes(k)));
t('官方四条 checklist 逐条出现', ['真实工作', '每个 effort 档位', '不止', '饱和'].every(k => HTML.includes(k)));
t('人物引言归属', /Alex Wang|Carl Bennett|Yashodha Bhavnani|Zimu Li|Rohan Mirchandani|Frank Corrao/.test(HTML));

/* ---------- 题库 ---------- */
console.log('\n[3] 题库');
const bm = HTML.match(/var QUIZ_BANK=(\{.*?\});/s);
t('QUIZ_BANK 存在', !!bm);
if (bm) {
  const bank = JSON.parse(bm[1]);
  const keys = Object.keys(bank);
  t('4 个板块', keys.length === 4, keys);
  const items = keys.flatMap(k => bank[k].items);
  t('题目总数 >= 80', items.length >= 80, items.length);
  t('每题 4 个选项', items.every(q => q.o && q.o.length === 4));
  t('答案索引 0-3', items.every(q => Number.isInteger(q.a) && q.a >= 0 && q.a <= 3));
  t('每题都有讲解和出处', items.every(q => q.e && q.e.length > 5 && q.s));
  t('题干不出现禁用词', items.every(q => !/原文|Hamel|Shreya/.test(q.q + q.e)));
  const dist = [0, 0, 0, 0]; items.forEach(q => dist[q.a]++);
  t('答案分布不极端（每档至少 10 题）', dist.every(n => n >= 10), dist);
  const courseItems = keys.slice(0, 3).flatMap(k => bank[k].items.slice(0, 5));
  const cd = [0, 0, 0, 0]; courseItems.slice(0, 14).forEach(q => cd[q.a]++);
  t('14 道课内自测覆盖全部四档', cd.every(n => n >= 2), cd);
}

/* ---------- 术语词典 ---------- */
console.log('\n[3b] 术语词典');
const tm = HTML.match(/var TERMS=(\{.*?\});/s);
t('TERMS 存在', !!tm);
if (tm) {
  const terms = JSON.parse(tm[1]);
  const names = Object.keys(terms);
  t('术语数 >= 35', names.length >= 35, names.length);
  t('评测核心术语在内', !!terms['评测'] || !!terms['Eval'] || !!terms['Evals']);
  t('无旧版术语', !names.includes('梯度下降') && !names.includes('迁移学习'));
  t('释义完整', names.every(n => terms[n].en && terms[n].df && terms[n].df.length > 4));
}

/* ---------- DOM / 交互 ---------- */
console.log('\n[4] DOM 与交互');
(async () => {
  const dom = new JSDOM(HTML, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://anthropic-evals6.test/' });
  const w = dom.window, d = w.document;
  const errors = [];
  w.addEventListener('error', e => errors.push(e.message || String(e.error)));
  w.AudioContext = function () {
    return { state: 'running', currentTime: 0, destination: {},
      createOscillator: () => ({ type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }),
      createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }) };
  };
  await new Promise(r => setTimeout(r, 900));
  t('无致命脚本错误', errors.length === 0, errors);
  const lessons = d.querySelectorAll('.lesson[id^="c"]');
  t('DOM 中 14 节课', lessons.length === 14, lessons.length);
  t('DOM 中 14 个自测题', d.querySelectorAll('.quiz').length === 14, d.querySelectorAll('.quiz').length);
  t('DOM 中 56 个自测选项', d.querySelectorAll('.q-opt').length === 56, d.querySelectorAll('.q-opt').length);
  t('每节课都有下一段链接', [...lessons].every(l => l.querySelector('.lesson-foot')));
  t('术语表可查', d.querySelectorAll('#gloss tbody tr').length === 48,
    d.querySelectorAll('#gloss tbody tr').length);
  t('考试区存在', !!d.getElementById('exams') && !!d.getElementById('finalexam'));
  t('证书区存在', !!d.getElementById('certActions'));
  t('晒成绩单在非小红书隐藏', d.getElementById('caNote').hidden === true);
  const opt = d.querySelector('.q-opt');
  if (opt) {
    opt.click();
    await new Promise(r => setTimeout(r, 60));
    const exp = d.querySelector('.quiz-exp');
    t('自测点击后有反馈', exp && exp.hidden === false);
  }
  // 相册写入安全（小红书 JS-MEDIA-001）
  const scripts = (HTML.match(/<script(?![^>]*type=)[^>]*>([\s\S]*?)<\/script>/g) || []).join('\n');
  const saves = [...scripts.matchAll(/saveImageToPhotosAlbum\s*\(/g)];
  const gestureOk = saves.every(m => {
    const binds = [...scripts.slice(0, m.index).matchAll(/addEventListener\('(click|tap)'/g)];
    return binds.length && (m.index - binds[binds.length - 1].index) < 1200;
  });
  t('相册写入位于 click/tap 回调内', saves.length >= 2 && !/function\s+saveAlbum\s*\(/.test(scripts) && gestureOk);
  t('无静态相册写入坏模式', !/saveImageToPhotosAlbum\s*\(\s*\{\s*filePath\s*:\s*r\.filePath\s*\}\s*\)/.test(scripts) &&
    !/saveImageToPhotosAlbum\s*\(\s*\{\s*filePath\s*:\s*url\s*\}\s*\)/.test(scripts));
  // 小红书顶部避让（getWindowInfo options 形态）
  t('顶部避让使用官方 options 形态', /mini\.getWindowInfo\(\{\s*success:/.test(scripts) && !/mini\.getWindowInfo\(function/.test(scripts));
  console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败  (' + (pass + fail) + ' 项)\n');
  process.exit(fail ? 1 : 0);
})();
