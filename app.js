
/* ---- الصوت: نغمة قصيرة داخل الصفحة (WebAudio) ---- */
(function(){
  var on = true, ctx = null;
  var b = document.getElementById('snd');
  if(!b) return;
  b.addEventListener('click', function(){ on = !on; b.style.opacity = on ? 1 : .4; b.title = on ? 'الصوت: مفتوح' : 'الصوت: مقفول'; });
  window.akBeep = function(freq, dur, type){
    if(!on) return;
    try{
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq || 520;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.12));
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + (dur || 0.12) + 0.02);
    }catch(e){}
  };
  window.akSoundOn = function(){ return on; };
})();

/* ===== AK208 — ورشة التوليفات وذات الحدين ===== */
(function(){
  'use strict';

  var state = { n: 6, r: 3, mode: 'P' };
  var anim = { running:false, placed:0, t:0, raf:0, from:null };

  var $ = function(id){ return document.getElementById(id); };
  var fmt = function(x){ return '\u2066' + Number(x).toLocaleString('en-US') + '\u2069'; };

  /* ---------- math ---------- */
  function fact(k){ var v=1; for(var i=2;i<=k;i++) v*=i; return v; }
  function nPr(n,r){ var v=1; for(var i=0;i<r;i++) v*=(n-i); return v; }
  function nCr(n,r){ return Math.round(nPr(n,r)/fact(r)); }
  function C(n,k){ return nCr(n,k); }

  /* ---------- validation ---------- */
  function showErr(el,msg){ if(!msg){ el.className='err'; el.textContent=''; return; } el.className='err show'; el.textContent=msg; }

  function setN(raw, src){
    var v = Number(raw);
    if(raw==='' || !isFinite(v)){ showErr($('err1'),'اكتب عدد صحيح للعناصر — الخانة فاضية أو فيها حاجة مش رقم.'); return false; }
    if(Math.round(v)!==v){ showErr($('err1'),'عدد العناصر لازم يكون عدد صحيح، مش كسر.'); return false; }
    if(v<2 || v>10){ showErr($('err1'),'عدد العناصر لازم يكون بين ٢ و ١٠. الماكينة مصممة للمدى ده.'); return false; }
    showErr($('err1'),'');
    state.n = v;
    if(state.r > state.n){ state.r = state.n; }
    sync();
    return true;
  }
  function setR(raw){
    var v = Number(raw);
    if(raw==='' || !isFinite(v)){ showErr($('err1'),'اكتب عدد الأماكن — الخانة فاضية أو فيها حاجة مش رقم.'); return false; }
    if(Math.round(v)!==v){ showErr($('err1'),'عدد الأماكن لازم يكون عدد صحيح.'); return false; }
    if(v<1){ showErr($('err1'),'عدد الأماكن لازم يكون ١ على الأقل.'); return false; }
    if(v>state.n){ showErr($('err1'),'عدد الأماكن أكبر من عدد العناصر: مستحيل تحط '+v+' قطعة في مخزن فيه '+state.n+' بس.'); return false; }
    if(v>10){ showErr($('err1'),'الحد الأقصى للأماكن ١٠.'); return false; }
    showErr($('err1'),'');
    state.r = v;
    sync();
    return true;
  }

  /* ---------- sync UI ---------- */
  function sync(){
    var n=state.n, r=state.r;
    $('n_rng').value = n; $('n_num').value = n;
    $('r_rng').max = n; $('r_rng').value = r; $('r_num').max = n; $('r_num').value = r;
    $('mode_hint').textContent = state.mode==='P'
      ? 'التباديل: نفس القطع بترتيب مختلف = احتمال مختلف.'
      : 'التوافيق: نفس المجموعة بترتيب مختلف = نفس الاحتمال، فبنقسم على r!.';
    Array.prototype.forEach.call($('mode_seg').children, function(b){
      b.setAttribute('aria-pressed', String(b.dataset.mode===state.mode));
    });
    $('s_fact').textContent = fmt(fact(n));
    $('s_perm').textContent = fmt(nPr(n,r));
    $('s_comb').textContent = fmt(nCr(n,r));
    var now = state.mode==='P' ? nPr(n,r) : nCr(n,r);
    $('s_now').innerHTML = fmt(now) + ' <small>احتمال</small>';
    var chain = [];
    for(var i=0;i<r;i++) chain.push(n-i);
    var calc = state.mode==='P'
      ? 'nPr = ' + chain.join(' × ') + ' = ' + fmt(nPr(n,r))
      : 'nPr = ' + chain.join(' × ') + ' = ' + fmt(nPr(n,r)) + '\nnCr = ' + fmt(nPr(n,r)) + ' ÷ ' + r + '! = ' + fmt(nPr(n,r)) + ' ÷ ' + fmt(fact(r)) + ' = ' + fmt(nCr(n,r));
    $('live_calc').textContent = calc;
    resetAnim();
    draw();
    renderChallenge();
  }

  /* ---------- canvas ---------- */
  var cv = $('cv1'), cx = cv.getContext('2d');
  var LOGW = 920, LOGH = 470;
  function fit(){
    var dpr = window.devicePixelRatio || 1;
    var w = cv.clientWidth || 920;
    var h = Math.round(w * LOGH / LOGW);
    cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr);
    cv.style.height = h + 'px';
    var s = w / LOGW;
    cx.setTransform(dpr*s,0,0,dpr*s,0,0);
    draw();
  }
  function W(){ return LOGW; }
  function H(){ return LOGH; }

  function draw(){
    var w = W(), h = H();
    cx.direction='ltr'; cx.clearRect(0,0,w,h);
    cx.fillStyle = '#fffdf8'; cx.fillRect(0,0,w,h);

    var n=state.n, r=state.r;
    var slotW = Math.min(96, (w-80)/Math.max(r,1) - 10);
    var slotGap = 12;
    var slotTotal = r*slotW + (r-1)*slotGap;
    var sx = (w - slotTotal)/2, sy = 70;

    /* labels */
    cx.font = '600 14px "Segoe UI",Tahoma,sans-serif';
    cx.fillStyle = '#6f6759'; cx.textAlign = 'right';
    cx.fillText('الأماكن ('+r+')', w-18, 44);
    cx.fillText('المخزن ('+n+')', w-18, 268);

    /* slots */
    for(var i=0;i<r;i++){
      var x = sx + i*(slotW+slotGap);
      var filled = i < anim.placed;
      cx.beginPath();
      roundRect(cx, x, sy, slotW, 78, 10);
      cx.fillStyle = filled ? '#8a5a2b' : '#f3ede1';
      cx.fill();
      cx.lineWidth = 2; cx.strokeStyle = filled ? '#6d451f' : '#e3d9c8'; cx.stroke();
      cx.textAlign='center';
      if(filled){
        cx.fillStyle = '#fff'; cx.font = '800 26px "Segoe UI",Tahoma,sans-serif';
        cx.fillText(String(i+1), x+slotW/2, sy+50);
        cx.font = '600 11px "Segoe UI",Tahoma,sans-serif';
        cx.fillStyle = 'rgba(255,255,255,.8)';
        cx.fillText('مكان ' + (i+1), x+slotW/2, sy+20);
      } else {
        cx.fillStyle = '#b6ab98'; cx.font = '700 22px "Segoe UI",Tahoma,sans-serif';
        cx.fillText('؟', x+slotW/2, sy+50);
      }
    }

    /* conveyor line */
    cx.strokeStyle = '#e3d9c8'; cx.lineWidth = 2; cx.setLineDash([6,6]);
    cx.beginPath(); cx.moveTo(sx, sy+96); cx.lineTo(sx+slotTotal, sy+96); cx.stroke();
    cx.setLineDash([]);

    /* rack */
    var discR = Math.min(22, (w-70)/n/2 - 4);
    var rackTotal = n*(discR*2+10) - 10;
    var rx = (w - rackTotal)/2, ry = 330;
    for(var j=0;j<n;j++){
      var cx0 = rx + discR + j*(discR*2+10);
      var used = j < anim.placed;
      cx.beginPath(); cx.arc(cx0, ry, discR, 0, Math.PI*2);
      cx.fillStyle = used ? '#e3d9c8' : '#c9a227'; cx.fill();
      cx.lineWidth = 2; cx.strokeStyle = used ? '#d5c9b4' : '#a9861a'; cx.stroke();
      cx.fillStyle = used ? '#a89c88' : '#3a2c07';
      cx.font = '800 15px "Segoe UI",Tahoma,sans-serif'; cx.textAlign='center';
      cx.fillText(String(j+1), cx0, ry+6);
    }

    /* multiplication chain */
    var parts = [];
    for(var k=0;k<anim.placed;k++) parts.push(n-k);
    cx.textAlign='center'; cx.font='800 17px ui-monospace,Menlo,Consolas,monospace';
    cx.fillStyle = '#1e1a15';
    var line = parts.length ? parts.join(' × ') : 'لسه ما بدأتش';
    cx.fillText(line, w/2, 210);
    if(state.mode==='C' && anim.placed===r && r>0){
      cx.font='600 13px "Segoe UI",Tahoma,sans-serif'; cx.fillStyle='#6f6759';
      cx.fillText('÷ ' + r + '! = ' + fmt(fact(r)) + '  →  ' + fmt(nCr(n,r)) + ' توليفة', w/2, 234);
    } else if(anim.placed===r && r>0){
      cx.font='600 13px "Segoe UI",Tahoma,sans-serif'; cx.fillStyle='#6f6759';
      cx.fillText('= ' + fmt(nPr(n,r)) + ' ترتيب', w/2, 234);
    }
  }

  function roundRect(c,x,y,w,h,r){
    c.beginPath(); c.moveTo(x+r,y); c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h); c.lineTo(x+r,y+h);
    c.quadraticCurveTo(x,y+h,x,y+h-r); c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
  }

  function resetAnim(){
    cancelAnimationFrame(anim.raf);
    anim.running=false; anim.placed=0; anim.t=0;
  }
  function run(){
    resetAnim();
    anim.running = true;
    var step = 0;
    var speed = 420;
    function tick(ts){
      if(!anim.t) anim.t = ts;
      var dt = ts - anim.t;
      if(dt > speed){
        step++; anim.placed = step; anim.t = ts;
        draw();
        if(window.akBeep) window.akBeep(360 + step*70, .09, 'triangle');
        if(step >= state.r){ anim.running=false; if(window.akBeep) window.akBeep(720,.16,'sine'); return; }
      }
      anim.raf = requestAnimationFrame(tick);
    }
    anim.raf = requestAnimationFrame(tick);
  }

  /* ---------- binomial ---------- */
  function buildBinomial(){
    var raw = $('bn_num').value, n = Number(raw);
    if(raw==='' || !isFinite(n) || Math.round(n)!==n){ showErr($('err2'),'الأس لازم يكون عدد صحيح من ١ لـ ٨.'); return; }
    if(n<1 || n>8){ showErr($('err2'),'الأس لازم يكون بين ١ و ٨ — فوق كده الحدود بتبقى طويلة على الشاشة.'); return; }
    var a = Number($('ba').value), b = Number($('bb').value);
    if($('ba').value==='' || !isFinite(a)){ showErr($('err2'),'قيمة a لازم تكون رقم.'); return; }
    if($('bb').value==='' || !isFinite(b)){ showErr($('err2'),'قيمة b لازم تكون رقم.'); return; }
    if(Math.abs(a)>99 || Math.abs(b)>99){ showErr($('err2'),'خلي a و b بين −٩٩ و ٩٩ عشان الأرقام تفضل مقروءة.'); return; }
    showErr($('err2'),'');

    var host = $('terms'); host.innerHTML = '';
    var total = 0, formulas = [];
    for(var k=0;k<=n;k++){
      var c = C(n,k);
      var pw = Math.pow(a, n-k) * Math.pow(b, k);
      total += c*pw;
      var label = String(c);
      if(n-k>0) label += 'a' + (n-k>1 ? '^'+(n-k) : '');
      if(k>0) label += 'b' + (k>1 ? '^'+k : '');
      formulas.push((c===1 && k>0 && k<n ? '' : c) + (n-k>0?'a'+(n-k>1?(n-k):''):'') + (k>0?'b'+(k>1?k:''):''));
      var card = document.createElement('div');
      card.style.cssText = 'flex:0 0 auto;background:#fff;border:1px solid #e3d9c8;border-radius:12px;padding:10px 13px;min-width:104px;text-align:center';
      card.innerHTML = '<div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#6f6759;direction:ltr">C('+n+','+k+')='+fmt(c)+'</div>'
        + '<div style="font-family:ui-monospace,Menlo,monospace;font-size:16px;font-weight:800;direction:ltr;margin:3px 0">'+(label||'1')+'</div>'
        + '<div style="font-size:13px;color:#8a5a2b;font-variant-numeric:tabular-nums">'+(pw<0?'−':'')+fmt(Math.abs(c*pw))+'</div>';
      host.appendChild(card);
    }
    $('b_terms').textContent = n+1;
    $('b_sum').textContent = fmt(Math.pow(2,n));
    $('b_val').textContent = (total<0?'−':'')+fmt(Math.abs(total));
    var exact = Math.pow(a+b,n);
    var same = Math.abs(total-exact) < 1e-6;
    $('b_check').innerHTML = (exact<0?'−':'')+fmt(Math.abs(exact)) + ' <small>'+(same?'مطابق':'مش مطابق')+'</small>';
    $('b_formula').textContent = '(a+b)^'+n+' = ' + formulas.join(' + ').replace(/\+ -/g,'− ');

    /* pascal row */
    var rows = [];
    for(var i=0;i<=n;i++){
      var row = [];
      for(var j2=0;j2<=i;j2++) row.push(C(i,j2));
      rows.push(row);
    }
    $('pascal').innerHTML = '<div style="font-size:12.5px;color:#6f6759;margin-bottom:6px">صفوف باسكال لحد الصف '+n+' — الصف الأخير هو معاملات المفكوك:</div>'
      + rows.map(function(rw,idx){
        return '<div style="display:flex;gap:5px;justify-content:center;margin-bottom:3px">' + rw.map(function(v){
          var hot = idx===n;
          return '<span style="font-family:ui-monospace,Menlo,monospace;font-size:12.5px;padding:2px 7px;border-radius:6px;'
            + (hot?'background:#8a5a2b;color:#fff;font-weight:700':'background:#f3ede1;color:#6f6759') + '">'+v+'</span>';
        }).join('') + '</div>';
      }).join('');
    if(window.akBeep) window.akBeep(same?700:300,.12,'sine');
  }

  /* ---------- challenge ---------- */
  var ch = { target:0, mode:'P', solved:false, hintShown:false };
  function newChallenge(){
    var pool = [];
    for(var n=4;n<=9;n++){
      for(var r=1;r<=Math.min(n,5);r++){
        pool.push({n:n,r:r,mode:'P',v:nPr(n,r)});
        pool.push({n:n,r:r,mode:'C',v:nCr(n,r)});
      }
    }
    var pick = pool[Math.floor(Math.random()*pool.length)];
    ch.target = pick.v; ch.mode = pick.mode; ch.solved=false; ch.hintShown=false;
    var pnl = $('ch_panel'); if(pnl) pnl.dataset.built = '';
    $('ch_ok').style.display='none';
    showErr($('err3'),'');
    renderChallenge();
    if(window.akBeep) window.akBeep(480,.08,'square');
  }
  function renderChallenge(){
    var now = state.mode==='P' ? nPr(state.n,state.r) : nCr(state.n,state.r);
    $('ch_text').innerHTML = 'اضبط الماكينة بحيث تطلع <b style="font-size:18px">'+fmt(ch.target)+'</b> '
      + (ch.mode==='P'?'<b>تبديل</b>':'<b>توليفة</b>') + '.';
    $('ch_mode').textContent = state.mode==='P'?'تباديل':'توافيق';
    $('ch_now').innerHTML = 'n = '+state.n+' · r = '+state.r+' → <b style="font-size:18px">'+fmt(now)+'</b>';
    var p = $('ch_panel');
    if(p && p.dataset.built === '1'){
      var cn = $('ch_n'), cr = $('ch_r'), cc = $('ch_chain');
      if(cn) cn.value = state.n;
      if(cr){ cr.value = state.r; cr.max = state.n; }
      if(cc){
        var ch2 = []; for(var i2=0;i2<state.r;i2++) ch2.push(state.n-i2);
        var t2 = 'nPr = ' + ch2.join(' × ') + ' = ' + fmt(nPr(state.n,state.r));
        if(state.mode==='C') t2 += '\nnCr = ' + fmt(nPr(state.n,state.r)) + ' ÷ ' + state.r + '! = ' + fmt(nCr(state.n,state.r));
        cc.textContent = t2;
      }
      var bp = $('ch_P'), bc = $('ch_C');
      if(bp) bp.style.cssText = state.mode==='P' ? 'background:#8a5a2b;color:#fff;border-color:#8a5a2b' : '';
      if(bc) bc.style.cssText = state.mode==='C' ? 'background:#8a5a2b;color:#fff;border-color:#8a5a2b' : '';
      return;
    }
    if(p){
      p.dataset.built = '1';
      p.innerHTML = ''
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">'
        + '<span style="font-size:13px;color:#6f6759">n</span><input type="number" id="ch_n" min="2" max="10" value="'+state.n+'" style="width:76px">'
        + '<span style="font-size:13px;color:#6f6759">r</span><input type="number" id="ch_r" min="1" max="10" value="'+state.r+'" style="width:76px">'
        + '<button class="btn ghost" id="ch_P" style="'+(state.mode==='P'?'background:#8a5a2b;color:#fff;border-color:#8a5a2b':'')+'">تباديل</button>'
        + '<button class="btn ghost" id="ch_C" style="'+(state.mode==='C'?'background:#8a5a2b;color:#fff;border-color:#8a5a2b':'')+'">توافيق</button>'
        + '</div>'
        + '<div id="ch_chain" style="font-family:ui-monospace,Menlo,monospace;font-size:14px;color:#4a3a26;direction:ltr;text-align:left;background:#f3ede1;border-radius:10px;padding:10px 12px;min-height:44px"></div>';
      var chain = []; for(var i=0;i<state.r;i++) chain.push(state.n-i);
      var txt = 'nPr = ' + chain.join(' × ') + ' = ' + fmt(nPr(state.n,state.r));
      if(state.mode==='C') txt += '\nnCr = ' + fmt(nPr(state.n,state.r)) + ' ÷ ' + state.r + '! = ' + fmt(nCr(state.n,state.r));
      $('ch_chain').textContent = txt;
      $('ch_n').addEventListener('change', function(){ if(setN(this.value)) { } else { this.value = state.n; } });
      $('ch_r').addEventListener('change', function(){ if(setR(this.value)) { } else { this.value = state.r; } });
      $('ch_P').addEventListener('click', function(){ state.mode='P'; sync(); });
      $('ch_C').addEventListener('click', function(){ state.mode='C'; sync(); });
    }
  }
  function checkChallenge(){
    var now = state.mode==='P' ? nPr(state.n,state.r) : nCr(state.n,state.r);
    if(state.mode !== ch.mode){
      showErr($('err3'),'نوع العملية مش مطابق للهدف: الهدف '+(ch.mode==='P'?'تباديل':'توافيق')+'.');
      return;
    }
    if(now !== ch.target){
      showErr($('err3'),'الماكينة بتطلع '+fmt(now)+' مش '+fmt(ch.target)+'. جرّب تغيّر r بواحد وشوف الفرق.');
      return;
    }
    showErr($('err3'),''); $('ch_ok').style.display='block';
    ch.solved = true;
    if(window.akBeep){ window.akBeep(660,.1,'sine'); setTimeout(function(){ window.akBeep(880,.16,'sine'); },120); }
  }
  function hintChallenge(){
    /* أصغر n,r بتحقق الهدف */
    var best=null;
    for(var n=2;n<=10;n++) for(var r=1;r<=n;r++){
      var v = ch.mode==='P'?nPr(n,r):nCr(n,r);
      if(v===ch.target && (!best || n<best.n)) best={n:n,r:r};
    }
    if(best) showErr($('err3'),'هنت: جرّب n = '+best.n+' و r = '+best.r+' مع '+(ch.mode==='P'?'التباديل':'التوافيق')+'.');
    else showErr($('err3'),'الهدف ده مش متحقق في مدى الماكينة.');
  }

  /* ---------- wiring ---------- */
  $('n_rng').addEventListener('input', function(){ setN(this.value); });
  $('n_num').addEventListener('change', function(){ if(!setN(this.value)) this.value = state.n; });
  $('r_rng').addEventListener('input', function(){ setR(this.value); });
  $('r_num').addEventListener('change', function(){ if(!setR(this.value)) this.value = state.r; });
  Array.prototype.forEach.call($('mode_seg').children, function(b){
    b.addEventListener('click', function(){ state.mode = b.dataset.mode; sync(); });
  });
  $('run').addEventListener('click', run);
  $('reset').addEventListener('click', function(){ resetAnim(); draw(); });
  $('build').addEventListener('click', buildBinomial);
  $('bn_rng').addEventListener('input', function(){ $('bn_num').value = this.value; buildBinomial(); });
  $('bn_num').addEventListener('change', function(){ $('bn_rng').value = this.value; buildBinomial(); });
  $('ba').addEventListener('input', buildBinomial);
  $('bb').addEventListener('input', buildBinomial);
  $('ch_new').addEventListener('click', newChallenge);
  $('ch_check').addEventListener('click', checkChallenge);
  $('ch_hint').addEventListener('click', hintChallenge);

  /* tabs */
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function(t){
    t.addEventListener('click', function(){
      var i = t.dataset.st;
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function(x){ x.setAttribute('aria-selected', String(x===t)); });
      Array.prototype.forEach.call(document.querySelectorAll('.station'), function(s){ s.hidden = (s.dataset.st !== i); });
      if(i==='0'){ fit(); }
      if(i==='1'){ buildBinomial(); }
      if(window.akBeep) window.akBeep(520,.05,'sine');
    });
  });

  window.addEventListener('resize', fit);

  /* init */
  sync();
  fit();
  buildBinomial();
  newChallenge();

  /* expose for live checks */
  window.__algebra = { nPr:nPr, nCr:nCr, fact:fact, state:state, C:C };
})();


/* رابط مباشر لتبويب: ?tab=0..3 */
(function(){
  try{
    var m = /[?&]tab=(\d)/.exec(location.search);
    if(!m) return;
    var t = document.querySelector('.tab[data-st="'+m[1]+'"]');
    if(t) setTimeout(function(){ t.click(); }, 80);
  }catch(e){}
})();
