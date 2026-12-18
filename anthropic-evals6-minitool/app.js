/* --- 顶部避让（官方 §3.11 getWindowInfo）：胶囊/按钮矩形 + 安全区 --- */
  (function(){
    'use strict';
    var STYLE_ID = 'xhs-window-avoid-style';
    var CSS = '#topbar{top:var(--xhs-top,0px)!important}'
            + '.appbar{top:calc(var(--xhs-top,0px) + 4px)!important}'
            + '.sidebar{padding-top:var(--xhs-top,0px)!important}'
            + '.main{padding-top:calc(70px + var(--xhs-top,0px))!important}';
    function ensureStyle(){
      if(document.getElementById(STYLE_ID)) return;
      var st = document.createElement('style');
      st.id = STYLE_ID;
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    }
    function visibleRect(r){ return r && Number(r.width) > 0 && Number(r.height) > 0 }
    function computeTop(info){
      if(!info) return null;
      var mb = info.menuButtons || {};
      var rects = visibleRect(mb.capsule) ? [mb.capsule]
                : [mb.back, mb.me, mb.share].filter(visibleRect);
      var top = Math.max(0, Number((info.safeArea || {}).top) || 0);
      for(var i = 0; i < rects.length; i++) top = Math.max(top, Number(rects[i].bottom) || 0);
      return top > 0 ? top + 8 : 0;
    }
    function apply(info){
      var top = computeTop(info);
      if(top !== null) document.documentElement.style.setProperty('--xhs-top', Math.round(top) + 'px');
    }
    function start(){
      ensureStyle();
      var xhs = window.xhs || {}, mini = xhs.miniTool;
      var env = (xhs.launchOptions || {}).miniToolEnv || {};
      if(env.windowInfo) apply(env.windowInfo);   /* 启动快照：先保首帧 */
      if(!mini || typeof mini.getWindowInfo !== 'function') return;  /* 非容器/低版本安全降级 */
      function onRes(res){ apply(res) }
      function call(){
        try{
          /* 官方 §3.1：传 success/fail 回调时用 options 对象；同时兜底 Promise 形态 */
          var ret = mini.getWindowInfo({ success: onRes, fail: function(){} });
          if(ret && typeof ret.then === 'function') ret.then(onRes).catch(function(){});
        }catch(e){}
      }
      call();
      window.addEventListener('resize', call);
      window.addEventListener('orientationchange', call);
      document.addEventListener('visibilitychange', function(){ if(!document.hidden) call() });
      if(document.readyState === 'complete') setTimeout(call, 200);
      else window.addEventListener('load', function(){ setTimeout(call, 200) });
    }
    /* 顶部避让必须最先执行：不依赖 DOMContentLoaded，也不依赖后续任何脚本。 */
    start();
  })();
;
/* ===== 无障碍树 & 读屏支持 =====
   - window.__a11ySay(msg)：向 aria-live 区播报，读屏用户可听到；AI 代理也可读取该节点取最新状态
   - 动态状态全部同步 aria 属性：目录开关 aria-expanded、收藏 aria-pressed、自测选项 aria-pressed、
     字号/主题 aria-pressed、抽屉 focus 圈闭（Tab 不跑出目录）、测试题 fieldset 化语义 */
(function(){
  'use strict';
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

  /* --- live 播报器 --- */
  var live=$('#a11yLive');
  function say(msg){
    if(!live)return;
    live.textContent='';
    setTimeout(function(){live.textContent=msg},30);
  }
  window.__a11ySay=say;

  /* --- 目录抽屉：aria-expanded + focus 圈闭 + Esc 关闭 --- */
  var sidebar=$('.sidebar'),scrim=$('#scrim');
  var menuBtns=$$('[data-act="menu"]');
  function drawerOpen(){return !!(sidebar&&sidebar.classList&&sidebar.classList.contains('open'))}
  function syncMenuState(){
    menuBtns.forEach(function(b){
      b.setAttribute('aria-expanded',drawerOpen()?'true':'false');
      b.setAttribute('aria-controls','sidebarNav');
    });
    if(sidebar)sidebar.setAttribute('aria-hidden',drawerOpen()?'false':'true');
  }
  if(sidebar&&!sidebar.id){sidebar.id='sidebarNav'}
  var _origOpen=window.openDrawer,_origClose=window.closeDrawer;
  document.addEventListener('click',function(){
    /* classList 变化由原逻辑驱动，这里在下一帧同步 aria 状态 */
    setTimeout(syncMenuState,0);
  },true);
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&drawerOpen()){
      var c=$('.drawer-close',sidebar);if(c)c.click();
      var m=$('[data-act="menu"]');if(m)m.focus();
    }
    if(e.key==='Tab'&&drawerOpen()&&sidebar){
      /* focus trap：Tab 循环留在抽屉内 */
      var focusables=$$('button, a[href], [tabindex]:not([tabindex="-1"])',sidebar)
        .filter(function(el){return el.offsetParent!==null});
      if(!focusables.length)return;
      var first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  setTimeout(syncMenuState,0);

  /* --- 收藏按钮：aria-pressed 同步 --- */
  var _origRenderBtns=null;
  function syncFavPressed(){
    $$('.fav-btn').forEach(function(b){
      b.setAttribute('aria-pressed',b.classList.contains('on')?'true':'false');
      if(!b.getAttribute('aria-label'))b.setAttribute('aria-label','收藏本课');
    });
  }
  var _mo=new MutationObserver(function(){syncFavPressed()});
  function watchFavs(){
    $$('.lesson-head .fav-btn').forEach(function(b){
      if(!b || !b.dataset || !b.classList) return;if(b.dataset.a11yWatch)return;b.dataset.a11yWatch='1';_mo.observe(b,{attributes:true,attributeFilter:['class']});
    });
    syncFavPressed();
  }
  setInterval(watchFavs,3000);setTimeout(watchFavs,800);

  /* --- 自测选项：为读屏补题面语境（aria-label=题干+选项） --- */
  function labelQuiz(){
    $$('.quiz').forEach(function(q){
      var qn=$('.quiz-n',q),qtxt=qn?qn.nextSibling:null;
      var stem=qtxt&&qtxt.textContent?qtxt.textContent.trim():'';
      if(!stem){var qEl=$('.quiz-q',q);stem=qEl&&qEl.textContent?qEl.textContent.replace(/^自测\s*\d+\s*/,'').trim():''}
      $$('.q-opt',q).forEach(function(o){
        o.setAttribute('aria-label',stem.slice(0,60)+'。选项 '+o.textContent.trim());
      });
    });
  }
  setTimeout(labelQuiz,800);

  /* --- 考试区：题目切换播报 --- */
  var examQ=$('#examQ');
  if(examQ){
    var _lastQ='';
    var _examObs=new MutationObserver(function(){
      var t=$('.eq-q',examQ);
      if(t&&t.textContent!==_lastQ){
        _lastQ=t.textContent;
        say(t.textContent.replace(/\s+/g,' ').slice(0,80));
      }
    });
    if(typeof examQ.observe==='function' && examQ.nodeType===1){_examObs.observe(examQ,{childList:true,subtree:true})}
  }

  /* --- 成绩/结课/金卡：出现即播报 --- */
  ['scorecard','egg','goldCard','certActions'].forEach(function(id){
    var el=document.getElementById(id);
    if(!el)return;
    var _scoreObs=new MutationObserver(function(){
      if(id==='scorecard'&&el.classList.contains('show')){
        say('成绩已出：'+($('#scoreNum')?$('#scoreNum').textContent:'')+'，'+($('.cert-beat',el)?$('.cert-beat',el).textContent:''));
      }else if(id!=='scorecard'&&!el.hidden){
        say(id==='egg'?'恭喜，结课认证已达成':id==='goldCard'?'满分金卡已达成':'证书操作按钮已出现');
      }
    });
    if(el && el.nodeType===1){_scoreObs.observe(el,{attributes:true,attributeFilter:['hidden','class']})}
  });

  /* --- 术语气泡：弹出时播报解释 --- */
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('.term-link'):null;
    if(!t)return;
    var sec=t.closest('section.lesson');
    if(!sec||!/^c\d+$/.test(sec.id||''))return;
    if(t.closest('.quiz'))return;
    setTimeout(function(){
      var pop=$('#termPop');
      if(pop&&pop.classList.contains('show'))say(pop.textContent.replace(/\s+/g,' ').slice(0,120));
    },50);
  });

  /* --- toast 同步播报 --- */
  var _toastEl=null,_lastToast='';
  setInterval(function(){
    if(!_toastEl)_toastEl=$('#toast');
    if(_toastEl&&_toastEl.textContent&&_toastEl.textContent!==_lastToast&&_toastEl.style.opacity!=='0'){
      _lastToast=_toastEl.textContent;say(_lastToast);
    }
  },600);
})();
;
(function(){
  'use strict';
  var html=document.documentElement;
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  var sidebar=$('.sidebar'),scrim=$('#scrim');

  function closeDrawer(){if(sidebar)sidebar.classList.remove('open');if(scrim)scrim.classList.remove('show')}
  function openDrawer(){if(sidebar)sidebar.classList.add('open');if(scrim)scrim.classList.add('show')}

  var _tick=false;
  var _lp=null;
  function lessonPos(){
    if(_lp)return _lp;
    _lp=$$('.lesson[id]').map(function(s){return {id:s.id,top:s.offsetTop}});
    _lp.sort(function(a,b){return a.top-b.top});
    return _lp;
  }
  window.addEventListener('resize',function(){_lp=null},{passive:true});
  function onScroll(){
    if(_tick)return;_tick=true;
    requestAnimationFrame(function(){_tick=false;onScrollNow()});
  }
  function onScrollNow(){
    var h=html.scrollHeight-window.innerHeight;
    var p=h>0?Math.max(0,Math.min(100,window.scrollY/h*100)):0;
    var bar=$('#progress');if(bar)bar.style.width=p+'%';
    var pct=$('#pct');if(pct)pct.textContent=Math.round(p)+'%';
    var y=window.scrollY+150,cur='hero';
    var arr=lessonPos();
    for(var i=0;i<arr.length;i++){if(arr[i].top<=y)cur=arr[i].id;else break}
    $$('.sidebar a').forEach(function(a){a.classList.toggle('active',a.getAttribute('href')==='#'+cur)});
    var title=$('#appbarTitle');
    if(title){var lb=$('.sidebar a.active .lbl');title.textContent=lb?lb.textContent:'Anthropic 教你评测新模型'}
    var top=$('#toTop');if(top)top.classList.toggle('show',window.scrollY>600);
    var fab=$('#noteFab');if(fab)fab.classList.toggle('show',window.scrollY>600);
  }
  window.addEventListener('scroll',onScroll,{passive:true});

  function lessonIds(){return $$('.sidebar a[href^="#c"]').map(function(a){return a.getAttribute('href').slice(1)})}
  function currentIndex(){
    var ids=lessonIds(),act=$('.sidebar a.active');
    var id=act?act.getAttribute('href').slice(1):'hero';
    return ids.indexOf(id);
  }
  function goLesson(delta){
    var ids=lessonIds();if(!ids.length)return;
    var i=currentIndex();
    var n=i<0?(delta>0?0:ids.length-1):Math.max(0,Math.min(ids.length-1,i+delta));
    location.hash='#'+ids[n];closeDrawer();
  }

  var fsSteps=[1,1.12,1.24],fsIdx=0;
  function cycleFont(){
    fsIdx=(fsIdx+1)%fsSteps.length;
    html.style.fontSize=(16*fsSteps[fsIdx])+'px';
    var b=$('[data-act="font"]');if(b)b.textContent=fsIdx===2?'A-':'A+';
  }
  function toggleTheme(){
    var d=html.getAttribute('data-theme')==='dark'?'light':'dark';
    html.setAttribute('data-theme',d);
  }

  document.addEventListener('click',function(e){
    var t=e.target;
    while(t&&t!==document&&!t.getAttribute){t=t.parentNode}
    if(!t||t===document)return;
    var act=t.getAttribute('data-act');
    if(!act){
      var a=t.closest?t.closest('a[href^="#"]'):null;
      if(a){closeDrawer()}
      return;
    }
    if(act==='menu'){openDrawer();return}
    if(act==='favs'){openDrawer();var fl=$('#favList');if(fl)setTimeout(function(){if(fl.scrollIntoView)fl.scrollIntoView({block:'start'})},80);return}
    if(act==='close'){closeDrawer();return}
    if(act==='prev'){goLesson(-1);return}
    if(act==='next'){goLesson(1);return}
    if(act==='top'){window.scrollTo(0,0);closeDrawer();return}
    if(act==='h1fun'){
      var h1=$('#heroH1');if(!h1)return;
      var orig=h1.getAttribute('data-origin');
      if(!orig){orig=h1.textContent.trim();h1.setAttribute('data-origin',orig)}
      var near='你离评测内行更近了';
      var on=h1.getAttribute('data-mode')==='1';
      if(on){h1.setAttribute('data-mode','0');h1.classList.remove('mode-near');h1.textContent=orig;}
      else{h1.setAttribute('data-mode','1');h1.classList.add('mode-near');h1.textContent=near;}
      return;
    }
    if(act==='font'){cycleFont();return}
    if(act==='theme'){toggleTheme();return}
  });
  onScroll();
}());



/* ===== 断点续读 + 自测（追加到 app.js / 内联脚本末尾） ===== */
/* 全站统一课程名解析器：任何 section id → 面向用户的课名（与目录完全一致） */
window.__lessonName=function(id){
  var a=document.querySelector('.sidebar a[href="#'+id+'"] .lbl');
  if(a)return a.textContent.trim();
  /* 兜底（理论上到不了）：直接读课头 */
  var sec=document.getElementById(id);
  if(sec){
    var num=sec.querySelector('.lesson-num'),h=sec.querySelector('h2');
    if(sec.id==='examroom'){
      /* 答题界面：跟随当前考试名 */
      var et=document.getElementById('examTitle');
      if(et)return et.textContent.trim();
    }
    if(num&&h)return num.textContent.trim()+' '+h.childNodes[0].textContent.trim();
    if(h)return h.textContent.trim();
  }
  return null;
};
(function(){
  'use strict';
  var KEY='aiagent_tutorial_progress_v1';
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  /* 容器 Storage 适配：等待远端时也保留本地新写入，ready 后统一合并重放。 */
  var QUIZ_TOTAL=$$('.quiz').length;
  var LAST_Q=$$('.quiz').reduce(function(m,b){return Math.max(m,Number(b.getAttribute('data-quiz'))||0)},0);
  var LEGACY_CORRECT=[1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1];
  var _mem={},storageReady=false,localDirty=false,pendingAnswers={},pendingReset=false;
  function normalize(o){
    var out={answers:{},pos:0,lesson:'c0',ts:0};
    if(!o||typeof o!=='object'||Array.isArray(o))return out;
    if(o.answers&&typeof o.answers==='object'&&!Array.isArray(o.answers)){
      Object.keys(o.answers).forEach(function(q){
        if(!/^(0|[1-9]\d*)$/.test(q))return;
        var v=o.answers[q],box=$('.quiz[data-quiz="'+q+'"]');
        if(box&&(v===true||v===false||v===1||v===0))out.answers[q]=(v===true||v===1);
      })
    }
    var pos=Number(o.pos),ts=Number(o.ts);
    if(isFinite(pos)&&pos>=0&&pos<=10000000)out.pos=pos;
    if(isFinite(ts)&&ts>=0&&ts<=9999999999999)out.ts=ts;
    if(typeof o.lesson==='string'&&$$('.lesson[id]').some(function(s){return s.id===o.lesson}))out.lesson=o.lesson;
    return out;
  }
  function correctFor(box,q){
    var raw=box.getAttribute('data-correct');
    var n=raw===null?LEGACY_CORRECT[q]:Number(raw);
    return Number.isInteger(n)&&n>=0&&n<$$('.q-opt',box).length?n:-1;
  }
  function read(){
    try{var r=localStorage.getItem(KEY);if(r)return normalize(JSON.parse(r))}catch(e){}
    return normalize(_mem[KEY]||{});
  }
  function replayAnswers(d){
    answers={};
    $$('.quiz').forEach(function(box){
      box.removeAttribute('data-done');
      $$('.q-opt',box).forEach(function(o){o.disabled=false;o.classList.remove('right','wrong')});
      var x=$('[data-exp]',box);if(x)x.hidden=true;
    });
    Object.keys(d.answers).forEach(function(q){
      var qn=Number(q),box=$('.quiz[data-quiz="'+q+'"]');
      if(!box)return;
      var correct=correctFor(box,qn),opts=$$('.q-opt',box);
      opts.forEach(function(o,idx){if(idx===correct)o.classList.add('right');o.disabled=true});
      box.setAttribute('data-done',d.answers[q]?'1':'0');
      var exp=$('[data-exp="'+qn+'"]',box);if(exp)exp.hidden=false;
      answers[qn]=d.answers[q];
    });
    updateScore();
    var egg=$('#egg');if(egg)egg.hidden=!d.answers[LAST_Q];
  }
  function mergeProgress(remote,local){
    var hasRemote=!!(remote&&typeof remote==='object'&&!Array.isArray(remote)&&remote.answers&&typeof remote.answers==='object'&&!Array.isArray(remote.answers));
    var r=normalize(remote),l=normalize(local),out=normalize(hasRemote?r:l);
    if(hasRemote){
      if(pendingReset)out.answers={};
      Object.keys(pendingAnswers).forEach(function(q){out.answers[q]=pendingAnswers[q]});
      if(localDirty){out.pos=l.pos;out.lesson=l.lesson;out.ts=l.ts}
    }
    return out;
  }
  function write(o,hydrating){
    state=normalize(o);_mem[KEY]=state;
    if(!storageReady&&!hydrating)localDirty=true;
    if(window.__cstore){window.__cstore.set(KEY,state)}
    else{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
  }
  function hydrateProgress(){
    if(!window.__cstore)return;
    window.__cstore.get(KEY,function(remote){
      var merged=mergeProgress(remote,state);
      replayAnswers(merged);write(merged,true);
      pendingAnswers={};pendingReset=false;localDirty=false;storageReady=true;
      showResume();
    })
  }
  var state=read(),timer=null,answers={};
  document.addEventListener('cstore-ready',hydrateProgress);
  if(window.__cstore)hydrateProgress();

  function lessonNow(){
    var y=window.scrollY+150,cur='c0';
    $$('.lesson[id]').forEach(function(s){if(s.offsetTop<=y)cur=s.id});
    return cur;
  }
  function save(){
    state.pos=window.scrollY; state.lesson=lessonNow(); state.ts=Date.now();
    write(state);
  }
  window.addEventListener('scroll',function(){
    if(timer)clearTimeout(timer);
    timer=setTimeout(save,400);
  },{passive:true});

  var bar=$('#resumeBar');
  function showResume(){
    if(!bar||!state.pos||state.pos<300)return;
    var t=$('#resumeText');
    if(t){
      var name=window.__lessonName(state.lesson||'c0');
      var time=state.ts?new Date(state.ts).toLocaleDateString('zh-CN'):'';
      t.textContent=name?('上次读到「'+name+'」 · '+time+'，要接着看吗？')
                        :('上次读到 '+time+'，要接着看吗？');
    }
    bar.classList.add('show');
  }
  setTimeout(showResume,600);

  /* 自测：答案和完成阈值均来自实际 DOM，避免不同课程共用固定题数。 */
  $$('.q-opt').forEach(function(b){
    b.addEventListener('click',function(){
      var q=Number(b.getAttribute('data-q')),i=Number(b.getAttribute('data-i'));
      var box=b.closest('.quiz');if(!box||box.getAttribute('data-done'))return;
      var correct=correctFor(box,q);if(correct<0)return;
      var opts=$$('.q-opt',box);
      opts.forEach(function(o,idx){
        if(idx===correct)o.classList.add('right');
        else if(idx===i)o.classList.add('wrong');
        o.disabled=true;
      });
      box.setAttribute('data-done',i===correct?'1':'0');
      var exp=$('[data-exp="'+q+'"]',box);if(exp)exp.hidden=false;
      answers[q]=i===correct;
      if(q===LAST_Q&&i===correct){var egg=$('#egg');if(egg)egg.hidden=false}
      if(window.__buzz)window.__buzz(i===correct?'light':'medium');
      state.answers[q]=i===correct;
      if(!storageReady)pendingAnswers[q]=i===correct;
      write(state);updateScore(true);
    });
  });
  function updateScore(live){
    var card=$('#scorecard');if(!card||!QUIZ_TOTAL)return;
    var done=Object.keys(answers).length,right=0;
    for(var k in answers){if(answers[k])right++}
    if(done<QUIZ_TOTAL){
      card.classList.remove('show');
      var ca0=$('#certActions');if(ca0)ca0.hidden=true;
      var gold0=$('#goldCard');if(gold0)gold0.hidden=true;
      return;
    }
    var firstShow=!card.classList.contains('show');
    card.classList.add('show');
    if(window.__showCertActions)window.__showCertActions(right,QUIZ_TOTAL);
    if(live&&firstShow&&right<QUIZ_TOTAL&&window.__buzz)window.__buzz('medium');
    var num=$('#scoreNum'),msg=$('#scoreMsg');
    if(num)num.textContent=right+'/'+QUIZ_TOTAL;
    if(msg){
      if(right>=Math.ceil(QUIZ_TOTAL*.9))msg.textContent='🏆 优秀！你已经掌握了可靠智能体的核心框架。';
      else if(right>=Math.ceil(QUIZ_TOTAL*.7))msg.textContent='👍 不错！主要概念都通了，个别点可以回看对应课程。';
      else if(right>=Math.ceil(QUIZ_TOTAL*.4))msg.textContent='📚 入门了！建议把错题对应的课程再读一遍。';
      else msg.textContent='🌱 别急，先通读一遍再来测，进步会很快。';
    }
  }
  /* 恢复已答题状态；延后一次让证书和金卡包装器完成安装。 */
  replayAnswers(state);
  setTimeout(function(){updateScore()},0);

  document.addEventListener('click',function(e){
    var t=e.target;if(!t||!t.getAttribute)return;
    var a=t.getAttribute('data-act');
    if(a==='resume-go'){
      window.scrollTo(0,state.pos||0);bar.classList.remove('show');
    }else if(a==='resume-close'){
      bar.classList.remove('show');state.pos=0;write(state);
    }else if(a==='retest'){
      $$('.quiz').forEach(function(b){b.removeAttribute('data-done');$$('.q-opt',b).forEach(function(o){o.disabled=false;o.classList.remove('right','wrong')});var x=$('[data-exp]',b);if(x)x.hidden=true});
      answers={};state.answers={};
      if(!storageReady){pendingReset=true;pendingAnswers={}}
      write(state);updateScore();
      var sc=$('#scorecard');if(sc)sc.classList.remove('show');
      var ca=$('#certActions');if(ca)ca.hidden=true;var egg=$('#egg');if(egg)egg.hidden=true;window.scrollTo(0,0);
    }
  });
}());
var NOTE_COVER_IMG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/* ===== 图解分享 + 证书三出口 + 记笔记（小红书容器 API，浏览器内安全降级）===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function xhs(){return (typeof window!=='undefined'&&window.xhs&&window.xhs.miniTool)?window.xhs.miniTool:null}
  function toast(msg){
    var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';
      t.style.cssText='position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(27,32,56,.92);color:#fff;font-size:.78rem;padding:10px 16px;border-radius:10px;z-index:999;max-width:80vw;text-align:center';
      document.body.appendChild(t)}
    t.textContent=msg;t.style.opacity='1';t.style.display='block';
    clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.opacity='0'},2200)
  }
  /* 场景检测：小红书容器 vs 浏览器（全局唯一判定入口） */
  function inXHS(){return !!(xhs()&&typeof xhs().postNote==='function')}
  /* 用图所在 DOM 截图：优先 html2canvas 思路不可用（无网络），改用 SVG 序列化 */
  function serializeFig(figEl){
    var svg=figEl.querySelector('svg');if(!svg)return null;
    var cap=figEl.parentElement?figEl.parentElement.querySelector('.cap'):null;
    var clone=svg.cloneNode(true);
    var vb=(svg.getAttribute('viewBox')||'0 0 760 420').split(/\s+/).map(Number);
    var W=vb[2]||760,H=vb[3]||420;
    clone.setAttribute('width',W);clone.setAttribute('height',H);
    var bg=getComputedStyle(document.body).getPropertyValue('background-color')||'#f5f6fa';
    var capText=cap?cap.textContent.trim():'Anthropic 教你评测新模型';
    var svgStr=new XMLSerializer().serializeToString(clone);
    var html='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+(H+88)+'">'+
      '<rect width="100%" height="100%" fill="'+(bg.trim()||'#fff')+'"/>'+
      '<foreignObject x="0" y="'+(H+18)+'" width="'+W+'" height="60">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" style="font:700 20px/1.5 -apple-system,system-ui,sans-serif;color:#5C5A55;text-align:center;padding:0 30px">'+capText+'</div>'+
      '</foreignObject><g>'+svgStr.replace(/<svg[^>]*>|<\/svg>/g,'')+'</g></svg>';
    return {svg:html,w:W,h:H+88}
  }
  function figToCanvas(figEl,cb){
    var info=serializeFig(figEl);
    if(!info){cb(null);return}
    var img=new Image();
    var svg64='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(info.svg);
    img.onload=function(){
      var pad=48,capH=110;
      var cv=document.createElement('canvas');
      cv.width=info.w+pad*2;cv.height=info.h+pad*2+capH;
      var ctx=cv.getContext('2d');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,cv.width,cv.height);
      var grad=ctx.createLinearGradient(0,0,cv.width,90);
      grad.addColorStop(0,'#D97757');grad.addColorStop(.5,'#B85C3C');grad.addColorStop(1,'#D97757');
      ctx.fillStyle=grad;ctx.fillRect(0,0,cv.width,6);
      ctx.drawImage(img,pad,pad+20,info.w,info.h);
      ctx.fillStyle='#191919';ctx.font='800 26px -apple-system,system-ui,sans-serif';
      ctx.textAlign='center';
      ctx.fillText('Anthropic 教你评测新模型',cv.width/2,info.h+pad+20+46);
      ctx.fillStyle='#8A8780';ctx.font='600 20px -apple-system,system-ui,sans-serif';
      ctx.fillText('零基础图解 · 我正在学',cv.width/2,info.h+pad+20+78);
      cb(cv)
    };
    img.onerror=function(){cb(null)};
    img.src=svg64
  }
  function writeTemp(mini,dataUrl,cb){
    if(mini&&typeof mini.writeTempFile==='function'){
      mini.writeTempFile({data:dataUrl},function(r){cb(r&&r.filePath?r.filePath:null)})
    }else cb(null)
  }
  /* 图解分享：小红书容器内 postNote；浏览器兜底=下载 png（含精修白框） */
  function applyFigShareMode(){
    var xs=inXHS();
    document.querySelectorAll('.fig-share').forEach(function(b){
      b.classList.toggle('alt-mode',!xs);
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(xs
        ?'<path d="M12 2C6.48 2 2 6.48 2 12c0 4.1 2.47 7.61 6 9.16-.08-.78-.16-1.97.03-2.82.17-.72 1.1-4.6 1.1-4.6s-.28-.56-.28-1.39c0-1.3.76-2.28 1.7-2.28.8 0 1.19.6 1.19 1.32 0 .8-.51 2.01-.78 3.13-.22.94.47 1.7 1.39 1.7 1.67 0 2.95-1.76 2.95-4.3 0-2.25-1.61-3.82-3.92-3.82-2.67 0-4.23 2-4.23 4.07 0 .8.31 1.67.7 2.14.08.09.09.18.07.27-.07.31-.24.98-.27 1.11-.04.18-.14.22-.33.13-1.25-.58-2.03-2.4-2.03-3.86 0-3.14 2.28-6.03 6.58-6.03 3.45 0 6.14 2.46 6.14 5.76 0 3.43-2.17 6.2-5.17 6.2-1.01 0-1.96-.53-2.29-1.15l-.62 2.37c-.22.87-.83 1.96-1.24 2.62.93.29 1.92.45 2.94.45 5.52 0 10-4.48 10-10S17.52 2 12 2z"/>'
        :'<path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/>')+'</svg>'+(xs?'分享':'存图');
      b.setAttribute('aria-label',xs?'分享这张图解':'下载这张图解');
    })
  }
  applyFigShareMode();
  document.addEventListener('cstore-ready',applyFigShareMode);
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-figshare]'):null;
    if(!b)return;
    var n=Number(b.getAttribute('data-figshare'));
    var fig=document.querySelector('.diagram[data-fig="'+n+'"]');
    if(!fig)return;
    var mini=xhs();
    figToCanvas(fig,function(cv){
      if(!cv){toast('这张图暂时无法处理');return}
      var url=cv.toDataURL('image/png');
      if(mini&&typeof mini.postNote==='function'){
        writeTemp(mini,url,function(fp){
          var media=fp?{url:fp}:{url:url};
          mini.postNote({
            title:'Anthropic 教你评测新模型',
            content:'学到这里卡住了？这张图讲明白了「'+(fig.closest('figure').querySelector('.cap')||{textContent:''}).textContent.replace(/^图\s*[\d\-]+\s*/,'').slice(0,60)+'」。零基础图解课，一起学。',
            pageType:'photo_publish',
            mediaInfo:{image_resources:[media]}
          }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('分享未完成，再试试')})
        })
      }else{
        /* 浏览器兜底：下载精修 png */
        var a=document.createElement('a');a.href=url;a.download='ai-agent-diagram-'+n+'.png';a.click();
        toast('已下载图解到本地')
      }
    })
  });
  /* 记笔记 FAB：仅小红书场景露出；浏览器隐藏（无对应能力，也不误导） */
  var fab=$('#noteFab');
  if(fab){
    if(!inXHS()){fab.style.display='none'}
    fab.addEventListener('click',function(){
      var mini=xhs();
      if(mini&&typeof mini.postNote==='function'){
        mini.postNote({
          title:'我的 AI 智能体学习笔记',
          content:'刚学完《Anthropic 教你评测新模型》，记点心得：',
          pageType:'photo_publish',
          mediaInfo:{image_resources:[{url:NOTE_COVER_IMG}]}
        }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('发布未完成，再试试')})
      }
    })
  }
})();


/* ===== 每课分享：小红书容器发笔记卡片（点卡片直达本课）；浏览器复制链接+推荐语 ===== */
(function(){
  'use strict';
  function $s(s){return document.querySelector(s)}
  function mini(){return (window.xhs&&window.xhs.miniTool)?window.xhs.miniTool:null}
  function inXHS(){var m=mini();return !!(m&&typeof m.postNote==='function')}
  function toast(msg){
    var t=$s('#toast');if(!t){t=document.createElement('div');t.id='toast';
      t.style.cssText='position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(27,32,56,.92);color:#fff;font-size:.78rem;padding:10px 16px;border-radius:10px;z-index:999;max-width:80vw;text-align:center';
      document.body.appendChild(t)}
    t.textContent=msg;t.style.opacity='1';t.style.display='block';
    clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.opacity='0'},2200)
  }
  function courseName(id){return (window.__lessonName&&window.__lessonName(id))||id}
  function recText(id){
    var name=courseName(id);
    return '我在学《Anthropic 教你评测新模型》，这篇「'+name+'」讲得特别透：图解+白话，零基础也能看懂。推荐你也看看 → '
  }
  var ICON_SHARE='<path d="M12 2C6.48 2 2 6.48 2 12c0 4.1 2.47 7.61 6 9.16-.08-.78-.16-1.97.03-2.82.17-.72 1.1-4.6 1.1-4.6s-.28-.56-.28-1.39c0-1.3.76-2.28 1.7-2.28.8 0 1.19.6 1.19 1.32 0 .8-.51 2.01-.78 3.13-.22.94.47 1.7 1.39 1.7 1.67 0 2.95-1.76 2.95-4.3 0-2.25-1.61-3.82-3.92-3.82-2.67 0-4.23 2-4.23 4.07 0 .8.31 1.67.7 2.14.08.09.09.18.07.27-.07.31-.24.98-.27 1.11-.04.18-.14.22-.33.13-1.25-.58-2.03-2.4-2.03-3.86 0-3.14 2.28-6.03 6.58-6.03 3.45 0 6.14 2.46 6.14 5.76 0 3.43-2.17 6.2-5.17 6.2-1.01 0-1.96-.53-2.29-1.15l-.62 2.37c-.22.87-.83 1.96-1.24 2.62.93.29 1.92.45 2.94.45 5.52 0 10-4.48 10-10S17.52 2 12 2z"/>';
  var ICON_LINK='<path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/>';
  function applyMode(){
    var xs=inXHS();
    document.querySelectorAll('.lsn-share').forEach(function(b){
      b.classList.toggle('xhs-mode',xs);
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(xs?ICON_SHARE:ICON_LINK)+'</svg>'+(xs?'分享':'分享课程');
      b.setAttribute('aria-label',xs?'分享这一课':'复制这一课的链接和推荐语');
    })
  }
  function build(){
    document.querySelectorAll('section.lesson[id]').forEach(function(sec){
      var id=sec.id;
      if(!/^c\d+$/.test(id))return;
      var head=sec.querySelector('.lesson-head');
      if(!head||head.querySelector('.lsn-share'))return;
      /* 分享按钮放进头部操作列，排在收藏按钮下方 */
      var act=head.querySelector('.head-actions');
      if(!act){act=document.createElement('div');act.className='head-actions';head.appendChild(act)}
      var fv=head.querySelector('.fav-btn');
      if(fv)act.appendChild(fv);
      var b=document.createElement('button');
      b.type='button';b.className='lsn-share';b.setAttribute('data-lsn',id);
      act.appendChild(b);
    });
    applyMode();
  }
  /* 复制三层兜底：异步 Clipboard → textarea+execCommand → 弹出手动复制框 */
  function legacyCopy(t){
    var ta=document.createElement('textarea');
    ta.value=t;ta.setAttribute('readonly','');
    ta.style.cssText='position:fixed;top:0;left:0;font-size:16px;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    var saved=[];
    try{var sel=window.getSelection&&window.getSelection();
      for(var i=0;i<sel.rangeCount;i++)saved.push(sel.getRangeAt(i))}catch(e){}
    ta.focus();ta.select();
    var ok=false;try{ok=document.execCommand('copy')}catch(e){}
    document.body.removeChild(ta);
    try{var sel2=window.getSelection&&window.getSelection();sel2.removeAllRanges();
      saved.forEach(function(r){sel2.addRange(r)})}catch(e){}
    if(!ok)throw new Error('copy failed');
  }
  function copyText(t){
    var p;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      p=navigator.clipboard.writeText(t).catch(function(){legacyCopy(t)})
    }else{
      p=new Promise(function(res,rej){try{legacyCopy(t);res()}catch(e){rej(e)}})
    }
    return p.catch(function(){manualCopy(t)})
  }
  function manualCopy(t){
    /* 终极兜底：弹层展示全文，用户长按/全选手动复制 */
    var old=$('#copyFallback');if(old)old.remove();
    var m=document.createElement('div');m.id='copyFallback';
    m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px';
    var box=document.createElement('div');
    box.style.cssText='background:#fff;border-radius:16px;max-width:340px;width:100%;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.25)';
    box.innerHTML='<p style="margin:0 0 10px;font-weight:800;font-size:.85rem;color:#191919">无法自动复制，请长按全选下面的文字</p>'+
      '<textarea readonly style="width:100%;height:110px;font-size:.8rem;line-height:1.6;padding:10px;border:1px solid #DCD7CB;border-radius:10px;color:#191919"></textarea>'+
      '<button type="button" style="margin-top:12px;width:100%;border:none;background:#B85C3C;color:#fff;font-weight:800;font-size:.8rem;padding:10px;border-radius:999px">关闭</button>';
    m.appendChild(box);document.body.appendChild(m);
    var ta2=box.querySelector('textarea');ta2.value=t;
    setTimeout(function(){ta2.focus();ta2.select()},80);
    box.querySelector('button').addEventListener('click',function(){m.remove()});
    m.addEventListener('click',function(e){if(e.target===m)m.remove()});
    throw new Error('manual copy shown');
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-lsn]'):null;
    if(!b)return;
    var id=b.getAttribute('data-lsn');
    var m=mini();
    if(inXHS()&&m){
      m.postNote({
        title:'看懂评测新模型 · '+courseName(id),
        content:recText(id),
        pageType:'photo_publish',
        mediaInfo:{image_resources:[{url:NOTE_COVER_IMG}]},
        miniToolSnapshotInfo:JSON.stringify({page:'lesson',lesson:id})
      }).then(function(){toast('已为你打开发布页，读者点卡片直达这一课')}).catch(function(){toast('分享未完成，再试试')})
    }else{
      var link=location.href.split('#')[0]+'#'+id;
      copyText(recText(id)+link)
        .then(function(){toast('课程链接和推荐语已复制，发给朋友即可直达这一课')})
        .catch(function(){/* 已弹出手动复制框，不再重复提示 */})
    }
  });
  /* 分享落地：?lesson=c5 直达对应课程 */
  function deepLink(){
    try{
      var q=new URLSearchParams(location.search);
      var id=q.get('lesson')||q.get('l');
      if(id&&/^c\d+$/.test(id)&&document.getElementById(id)){
        setTimeout(function(){
          var el=document.getElementById(id);
          if(el&&el.scrollIntoView)el.scrollIntoView({block:'start'});
          toast('已直达「'+courseName(id)+'」')
        },400);
      }
    }catch(e){}
  }
  build();
  deepLink();
  document.addEventListener('cstore-ready',applyMode);
})();

/* ===== 段位证书：Canvas 绘制（Anthropic 设计语言）+ 三出口 ===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function xhsMini(){return (window.xhs&&window.xhs.miniTool)?window.xhs.miniTool:null}
  function toast(msg){
    var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';
      t.style.cssText='position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(27,32,56,.92);color:#fff;font-size:.78rem;padding:10px 16px;border-radius:10px;z-index:999;max-width:80vw;text-align:center';
      document.body.appendChild(t)}
    t.textContent=msg;clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.opacity='0'},2400)
  }
  var GRADES=[
    {min:0, name:'入门学徒', sub:'Agent Novice'},
    {min:12, name:'架构学徒', sub:'Agent Apprentice'},
    {min:16, name:'可靠智能体工程师', sub:'Reliable Agent Engineer'},
    {min:13, name:'评测内行', sub:'Evals Insider'}
  ];
  function gradeOf(right){var g=GRADES[0];for(var i=0;i<GRADES.length;i++){if(right>=GRADES[i].min)g=GRADES[i]}return g}

  function drawCert(right,total,kind){
    var K=kind||'score';
    var W=900,H=1272; /* 3:4 */
    var cv=document.createElement('canvas');cv.width=W;cv.height=H;
    var ctx=cv.getContext('2d');
    /* 背景：纯净白 + 细网格 */
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(217,119,87,.08)';ctx.lineWidth=1;
    for(var x=60;x<W;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    for(var y=60;y<H;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    /* 顶部单色细条 */
    ctx.fillStyle='#D97757';ctx.fillRect(0,0,W,10)
    /* 边框 */
    ctx.strokeStyle='#DCD7CB';ctx.lineWidth=2;ctx.strokeRect(28,28,W-56,H-56);
    /* 认证字样 */
    ctx.textAlign='center';
    ctx.fillStyle='#5C5A55';ctx.font='700 26px -apple-system,system-ui,sans-serif';
    ctx.fillText('C E R T I F I C A T E',W/2,150);
    /* 项目名 */
    ctx.fillStyle='#191919';ctx.font='800 44px -apple-system,system-ui,sans-serif';
    ctx.fillText('六团队评测实战',W/2,235);
    var pg=ctx.createLinearGradient(160,0,W-160,0);
    pg.addColorStop(0,'#D97757');pg.addColorStop(.5,'#D97757');pg.addColorStop(1,'#D97757');
    ctx.fillStyle=pg;ctx.font='800 56px -apple-system,system-ui,sans-serif';
    ctx.fillText('评测新模型',W/2,305);
    /* 装饰分隔线 */
    var lg=ctx.createLinearGradient(140,0,W-140,0);
    lg.addColorStop(0,'rgba(217,119,87,0)');lg.addColorStop(.5,'#D97757');lg.addColorStop(1,'rgba(217,119,87,0)');
    ctx.fillStyle=lg;ctx.fillRect(140,345,W-280,3);
    /* 主标题 */
    ctx.fillStyle='#191919';ctx.font='800 72px -apple-system,system-ui,sans-serif';
    ctx.fillText('我看懂了',W/2,470);
    ctx.fillStyle='#C8643F';ctx.font='800 88px -apple-system,system-ui,sans-serif';
    ctx.fillText('六团队实战',W/2,580);
    /* 分数圆环（结课卡画绿色对勾章） */
    var cx=W/2,cy=790,R=110;
    if(K==='finish'){
      ctx.fillStyle='#5E8C6A';ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=16;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(cx-42,cy+8);ctx.lineTo(cx-10,cy+40);ctx.lineTo(cx+46,cy-32);ctx.stroke();
    }else{
      ctx.lineWidth=18;ctx.strokeStyle='#E3DFD5';
      ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
      var pct=right/total;
      var ring=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);
      if(K==='gold'){ring.addColorStop(0,'#D97757');ring.addColorStop(1,'#B85C3C')}
      else{ring.addColorStop(0,'#D97757');ring.addColorStop(1,'#C8643F')}
      ctx.strokeStyle=ring;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+Math.PI*2*pct);ctx.stroke();
      ctx.fillStyle='#191919';ctx.font='800 64px -apple-system,system-ui,sans-serif';
      ctx.fillText(right+'/'+total,cx,cy+10);
      ctx.fillStyle='#8A8780';ctx.font='600 22px -apple-system,system-ui,sans-serif';
      ctx.fillText('全书自测成绩',cx,cy+52);
    }
    /* 段位 */
    var g=K==='finish'?{name:'结课认证',sub:'Course Completed'}:gradeOf(right);
    ctx.fillStyle='#191919';ctx.font='800 46px -apple-system,system-ui,sans-serif';
    ctx.fillText(g.name,W/2,985);
    ctx.fillStyle='#8A8780';ctx.font='600 24px -apple-system,system-ui,sans-serif';
    ctx.fillText(g.sub,W/2,1024);
    /* 超越感金句 pill */
    var BEAT={finish:'AI 时代，你已超越 98% 的人',score:'AI 时代，你已超越 99% 的人',gold:'AI 时代，你已超越 99.9% 的人'}[K]||'AI 时代，你已超越 99% 的人';
    ctx.font='800 27px -apple-system,system-ui,sans-serif';
    var bw=ctx.measureText(BEAT).width+96;
    var pillFill=K==='gold'?'#fff6dd':(K==='finish'?'#EEF3EC':'#FBEDE6');
    var pillLine=K==='gold'?'#f4c95d':(K==='finish'?'#ceead6':'#F0D9CC');
    var pillText=K==='gold'?'#b8860b':(K==='finish'?'#188038':'#B85C3C');
    ctx.fillStyle=pillFill;
    if(ctx.roundRect){ctx.beginPath();ctx.roundRect(W/2-bw/2,1044,bw,58,29);ctx.fill();ctx.strokeStyle=pillLine;ctx.lineWidth=2;ctx.stroke()}
    else{ctx.fillRect(W/2-bw/2,1044,bw,58);ctx.strokeStyle=pillLine;ctx.lineWidth=2;ctx.strokeRect(W/2-bw/2,1044,bw,58)}
    ctx.fillStyle=pillText;ctx.fillText(BEAT,W/2,1082);
    /* 日期 */
    var d=new Date();
    var ds=d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月 '+d.getDate()+' 日';
    ctx.fillStyle='#5C5A55';ctx.font='600 24px -apple-system,system-ui,sans-serif';
    ctx.fillText(ds,W/2,1128);
    /* 底部品牌署名条 */
    ctx.fillStyle='#F7F5F0';
    if(ctx.roundRect){
      ctx.beginPath();ctx.roundRect(70,1150,W-140,70,20);ctx.fill();
      ctx.strokeStyle='#E3DFD5';ctx.lineWidth=2;ctx.stroke()
    }else{
      ctx.fillRect(70,1150,W-140,70);
      ctx.strokeStyle='#E3DFD5';ctx.lineWidth=2;ctx.strokeRect(70,1150,W-140,70)
    }
    ctx.fillStyle='#D97757';ctx.font='800 20px -apple-system,system-ui,sans-serif';
    ctx.fillStyle='#C8643F';
    ctx.fillStyle='#D9A441';
    ctx.fillStyle='#5E8C6A';
    ctx.fillStyle='#191919';ctx.font='700 24px -apple-system,system-ui,sans-serif';
    ctx.fillText('小红书 @老王AI瞎bb · GitHub @laowang-ai-xbb',W/2+25,1180);
    ctx.fillStyle='#8A8780';ctx.font='600 19px -apple-system,system-ui,sans-serif';
    ctx.fillText('六团队评测实战中文图解版 · 已在 GitHub 开源',W/2+25,1208);
    return cv
  }

  var lastCert={right:0,total:document.querySelectorAll('.quiz').length||19};
  function showCertActions(right,total){
    lastCert={right:right,total:total};
    var bar=$('#certActions');if(bar)bar.hidden=false;
    /* 预生成相册 filePath，使写入调用能留在 click 手势回调第一层 */
    try{precacheCertFilePath(drawCert(right,total),xhsMini())}catch(e){}
    /* 场景化：晒成绩单/评论区打卡是小红书专属能力（发笔记/评论），容器内才露出；
       非小红书场景没有"晒"的通道，只保留保存证书，避免两个按钮都只会下载图 */
    var xs=!!(xhsMini()&&typeof xhsMini().postNote==='function');
    var note=$('#caNote'),com=$('#caComment');
    if(note)note.hidden=!xs;
    if(com)com.hidden=!xs;
  }

  /* 小红书安全规范 JS-MEDIA-001：相册写入调用须位于 click/tap 手势回调内。
     下面只做「画布 → filePath」的异步预取与浏览器兜底，不含任何相册写入调用。 */
  var _certFp=null;
  function precacheCertFilePath(cv,mini){
    var url=cv.toDataURL('image/png');
    if(mini&&typeof mini.writeTempFile==='function'){
      mini.writeTempFile({data:url},function(r){_certFp=r&&r.filePath?r.filePath:url})
    }else _certFp=url
  }
  function browserSave(cv){
    var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='ai-agent-certificate.png';a.click();
    toast('已保存证书（浏览器演示模式）')
  }
  function postCertNote(cv,mini){
    var url=cv.toDataURL('image/png');
    if(mini&&typeof mini.postNote==='function'){
      var send=function(fp){
        mini.postNote({
          title:'我看懂了怎么评测新模型',
          content:'在《Anthropic 教你评测新模型》全书自测拿到 '+lastCert.right+'/'+lastCert.total+'，段位：评测内行。零基础图解课，你也来试试。',
          pageType:'photo_publish',
          mediaInfo:{image_resources:[{url:fp||url}]}
        }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('发布未完成，再试试')})
      };
      if(typeof mini.writeTempFile==='function'){
        mini.writeTempFile({data:url},function(r){send(r&&r.filePath?r.filePath:null)})
      }else send(null)
    }else{
      var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='ai-agent-certificate.png';a.click();
      toast('浏览器演示模式：已下载证书图')
    }
  }
  function commentCert(cv,mini){
    if(!(mini&&typeof mini.interactionOpenApi==='function')){
      if(!inXHS()){toast('评论区打卡在小红书 App 内可用；证书图已为你下载');
        var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='ai-agent-certificate.png';a.click();
        return}
      toast('需要小红书 9.49+ 才能评论打卡');return}
    var url=cv.toDataURL('image/png');
    var send=function(fp){
      mini.interactionOpenApi({
        payload:{
          action:'post_comment',
          content:'我用 '+lastCert.right+'/'+lastCert.total+' 学会造 AI 智能体，你也来测测',
          media_bean: fp?[{media_type:'image',cover_image_url:fp}]:undefined,
          miniToolSnapshotInfo: JSON.stringify({page:'scorecard',score:lastCert.right})
        },
        saveToAlbum:false
      }).then(function(r){toast(r&&r.routed?'评论区见！':'未完成打卡')}).catch(function(){toast('打卡未完成，再试试')})
    };
    if(typeof mini.writeTempFile==='function'){
      mini.writeTempFile({data:url},function(r){send(r&&r.filePath?r.filePath:null)})
    }else send(null)
  }

  function bindCert(){
    var note=$('#caNote'),com=$('#caComment'),alb=$('#caAlbum');
    if(!note)return;
    var get=function(){return drawCert(lastCert.right,lastCert.total)};
    note.addEventListener('click',function(){postCertNote(get(),xhsMini())});
    com.addEventListener('click',function(){commentCert(get(),xhsMini())});
    alb.addEventListener('click',function(){
      var mini=xhsMini(),cv=get(),fp;
      if(mini&&typeof mini.saveImageToPhotosAlbum==='function'){
        fp=_certFp||cv.toDataURL('image/png');
        mini.saveImageToPhotosAlbum({filePath:fp}).then(function(){toast('已保存到相册')}).catch(function(){toast('保存失败，请重试')})
      }else browserSave(cv)
    });
  }
  bindCert();

  /* ===== 三卡分享：结课卡/成绩单/满分金卡 ===== */
  var SHARE_COPY={
    finish:{title:'我的结课认证 · Anthropic 评测图解课',content:'我看完《Anthropic 教你评测新模型》全部课程，拿到结课认证！AI 时代，我已超越 98% 的人。零基础图解课，你也来。'},
    score:{title:'我的成绩单 · Anthropic 评测图解课',content:'《Anthropic 教你评测新模型》全书自测成绩出炉！AI 时代，我已超越 99% 的人。你也来测测。'},
    gold:{title:'满分金卡 · Anthropic 评测图解课',content:'满分！《Anthropic 教你评测新模型》金卡到手，AI 时代，我已超越 99.9% 的人'}
  };
  function wt2(m,url,cb){
    if(m&&typeof m.writeTempFile==='function'){m.writeTempFile({data:url},function(r){cb(r&&r.filePath?r.filePath:null)})}
    else cb(null)
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-certshare]'):null;
    if(!b)return;
    var kind=b.getAttribute('data-certshare');
    var total=document.querySelectorAll('.quiz').length||lastCert.total;
    var p=kind==='finish'?{r:total,t:total}:{r:lastCert.right,t:lastCert.total};
    var cv=drawCert(p.r,p.t,kind);
    var m=xhsMini();
    var url=cv.toDataURL('image/png');
    if(m&&typeof m.postNote==='function'){
      wt2(m,url,function(fp){
        m.postNote({title:SHARE_COPY[kind].title,content:SHARE_COPY[kind].content,pageType:'photo_publish',
          mediaInfo:{image_resources:[{url:fp||url}]},
          miniToolSnapshotInfo:JSON.stringify({page:'scorecard',kind:kind})
        }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('分享未完成，再试试')})
      })
    }else{
      /* 非小红书场景：引导保存图片；写入调用在本 click 回调第一层 */
      var mini=m;
      if(mini&&typeof mini.saveImageToPhotosAlbum==='function'){
        mini.saveImageToPhotosAlbum({filePath:cv.toDataURL('image/png')}).then(function(){toast('已保存到相册')}).catch(function(){toast('保存失败，请重试')})
      }else browserSave(cv)
      toast('分享图已保存到本地，快去发出去吧')
    }
  });
  window.__showCertActions=showCertActions;
})();


/* ===== 小红书容器适配层：版本/Storage/振动/避让（浏览器安全降级）===== */
(function(){
  'use strict';
  var mini = (window.xhs && window.xhs.miniTool) ? window.xhs.miniTool : null;

  /* --- 版本探测（同步优先，异步回退）--- */
  function readBV(lo){
    var env = lo && lo.miniToolEnv;
    return Number(env && env.buildVersion) || 0;
  }
  function clientVersion(bv){ return Math.floor((Number(bv)||0)/1000) }
  var _ver = clientVersion(readBV(window.xhs && window.xhs.launchOptions));
  function versionReady(){ return _ver > 0 }
  if(!versionReady() && mini && typeof mini.getLaunchOptions==='function'){
    try{
      var p = mini.getLaunchOptions();
      if(p && typeof p.then==='function'){
        p.then(function(lo){ _ver=clientVersion(readBV(lo));upgradeStorage() }).catch(function(){})
      }else if(p && typeof p.then!=='function' && p){
        /* 部分实现走回调风格 */
      }
    }catch(e){}
  }
  function atLeast(v){ return versionReady() ? _ver>=v : false }

  /* --- Storage 适配：9.46+ 容器 Storage；低版本/浏览器 localStorage --- */
  var _mem = {};
  function sSet(k,v){
    try{ localStorage.setItem(k, JSON.stringify(v)) }catch(e){}
  }
  function sGet(k){
    try{ var r = localStorage.getItem(k); return r?JSON.parse(r):null }catch(e){ return null }
  }
  var CONTAINER_STORAGE=false,storageUpgrading=false;
  function upgradeStorage(){
    if(window.__cstore||storageUpgrading||!mini||!atLeast(946)||typeof mini.setStorage!=='function'||typeof mini.getStorage!=='function')return;
    storageUpgrading=true;CONTAINER_STORAGE=true;
    window.__cstore={
      get:function(k,cb){
        try{
          mini.getStorage({key:k},function(r){
            var d=null;
            if(r&&typeof r.data==='string'&&r.data){try{d=JSON.parse(r.data)}catch(e){}}
            else if(r&&r.data&&typeof r.data==='object')d=r.data;
            cb(d)
          })
        }catch(e){cb(null)}
      },
      set:function(k,v,cb){
        try{mini.setStorage({key:k,data:JSON.stringify(v)},cb||function(){})}
        catch(e){if(cb)cb(null)}
      }
    };
    /* 进度与收藏各自读取最新本地状态、合并等待期间的写入并回写，两个 key 都完成迁移。 */
    document.dispatchEvent(new CustomEvent('cstore-ready'))
  }
  upgradeStorage();

  /* --- 振动：9.50+ vibrateShort --- */
  window.__buzz = function(kind){
    if(!mini || typeof mini.vibrateShort!=='function') return;
    if(!atLeast(950)) return;
    try{ mini.vibrateShort({type: kind==='heavy'?'heavy':(kind==='light'?'light':'medium')}) }catch(e){}
  };

})();


/* ===== 高分彩蛋（全部课内自测满分金色卡）===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  var TOTAL=$$('.quiz').length||19;
  function goldCard(){
    var host=$('#goldCard');
    if(host)return host;
    var d=document.createElement('div');
    d.id='goldCard';d.className='cert-card gold';d.hidden=true;
    d.innerHTML='<div class="cert-top" aria-hidden="true"></div><div class="cert-body">'+
      '<div class="cert-star" aria-hidden="true">A</div>'+
      '<div class="cert-kicker">PERFECT SCORE · 满分荣耀</div>'+
      '<h3>满分！你已经摸到评测内行的门了</h3>'+
      '<p class="cert-name">Anthropic 教你评测新模型</p>'+
      '<p>'+TOTAL+' 题全对。这份图解课的所有要点，你已经一个不落地收进了脑子里。</p>'+
      '<div class="cert-beat">🏆 AI 时代，你已超越 99.9% 的人</div><br><button type="button" class="cert-share" data-certshare="gold">📤 分享满分卡</button>'+
      '<div class="cert-seal">满分 · 金卡</div></div>';
    var anchor=$('#certActions');
    if(anchor&&anchor.parentElement){anchor.parentElement.insertBefore(d,anchor.nextSibling)}
    else{document.querySelector('.main').appendChild(d)}
    return d
  }
  window.__showGold=function(right,total){
    if(right>=total){
      var c=goldCard();c.hidden=false;
      if(window.__buzz)window.__buzz('heavy');
    }else{
      var c=$('#goldCard');if(c)c.hidden=true;
    }
  };
  var _orig=window.__showCertActions;
  window.__showCertActions=function(right,total){
    if(_orig)_orig(right,total);
    window.__showGold(right,total)
  };
})();


/* ===== 按课收藏 ===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  var KEY='aiagent_tutorial_favs_v1';
  var _mem={},favStorageReady=false,pendingFavs={};
  function normalizeFavs(o){
    var out={};
    if(!o||typeof o!=='object'||Array.isArray(o))return out;
    Object.keys(o).forEach(function(id){
      var sec=/^c\d+$/.test(id)?document.getElementById(id):null;
      if(sec&&sec.classList.contains('lesson')&&typeof o[id]==='string')out[id]=o[id].slice(0,200);
    });
    return out;
  }
  function read(){
    try{var r=localStorage.getItem(KEY);if(r)return normalizeFavs(JSON.parse(r))}catch(e){}
    return normalizeFavs(_mem[KEY]||{});
  }
  function write(o,hydrating){
    favs=normalizeFavs(o);_mem[KEY]=favs;
    if(window.__cstore){window.__cstore.set(KEY,favs)}
    else{try{localStorage.setItem(KEY,JSON.stringify(favs))}catch(e){}}
  }
  function mergeFavs(remote,local){
    var hasRemote=!!(remote&&typeof remote==='object'&&!Array.isArray(remote));
    var out=normalizeFavs(hasRemote?remote:local);
    Object.keys(pendingFavs).forEach(function(id){
      if(pendingFavs[id]===null)delete out[id];else out[id]=pendingFavs[id];
    });
    return out;
  }
  function hydrateFavs(){
    if(!window.__cstore)return;
    window.__cstore.get(KEY,function(remote){
      var merged=mergeFavs(remote,favs);
      write(merged,true);pendingFavs={};favStorageReady=true;
      renderBtns();renderList();
    })
  }
  var favs=read();
  document.addEventListener('cstore-ready',hydrateFavs);
  if(window.__cstore)hydrateFavs();

  function lessonOf(sec){return sec.closest('.lesson')}
  function labelOf(sec){
    var num=sec.querySelector('.lesson-num');
    var h=sec.querySelector('h2');
    return (num?num.textContent.trim():'')+' '+(h?h.childNodes[0].textContent.trim().slice(0,18):'')
  }
  function renderBtns(){
    $$('.lesson[id]').forEach(function(sec){
      if(!/^c\d+$/.test(sec.id))return;
      var head=sec.querySelector('.lesson-head');
      if(!head)return;
      var id=sec.id;
      var b=head.querySelector('.fav-btn');
      var on=!!favs[id];
      if(!b){
        b=document.createElement('button');
        b.type='button';b.dataset.lid=id;
        b.setAttribute('aria-label','收藏本课');
        b.addEventListener('click',function(){
          if(favs[id]){delete favs[id]}else{favs[id]=labelOf(sec)}
          if(!favStorageReady)pendingFavs[id]=favs[id]||null;
          write(favs);renderBtns();renderList();
          if(window.__buzz)window.__buzz(favs[id]?'medium':'light');
        });
        /* 收藏按钮放进头部操作列（收藏在上，分享在下） */
        var act=head.querySelector('.head-actions');
        if(!act){act=document.createElement('div');act.className='head-actions';head.appendChild(act)}
        act.insertBefore(b,act.firstChild);
      }
      var wanted='fav-btn'+(on?' on':'');
      if(b.className!==wanted){b.className=wanted}
      var htmlFv='<span class="fv">'+(on?'★':'☆')+'</span>'+(on?'已收藏':'收藏');
      if(b.innerHTML!==htmlFv){b.innerHTML=htmlFv}
    })
  }
  function sortedFavIds(){
    return Object.keys(favs).sort(function(a,b){return parseInt(a.slice(1),10)-parseInt(b.slice(1),10)});
  }
  function appendFavLinks(host,ids){
    ids.forEach(function(id){
      var a=document.createElement('a');
      a.href='#'+id;a.textContent=favs[id]||id;host.appendChild(a);
    })
  }
  function renderList(){
    var ids=sortedFavIds(),host=$('#favList');
    if(host){
      host.textContent='';
      var h=document.createElement('h5');h.textContent='我的收藏'+(ids.length?'（'+ids.length+'）':'');host.appendChild(h);
      if(!ids.length){
        var empty=document.createElement('a');empty.style.color='var(--faint)';
        empty.textContent='还没有收藏，学习时点「☆ 收藏」把课存进来';host.appendChild(empty);
      }else appendFavLinks(host,ids);
    }
    /* 首页收藏面板（章节测试前）同步；持久化标题只作为纯文本进入 DOM。 */
    var panel=$('#favPanelList'),title=$('#favPanelTitle');
    if(panel){
      panel.textContent='';
      if(title){
        title.textContent='⭐ 我的收藏'+(ids.length?'（'+ids.length+'）':'');
        if(window.__lessonName){
          var hint=document.createElement('span');
          hint.style.cssText='font-weight:700;font-size:.68rem;color:var(--faint)';
          hint.textContent=' 点击直达课程';title.appendChild(hint);
        }
      }
      if(!ids.length){
        var blank=document.createElement('span');blank.className='fav-empty';
        blank.textContent='还没有收藏。在学习中点课程标题旁的「☆ 收藏」，就能把课存到这里。';panel.appendChild(blank);
      }else appendFavLinks(panel,ids);
    }
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest?e.target.closest('#favList a'):null;
    if(a){var sb=$('.sidebar');if(sb)sb.classList.remove('open')}
  });
  function init(){
    var sb=$('.sidebar nav');
    if(sb&&!$('#favList')){
      var d=document.createElement('div');d.className='fav-list';d.id='favList';
      /* 收藏列表放目录标题正下方（原在侧栏最底部） */
      sb.parentElement.insertBefore(d,sb);
    }
    renderBtns();renderList();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
  window.addEventListener('load',function(){if(!$('#favList'))init()});
})();


/* ===== 互动模拟器 ×3（判定规则全部来自）===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  function buzz(k){if(window.__buzz)window.__buzz(k)}

  /* --- 模拟器 1：模型 vs 代码（ §1：确定的归代码，模糊的归模型）--- */
  var S1=[
    {t:'算一笔订单的总金额', ok:'code', why:'金额必须分毫不差，代码算 100 万次都一样'},
    {t:'理解用户想干什么', ok:'model', why:'人类意图是模糊的，正是模型擅长的'},
    {t:'从工单里提取关键信息', ok:'model', why:'文本千变万化，需要模型的理解力'},
    {t:'校验密码格式是否合规', ok:'code', why:'规则写死，代码检查是确定的'},
    {t:'把钱从 A 账户转到 B 账户', ok:'code', why:'动钱的副作用必须由代码精确执行，不能让模型自由发挥'},
    {t:'判断客服留言的语气是否焦急', ok:'model', why:'语气判断是语义理解，没有唯一正确答案'}
  ];
  function initS1(){
    var host=$('#sim1Items');if(!host)return;
    var pool=S1.map(function(x,i){return x});
    var order=pool.map(function(x,i){return i});
    order.sort(function(){return Math.random()-.5});
    host.innerHTML='';
    order.forEach(function(idx){
      var it=S1[idx];
      var b=document.createElement('button');
      b.type='button';b.className='sim-item';b.textContent=it.t;
      b.addEventListener('click',function(){
        if(b.disabled)return;
        var pick=(this===null)?'':'';
        b.disabled=true;
        var to=$('#sim1'+(it.ok==='code'?'Code':'Model'));
        if(to)to.appendChild(b);
        /* 判定：点它时就已经分筐——这里改为点任务后弹两个选择 */
      });
      var wrap=document.createElement('div');
      b.addEventListener('click',function handler(e){});
      host.appendChild(b);
    });
    /* 改为点任务后选筐 */
    $$('#sim1Items .sim-item').forEach(function(b,i){
      b.addEventListener('click',function(){
        if(b.disabled)return;
        var idx=Number(b.getAttribute('data-i'));
        var it=S1[idx];
        var pick=prompt2(it.ok);
        function prompt2(){return null}
        /* 简化：按钮自带两个小按钮 */
      });
    });
    /* 简化交互：每个任务点开后出现「代码」「模型」二选一 */
    host.innerHTML='';
    order.forEach(function(idx){
      var it=S1[idx];
      var row=document.createElement('div');
      row.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px';
      var b=document.createElement('button');
      b.type='button';b.className='sim-item';b.textContent=it.t;b.setAttribute('data-i',idx);
      var bc=document.createElement('button');
      bc.type='button';bc.className='sim-item';bc.textContent='→ 代码';
      var bm=document.createElement('button');
      bm.type='button';bm.className='sim-item';bm.textContent='→ 模型';
      bc.style.display='none';bm.style.display='none';
      b.addEventListener('click',function(){bc.style.display='';bm.style.display=''});
      function answer(which){
        if(bc.disabled)return;
        bc.disabled=true;bm.disabled=true;b.disabled=true;
        var ok=which===it.ok;
        var target=which==='code'?bc:bm;
        target.classList.add(ok?'right':'wrong');
        var note=$('#sim1Note');
        if(note)note.innerHTML=(ok?'✓ ':'✕ ')+it.t+'：'+it.why+(ok?'':'<br>原则：确定的事交给代码，模糊的事交给模型。');
        buzz(ok?'light':'medium');
      }
      bc.addEventListener('click',function(){answer('code')});
      bm.addEventListener('click',function(){answer('model')});
      row.appendChild(b);row.appendChild(bc);row.appendChild(bm);
      host.appendChild(row);
    })
  }

  /* --- 模拟器 2：扇出并行（ §5：独立步骤并行跑）--- */
  function initS2(){
    var seq=$('#sim2Seq'),par=$('#sim2Par');
    if(!seq)return;
    var bars=['#sim2A','#sim2B','#sim2C'].map(function(x){return $(x)});
    function reset(){bars.forEach(function(b){b.style.transition='none';b.style.width='0'});void document.body.offsetWidth;bars.forEach(function(b){b.style.transition='width .5s'})}
    function runSequential(){
      reset();
      bars.forEach(function(b,i){setTimeout(function(){b.style.width='100%'},i*1000)});
      var n=$('#sim2Note');
      if(n)n.innerHTML='⏱ 串行：3 秒。每个查询等上一个做完才开始——慢。';
    }
    function runParallel(){
      reset();
      bars.forEach(function(b){setTimeout(function(){b.style.width='100%'},50)});
      var n=$('#sim2Note');
      if(n)n.innerHTML='扇出并行：1 秒。三个独立查询同时跑——快 3 倍，结果不变。';
    }
    seq.addEventListener('click',function(){runSequential();buzz('light')});
    par.addEventListener('click',function(){runParallel();buzz('light')});
  }

  /* --- 模拟器 3：循环预算（ §6：预算/上限/可衡量目标）--- */
  function initS3(){
    var go=$('#sim3Go'),brake=$('#sim3Brake');
    if(!go)return;
    var n=0,cost=0,tm=null,braked=false;
    function paint(){
      var nn=$('#sim3N'),cc=$('#sim3Cost');
      if(nn)nn.textContent=n;
      if(cc){cc.textContent='¥'+cost.toFixed(2);cc.classList.toggle('ok',braked)}
    }
    function tick(){
      if(braked)return;
      n++;cost+=3.5;paint();
      tm=setTimeout(tick,700);
      var note=$('#sim3Note');
      if(note&&n>=8)note.innerHTML='🔥 还在烧钱！没装刹车的循环不会自己停。点「装上预算刹车」救它。';
    }
    go.addEventListener('click',function(){
      if(tm)clearTimeout(tm);
      n=0;cost=0;braked=false;paint();
      var b=$('#sim3Brake');if(b)b.disabled=false;
      tm=setTimeout(tick,700);
      var note=$('#sim3Note');
      if(note)note.innerHTML='循环跑起来了，每轮 ¥3.50……它不会自己停，因为没人给它设上限。';
      buzz('medium')
    });
    brake.addEventListener('click',function(){
      braked=true;if(tm)clearTimeout(tm);paint();
      var b=$('#sim3Brake');if(b)b.disabled=true;
      var note=$('#sim3Note');
      if(note)note.innerHTML='🛑 已停：成本上限 ¥20 触发，第 '+(Math.ceil(20/3.5))+' 轮刹车。每个循环都要有预算、最大迭代次数和可客观检查的成功条件。';
      buzz('light')
    });
    brake.disabled=true;
  }

  function init(){initS1();initS2();initS3()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
})();

/* ===== 术语链接交互：点击 → 泡泡显示术语卡解释 ===== */
(function(){
  'use strict';
  var TERMS={"评测":{"en":"Eval","df":"给 AI 出的考试：给输入、定标准、看输出好不好"},"公开跑分":{"en":"Benchmark","df":"厂商统一考卷的分数，只能帮你挑模型"},"跑分饱和":{"en":"Benchmark saturation","df":"模型把公开考卷快考满分了，分数差距没意义"},"基础设施噪声":{"en":"Infrastructure noise","df":"跑分差异可能来自机器环境抖动，不是模型变强"},"SWE-bench Pro":{"en":"SWE-bench Pro","df":"真实软件工程任务的公开评测集"},"Effort 档位":{"en":"Effort setting","df":"模型答题前花多少功夫推理、检查、探索的设置"},"推理预算":{"en":"Reasoning budget","df":"模型花在「想」上的 token，档位越高花得越多"},"Token":{"en":"Token","df":"模型计费和计量的文字单位，约等于一个词的碎片"},"输出 token":{"en":"Output tokens","df":"模型回答产出的 token 数，直接决定成本"},"智能体轮次":{"en":"Agent turns","df":"智能体干活时「想一步、动一手」的回合数"},"评测套件":{"en":"Eval suite","df":"为一类能力出的一整套考题"},"任务":{"en":"Task","df":"一道有明确输入和成功标准的考题"},"尝试":{"en":"Trial","df":"同一道题跑一次；模型输出有随机性，要多跑几次"},"评分器":{"en":"Grader","df":"给模型表现打分的逻辑"},"评分标准":{"en":"Grading criteria","df":"判「好」的具体条款，一道题配一堆"},"加权评分":{"en":"Weighted criteria","df":"每条标准带权重，重要的占分多"},"评分量规":{"en":"Rubric","df":"专家写好的打分规则清单"},"陷阱项":{"en":"Trap","df":"量规里专门罚「自信编造」的条款"},"参考答案":{"en":"Reference answer","df":"出题人写的标准答案"},"领域专家":{"en":"Domain expert","df":"真正干这行的人，出题和定标准靠他们"},"独立复核":{"en":"Independent audit","df":"另一批资深人士交叉检查评分标准"},"开放书评测":{"en":"Open-book eval","df":"允许模型带工具查资料作答，像真实上班"},"通过率":{"en":"Pass rate","df":"考过的比例，最基础也最不够用的指标"},"延迟":{"en":"Latency","df":"模型出结果要等多久"},"成本":{"en":"Cost","df":"这次调用花了多少钱"},"一致性":{"en":"Consistency","df":"同一题重复跑，结果稳不稳定"},"方差":{"en":"Variance","df":"结果的波动幅度，方差大就不可信"},"漏报":{"en":"Miss","df":"有 bug 没抓到"},"误报":{"en":"False alarm","df":"没 bug 却喊有 bug"},"默认档位":{"en":"Default effort","df":"日常干活时给模型设的常用档位"},"质量标准":{"en":"Quality bar","df":"你的工作能接受的最低水准"},"业务分析三问":{"en":"Three questions","df":"算得对吗／证据与假设分清了吗／撑得起建议吗"},"纳秒时间戳":{"en":"Nanosecond timestamp","df":"精确到十亿分之一秒的交易时间标记"},"浮点数":{"en":"Floating-point","df":"编程里存小数的格式，大整数会丢精度"},"舍入误差":{"en":"Rounding error","df":"转浮点时丢掉的精度，会造出假规律"},"数据源":{"en":"Data feed","df":"持续推送的市场数据流"},"Alpha 建模":{"en":"Alpha modeling","df":"研究怎么从市场数据里找赚钱规律"},"组合优化":{"en":"Portfolio optimization","df":"决定资金怎么分配到各类资产"},"评测饱和":{"en":"Eval saturation","df":"考题人人满分，考卷失去区分度"},"任务退役":{"en":"Retire tasks","df":"把全员通过的题撤下考场"},"Harness":{"en":"Harness","df":"让模型当上智能体的脚手架：指令＋工具＋循环"},"交付物":{"en":"Deliverable","df":"模型产出的最终成果物，比如审阅报告"},"判定质量":{"en":"Judged quality","df":"由评审按标准打分得出的质量"},"评测维护":{"en":"Eval upkeep","df":"像养工具一样定期修考评测本身"},"BigFinance Bench":{"en":"BigFinance Bench","df":"Rogo 出的 928 道金融研究大考卷"},"估值":{"en":"Valuation","df":"算一家公司值多少钱"},"可比公司":{"en":"Comparables","df":"拿相似公司做参照的估值方法"},"并购":{"en":"M&A","df":"收购与合并交易的分析"}};
  var pop=null, cur=null;
  function ensurePop(){
    if(pop)return pop;
    pop=document.createElement('div');pop.className='term-pop';pop.id='termPop';
    document.body.appendChild(pop);return pop;
  }
  function closePop(){
    if(pop){pop.classList.remove('show');cur=null}
    document.removeEventListener('click',onDoc,false);
  }
  function onDoc(e){
    var tg=e.target;
    if(cur&&(cur.contains(tg)||(pop&&pop.contains(tg))))return;
    closePop();
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('.term-link'):null;
    if(!t)return;
    /* 仅课程正文（课节内、非试题区）弹出解释；术语速查表与测试题不加此能力 */
    var sec=t.closest('section.lesson');
    if(!sec||!/^c\d+$/.test(sec.id||''))return;
    if(t.closest('.quiz'))return;
    e.preventDefault();
    var term=t.getAttribute('data-term');
    var d=TERMS[term];
    if(!d)return;
    if(cur===t){closePop();return}
    closePop();
    cur=t;
    var p=ensurePop();
    p.innerHTML='<div class="tp-nm">'+term+(d.en?'<span class="en">'+d.en+'</span>':'')+'</div>'+
      '<div class="tp-df"><b>'+d.df+'</b></div>'+
      '<a href="#gloss">查看完整术语速查表 →</a>';
    var r=t.getBoundingClientRect();
    p.classList.add('show');
    var pw=p.offsetWidth, ph=p.offsetHeight;
    var left=Math.max(10,Math.min(window.innerWidth-pw-10,r.left+r.width/2-pw/2));
    var top=r.top-ph-10;
    if(top<70)top=r.bottom+10;
    p.style.left=left+'px';
    p.style.top=top+'px';
    setTimeout(function(){document.addEventListener('click',onDoc)},0);
  });
  window.addEventListener('scroll',function(){if(cur)closePop()},{passive:true});
})();


var QUIZ_BANK={"board1":{"chapters":[0,1,2,3,4],"items":[{"q":"官方文章总结的四条最佳实践，第一条是什么？","o":["先买一套评测平台","只看公开跑分排名","从真实工作搭评测","把全部任务自动化"],"a":2,"e":"✓ 四条实践：从真实工作搭评测、扫遍每个 effort 档位、多维打分、检查评测本身。","s":"Introduction"},{"q":"在 SWE-bench Pro 的一个子集上，两个模型各解出多少任务？","o":["Claude Opus 5.5 解出 89.9%，Claude Fable 5.2 解出 93%","Claude Opus 5.5 解出 93%，Claude Fable 5.2 解出 89.9%","两个模型都解出 96%","文章没有给出具体数字"],"a":0,"e":"✓ Claude Opus 5.5 解出 89.9%，Claude Fable 5.2 解出 93%；小差距有时只是基础设施噪声。","s":"Introduction"},{"q":"BigFinance Bench 的规模与复核方式是？","o":["88 道题，每个档位考 5 次","15,656 个任务、928 条评分标准","全部由模型自动生成并自动打分","928 个任务、15,656 条评分标准，52 人撰写、12 名资深评审独立复核"],"a":3,"e":"✓ 928 个开放式研究任务；15,656 条标准由 52 名金融专业人士撰写、12 名资深评审独立复核。","s":"课程自测"},{"q":"Walleye 的评测环境有什么特别之处？","o":["用合成的脱敏数据跑","在 Walleye 代码的真实 checkout 中工作，可访问真实市场数据","架在公开基准网站上","只聊天不碰代码"],"a":1,"e":"✓ 智能体在真实代码检出副本里工作、访问真实市场数据——公开跑分做不到这一点。","s":"课程自测"},{"q":"Claude Opus 5.5 在哪个档位追平了 Claude Opus 5 的哪个档位？","o":["low 档追平 high 档","extra-high 档追平 high 档","medium 档 75.7% 追平 extra-high 档的 75.0%","所有档位都全面超过"],"a":2,"e":"✓ medium 档 75.7% 追平 extra-high 档的 75.0%，输出 token 少 53%。","s":"课程自测"},{"q":"把六家团队和它们的行业配对，哪个组合是对的？","o":["Walleye Capital——对冲基金；Deloitte——咨询公司","Optiver——对冲基金；Walleye Capital——交易公司","Deloitte——交易公司；Box——咨询公司","Rogo——对冲基金；Factory——咨询公司"],"a":0,"e":"✓ Optiver 是交易公司，Walleye Capital 是对冲基金，Deloitte 是咨询公司，Rogo、Factory、Box 是三家软件公司。","s":"How to evaluate new models: four best practices from six teams"},{"q":"关于文章总结的四条最佳实践，下面哪个说法是对的？","o":["①只看公开跑分就够了；②新模型固定用最高档位","③打分只看任务通过率；④评测写完归档不再动","②档位只测一次就行；④评测要频繁换平台","①评测建自真实工作；②新模型落地时重测每个 effort 档位"],"a":3,"e":"✓ 四条是：从真实工作搭评测、落地时重测每个 effort 档位、打分不止通过率（还要看速度/成本/一致性）、持续检查评测本身。","s":"How to evaluate new models: four best practices from six teams"},{"q":"在 SWE-bench Pro 的一个子集上，Claude Opus 5.5 和 Claude Fable 5.2 各解出多少比例的任务？","o":["Opus 5.5 解出 93%，Fable 5.2 解出 89.9%","Opus 5.5 解出 89.9%，Fable 5.2 解出 93%","Opus 5.5 解出 96.3%，Fable 5.2 解出 93.2%","Opus 5.5 解出 75.7%，Fable 5.2 解出 75.0%"],"a":1,"e":"✓ 官方文章：Claude Opus 5.5 solved 89.9% of tasks and Claude Fable 5.2 solved 93%——小差距讲不完整个故事。","s":"How to evaluate new models: four best practices from six teams"},{"q":"某团队看到新模型在公开跑分上只比旧模型高一点点，想立刻宣布胜利。按文章观点，更稳妥的理解是？","o":["小差距有时只是基础设施噪声，不一定是性能差异","差距虽小，也一定是真实性能领先","跑分上只要领先，就值得直接全线换模型","差距大小与模型性能没有任何关系"],"a":0,"e":"✓ 官方文章：sometimes these small gaps are due to infrastructure noise, not performance——先进模型正在挤爆跑分天花板，先别急着庆祝。","s":"How to evaluate new models: four best practices from six teams"},{"q":"按 Rogo 的看法，公开金融跑分通常有什么不足？","o":["题目数量太多，一次根本跑不完","只接受英文材料作答，其他不行","完全禁止模型查阅任何外部材料","只测某个子技能或最终数字，还把材料直接递到模型手里"],"a":3,"e":"✓ Rogo 认为金融对人要求更高：核心分析开始前判断力就已登场——判断该用文件、电话会纪要还是市场数据。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"Rogo 的 BigFinance Bench 有多少个什么类型的任务？覆盖哪些主题？","o":["88 个选择题，覆盖市场机制与对冲","928 个开放式研究任务，覆盖估值、可比公司、并购、盈利质量、筛选","15,656 个封闭式题目，只覆盖估值","928 个闭卷题，只覆盖并购"],"a":1,"e":"✓ 官方文章：928 open-ended research tasks written by finance professionals——由金融从业者撰写的开放式研究任务。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"BigFinance Bench 的 15,656 条独立评分标准是怎么做出来的？","o":["模型自动生成，人工少量抽查","12 名工程师撰写，52 名评审投票通过","52 名金融专业人士撰写，12 名资深评审独立复核","由 Anthropic 官方提供统一题库"],"a":2,"e":"✓ 官方文章：authored by 52 finance professionals and independently audited by 12 senior reviewers——从业者写、资深评审独立审计。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"BigFinance Bench 里每个任务平均有多少条加权标准？","o":["5 条","12 条","52 条","17 条"],"a":3,"e":"✓ 官方文章：Each task has an average of 17 weighted criteria——平均 17 条加权标准，逐条打分而非只看最终答案。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"模型给出的答案碰巧对了，但没有任何推导过程。按 Alex Wang 的说法，该怎么对待这份答案？","o":["结果对了就行，直接采用这个答案","不能信也不能用；错答案但推导干净反而一分钟就能修正","再跑几次取多数投票决定取舍","调低 effort 档位重新跑一遍再看"],"a":1,"e":"✓ 官方文章：a right answer with no derivation cannot be trusted and so cannot be used——没推导就不能信，因此不能用。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"Rogo 评测里模型以什么方式工作？评分考察什么？","o":["闭卷不用工具，只看最终数字对错","闭卷但附带全套参考答案，只看通过率","开放书带工具，逐步考察研究质量、金融概念应用与分析严谨性","开放书但只统计答题速度和字数"],"a":2,"e":"✓ 官方文章：models work open-book with tools，就像金融从业者一样；加权标准逐条考察过程质量，而不是只看最终答案。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"Walleye Capital 的评测里，智能体在什么环境和数据上工作？","o":["Walleye 代码的真实 checkout 里，可访问真实市场数据","沙盒示例数据，与生产环境完全隔离","只在公开跑分的测试集上运行","只读文档说明，不接触代码和数据"],"a":0,"e":"✓ Walleye 把评测建在研究员真实在做的同类任务上，放在真实使用的环境里运行——真实代码检出副本加真实行情。","s":"Walleye Capital: test where the work happens"},{"q":"Frank Corrao 说公开跑分在 Walleye 的场景里说明不了什么，原因是什么？","o":["跑分题量太小，覆盖不住业务","跑分不对着他们自己的数据、代码和约定来跑","跑分不支持 high 以上档位","跑分要额外收费"],"a":1,"e":"✓ 官方文章：they don't run against our data, our code, or our conventions——不对着自己的数据、代码和约定，跑分就帮不上忙。","s":"Walleye Capital: test where the work happens"},{"q":"Walleye 评测的任务范围是什么？评测帮团队做什么？","o":["只测前端界面；用于对外宣传","只测算术题；用于筛选求职者","从常规数据分析到 alpha 建模与组合优化；帮定位哪里能靠模型、并改进指令/工具/harness","只测股价涨跌；用于自动下单交易"],"a":2,"e":"✓ 任务从常规数据分析到 alpha 建模与组合优化；评测还帮团队决定模型外围的指令、工具和 harness 该如何改进。","s":"Walleye Capital: test where the work happens"},{"q":"「effort 档位」这个设置决定的是什么？","o":["模型回答之前推理、检查、探索的程度","模型权重的下载速度","训练数据规模的档位","上下文窗口的大小"],"a":0,"e":"✓ effort 越高通常消耗越多 token；为你的工作找合适的默认档位，就是在质量与成本之间做平衡。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"Optiver 给交易实习生的那场考试是怎么设计的？","o":["88 题，只考衍生品定价；每档考 1 次，允许用工具","17 题，覆盖估值与并购；每档考 5 次","88 题，只测 low 与 extra-high 两个档位","88 题，覆盖市场机制、衍生品定价、风险与对冲；每档位完整考 5 次，不用工具"],"a":3,"e":"✓ 官方文章：88 道题，每个模型在每个档位（从 low 到 extra-high）完整考 5 次，不使用工具。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"关于 Optiver 考试成绩表（Opus 5.5 / Opus 5），哪个说法是对的？","o":["Medium 档：72.0% / 75.7%","High 档：76.8% / 73.4%","Low 档：74.3% / 68.4%","Extra-high 档：75.0% / 76.8%"],"a":2,"e":"✓ 官方表格：Low 74.3/68.4、Medium 75.7/72.0、High 75.9/73.4、Extra-high 76.8/75.0——四个档位 Opus 5.5 全都更高。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"Optiver 的考试里，Opus 5.5 用哪个档位追平了 Opus 5 的哪个档位？代价如何？","o":["medium 档 75.7% 追平 Opus 5 extra-high 档的 75.0%，输出 token 少 53%","low 档 68.4% 追平 Opus 5 的 high 档 73.4%","extra-high 档 76.8% 追平 Opus 5 的 medium 档 72.0%","medium 档追平了，但输出 token 反而多 53%"],"a":0,"e":"✓ 官方文章：medium 档 75.7% 追平 extra-high 档的 75.0%，输出 token 少 53%——约一半推理预算拿到旧模型最高档成绩。","s":"Optiver: same accuracy, half the reasoning budget"}]},"board2":{"chapters":[5,6,7,8,9],"items":[{"q":"在智能体编码套件上，Claude Opus 5.5 追平 Claude Opus 5 靠的是什么？","o":["high 档，少 31% 轮次、少 21% 输出 token","low 档，零额外轮次","extra-high 档，token 多 21%","medium 档，轮次多 31%"],"a":0,"e":"✓ 两个模型都跑 high 档；Claude Opus 5.5 少 31% 智能体轮次、少 21% 输出 token，评定质量追平。","s":"课程自测"},{"q":"Deloitte 代码审查的对比结果是？","o":["Claude Opus 5.5 high 档抓到 56%","两个模型都抓到 100%","Claude Opus 5.5 漏掉了全部已知 bug","Claude Opus 5.5 最低档抓到 72% 已知 bug，Claude Opus 5 high 档为 56%"],"a":3,"e":"✓ Claude Opus 5.5 在最低档抓到 72% 的已知 bug，超过 Claude Opus 5 在 high 档的 56%。","s":"课程自测"},{"q":"Claude Opus 5.5 给 Factory 带来了什么变化？","o":["默认档位从 medium 改回 high","成为 Factory 第一个默认用 medium 档的 Anthropic 模型","成本翻倍但质量更高","没有任何变化"],"a":1,"e":"✓ medium 追平 high 且输出 token 少 20–25%，默认档位因此从 high 改成 medium。","s":"课程自测"},{"q":"Box 的 rubric 里的陷阱项惩罚什么行为？","o":["自信地说出文档里没有的内容","调用工具太慢","输出太长","不使用真实客户内容"],"a":0,"e":"✓ 陷阱项专罚把文档里没有的内容说得头头是道的模型。","s":"课程自测"},{"q":"只测「误报」会有什么副作用？","o":["奖励什么都报的模型","模型跑得更慢","没有任何副作用","少说话的模型看着不错，却漏掉重要缺陷"],"a":3,"e":"✓ 只数误报，几乎不说话的模型也能显得很好，同时漏掉重要缺陷。","s":"课程自测"},{"q":"Optiver 的智能体编码套件这类评测，成绩有什么特点？","o":["成绩永远完全一致，无需重跑","只测最终答案对错，不看过程","每次运行之间的结果波动更大","波动只出现在考试型任务上"],"a":2,"e":"✓ 官方文章：results vary more from run to run——多步骤智能体任务天然抖动更大，要多跑几次才看得清。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"在 Optiver 的智能体编码套件上（两个模型都用 high 档），Opus 5.5 的表现是？","o":["少 31% 智能体轮次、少 21% 输出 token，评定质量追平 Opus 5","多花 31% 轮次和 21% token，换来更高质量","少 53% 输出 token，质量略有下降","质量相同，速度与成本毫无变化"],"a":0,"e":"✓ 官方文章：31% fewer agent turns、21% fewer output tokens，评定质量（judged quality）追平 Opus 5。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"Deloitte 在哪两类工作上测试新模型？","o":["写营销文案与制作幻灯片","审计报税与招聘面试","客服问答与文档翻译","代码查 bug 与业务分析给建议"],"a":3,"e":"✓ Deloitte 测的是咨询师日常的两类活：给代码查 bug、分析业务问题并给出建议。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Deloitte 为每类工作找默认档位的方法是？","o":["一律用最高档保证质量","先设质量标准，再找能稳定达标的最低 effort 档位","按模型官方推荐直接采用默认值","随机抽档位碰运气，哪个快用哪个"],"a":1,"e":"✓ 先定 quality standard，再找 consistently 达标的最低档位；每来一种新类型的工作，Deloitte 都会重跑评测。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Deloitte 的代码审查评测对比结果是什么？","o":["Opus 5.5 在最低档抓到 72% 已知 bug，Opus 5 在 high 档为 56%","Opus 5.5 抓到 56%，Opus 5 抓到 72%","两模型都抓到 72% 的已知 bug","Opus 5.5 在 medium 档抓到 96.3%"],"a":0,"e":"✓ 官方文章：72% vs 56%——新模型最低档的抓 bug 表现胜过旧模型最高档。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Deloitte 评估业务分析质量时问的三个问题，不包括下面哪一项？","o":["算得对吗？","证据显示什么、模型假设了什么，分得清楚吗？","分析撑得起建议吗？","分析报告的排版好看吗？"],"a":3,"e":"✓ 三问是：算得对吗；证据与模型假设分清了吗；分析撑得起建议吗——排版好看不在其中。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Carl Bennett 说「我们看平均，但也看模型错在哪」，为什么？","o":["因为平均分根本没法计算","因为漏一个 bug 或算错一笔都可能有影响","因为要统计模型的答题速度","因为平均分高就等于全部正确"],"a":1,"e":"✓ 官方文章：One missed bug or one bad calculation can matter——漏掉的 bug 或算错的一笔可能造成实际影响。","s":"Deloitte: find the lowest setting that holds up"},{"q":"关于「答案便宜了」，Carl Bennett 的完整观点是？","o":["便宜就是赚，应立刻全线切换新模型","成本只需要看 token 单价就够了","若必须重跑或花更多时间修，这活儿仍可能让我们花更多钱","人工复查环节可以完全取消"],"a":2,"e":"✓ 官方文章：the job can still cost us more——省下的答案钱要和人工复查、返工的时间一起算总账。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Factory 为什么特别关心 effort 设置？它的默认档位原则是什么？","o":["effort 影响客户付多少钱、等多久；默认用成本与结果最平衡的档位","effort 只影响界面展示；默认最高档","effort 与客户无关；默认最低档省钱","effort 决定模型版本；按月份轮换"],"a":0,"e":"✓ Zimu Li：We default to the reasoning level that best balances cost and results——effort 直接影响客户付多少钱、等多久。","s":"Factory: the payoff is a new default"},{"q":"Factory 内部评测发现了什么？随后做了什么决定？","o":["Opus 5.5 high 追平 Opus 5 的 medium，token 反而多 20–25%","两模型各档位表现完全相同，继续默认 high 档","Opus 5.5 全档位领先，直接默认 extra-high 档","Opus 5.5 medium 追平 Opus 5 的 high，输出 token 少 20–25%；让它成为第一个默认 medium 档的 Anthropic 模型"],"a":3,"e":"✓ 官方文章：20 to 25% fewer output tokens... the first Anthropic model Factory would default to at medium effort。","s":"Factory: the payoff is a new default"},{"q":"Box 的 rubric 里专门设计了「陷阱项」（traps），它惩罚什么？","o":["回答的篇幅太长","调用工具的次数太多","自信地说出文档里没有的内容","交付物的完成时间太慢"],"a":2,"e":"✓ 陷阱项专门罚那些自信陈述文档不支持内容的模型——专抓不懂装懂。","s":"Box: repeated runs reveal consistency"},{"q":"Box 的评测同一次运行记录什么？为什么还要重复运行？","o":["记录 token、成本、完成时间、调用了哪些工具；重复运行测一致性，因为客户会对每份合同/发票跑同样任务","只记录通过率；重复运行是为了刷高分数","只记录成本；重复运行是为了省电省资源","只记录完成时间；重复运行是为了淘汰较慢的员工"],"a":0,"e":"✓ 同次运行记录 token/成本/完成时间/工具调用；客户会对每份合同、每张发票跑同样任务，所以一致性必须测。","s":"Box: repeated runs reveal consistency"},{"q":"「One run tells you what a model can do, repeated runs tell you what it will do」这句话在强调什么？","o":["一次运行就足够下结论","运行次数越多分数就越高","只需要挑最难的题来测","重复运行才能看出模型稳定的真实行为"],"a":3,"e":"✓ Yashodha Bhavnani：一次运行告诉你模型能做什么，重复运行告诉你它一定会做什么；不一致还会让你失去对好交付物的信任。","s":"Box: repeated runs reveal consistency"},{"q":"Box 的评测里，Opus 5.5 相比 Opus 5 的 token 效率如何？","o":["用了三倍的 token 才达到同等质量","用 Opus 5 三分之一的 token 达到同等质量","token 用量与 Opus 5 完全相同","只节省了 5% 的 token"],"a":1,"e":"✓ 官方文章：used a third of the tokens Opus 5 did to achieve the same level of quality——三分之一的 token，同等质量。","s":"Box: repeated runs reveal consistency"},{"q":"按 Carl Bennett 的说法，代码审查评测如果只数「抓到的 bug」，会出什么问题？","o":["等于奖励「把每个可能的疑点都报上来」的模型","等于奖励最沉默寡言的模型","会让误报数量自动下降","这种做法完全没有问题"],"a":0,"e":"✓ 官方文章：you can reward a model for raising every possible concern——只数抓到数等于鼓励什么都报。","s":"Deloitte: count misses and false alarms together"},{"q":"那如果反过来，只数「误报」呢？","o":["会让抓到的 bug 数量上升","会让模型答题速度更快","会让复查者收到的噪声显著增加","会让少说话的模型显得不错，却漏掉重要缺陷"],"a":3,"e":"✓ 官方文章：a model that says very little can look good while missing important defects——两个指标必须一起数。","s":"Deloitte: count misses and false alarms together"},{"q":"用「漏报+误报」双指标评测后，Deloitte 对 Opus 5.5 的结论是？","o":["抓得更少，误报反而更多","抓到更多已知 bug，同时给复查者的噪声更少","只抓大 bug，小 bug 全部漏掉","表现与 Opus 5 完全一致"],"a":1,"e":"✓ 双指标下 Opus 5.5 双赢：更多已知 bug 被抓到，复查者收到的无效报警（噪声）也更少。","s":"Deloitte: count misses and false alarms together"}]},"board3":{"chapters":[10,11,12,13],"items":[{"q":"交易消息里的时间戳为什么会引发问题？","o":["时间戳太长导致模型输出超时","人和模型常把它们转成标准浮点类型，舍入后扭曲下游分析","时间戳是加密的无法读取","不同数据源的时间戳格式互相矛盾"],"a":1,"e":"✓ 纳秒时间戳转浮点会舍入，产生不真实的时序模式、扭曲下游分析。","s":"课程自测"},{"q":"Rogo 什么时候加任务、什么时候退役任务？","o":["每年固定加一批新任务","模型跑分下降时退役任务","产品每获得一项新能力就加任务，每个模型都能通过的任务就退役","永远不加新任务"],"a":2,"e":"✓ 加能证明新能力的任务，退役全员通过的任务——评测当产品运营。","s":"课程自测"},{"q":"官方 checklist 第三条要求评分包含哪三项？","o":["准确率、温度、轮次","token、时长、语言","幻觉率、创意、礼貌","延迟、成本与方差"],"a":3,"e":"✓ 第三条：评分不止任务通过率，还要包括延迟、成本与方差。","s":"课程自测"},{"q":"四条最佳实践分别主要由哪些团队示范？","o":["全部由 Optiver 一家示范","实践一 Rogo 与 Walleye，实践二 Optiver、Deloitte、Factory，实践三 Box 与 Deloitte，实践四 Optiver 与 Rogo","实践一靠 Box，实践四靠 Factory","六家团队各管一条，互不重叠"],"a":1,"e":"✓ Rogo 与 Walleye 出题，Optiver、Deloitte、Factory 扫档位，Box 与 Deloitte 多维打分，Optiver 与 Rogo 维护评测。","s":"课程自测"},{"q":"实践四说「评测本身也要检查」，理由是什么？","o":["评测会自动过期失效，无需理由","评测像任何工具一样需要维护，否则可能不再测你当初想测的东西","模型会把评测答案背下来","评测跑过一次之后就不能再用了"],"a":1,"e":"✓ 官方文章：An eval needs upkeep like any other tool——观察模型怎么处理你最难的任务，能看出评测是否还在测当初想测的东西。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Optiver 的市场数据评测让模型做什么？","o":["预测第二天的股价走势","为交易员撰写每日晨报","从多条数据源的交易消息里判断哪些值得合并","把金融新闻翻译成中文"],"a":2,"e":"✓ 评测给模型来自多条数据源（data feeds）的交易消息（trade messages），问哪些值得合并——且时间戳精确到纳秒。","s":"Optiver: a pitfall no earlier model caught"},{"q":"纳秒时间戳为什么会引发下游分析问题？","o":["纳秒数值太大，模型算不过来","时间戳格式不统一，无法解析","模型不认识两位数以上的数字","人和模型常把它们转成标准浮点类型而舍入，产生不真实的时序模式"],"a":3,"e":"✓ 转成 floating-point 会舍入（rounding），用一种不真实的时序模式扭曲下游分析——人和模型都常踩这个坑。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Opus 5.5 发现并正确处理这个陷阱的链路是？","o":["直接放弃作答并报错","发现首次计算出现异常规律→回查原始时间戳→找到舍入→全精度重跑对比","只指出数据缺失，不作任何分析","把结果归功于随机猜测"],"a":1,"e":"✓ 发现异常规律的 pattern→回查原始时间戳→定位舍入→全精度重跑对比——像侦探一样层层回溯。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Opus 5.5 在 Optiver 市场数据评测上的成绩是？","o":["93.2% 对 96.3%，token 多花 39%","72% 对 56%，八个模型中排第五","96.3% 对 Opus 5 的 93.2%，输出 token 少 39%，在所测 8 个模型中排第一","89.9% 对 93%，八个模型中排第八"],"a":2,"e":"✓ 官方文章：96.3% vs 93.2%、39% fewer output tokens、ranked first of the eight models。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Rohan Mirchandani 说这个考点「有趣又令人兴奋」，是因为什么？","o":["此前没有任何模型在任何评测中抓到过这个陷阱","这是新模型第一次参加跑分","它让整套评测变简单了","它证明旧模型其实更强"],"a":0,"e":"✓ 官方文章：no prior model had picked up on during any eval——看到模型找到它并正确处理，才让人兴奋。","s":"Optiver: a pitfall no earlier model caught"},{"q":"这个陷阱被攻克、基准接近饱和之后，Optiver 打算怎么办？","o":["把评测结果拿去做市场宣传","宣布停止一切评测活动","在同一领域造更难的评测","把历史基准分数整体调低"],"a":2,"e":"✓ 该陷阱曾是模型持续失败的最后几项之一；基准接近饱和，Optiver 计划在同一领域造更难的评测。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Rogo 什么时候往评测里加任务？什么时候退役任务？","o":["产品每获得一项新能力就加能证明它的任务；退役现在每个模型都能通过的任务","每天加新任务，从不退役旧任务","只加更简单的任务降低难度","任务数量保持固定不变"],"a":0,"e":"✓ 官方文章：adding tasks that prove each new capability its product gains and retiring the ones every model now passes——全员通过的任务已无区分度。","s":"Rogo: retire what every model passes"},{"q":"「Treat the eval as a product, not a one-time report」是什么意思？","o":["评测应该整体外包给第三方公司来做","评测只需要在模型发布当天做一次","评测就是团队周报里的一个固定栏目","评测要像产品一样持续运营迭代，而不是写一次报告就扔"],"a":3,"e":"✓ Alex Wang：把评测当产品——像 Rogo 那样随新能力加任务、随饱和退役任务，持续维护。","s":"Rogo: retire what every model passes"},{"q":"官方 checklist 第三条要求评分除了任务通过率，还要包括哪三项？","o":["颜值、字数、语气","延迟（latency）、成本（cost）、方差（variance）","点赞数、转发数、收藏数","精确率、召回率、F1 分数"],"a":1,"e":"✓ 官方 checklist：Score more than the task pass rate, including latency, cost, and variance——快慢、花钱、稳不稳都要打分。","s":"A checklist for your next model eval"},{"q":"官方 checklist 第二条的完整动作是什么？","o":["扫遍每个 effort 档位、设一个默认值，并随每个新模型重访","只测默认档位一个点","只测最高档位的上限","把档位选择完全交给模型自定"],"a":0,"e":"✓ Sweep every effort level, set a default, and revisit with each new model——每个新模型落地都重扫一遍档位。","s":"A checklist for your next model eval"},{"q":"以下哪一项不属于官方 checklist 的内容？","o":["从真实工作的输入与标准出发","评测接近饱和时退役任务并造更难的","评分包括延迟、成本与方差","给每个任务生成参考答案后从此不再更新"],"a":3,"e":"✓ checklist 四条：从真实工作的输入与标准出发；扫遍档位设默认；评分含延迟/成本/方差；接近饱和就退役任务并造更难的。","s":"A checklist for your next model eval"},{"q":"「实践一：从真实工作搭评测」主要由哪些团队示范？","o":["Box 与 Deloitte","Rogo 与 Walleye Capital","Optiver 与 Factory","Rogo 与 Box"],"a":1,"e":"✓ Rogo 用 BigFinance Bench 与领域专家共建任务/参考答案/rubric；Walleye 用真实 checkout 与真实市场数据。","s":"How to evaluate new models: four best practices from six teams"},{"q":"「实践三：打分不止通过率」由哪些团队示范？","o":["Optiver 与 Walleye Capital","Rogo 与 Factory","Box 与 Deloitte","Factory 与 Box"],"a":2,"e":"✓ Box 用重复运行测一致性、陷阱项 rubric、记录 token/成本/时间/工具；Deloitte 把漏报与误报一起数。","s":"How to evaluate new models: four best practices from six teams"},{"q":"「Evals should be an obsession for any company that builds AI」是谁说的？","o":["Deloitte 的 Carl Bennett","Optiver 的 Rohan Mirchandani","Box 的 Yashodha Bhavnani","Rogo 的 Alex Wang"],"a":3,"e":"✓ Rogo 的 Alex Wang 收尾说：评测应该是任何造 AI 的公司的执念。","s":"How to evaluate new models: four best practices from six teams"},{"q":"文章推荐的、帮你构建第一套评测的官方延伸资源是？","o":["一篇提示词工程的博客文章","点播课程《Evals for AI agents》","一个开源评测代码仓库","一份关于规模定律的 PDF 白皮书"],"a":1,"e":"✓ 官方推荐 on-demand session《Evals for AI agents》；引言还提到同名的指南，讲 grader、trial、pass rate 机制。","s":"How to evaluate new models: four best practices from six teams"},{"q":"下列「团队 + 效率数字」的搭配，哪个与文章一致？","o":["Optiver 智能体编码：少 20–25% 输出 token","Factory：少 31% 智能体轮次","Box：用三分之一的 token 达到同等质量","Optiver 市场数据：少 53% 输出 token"],"a":2,"e":"✓ 三分之一属于 Box；20–25% 属 Factory，31% 轮次属 Optiver 编码套件，53% 属 Optiver 实习生考试（市场数据是 39%）。","s":"How to evaluate new models: four best practices from six teams"}]},"board4":{"chapters":[],"items":[{"q":"把六家团队和它们的行业配对，哪个组合是对的？","o":["Walleye Capital——对冲基金；Deloitte——咨询公司","Optiver——对冲基金；Walleye Capital——交易公司","Deloitte——交易公司；Box——咨询公司","Rogo——对冲基金；Factory——咨询公司"],"a":0,"e":"✓ Optiver 是交易公司，Walleye Capital 是对冲基金，Deloitte 是咨询公司，Rogo、Factory、Box 是三家软件公司。","s":"How to evaluate new models: four best practices from six teams"},{"q":"关于文章总结的四条最佳实践，下面哪个说法是对的？","o":["①只看公开跑分就够了；②新模型固定用最高档位","③打分只看任务通过率；④评测写完归档不再动","②档位只测一次就行；④评测要频繁换平台","①评测建自真实工作；②新模型落地时重测每个 effort 档位"],"a":3,"e":"✓ 四条是：从真实工作搭评测、落地时重测每个 effort 档位、打分不止通过率（还要看速度/成本/一致性）、持续检查评测本身。","s":"How to evaluate new models: four best practices from six teams"},{"q":"在 SWE-bench Pro 的一个子集上，Claude Opus 5.5 和 Claude Fable 5.2 各解出多少比例的任务？","o":["Opus 5.5 解出 93%，Fable 5.2 解出 89.9%","Opus 5.5 解出 89.9%，Fable 5.2 解出 93%","Opus 5.5 解出 96.3%，Fable 5.2 解出 93.2%","Opus 5.5 解出 75.7%，Fable 5.2 解出 75.0%"],"a":1,"e":"✓ 官方文章：Claude Opus 5.5 solved 89.9% of tasks and Claude Fable 5.2 solved 93%——小差距讲不完整个故事。","s":"How to evaluate new models: four best practices from six teams"},{"q":"某团队看到新模型在公开跑分上只比旧模型高一点点，想立刻宣布胜利。按文章观点，更稳妥的理解是？","o":["小差距有时只是基础设施噪声，不一定是性能差异","差距虽小，也一定是真实性能领先","跑分上只要领先，就值得直接全线换模型","差距大小与模型性能没有任何关系"],"a":0,"e":"✓ 官方文章：sometimes these small gaps are due to infrastructure noise, not performance——先进模型正在挤爆跑分天花板，先别急着庆祝。","s":"How to evaluate new models: four best practices from six teams"},{"q":"按 Rogo 的看法，公开金融跑分通常有什么不足？","o":["题目数量太多，一次根本跑不完","只接受英文材料作答，其他不行","完全禁止模型查阅任何外部材料","只测某个子技能或最终数字，还把材料直接递到模型手里"],"a":3,"e":"✓ Rogo 认为金融对人要求更高：核心分析开始前判断力就已登场——判断该用文件、电话会纪要还是市场数据。","s":"Rogo: hold the model to the same bar as analysts"},{"q":"Optiver 的智能体编码套件这类评测，成绩有什么特点？","o":["成绩永远完全一致，无需重跑","只测最终答案对错，不看过程","每次运行之间的结果波动更大","波动只出现在考试型任务上"],"a":2,"e":"✓ 官方文章：results vary more from run to run——多步骤智能体任务天然抖动更大，要多跑几次才看得清。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"在 Optiver 的智能体编码套件上（两个模型都用 high 档），Opus 5.5 的表现是？","o":["少 31% 智能体轮次、少 21% 输出 token，评定质量追平 Opus 5","多花 31% 轮次和 21% token，换来更高质量","少 53% 输出 token，质量略有下降","质量相同，速度与成本毫无变化"],"a":0,"e":"✓ 官方文章：31% fewer agent turns、21% fewer output tokens，评定质量（judged quality）追平 Opus 5。","s":"Optiver: same accuracy, half the reasoning budget"},{"q":"Deloitte 在哪两类工作上测试新模型？","o":["写营销文案与制作幻灯片","审计报税与招聘面试","客服问答与文档翻译","代码查 bug 与业务分析给建议"],"a":3,"e":"✓ Deloitte 测的是咨询师日常的两类活：给代码查 bug、分析业务问题并给出建议。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Deloitte 为每类工作找默认档位的方法是？","o":["一律用最高档保证质量","先设质量标准，再找能稳定达标的最低 effort 档位","按模型官方推荐直接采用默认值","随机抽档位碰运气，哪个快用哪个"],"a":1,"e":"✓ 先定 quality standard，再找 consistently 达标的最低档位；每来一种新类型的工作，Deloitte 都会重跑评测。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Deloitte 的代码审查评测对比结果是什么？","o":["Opus 5.5 在最低档抓到 72% 已知 bug，Opus 5 在 high 档为 56%","Opus 5.5 抓到 56%，Opus 5 抓到 72%","两模型都抓到 72% 的已知 bug","Opus 5.5 在 medium 档抓到 96.3%"],"a":0,"e":"✓ 官方文章：72% vs 56%——新模型最低档的抓 bug 表现胜过旧模型最高档。","s":"Deloitte: find the lowest setting that holds up"},{"q":"Deloitte 评估业务分析质量时问的三个问题，不包括下面哪一项？","o":["算得对吗？","证据显示什么、模型假设了什么，分得清楚吗？","分析撑得起建议吗？","分析报告的排版好看吗？"],"a":3,"e":"✓ 三问是：算得对吗；证据与模型假设分清了吗；分析撑得起建议吗——排版好看不在其中。","s":"Deloitte: find the lowest setting that holds up"},{"q":"实践四说「评测本身也要检查」，理由是什么？","o":["评测会自动过期失效，无需理由","评测像任何工具一样需要维护，否则可能不再测你当初想测的东西","模型会把评测答案背下来","评测跑过一次之后就不能再用了"],"a":1,"e":"✓ 官方文章：An eval needs upkeep like any other tool——观察模型怎么处理你最难的任务，能看出评测是否还在测当初想测的东西。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Optiver 的市场数据评测让模型做什么？","o":["预测第二天的股价走势","为交易员撰写每日晨报","从多条数据源的交易消息里判断哪些值得合并","把金融新闻翻译成中文"],"a":2,"e":"✓ 评测给模型来自多条数据源（data feeds）的交易消息（trade messages），问哪些值得合并——且时间戳精确到纳秒。","s":"Optiver: a pitfall no earlier model caught"},{"q":"纳秒时间戳为什么会引发下游分析问题？","o":["纳秒数值太大，模型算不过来","时间戳格式不统一，无法解析","模型不认识两位数以上的数字","人和模型常把它们转成标准浮点类型而舍入，产生不真实的时序模式"],"a":3,"e":"✓ 转成 floating-point 会舍入（rounding），用一种不真实的时序模式扭曲下游分析——人和模型都常踩这个坑。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Opus 5.5 发现并正确处理这个陷阱的链路是？","o":["直接放弃作答并报错","发现首次计算出现异常规律→回查原始时间戳→找到舍入→全精度重跑对比","只指出数据缺失，不作任何分析","把结果归功于随机猜测"],"a":1,"e":"✓ 发现异常规律的 pattern→回查原始时间戳→定位舍入→全精度重跑对比——像侦探一样层层回溯。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Opus 5.5 在 Optiver 市场数据评测上的成绩是？","o":["93.2% 对 96.3%，token 多花 39%","72% 对 56%，八个模型中排第五","96.3% 对 Opus 5 的 93.2%，输出 token 少 39%，在所测 8 个模型中排第一","89.9% 对 93%，八个模型中排第八"],"a":2,"e":"✓ 官方文章：96.3% vs 93.2%、39% fewer output tokens、ranked first of the eight models。","s":"Optiver: a pitfall no earlier model caught"},{"q":"Rohan Mirchandani 说这个考点「有趣又令人兴奋」，是因为什么？","o":["此前没有任何模型在任何评测中抓到过这个陷阱","这是新模型第一次参加跑分","它让整套评测变简单了","它证明旧模型其实更强"],"a":0,"e":"✓ 官方文章：no prior model had picked up on during any eval——看到模型找到它并正确处理，才让人兴奋。","s":"Optiver: a pitfall no earlier model caught"}]}};

/* ===== 章节测 / 全书测引擎 ===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
  var EXAMS={
    b1:{name:'入门 · 先建立直觉',bank:'board1',n:5},
    b2:{name:'核心 · 两种控制系统',bank:'board2',n:5},
    b3:{name:'大脑 · 知识与记忆',bank:'board3',n:5},
    b4:{name:'可靠 · 怎么保证质量',bank:'board4',n:5},
    b5:{name:'落地 · 从想法到产品',bank:'board5',n:5},
    final:{name:'全书综合测试',bank:'all',n:20}
  };
  var cur=null,answers=[],idx=0;
  function pick(bankName,n){
    var pool=[];
    if(bankName==='all'){
      Object.keys(QUIZ_BANK).forEach(function(k){pool=pool.concat(QUIZ_BANK[k].items)});
    }else pool=QUIZ_BANK[bankName].items.slice();
    return shuffle(pool.slice()).slice(0,n)
  }
  function start(key){
    var cfg=EXAMS[key];if(!cfg)return;
    cur={key:key,cfg:cfg,qs:pick(cfg.bank,cfg.n)};
    answers=[];idx=0;
    $('#examTitle').textContent=cfg.name;
    $('#examroom').hidden=false;
    $('#examResult').innerHTML='';
    render();
    var room=$('#examroom');if(room&&room.scrollIntoView){try{room.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}
  }
  function render(){
    var q=cur.qs[idx];
    $('#examProg').textContent='第 '+(idx+1)+' 题 / 共 '+cur.qs.length+' 题';
    var h='<div class="eq"><div class="eq-q">Q'+(idx+1)+'. '+q.q+'</div><div class="eq-opts">';
    for(var i=0;i<q.o.length;i++){
      var cls=answers[idx]===undefined?'':(i===q.a?' right':(i===answers[idx]?' wrong':''));
      h+='<button type="button" data-eo="'+i+'"'+(answers[idx]!==undefined?' disabled':'')+' class="'+cls+'">'+String.fromCharCode(65+i)+'. '+q.o[i]+'</button>'
    }
    h+='</div>';
    if(answers[idx]!==undefined){
      h+='<div class="eq-exp">'+(answers[idx]===q.a?'✓ 答对了。':'✕ 正确答案：'+String.fromCharCode(65+q.a)+'. '+q.o[q.a])+' '+q.e+'</div>';
      h+='<div class="exam-src">出处：'+q.s+'</div>';
      if(idx===cur.qs.length-1)h+='<button type="button" id="examSubmit2" style="margin-top:12px;width:100%;border:none;border-radius:10px;background:var(--brand);color:#fff;font-weight:800;padding:12px;cursor:pointer">交卷看分</button>';
      else h+='<button type="button" id="examNext2" style="margin-top:12px;width:100%;border:1.5px solid var(--brand);background:var(--brand-soft);color:var(--brand);font-weight:800;padding:11px;border-radius:10px;cursor:pointer">下一题</button>';
    }
    h+='</div>';
    $('#examQ').innerHTML=h;
    $('#examPrev').hidden=idx===0;
    $('#examNext').hidden=true;
    $('#examSubmit').hidden=true;
    /* 交卷后题目区整体锁定：隐藏导航与选项，避免 prev 复活题目与结果并存 */
    $$('#examQ [data-eo]').forEach(function(b){
      b.addEventListener('click',function(){
        if(answers[idx]!==undefined)return;
        var i=Number(b.getAttribute('data-eo'));
        answers[idx]=i;
        if(window.__buzz)window.__buzz(i===q.a?'light':'medium');
        render();
      })
    });
    var nx=$('#examNext2');
    if(nx)nx.addEventListener('click',function(){if(idx<cur.qs.length-1){idx++;render()}});
    var sb=$('#examSubmit2');
    if(sb)sb.addEventListener('click',finish);
  }
  function lockExam(){
    $('#examQ').innerHTML='';
    $('#examPrev').hidden=true;
    $('#examNext').hidden=true;
    $('#examSubmit').hidden=true;
  }
  function finish(){
    lockExam();
    var right=0;
    cur.qs.forEach(function(q,i){if(answers[i]===q.a)right++});
    var total=cur.qs.length;
    var pct=Math.round(right/total*100);
    var msg;
    if(pct===100)msg='满分！你已经摸到评测内行的门了';
    else if(pct>=80)msg='优秀！这个板块你已经吃透了。';
    else if(pct>=60)msg='👍 及格！错题解析回看看。';
    else msg='🌱 别急，回对应课程再读一遍，测试随时再来。';
    $('#examResult').innerHTML='<div class="final-line">'+right+' / '+total+'（'+pct+' 分）</div><div style="text-align:center;font-size:.86rem">'+msg+'</div>';
    if(window.__buzz)window.__buzz(right/total>=0.8?'light':'medium');
    if(cur.key==='final'){
      if(window.__showCertActions)window.__showCertActions(right,total);
    }
    var note=$('#examResult');
    if(note)note.innerHTML+='<p style="text-align:center;font-size:.7rem;color:var(--faint);margin-top:10px">每题都标注了出处，可回对应课程复查。</p>'
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-examstart]'):null;
    if(b){start(b.getAttribute('data-examstart'));return}
    if(e.target.id==='examPrev'&&idx>0){idx--;render()}
    if(e.target.id==='examNext'&&idx<cur.qs.length-1){idx++;render()}
    if(e.target.id==='examSubmit')finish();
  })
})();
