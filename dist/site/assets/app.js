/* ============================================================
   Motor del sitio: dibuja páginas, quizzes y actividades interactivas.
   Funciona igual como sitio completo (mode:'site') o como
   fragmento para incrustar en Google Sites (mode:'embed').
   ============================================================ */
(function(){
'use strict';
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const shuffle = a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const store = {
  get(k){try{return localStorage.getItem('ca4:'+k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem('ca4:'+k,v)}catch(e){}}
};
const NOTE = {tip:['','Dato útil'],warn:['warn','Cuidado'],safe:['safe','Seguridad'],bad:['bad','Error común']};

/* ---------------- QUIZ ---------------- */
function quiz(el, items, opt={}){
  let i=0, score=0;
  const order = shuffle(items.map((_,k)=>k));
  function show(){
    if(i>=items.length) return end();
    const it = items[order[i]];
    const opts = shuffle(it.o.map((t,k)=>({t,k})));
    el.innerHTML = `<div class="quiz-box">
      <div class="q-top"><span>${opt.label||'Pregunta'} ${i+1} de ${items.length}</span><span>${score} acierto${score===1?'':'s'}</span></div>
      <div class="progress"><i style="width:${i/items.length*100}%"></i></div>
      ${it.ctx?`<div class="q-ctx">${it.ctx}</div>`:''}
      <div class="q-text">${it.q}</div>
      <div class="opts">${opts.map(o=>`<button class="opt" data-k="${o.k}">${o.t}</button>`).join('')}</div>
      <div class="why"></div>
      <div style="margin-top:12px;text-align:right"><button class="btn dark sm next" style="display:none">${i+1<items.length?'Siguiente →':'Ver resultado'}</button></div>
    </div>`;
    $$('.opt',el).forEach(b=>b.addEventListener('click',()=>{
      const k = +b.dataset.k, good = k===it.a;
      $$('.opt',el).forEach(x=>{x.disabled=true; if(+x.dataset.k===it.a) x.classList.add('right')});
      if(good) score++; else b.classList.add('wrong');
      const w = $('.why',el);
      w.innerHTML = (good?'<b>¡Correcto!</b> ':'<b>No exactamente.</b> ')+(it.why||'');
      w.classList.add('on');
      $('.next',el).style.display='inline-flex';
    }));
    $('.next',el).addEventListener('click',()=>{i++;show()});
  }
  function end(){
    const pct = Math.round(score/items.length*100);
    const [medal,msg] = pct===100?['','¡Perfecto! Dominas el tema.']:pct>=70?['','¡Muy bien! Estás listo para la práctica.']:pct>=50?['','Vas bien, repasa los puntos que fallaste.']:['','Repasa el contenido y vuelve a intentarlo.'];
    if(opt.key){const prev=+store.get('q:'+opt.key)||0; if(pct>prev) store.set('q:'+opt.key,pct)}
    el.innerHTML = `<div class="quiz-box result"><div class="score">${score}/${items.length}</div><p><b>${pct}%</b> · ${msg}</p><button class="btn dark">Intentar de nuevo</button></div>`;
    $('.btn',el).addEventListener('click',()=>{i=0;score=0;show()});
  }
  show();
}

/* ---------------- EMPAREJAR ---------------- */
function match(el,g){
  const L = g.pairs.map((p,i)=>({t:p[0],i}));
  const R = shuffle(g.pairs.map((p,i)=>({t:p[1],i})));
  let sel=null, ok=0, tries=0;
  el.innerHTML = `<div class="match"><div class="col" data-s="l">${L.map(x=>`<button class="mchip" data-i="${x.i}">${x.t}</button>`).join('')}</div><div class="col" data-s="r">${R.map(x=>`<button class="mchip" data-i="${x.i}">${x.t}</button>`).join('')}</div></div>
  <div class="stat-row"><span>Parejas: <b class="ok">0</b>/${g.pairs.length}</span><span>Intentos: <b class="tr">0</b></span><span class="fin"></span></div>`;
  $$('.mchip',el).forEach(b=>b.addEventListener('click',()=>{
    if(b.classList.contains('ok')) return;
    const side = b.parentElement.dataset.s;
    if(!sel || sel.side===side){
      $$('.mchip.sel',el).forEach(x=>x.classList.remove('sel'));
      b.classList.add('sel'); sel={side,i:+b.dataset.i,b}; return;
    }
    tries++; $('.tr',el).textContent=tries;
    if(sel.i===+b.dataset.i){
      sel.b.classList.remove('sel'); sel.b.classList.add('ok'); b.classList.add('ok'); ok++;
      $('.ok',el).textContent=ok;
      if(ok===g.pairs.length) $('.fin',el).innerHTML='<b>¡Completado!</b> '+(tries===ok?'Sin errores ':'Con '+(tries-ok)+' error(es).');
    }else{
      [sel.b,b].forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),400)});
      sel.b.classList.remove('sel');
    }
    sel=null;
  }));
}

/* ---------------- ORDENAR ---------------- */
function order(el,g){
  let arr;
  const mix = ()=>{do{arr=shuffle(g.items.map((t,i)=>({t,i})))}while(arr.every((x,k)=>x.i===k)&&arr.length>1)};
  mix();
  function draw(res){
    el.innerHTML = `<ol class="order">${arr.map((x,k)=>`<li class="${res?(x.i===k?'ok':'bad'):''}"><span class="num">${k+1}</span><span class="tx">${x.t}</span><span class="mv"><button data-k="${k}" data-d="-1" aria-label="Subir">▲</button><button data-k="${k}" data-d="1" aria-label="Bajar">▼</button></span></li>`).join('')}</ol>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="btn dark sm chk">Comprobar orden</button><button class="btn line sm mx">Mezclar</button></div><div class="stat-row"><span class="fin"></span></div>`;
    $$('.mv button',el).forEach(b=>b.addEventListener('click',()=>{
      const k=+b.dataset.k, d=+b.dataset.d, j=k+d; if(j<0||j>=arr.length) return;
      [arr[k],arr[j]]=[arr[j],arr[k]]; draw();
    }));
    $('.chk',el).addEventListener('click',()=>{
      draw(true);
      const good = arr.filter((x,k)=>x.i===k).length;
      $('.fin',el).innerHTML = good===arr.length?'<b>¡Orden correcto!</b>':`Vas ${good} de ${arr.length} en su lugar. Los rojos están mal ubicados.`;
    });
    $('.mx',el).addEventListener('click',()=>{mix();draw()});
  }
  draw();
}

/* ---------------- CLASIFICAR ---------------- */
function classify(el,g){
  let q, i, score, busy;
  function start(){q=shuffle(g.items);i=0;score=0;busy=false;show()}
  function show(){
    if(i>=q.length){
      el.innerHTML=`<div class="result"><div class="score">${score}/${q.length}</div><p>${score===q.length?'¡Clasificación perfecta!':'Repasa las categorías y vuelve a intentarlo.'}</p><button class="btn dark">Intentar de nuevo</button></div>`;
      $('.btn',el).addEventListener('click',start); return;
    }
    el.innerHTML=`<div class="stat-row" style="margin:0 0 6px"><span>Elemento <b>${i+1}</b>/${q.length}</span><span>Aciertos: <b>${score}</b></span></div>
      <div class="cls-card">${q[i][0]}</div><div class="cls-opts">${g.cats.map((c,k)=>`<button class="btn dark" data-k="${k}">${c}</button>`).join('')}</div><div class="stat-row"><span class="fb"></span></div>`;
    $$('.cls-opts button',el).forEach(b=>b.addEventListener('click',()=>{
      if(busy) return; busy=true;
      const good=+b.dataset.k===q[i][1], card=$('.cls-card',el);
      card.classList.add(good?'flash-ok':'flash-bad');
      if(good) score++;
      $('.fb',el).innerHTML = good?'¡Correcto!':`Era: <b>${g.cats[q[i][1]]}</b>${q[i][2]?' — '+q[i][2]:''}`;
      setTimeout(()=>{i++;busy=false;show()}, good?650:1900);
    }));
  }
  start();
}

/* ---------------- MEMORIA ---------------- */
function flip(el,g){
  const cards = shuffle(g.pairs.flatMap((p,i)=>[{t:p[0],i,id:i+'a'},{t:p[1],i,id:i+'b'}]));
  let open=[], done=0, moves=0, lock=false;
  el.innerHTML = `<div class="memory">${cards.map((c,k)=>`<button class="mem" data-k="${k}"><div class="in"><div class="f">?</div><div class="b">${c.t}</div></div></button>`).join('')}</div><div class="stat-row"><span>Parejas: <b class="dn">0</b>/${g.pairs.length}</span><span>Movimientos: <b class="mv">0</b></span><span class="fin"></span></div>`;
  $$('.mem',el).forEach(b=>b.addEventListener('click',()=>{
    if(lock||b.classList.contains('flip')||b.classList.contains('done')) return;
    b.classList.add('flip'); open.push(b);
    if(open.length===2){
      moves++; $('.mv',el).textContent=moves; lock=true;
      const [a,c]=open.map(x=>cards[+x.dataset.k]);
      setTimeout(()=>{
        if(a.i===c.i){open.forEach(x=>{x.classList.remove('flip');x.classList.add('done')});done++;$('.dn',el).textContent=done;
          if(done===g.pairs.length) $('.fin',el).innerHTML='<b>¡Lo lograste!</b> en '+moves+' movimientos.'}
        else open.forEach(x=>x.classList.remove('flip'));
        open=[];lock=false;
      },a.i===c.i?350:900);
    }
  }));
}

/* ---------------- TERMINAL SIMULADA ---------------- */
function terminal(el,g){
  const keys = Object.keys(g.cmds);
  el.innerHTML = `${g.task?`<div class="note"><b class="t">Reto</b>${g.task}</div>`:''}
    <div class="cmd"><div class="bar"><i></i><i></i><i></i>&nbsp; ${g.shell||'Símbolo del sistema (simulado)'}</div><div class="out"></div><div class="in-row"><span>${g.prompt||'C:\\&gt;'}</span><input type="text" autocomplete="off" spellcheck="false" aria-label="Comando" placeholder="escribe un comando y presiona Enter"></div></div>
    <div class="chips">${keys.map(k=>`<button data-c="${k.replace(/"/g,'&quot;')}">${k.replace(/</g,'&lt;')}</button>`).join('')}${keys.includes('ayuda')?'':'<button data-c="ayuda">ayuda</button>'}</div>`;
  const out=$('.out',el), inp=$('input',el);
  const print = t=>{out.textContent += t+'\n'; out.scrollTop=out.scrollHeight};
  print(g.intro||'Simulador educativo. Escribe "ayuda" para ver los comandos disponibles.');
  function run(line){
    const t=line.trim(); if(!t) return;
    print((g.prompt||'C:\\>').replace('&gt;','>')+' '+t);
    const low=t.toLowerCase(), first=low.split(/\s+/)[0];
    if(first==='help'||first==='ayuda') print('Comandos disponibles:\n  '+keys.filter(k=>k!=='ayuda').join('\n  ')+'\n  cls  (limpia la pantalla)');
    else if(first==='cls'||first==='clear') out.textContent='';
    else if(g.cmds[low]) print(g.cmds[low]);
    else if(g.cmds[first]) print(g.cmds[first]);
    else print(`'${first}' no se reconoce o no está en este simulador. Escribe ayuda.`);
    print('');
  }
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){run(inp.value);inp.value=''}});
  $$('.chips button',el).forEach(b=>b.addEventListener('click',()=>{run(b.dataset.c);inp.focus()}));
}

/* ---------------- HOTSPOTS ---------------- */
function hotspot(el,g){
  const spots = ART.spots[g.art], svg = ART.map[g.art]();
  el.innerHTML = `<div class="hot"><div>${svg}</div><div class="info"><h4>Toca una pieza</h4><p>Selecciona cualquier componente del diagrama para ver qué hace y cómo reconocerlo.</p></div></div>
  <div class="stat-row"><span>Explorados: <b class="n">0</b>/${Object.keys(spots).length}</span></div>`;
  const seen=new Set();
  $$('[data-id]',el).forEach(n=>n.addEventListener('click',()=>{
    $$('[data-id]',el).forEach(x=>x.classList.remove('sel')); n.classList.add('sel');
    const s=spots[n.dataset.id]; if(!s) return;
    $('.info',el).innerHTML=`<h4>${s[0]}</h4><p>${s[1]}</p>`;
    seen.add(n.dataset.id); $('.n',el).textContent=seen.size;
  }));
}

/* ---------------- Juego genérico ---------------- */
/* ============================================================
   Juegos de mecánica distinta al quiz (se insertan dentro de app.js):
   semáforo, caza de errores, pizarrón (cuadrícula), ruleta,
   escenario (decisiones), armar (constructor) y caída (clasificar al vuelo).
   Comparten marcador (puntos, vidas, racha), sonido opcional y confeti.
   Respetan prefers-reduced-motion.
   ============================================================ */
const SND = {on:true};
let ACX = null;
const RM = ()=>!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function tone(f,d,type,v,when){
  if(!SND.on) return;
  try{
    ACX = ACX || new (window.AudioContext||window.webkitAudioContext)();
    const t=ACX.currentTime+(when||0), o=ACX.createOscillator(), g=ACX.createGain();
    o.type=type||'triangle'; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(v||.07,t); g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(g); g.connect(ACX.destination); o.start(t); o.stop(t+d+.02);
  }catch(e){}
}
const sfx = {
  ok:()=>{tone(659,.12);tone(988,.2,'triangle',.07,.1)},
  bad:()=>{tone(220,.16,'sawtooth',.035);tone(160,.22,'sawtooth',.035,.1)},
  tap:()=>tone(740,.06),
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.22,'triangle',.07,i*.12))
};
const STAR = on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="${on?'#e07a2c':'#e6e8ee'}" stroke="#2e3340" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
function confetti(host){
  if(RM()) return;
  const cv=document.createElement('canvas'); cv.className='ar-cf'; host.appendChild(cv);
  const w=cv.width=host.clientWidth||600, h=cv.height=host.clientHeight||400, cx=cv.getContext('2d');
  const cols=['#e07a2c','#f2a65a','#2e3340','#1e9e5a','#8a93a8'];
  let bits=Array.from({length:90},()=>({x:w/2,y:h/3,vx:(Math.random()-.5)*12,vy:-Math.random()*10-3,s:5+Math.random()*6,c:cols[Math.floor(Math.random()*cols.length)],r:Math.random()*6,l:80+Math.floor(Math.random()*40)}));
  (function loop(){
    cx.clearRect(0,0,w,h); bits=bits.filter(b=>b.l-->0);
    bits.forEach(b=>{b.vy+=.32;b.x+=b.vx;b.y+=b.vy;b.r+=.2;cx.save();cx.translate(b.x,b.y);cx.rotate(b.r);cx.fillStyle=b.c;cx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2);cx.restore()});
    if(bits.length) requestAnimationFrame(loop); else cv.remove();
  })();
}
/* Marco común: marcador + escenario */
function arFrame(el,o){
  o=o||{};
  el.innerHTML=`<div class="ar ${o.cls||''}"><div class="ar-hud"><span class="ar-pill">Puntos <b class="pt">0</b></span>${o.lives?`<span class="ar-pill">Vidas <span class="lv">${'<i class="on"></i>'.repeat(o.lives)}</span></span>`:''}${o.streak?`<span class="ar-pill">Racha <b class="st">0</b></span>`:''}<button type="button" class="ar-snd">Sonido: ${SND.on?'sí':'no'}</button></div><div class="ar-stage"></div></div>`;
  const box=$('.ar',el), st=$('.ar-stage',el);
  $('.ar-snd',el).addEventListener('click',e=>{SND.on=!SND.on;e.target.textContent='Sonido: '+(SND.on?'sí':'no')});
  const F={box,st,pts:0,lives:o.lives||0,streak:0,
    add(n){F.pts+=n;$('.pt',el).textContent=F.pts},
    hit(){F.streak++;const s=$('.st',el);if(s)s.textContent=F.streak},
    miss(){F.streak=0;const s=$('.st',el);if(s)s.textContent=0;if(o.lives){F.lives--;$$('.lv i',el).forEach((d,k)=>d.classList.toggle('on',k<F.lives))}},
    dead(){return !!o.lives&&F.lives<=0}
  };
  return F;
}
function arEnd(F,o){
  const pct=o.total?Math.round(o.score/o.total*100):0, n=pct>=90?3:pct>=60?2:pct>0?1:0;
  const msg=o.msg||(pct>=90?'¡Excelente! Dominas este tema.':pct>=60?'¡Muy bien! Repasa lo que falló para llegar a la perfección.':'Vuelve al contenido de la semana y vuelve a intentarlo.');
  F.st.innerHTML=`<div class="ar-end"><div class="ar-stars">${[0,1,2].map(k=>STAR(k<n)).join('')}</div><div class="ar-big">${o.score}/${o.total}</div><p>${msg}</p>${o.review||''}<button class="btn dark" type="button">Intentar de nuevo</button></div>`;
  if(n>=2){sfx.win();confetti(F.box)}
  $('.btn',F.st).addEventListener('click',o.retry);
}
const fbHTML=(ok,t)=>`<div class="ar-banner ${ok?'ok':'bad'}"><b>${ok?'Correcto.':'No exactamente.'}</b> ${t||''}</div>`;

/* ---------------- SEMÁFORO: verde o rojo ---------------- */
function semaforo(el,g){
  const yes=g.yes||'Verdadero', no=g.no||'Falso';
  function start(){
    const F=arFrame(el,{lives:3,streak:1}), q=shuffle(g.items); let i=0, good=0;
    function show(){
      if(i>=q.length||F.dead()) return arEnd(F,{score:good,total:q.length,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa el contenido y vuelve a intentarlo.':null});
      const it=q[i];
      F.st.innerHTML=`<p class="ar-count">Tarjeta ${i+1} de ${q.length}</p><div class="ar-card">${it[3]?`<span class="ar-tag">${it[3]}</span>`:''}<p class="ar-say">${it[0]}</p></div><div class="ar-lights"><button class="ar-light g" data-v="1" type="button">${yes}</button><button class="ar-light r" data-v="0" type="button">${no}</button></div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.ar-light',F.st).forEach(b=>b.addEventListener('click',()=>{
        const ok=(+b.dataset.v===1)===!!it[1];
        $$('.ar-light',F.st).forEach(x=>x.disabled=true); b.classList.add('on');
        if(ok){good++;F.hit();F.add(10+Math.min(F.streak-1,5)*2);sfx.ok()}else{F.miss();sfx.bad()}
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,it[2])+`<button class="btn dark sm nx" type="button">${i+1<q.length&&!F.dead()?'Siguiente':'Ver resultado'}</button>`;
        $('.nx',F.st).addEventListener('click',()=>{i++;show()}); $('.nx',F.st).focus({preventScroll:true});
      }));
    }
    show();
  }
  start();
}

/* ---------------- CAZA DE ERRORES: toca lo que está mal ---------------- */
function caza(el,g){
  const rounds=g.rounds||[{ask:g.ask,parts:g.parts}];
  function start(){
    const F=arFrame(el,{}); let r=0, found=0, total=0, wrong=0;
    function show(){
      if(r>=rounds.length) return arEnd(F,{score:Math.max(0,found-wrong),total,retry:start});
      const R=rounds[r];
      F.st.innerHTML=`<p class="ar-count">Texto ${r+1} de ${rounds.length}</p><p class="ar-ask">${R.ask||g.ask||'Toca las partes que tienen un problema.'}</p><div class="ar-text">${R.parts.map((p,k)=>`<span class="tk" role="button" tabindex="0" data-k="${k}">${p[0]}</span>`).join(' ')}</div><div class="ar-row"><button class="btn dark sm chk" type="button">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      const tk=$$('.tk',F.st), flip=t=>t.classList.toggle('pick');
      tk.forEach(t=>{t.addEventListener('click',()=>{if(!t.dataset.done){flip(t);sfx.tap()}});t.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!t.dataset.done){e.preventDefault();flip(t)}})});
      $('.chk',F.st).addEventListener('click',function(){
        let f=0,w=0,n=0,notes=[];
        tk.forEach((t,k)=>{const p=R.parts[k],bad=!!p[1],pick=t.classList.contains('pick');t.dataset.done=1;
          if(bad){n++;notes.push(`<li><b>${p[0]}</b> — ${p[2]||''}</li>`)}
          if(bad&&pick){f++;t.classList.add('hit')}else if(bad){t.classList.add('miss')}else if(pick){w++;t.classList.add('fa')}});
        found+=f;wrong+=w;total+=n;F.add(Math.max(0,f*10-w*5));
        (f===n&&w===0)?sfx.ok():sfx.bad();
        $('.ar-fb',F.st).innerHTML=`<div class="ar-banner ${f===n&&w===0?'ok':'bad'}"><b>Encontraste ${f} de ${n}${w?` y marcaste ${w} parte${w>1?'s':''} que no ten${w>1?'ían':'ía'} error`:''}.</b></div><ul class="ar-notes">${notes.join('')}</ul><button class="btn dark sm nx" type="button">${r+1<rounds.length?'Siguiente texto':'Ver resultado'}</button>`;
        this.style.display='none';
        $('.nx',F.st).addEventListener('click',()=>{r++;show()});
      });
    }
    show();
  }
  start();
}

/* ---------------- PIZARRÓN: selecciona en la cuadrícula ---------------- */
function cuadricula(el,g){
  function start(){
    const F=arFrame(el,{cls:'board'}), q=shuffle(g.rounds); let r=0, perfect=0;
    function show(){
      if(r>=q.length) return arEnd(F,{score:perfect,total:q.length,retry:start});
      const R=q[r], cells=shuffle(R.cells);
      F.st.innerHTML=`<p class="ar-count">Ronda ${r+1} de ${q.length}</p><p class="ar-ask">${R.ask}</p><div class="grid9">${cells.map((c,k)=>`<button type="button" class="cell" data-k="${k}">${c[0]}</button>`).join('')}</div><div class="ar-row"><button class="btn sm chk" type="button">Comprobar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.cell',F.st).forEach(b=>b.addEventListener('click',()=>{if(!b.dataset.done){b.classList.toggle('pick');sfx.tap()}}));
      $('.chk',F.st).addEventListener('click',function(){
        let right=0,bad=0,miss=0;
        $$('.cell',F.st).forEach((b,k)=>{const want=!!cells[k][1],pick=b.classList.contains('pick');b.dataset.done=1;
          if(want&&pick){right++;b.classList.add('ok')}else if(want){miss++;b.classList.add('miss')}else if(pick){bad++;b.classList.add('bad')}});
        const ok=!miss&&!bad; if(ok) perfect++;
        F.add(Math.max(0,right*10-bad*5)); ok?sfx.ok():sfx.bad();
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,ok?(R.why||''):`Acertaste ${right}, te faltaron ${miss} y marcaste ${bad} de más. ${R.why||''}`)+`<button class="btn sm nx" type="button">${r+1<q.length?'Siguiente ronda':'Ver resultado'}</button>`;
        this.style.display='none';
        $('.nx',F.st).addEventListener('click',()=>{r++;show()});
      });
    }
    show();
  }
  start();
}

/* ---------------- RULETA: sortea un reto ---------------- */
function ruleta(el,g){
  const S=g.sectors, n=S.length, seg=360/n, cols=['#2e3340','#e07a2c','#59607a','#f2a65a'];
  const pt=(a,r)=>[(Math.sin(a)*r).toFixed(2),(-Math.cos(a)*r).toFixed(2)];
  const slices=S.map((s,i)=>{
    const a0=i*seg*Math.PI/180, a1=(i+1)*seg*Math.PI/180, am=(a0+a1)/2, p0=pt(a0,150), p1=pt(a1,150), tp=pt(am,96);
    return `<g data-i="${i}"><path d="M0 0L${p0[0]} ${p0[1]}A150 150 0 ${seg>180?1:0} 1 ${p1[0]} ${p1[1]}Z" fill="${cols[i%cols.length]}" stroke="#fff" stroke-width="3"/><text x="${tp[0]}" y="${tp[1]}" transform="rotate(${(am*180/Math.PI).toFixed(1)} ${tp[0]} ${tp[1]})" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="${n>8?10:12}" font-weight="700" font-family="Roboto,sans-serif">${s[0]}</text></g>`;
  }).join('');
  let cur=0, used=new Set(), busy=false;
  el.innerHTML=`<div class="ar ruleta"><div class="ar-stage"><div class="wheelbox"><div class="pointer"></div><svg class="wheel" viewBox="-160 -160 320 320" aria-hidden="true">${slices}<circle r="26" fill="#fff" stroke="#2e3340" stroke-width="4"/></svg></div><div class="ar-row"><button class="btn spin" type="button">Girar la ruleta</button><button class="btn line sm rst" type="button" style="display:none">Reiniciar</button></div><div class="wres" aria-live="polite"><p class="ar-ask">Gira la ruleta y cumple el reto que te toque.</p></div><p class="ar-count" style="text-align:center">Retos realizados: <b class="rn">0</b> de ${n}</p></div></div>`;
  const w=$('.wheel',el), res=$('.wres',el), btn=$('.spin',el);
  function done(i){
    used.add(i); busy=false; btn.disabled=false; sfx.ok();
    $$('g[data-i]',w).forEach(x=>x.style.opacity=used.has(+x.dataset.i)?.45:1);
    $('.rn',el).textContent=used.size;
    const s=S[i];
    res.innerHTML=`<div class="ar-card"><span class="ar-tag">${s[0]}</span><p class="ar-say">${s[1]}</p>${s[2]?`<details><summary>Ver respuesta</summary><p>${s[2]}</p></details>`:''}</div>`;
    if(used.size===n){btn.style.display='none';$('.rst',el).style.display='';res.insertAdjacentHTML('beforeend','<div class="ar-banner ok"><b>¡Completaste toda la ruleta!</b></div>');sfx.win();confetti($('.ar',el))}
  }
  btn.addEventListener('click',()=>{
    if(busy) return; busy=true; btn.disabled=true; sfx.tap();
    const pool=S.map((_,i)=>i).filter(i=>!used.has(i)), i=pool[Math.floor(Math.random()*pool.length)];
    const target=i*seg+seg*(.15+.7*Math.random());
    cur+=360*4+((360-target)-(cur%360)+360)%360;
    res.innerHTML='<p class="ar-ask">Girando…</p>';
    if(RM()){w.style.transition='none'}else{w.style.transition=''}
    w.style.transform=`rotate(${cur}deg)`;
    setTimeout(()=>done(i),RM()?50:4100);
  });
  $('.rst',el).addEventListener('click',()=>{used.clear();$$('g[data-i]',w).forEach(x=>x.style.opacity=1);$('.rn',el).textContent=0;btn.style.display='';$('.rst',el).style.display='none';res.innerHTML='<p class="ar-ask">Gira la ruleta y cumple el reto que te toque.</p>'});
}

/* ---------------- ESCENARIO: toma decisiones ---------------- */
function escenario(el,g){
  function start(){
    const F=arFrame(el,{streak:1}); let i=0, good=0, log=[];
    function show(){
      if(i>=g.steps.length) return arEnd(F,{score:good,total:g.steps.length,retry:start,review:log.length?`<div class="ar-notes"><b>Para mejorar:</b><ul>${log.join('')}</ul></div>`:''});
      const s=g.steps[i], opts=shuffle(s.opts.map((o,k)=>({t:o[0],ok:o[1],fb:o[2],k})));
      F.st.innerHTML=`${i===0&&g.intro?`<div class="ar-intro">${g.intro}</div>`:''}<p class="ar-count">Decisión ${i+1} de ${g.steps.length}</p><div class="ar-chat"><span class="av">${(s.who||'?').trim().charAt(0).toUpperCase()}</span><div class="bub"><b>${s.who||''}</b><p>${s.say}</p></div></div>${s.ask?`<p class="ar-ask">${s.ask}</p>`:''}<div class="ar-tiles">${opts.map((o,k)=>`<button type="button" class="tile" data-k="${k}"><span class="l">${'ABCD'[k]}</span><span>${o.t}</span></button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.tile',F.st).forEach(b=>b.addEventListener('click',()=>{
        const o=opts[+b.dataset.k];
        $$('.tile',F.st).forEach((x,k)=>{x.disabled=true;if(opts[k].ok)x.classList.add('ok')});
        if(o.ok){good++;F.hit();F.add(10);sfx.ok()}else{b.classList.add('bad');F.miss();sfx.bad();log.push(`<li><b>${s.who||'Decisión '+(i+1)}:</b> ${(s.opts.find(x=>x[1])||[,,''])[0]}</li>`)}
        $('.ar-fb',F.st).innerHTML=fbHTML(o.ok,o.fb)+`<button class="btn dark sm nx" type="button">${i+1<g.steps.length?'Continuar':'Ver resultado'}</button>`;
        $('.nx',F.st).addEventListener('click',()=>{i++;show()}); $('.nx',F.st).focus({preventScroll:true});
      }));
    }
    show();
  }
  start();
}

/* ---------------- ARMAR: construye la pieza con vista previa ---------------- */
function armar(el,g){
  function start(){
    const F=arFrame(el,{}); const sel=g.slots.map(()=>-1);
    const prev=()=>g.preview.map(l=>`<div class="pv-${l[0]}">${l[1].replace(/\{(\d+)\}/g,(m,k)=>sel[+k]>=0?g.slots[+k].o[sel[+k]]:'<i class="blank">______</i>')}</div>`).join('');
    F.st.innerHTML=`${g.task?`<p class="ar-ask">${g.task}</p>`:''}<div class="armar"><div class="slots">${g.slots.map((s,k)=>`<div class="slot" data-k="${k}"><b>${s.l}</b><div class="opts2">${s.o.map((t,j)=>`<button type="button" class="ch" data-j="${j}">${t}</button>`).join('')}</div><small class="sw"></small></div>`).join('')}</div><div class="pv ${g.skin||''}"><span class="ar-tag">${g.pvTitle||'Vista previa'}</span><div class="pvb">${prev()}</div></div></div><div class="ar-row"><button class="btn dark sm chk" type="button">Comprobar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    $$('.slot',F.st).forEach(sl=>$$('.ch',sl).forEach(b=>b.addEventListener('click',()=>{
      if(F.locked) return; const k=+sl.dataset.k; sel[k]=+b.dataset.j;
      $$('.ch',sl).forEach(x=>x.classList.toggle('sel',x===b)); $('.pvb',F.st).innerHTML=prev(); sfx.tap();
    })));
    $('.chk',F.st).addEventListener('click',function(){
      if(sel.includes(-1)){$('.ar-fb',F.st).innerHTML='<div class="ar-banner bad"><b>Elige una opción en cada fila antes de comprobar.</b></div>';return}
      F.locked=true; let ok=0;
      g.slots.forEach((s,k)=>{const sl=$$('.slot',F.st)[k],good=sel[k]===s.a; if(good)ok++;
        $$('.ch',sl).forEach((x,j)=>{x.disabled=true;if(j===s.a)x.classList.add('ok');else if(j===sel[k])x.classList.add('bad')});
        $('.sw',sl).innerHTML=good?'':s.why||''; });
      F.add(ok*10); ok===g.slots.length?sfx.ok():sfx.bad(); this.style.display='none';
      $('.ar-fb',F.st).innerHTML=fbHTML(ok===g.slots.length,`${ok} de ${g.slots.length} piezas correctas.`)+`<button class="btn dark sm nx" type="button">Armar otra vez</button>`;
      if(ok===g.slots.length) confetti(F.box);
      $('.nx',F.st).addEventListener('click',start);
    });
  }
  start();
}

/* ---------------- CAÍDA: clasifica al vuelo ---------------- */
function caida(el,g){
  function start(){
    const F=arFrame(el,{lives:3,streak:1}), q=shuffle(g.items); let i=0, good=0, y=0, paused=false, over=false, last=0, lock=false, raf=0;
    const H=250, speed=(g.speed||34);
    F.st.innerHTML=`<p class="ar-count">Elemento <b class="ar-i">1</b> de ${q.length}</p><div class="arena" style="height:${H}px"><div class="drop"></div></div><div class="bins"><button type="button" class="bin" data-k="0"><span>${g.cats[0]}</span><small>tecla ←</small></button><button type="button" class="bin" data-k="1"><span>${g.cats[1]}</span><small>tecla →</small></button></div><div class="ar-row"><button class="btn line sm pz" type="button">Pausa</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const drop=$('.drop',F.st), arena=$('.arena',F.st), fb=$('.ar-fb',F.st);
    function put(){ if(i>=q.length||F.dead()){over=true;cancelAnimationFrame(raf);return arEnd(F,{score:good,total:q.length,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa las categorías y vuelve a intentarlo.':null})}
      drop.innerHTML=q[i][0]; y=0; drop.style.transform='translate(-50%,0)'; $('.ar-i',F.st).textContent=i+1; lock=false; }
    function answer(k){
      if(lock||over||paused) return; lock=true;
      const it=q[i], ok=k===it[1];
      if(ok){good++;F.hit();F.add(10+Math.min(F.streak-1,5)*2);sfx.ok()}else{F.miss();sfx.bad()}
      fb.innerHTML=fbHTML(ok,ok?'':`Iba en <b>${g.cats[it[1]]}</b>. ${it[2]||''}`);
      setTimeout(()=>{fb.innerHTML='';i++;put()},ok?350:1700);
    }
    function tick(t){
      if(over||!document.body.contains(el)) return;
      const dt=Math.min(.25,(t-last)/1000||0); last=t;
      if(!paused&&!lock&&!RM()){ y+=speed*dt; drop.style.transform=`translate(-50%,${Math.min(y,H-46)}px)`;
        if(y>=H-46){ lock=true; F.miss(); sfx.bad(); const it=q[i]; fb.innerHTML=fbHTML(false,`Se cayó. Iba en <b>${g.cats[it[1]]}</b>. ${it[2]||''}`); setTimeout(()=>{fb.innerHTML='';i++;put()},1700); } }
      raf=requestAnimationFrame(tick);
    }
    $$('.bin',F.st).forEach(b=>b.addEventListener('click',()=>answer(+b.dataset.k)));
    $('.pz',F.st).addEventListener('click',function(){paused=!paused;this.textContent=paused?'Seguir':'Pausa';arena.classList.toggle('paused',paused)});
    el.tabIndex=0; el.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();answer(0)}else if(e.key==='ArrowRight'){e.preventDefault();answer(1)}};
    put(); raf=requestAnimationFrame(t=>{last=t;tick(t)});
  }
  start();
}

/* ============================================================
   Actividades interactivas adicionales (se insertan dentro de app.js):
   - lab: editor de código (HTML, CSS y JavaScript) con vista previa y
     retos que se comprueban solos.
   - crucigrama: se arma automáticamente a partir de palabras y pistas.
   - reloj: reto contrarreloj de preguntas.
   - escape: escape room por salas con acertijos.
   Usan el mismo marcador, sonido y confeti que los demás juegos.
   ============================================================ */

/* ---------------- LABORATORIO DE CÓDIGO ---------------- */
function labDoc(code,mode,id){
  if(mode==='js'){
    return '<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font:15px/1.5 system-ui,Arial,sans-serif;margin:10px;color:#222}</style></head><body><div id="salida"></div><script>'
    +'(function(){var id='+JSON.stringify(id)+',L=[];function s(k){parent.postMessage({lab:id,k:k,v:L.slice()},"*")}'
    +'function f(a){return Array.prototype.map.call(a,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ")}'
    +'console.log=function(){L.push(f(arguments));s("out")};console.error=function(){L.push("Error: "+f(arguments));s("out")};'
    +'window.onerror=function(m){L.push("Error: "+m);s("out");return true};'
    +'window.addEventListener("load",function(){setTimeout(function(){s("done")},60)});})();'
    +'<\/script><script>try{\n'+code+'\n}catch(e){console.error(e.message)}<\/script></body></html>';
  }
  const base='<base target="_blank">';
  if(/<html[\s>]/i.test(code)){
    return /<head[^>]*>/i.test(code)?code.replace(/<head[^>]*>/i,m=>m+'<meta charset="utf-8">'+base):'<meta charset="utf-8">'+base+code;
  }
  return '<!doctype html><html><head><meta charset="utf-8">'+base+'<style>body{font:16px/1.5 system-ui,Arial,sans-serif;margin:12px;color:#222}</style></head><body>'+code+'</body></html>';
}
function labChecks(rules,doc,code,out){
  const norm = v=>String(v).replace(/\s/g,'').toLowerCase();
  return rules.map(r=>{
    let ok=false;
    try{
      if(r.has){ ok = doc.querySelectorAll(r.has).length >= (r.min||1); }
      else if(r.text){ const re=new RegExp(r.re||'\\S','i'); ok = Array.from(doc.querySelectorAll(r.text)).some(e=>re.test(e.textContent)); }
      else if(r.attr){ const re=new RegExp(r.re||'.','i'); ok = Array.from(doc.querySelectorAll(r.attr)).some(e=>e.hasAttribute(r.name)&&re.test(e.getAttribute(r.name))); }
      else if(r.css){ const w=doc.defaultView, els=Array.from(doc.querySelectorAll(r.css));
        ok = els.some(e=>{const v=w.getComputedStyle(e)[r.prop]; return r.eq!==undefined?norm(v)===norm(r.eq):r.not!==undefined?norm(v)!==norm(r.not):!!v}); }
      else if(r.code){ ok = new RegExp(r.code,'i').test(code); }
      else if(r.out!==undefined){ ok = out!==null && new RegExp(r.out,'i').test(out.join('\n')); }
    }catch(e){ ok=false; }
    return {d:r.d,ok};
  });
}
function lab(el,g){
  const steps=g.steps, id=g.id||('lab'+Math.random().toString(36).slice(2,7));
  let cur=0, passed=new Set(), timer=null, onMsg=null;
  try{ passed=new Set(JSON.parse(store.get('lab:'+id)||'[]')) }catch(e){}
  function draw(){
    if(onMsg){ window.removeEventListener('message',onMsg); onMsg=null }
    clearTimeout(timer);
    const s=steps[cur], mode=s.mode||g.mode||'web', hasChecks=!!(s.checks&&s.checks.length);
    const saved=store.get('labc:'+id+':'+cur);
    el.innerHTML=`<div class="lab">
      <div class="lab-nav" role="tablist">${steps.map((x,k)=>`<button type="button" class="${k===cur?'on':''}${passed.has(k)?' ok':''}" data-k="${k}" aria-label="Paso ${k+1}${passed.has(k)?' (superado)':''}">${k+1}</button>`).join('')}<span class="lab-prog">${hasChecks?`<b class="lp">${passed.size}</b> de ${steps.filter(x=>x.checks&&x.checks.length).length} retos superados`:''}</span></div>
      <h4 class="lab-h">${s.h}</h4>
      ${(Array.isArray(s.p)?s.p:s.p?[s.p]:[]).map(t=>`<p>${t}</p>`).join('')}
      ${s.task?`<div class="note"><b class="t">Tu reto</b>${s.task}</div>`:''}
      <div class="lab-ed">
        <div class="lab-pane"><div class="lab-bar"><b>${mode==='js'?'JavaScript':'HTML y CSS'}</b><span><button class="btn dark sm run" type="button">Ejecutar</button> <button class="btn line sm rst" type="button">Restablecer</button></span></div>
          <div class="lab-code"><pre class="lab-ln" aria-hidden="true"></pre><textarea class="lab-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Editor de código del paso ${cur+1}"></textarea></div></div>
        <div class="lab-pane"><div class="lab-bar"><b>Resultado</b><span class="lab-st"></span></div>
          <iframe class="lab-out" title="Resultado del código" sandbox="${mode==='js'?'allow-scripts':'allow-same-origin allow-popups allow-popups-to-escape-sandbox'}"></iframe>
          ${mode==='js'?'<pre class="lab-console" aria-live="polite">La consola aparecerá aquí al ejecutar.</pre>':''}</div>
      </div>
      ${hasChecks?'<ul class="lab-checks"></ul>':''}
      <div class="lab-fb" aria-live="polite"></div>
      <div class="lab-foot">${cur>0?'<button class="btn line sm prev" type="button">Anterior</button>':''}${s.hint?'<button class="btn line sm hint" type="button">Ver pista</button>':''}${s.sol?'<button class="btn line sm sol" type="button">Ver una solución posible</button>':''}${cur<steps.length-1?'<button class="btn dark sm next" type="button">Siguiente paso</button>':''}</div>
    </div>`;
    const ta=$('.lab-ta',el), ln=$('.lab-ln',el), ifr=$('.lab-out',el), fb=$('.lab-fb',el), ul=$('.lab-checks',el);
    ta.value = saved!==null&&saved!==undefined ? saved : s.code||'';
    const gut=()=>{ln.textContent=Array.from({length:ta.value.split('\n').length},(_,k)=>k+1).join('\n')};
    const showChecks=res=>{
      if(!ul) return;
      ul.innerHTML=res.map(r=>`<li class="${r.ok?'ok':'no'}"><span aria-hidden="true">${r.ok?'&#10003;':'&#9675;'}</span> ${String(r.d).replace(/&/g,'&amp;').replace(/</g,'&lt;')}<span class="sr"> ${r.ok?'(cumple)':'(aún no cumple)'}</span></li>`).join('');
      const all=res.every(r=>r.ok);
      if(all){
        fb.innerHTML=fbHTML(true,'¡Reto superado! '+(s.why||'Tu código cumple todo lo pedido.'));
        if(!passed.has(cur)){ passed.add(cur); store.set('lab:'+id,JSON.stringify(Array.from(passed))); sfx.ok();
          const b=$$('.lab-nav button',el)[cur]; if(b) b.classList.add('ok'); const lp=$('.lp',el); if(lp) lp.textContent=passed.size; }
      }else fb.innerHTML=`<div class="ar-banner bad"><b>Todavía no.</b> Revisa los puntos marcados con círculo y vuelve a ejecutar. Si te atascas, usa «Ver pista».</div>`;
    };
    const initial=()=>{ ul&&(ul.innerHTML=s.checks.map(r=>`<li><span aria-hidden="true">&#9675;</span> ${r.d}</li>`).join('')) };
    function run(){
      store.set('labc:'+id+':'+cur,ta.value);
      if(mode==='js'){
        $('.lab-console',el).textContent='Ejecutando…';
        ifr.srcdoc=labDoc(ta.value,'js',id+cur);
        clearTimeout(timer);
        timer=setTimeout(()=>{ const c=$('.lab-console',el); if(c&&c.textContent==='Ejecutando…') c.textContent='(El programa no mostró nada con console.log.)' },1500);
      }else{
        ifr.onload=()=>{ if(hasChecks){ try{ showChecks(labChecks(s.checks,ifr.contentDocument,ta.value,null)) }catch(e){} } };
        ifr.srcdoc=labDoc(ta.value,'web',id);
      }
    }
    if(mode==='js'){
      onMsg=e=>{
        const d=e.data; if(!d||d.lab!==id+cur||e.source!==ifr.contentWindow) return;
        const c=$('.lab-console',el); if(c) c.textContent=d.v.length?d.v.join('\n'):'(El programa no mostró nada con console.log.)';
        if(d.k==='done'&&hasChecks) showChecks(labChecks(s.checks,null,ta.value,d.v));
      };
      window.addEventListener('message',onMsg);
    }
    gut(); if(hasChecks) initial();
    ta.addEventListener('input',()=>{ gut(); if(mode==='web'){ clearTimeout(timer); timer=setTimeout(run,650) } });
    ta.addEventListener('scroll',()=>{ln.scrollTop=ta.scrollTop});
    ta.addEventListener('keydown',e=>{
      if(e.key==='Tab'&&!e.shiftKey){ e.preventDefault(); const a=ta.selectionStart,b=ta.selectionEnd; ta.value=ta.value.slice(0,a)+'  '+ta.value.slice(b); ta.selectionStart=ta.selectionEnd=a+2; gut(); }
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); run(); }
    });
    $('.run',el).addEventListener('click',()=>{ clearTimeout(timer); run() });
    $('.rst',el).addEventListener('click',()=>{ ta.value=s.code||''; store.set('labc:'+id+':'+cur,ta.value); gut(); fb.innerHTML=''; if(hasChecks) initial(); run() });
    const hb=$('.hint',el); if(hb) hb.addEventListener('click',()=>{ fb.innerHTML=`<div class="ar-banner"><b>Pista.</b> ${String(s.hint).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</div>` });
    const sb=$('.sol',el); if(sb) sb.addEventListener('click',()=>{ ta.value=s.sol; gut(); fb.innerHTML=`<div class="ar-banner"><b>Una solución posible.</b> Compárala con la tuya: puede haber más de una forma correcta. Usa «Restablecer» para volver al código inicial.</div>`; run() });
    $$('.lab-nav button',el).forEach(b=>b.addEventListener('click',()=>{cur=+b.dataset.k;draw()}));
    const nx=$('.next',el); if(nx) nx.addEventListener('click',()=>{cur++;draw()});
    const pv=$('.prev',el); if(pv) pv.addEventListener('click',()=>{cur--;draw()});
    run();
  }
  draw();
}

/* ---------------- CRUCIGRAMA ---------------- */
function xwLayout(list){
  const ws=list.map(x=>({w:String(x[0]).toUpperCase().replace(/[^A-ZÑ]/g,''),clue:x[1],why:x[2]||''})).filter(x=>x.w.length>1).sort((a,b)=>b.w.length-a.w.length);
  const G=new Map(), D=new Map(), P=[], k=(r,c)=>r+','+c;
  const can=(w,r,c,d)=>{
    const dr=d?1:0, dc=d?0:1;
    if(G.has(k(r-dr,c-dc))||G.has(k(r+dr*w.length,c+dc*w.length))) return -1;
    let n=0;
    for(let i=0;i<w.length;i++){
      const rr=r+dr*i, cc=c+dc*i, ex=G.get(k(rr,cc));
      if(ex!==undefined){ if(ex!==w[i]||D.get(k(rr,cc)).has(d)) return -1; n++; }
      else if(G.has(k(rr+dc,cc+dr))||G.has(k(rr-dc,cc-dr))) return -1;
    }
    return n;
  };
  const put=(x,r,c,d)=>{ const dr=d?1:0, dc=d?0:1;
    for(let i=0;i<x.w.length;i++){ const kk=k(r+dr*i,c+dc*i); G.set(kk,x.w[i]); if(!D.has(kk)) D.set(kk,new Set()); D.get(kk).add(d); }
    P.push(Object.assign({},x,{r,c,d})); };
  if(!ws.length) return {cells:[],words:[],rows:0,cols:0,skipped:[]};
  put(ws[0],0,0,0);
  let rest=ws.slice(1);
  for(let pass=0;pass<3&&rest.length;pass++){
    const again=[];
    rest.forEach(x=>{
      let best=null;
      P.forEach(p=>{
        for(let i=0;i<x.w.length;i++) for(let j=0;j<p.w.length;j++){
          if(x.w[i]!==p.w[j]) continue;
          const d=p.d?0:1, r=p.d?p.r+j:p.r-i, c=p.d?p.c-i:p.c+j, n=can(x.w,r,c,d);
          if(n<1) continue;
          const rs=P.map(q=>q.r).concat([r]), cs=P.map(q=>q.c).concat([c]);
          const r2=P.map(q=>q.r+(q.d?q.w.length:1)).concat([r+(d?x.w.length:1)]), c2=P.map(q=>q.c+(q.d?1:q.w.length)).concat([c+(d?1:x.w.length)]);
          const area=(Math.max.apply(0,r2)-Math.min.apply(0,rs))*(Math.max.apply(0,c2)-Math.min.apply(0,cs));
          const sc=n*1000-area; if(!best||sc>best.sc) best={r,c,d,sc};
        }
      });
      if(best) put(x,best.r,best.c,best.d); else again.push(x);
    });
    rest=again;
  }
  const mr=Math.min.apply(0,P.map(p=>p.r)), mc=Math.min.apply(0,P.map(p=>p.c));
  P.forEach(p=>{p.r-=mr;p.c-=mc});
  const cells=new Map();
  P.forEach(p=>{ for(let i=0;i<p.w.length;i++){ const r=p.r+(p.d?i:0), c=p.c+(p.d?0:i), kk=k(r,c); if(!cells.has(kk)) cells.set(kk,{r,c,ch:p.w[i],w:{}}); cells.get(kk).w[p.d]=p; } });
  const starts=P.map(p=>[p.r,p.c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const num={}; let n=0;
  starts.forEach(s=>{ const kk=k(s[0],s[1]); if(!num[kk]) num[kk]=++n; });
  P.forEach(p=>{p.n=num[k(p.r,p.c)]});
  return {cells:Array.from(cells.values()),words:P,rows:Math.max.apply(0,P.map(p=>p.r+(p.d?p.w.length:1))),cols:Math.max.apply(0,P.map(p=>p.c+(p.d?1:p.w.length))),skipped:rest,num};
}
function crucigrama(el,g){
  const L=xwLayout(g.words);
  if(L.skipped.length) console.warn('crucigrama sin cruce:',L.skipped.map(x=>x.w).join(', '));
  const cellAt={}; L.cells.forEach(c=>{cellAt[c.r+','+c.c]=c});
  let dir=0, hints=0, checks=0, won=false, curCell=null;
  const across=L.words.filter(p=>!p.d).sort((a,b)=>a.n-b.n), down=L.words.filter(p=>p.d).sort((a,b)=>a.n-b.n);
  let rowsHTML='';
  for(let r=0;r<L.rows;r++){
    rowsHTML+='<tr>';
    for(let c=0;c<L.cols;c++){
      const cl=cellAt[r+','+c];
      rowsHTML+=cl?`<td class="xc"><span class="xn">${L.num[r+','+c]||''}</span><input maxlength="1" data-r="${r}" data-c="${c}" autocomplete="off" autocapitalize="characters" aria-label="Fila ${r+1}, columna ${c+1}${L.num[r+','+c]?', pista '+L.num[r+','+c]:''}"></td>`:'<td class="x0"></td>';
    }
    rowsHTML+='</tr>';
  }
  const clue=(p)=>`<li><button type="button" class="xclue" data-n="${p.n}" data-d="${p.d}"><b>${p.n}.</b> ${p.clue} <small>(${p.w.length} letras)</small></button></li>`;
  el.innerHTML=`<div class="xw"><div class="xw-main"><div class="xw-gridwrap"><table class="xw-grid" role="grid">${rowsHTML}</table></div>
    <div class="xw-clues"><h4>Horizontales</h4><ul>${across.map(clue).join('')}</ul><h4>Verticales</h4><ul>${down.map(clue).join('')}</ul></div></div>
    <div class="xw-bar"><button class="btn dark sm chk" type="button">Comprobar</button><button class="btn line sm hint" type="button">Revelar una letra</button><button class="btn line sm clr" type="button">Reintentar</button><button class="btn line sm ans" type="button">Ver respuestas</button><span class="xw-stat" aria-live="polite"></span></div>
    <div class="xw-fb" aria-live="polite"></div></div>`;
  const inputs=$$('.xw-grid input',el), byPos={}; inputs.forEach(i=>{byPos[i.dataset.r+','+i.dataset.c]=i});
  const wordOf=(r,c,d)=>cellAt[r+','+c]&&cellAt[r+','+c].w[d];
  const mark=()=>{ $$('.xc',el).forEach(t=>t.classList.remove('cur'));
    if(!curCell) return; const w=wordOf(curCell.r,curCell.c,dir); if(!w) return;
    for(let i=0;i<w.w.length;i++){ const inp=byPos[(w.r+(w.d?i:0))+','+(w.c+(w.d?0:i))]; if(inp) inp.parentElement.classList.add('cur'); } };
  const focusAt=(r,c)=>{ const i=byPos[r+','+c]; if(i){ i.focus(); i.select&&i.select(); } };
  inputs.forEach(inp=>{
    const r=+inp.dataset.r, c=+inp.dataset.c;
    inp.addEventListener('focus',()=>{ curCell={r,c}; const cl=cellAt[r+','+c]; if(!cl.w[dir]) dir=dir?0:1; mark(); });
    inp.addEventListener('click',()=>{ const cl=cellAt[r+','+c]; if(curCell&&curCell.r===r&&curCell.c===c&&cl.w[0]&&cl.w[1]) dir=dir?0:1; curCell={r,c}; mark(); });
    inp.addEventListener('input',()=>{
      inp.value=inp.value.toUpperCase().replace(/[^A-ZÑ]/g,'').slice(-1); inp.parentElement.classList.remove('ok','bad');
      if(inp.value){ const nr=r+(dir?1:0), nc=c+(dir?0:1); if(byPos[nr+','+nc]) focusAt(nr,nc); }
    });
    inp.addEventListener('keydown',e=>{
      const mv={ArrowRight:[0,1],ArrowLeft:[0,-1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
      if(mv){ e.preventDefault(); let nr=r+mv[0], nc=c+mv[1]; while(nr>=0&&nc>=0&&nr<L.rows&&nc<L.cols&&!byPos[nr+','+nc]){nr+=mv[0];nc+=mv[1]} if(byPos[nr+','+nc]){ dir=mv[0]?1:0; focusAt(nr,nc); } }
      else if(e.key==='Backspace'&&!inp.value){ const pr=r-(dir?1:0), pc=c-(dir?0:1); if(byPos[pr+','+pc]){ e.preventDefault(); byPos[pr+','+pc].value=''; focusAt(pr,pc); } }
      else if(e.key==='Enter'){ e.preventDefault(); const cl=cellAt[r+','+c]; if(cl.w[0]&&cl.w[1]){ dir=dir?0:1; mark(); } }
    });
  });
  $$('.xclue',el).forEach(b=>b.addEventListener('click',()=>{ const p=L.words.find(x=>x.n===+b.dataset.n&&x.d===+b.dataset.d); dir=p.d; focusAt(p.r,p.c); mark(); }));
  const stat=()=>{ let done=0; L.words.forEach(p=>{ let ok=true; for(let i=0;i<p.w.length;i++){ const inp=byPos[(p.r+(p.d?i:0))+','+(p.c+(p.d?0:i))]; if(inp.value!==p.w[i]) ok=false; } if(ok) done++; });
    $('.xw-stat',el).innerHTML=`Palabras completas y correctas: <b>${done}</b> de ${L.words.length}`; return done; };
  $('.chk',el).addEventListener('click',()=>{
    checks++; let wrong=0, empty=0;
    inputs.forEach(inp=>{ const t=inp.parentElement, ch=cellAt[inp.dataset.r+','+inp.dataset.c].ch; t.classList.remove('ok','bad'); if(!inp.value) empty++; else if(inp.value===ch) t.classList.add('ok'); else{ t.classList.add('bad'); wrong++; } });
    const done=stat(), fb=$('.xw-fb',el);
    if(done===L.words.length){ won=true; sfx.win(); confetti(el);
      const n=hints===0&&checks<=2?3:hints<=2?2:1;
      fb.innerHTML=`<div class="ar-banner ok"><b>¡Crucigrama completo!</b> ${[0,1,2].map(i=>'<span class="xs">'+STAR(i<n)+'</span>').join('')} Usaste ${hints} pista${hints===1?'':'s'} y ${checks} comprobación${checks===1?'':'es'}.</div>`; }
    else{ sfx.bad(); fb.innerHTML=`<div class="ar-banner bad"><b>Todavía no está completo.</b> ${wrong?`Hay ${wrong} letra${wrong===1?'':'s'} incorrecta${wrong===1?'':'s'} (en rojo). `:''}${empty?`Faltan ${empty} casilla${empty===1?'':'s'} por llenar. `:''}Relee las pistas, corrige y vuelve a comprobar.</div>`; }
  });
  $('.hint',el).addEventListener('click',()=>{
    const wrongCell=i=>i.value!==cellAt[i.dataset.r+','+i.dataset.c].ch;
    const here=curCell&&byPos[curCell.r+','+curCell.c];
    const pick=(here&&wrongCell(here))?here:inputs.find(wrongCell);
    if(!pick) return; const target={r:+pick.dataset.r,c:+pick.dataset.c}; const inp=pick; inp.value=cellAt[target.r+','+target.c].ch; inp.parentElement.classList.add('ok'); hints++; sfx.tap(); stat();
    $('.xw-fb',el).innerHTML=`<div class="ar-banner"><b>Letra revelada.</b> Pistas usadas: ${hints}.</div>`;
  });
  $('.clr',el).addEventListener('click',()=>{ inputs.forEach(i=>{i.value='';i.parentElement.classList.remove('ok','bad')}); hints=0; checks=0; won=false; $('.xw-fb',el).innerHTML=''; stat(); if(inputs[0]) inputs[0].focus(); });
  $('.ans',el).addEventListener('click',()=>{
    inputs.forEach(i=>{i.value=cellAt[i.dataset.r+','+i.dataset.c].ch; i.parentElement.classList.add('ok')}); stat();
    const list=L.words.filter(p=>p.why).sort((a,b)=>a.d-b.d||a.n-b.n);
    $('.xw-fb',el).innerHTML=`<div class="ar-banner"><b>Respuestas.</b> Usa «Reintentar» para volver a jugar.</div>`+(list.length?`<ul class="xw-why">${list.map(p=>`<li><b>${p.w}</b> (${p.d?'vertical':'horizontal'} ${p.n}): ${p.why}</li>`).join('')}</ul>`:'');
  });
  stat();
}

/* ---------------- RETO CONTRARRELOJ ---------------- */
function reloj(el,g){
  const total=g.seconds||90, bonus=g.bonus===undefined?3:g.bonus, penalty=g.penalty===undefined?4:g.penalty;
  function intro(){
    el.innerHTML=`<div class="rl-intro"><h4>Reto contrarreloj</h4><p>Tienes <b>${total} segundos</b>. Cada acierto suma puntos y <b>+${bonus} s</b>; cada error resta <b>${penalty} s</b>. Responde todas las preguntas que puedas antes de que se acabe el tiempo.</p><button class="btn dark" type="button">Comenzar</button></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{streak:1}), q=shuffle(g.items); let i=0, good=0, left=total, missed=[], busy=false;
    F.st.innerHTML=`<div class="rl-time"><span class="rl-n">${left}</span> s<div class="rl-bar"><i></i></div></div><div class="rl-q"></div>`;
    const tick=setInterval(()=>{
      if(!el.isConnected){ clearInterval(tick); return; }
      if(busy) return;
      left--; paint(); if(left<=0){ clearInterval(tick); finish(); }
    },1000);
    function paint(){ const n=$('.rl-n',F.st); if(!n) return; n.textContent=Math.max(0,left); $('.rl-bar i',F.st).style.width=Math.max(0,Math.min(100,left/total*100))+'%'; $('.rl-time',F.st).classList.toggle('low',left<=10); }
    function finish(){ clearInterval(tick); arEnd(F,{score:good,total:q.length,retry:intro,msg:`Respondiste bien ${good} de ${Math.min(i,q.length)} preguntas intentadas${left>0&&i>=q.length?' y terminaste con '+left+' s de sobra':''}.`,review:missed.length?`<div class="rl-rev"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''}); }
    function show(){
      if(i>=q.length||left<=0) return finish();
      const it=q[i], opts=shuffle(it.o.map((t,k)=>({t,k})));
      $('.rl-q',F.st).innerHTML=`<p class="ar-count">Pregunta ${i+1} de ${q.length}</p><div class="ar-card"><p class="ar-say">${it.q}</p></div><div class="opts">${opts.map(o=>`<button class="opt" data-k="${o.k}" type="button">${o.t}</button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.opt',F.st).forEach(b=>b.addEventListener('click',()=>{
        if(busy) return; busy=true;
        const ok=+b.dataset.k===it.a;
        $$('.opt',F.st).forEach(x=>{x.disabled=true; if(+x.dataset.k===it.a) x.classList.add('right')});
        if(ok){ good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); left+=bonus; sfx.ok(); paint(); setTimeout(()=>{busy=false;i++;show()},650); }
        else{ b.classList.add('wrong'); F.miss(); left-=penalty; sfx.bad(); paint(); missed.push(`${it.q} <b>${it.o[it.a]}</b>. ${it.why||''}`);
          $('.ar-fb',F.st).innerHTML=fbHTML(false,it.why||'')+'<button class="btn dark sm nx" type="button">Continuar</button>';
          $('.nx',F.st).addEventListener('click',()=>{busy=false;i++;show()}); $('.nx',F.st).focus({preventScroll:true}); }
      }));
    }
    paint(); show();
  }
  intro();
}

/* ---------------- ESCAPE ROOM ---------------- */
const DOOR = open=>`<svg viewBox="0 0 90 120" role="img" aria-label="${open?'Puerta abierta':'Puerta cerrada'}"><rect x="6" y="6" width="78" height="112" rx="6" fill="#d9dde5" stroke="#2e3340" stroke-width="4"/>${open?'<path d="M14 14 L58 22 V108 L14 112 Z" fill="#2e3340"/><circle cx="52" cy="66" r="3" fill="#e07a2c"/><path d="M60 24 H78 V106 H60 Z" fill="#fff6ec"/>':'<rect x="16" y="16" width="58" height="92" rx="4" fill="#2e3340"/><rect x="34" y="58" width="22" height="22" rx="4" fill="#e07a2c"/><path d="M38 58 v-7 a7 7 0 0 1 14 0 v7" fill="none" stroke="#e07a2c" stroke-width="4"/><circle cx="45" cy="69" r="3" fill="#2e3340"/>'}</svg>`;
const normTxt = s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').trim();
function escapeRoom(el,g){
  function intro(){
    el.innerHTML=`<div class="esc-intro"><div class="esc-door">${DOOR(false)}</div><div><h4>${g.title}</h4><p>${g.story}</p><p><b>Cómo se juega:</b> hay ${g.rooms.length} salas. Resuelve el acertijo de cada una para abrir la puerta. Puedes pedir una pista, pero te cuesta puntos.</p><button class="btn dark" type="button">Entrar a la primera sala</button></div></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{}), R=g.rooms; let i=0, tries=0, hints=0, pts=0, sec=0;
    const tm=setInterval(()=>{ if(!el.isConnected){clearInterval(tm);return} sec++; const t=$('.esc-time',F.st); if(t) t.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); },1000);
    function room(){
      if(i>=R.length){ clearInterval(tm); return end(); }
      const r=R[i]; let fails=0, usedHint=false;
      F.st.innerHTML=`<p class="ar-count">Sala ${i+1} de ${R.length} · <span class="esc-time">${Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}</span></p>
        <div class="esc-room"><div class="esc-door" id="ed">${DOOR(false)}</div><div class="esc-scene"><h4>${r.name}</h4><p>${r.scene}</p>${r.clue?`<p class="esc-clue"><b>Objeto en la sala:</b> ${r.clue}</p>`:''}</div></div>
        <div class="ar-card"><p class="ar-say">${r.q}</p>${r.o?`<div class="opts">${shuffle(r.o.map((t,k)=>({t,k}))).map(o=>`<button class="opt" data-k="${o.k}" type="button">${o.t}</button>`).join('')}</div>`:`<form class="esc-form"><input type="text" autocomplete="off" aria-label="Tu respuesta" placeholder="Escribe tu respuesta"><button class="btn dark sm" type="submit">Probar</button></form>`}</div>
        <div class="ar-fb" aria-live="polite"></div><div class="esc-foot">${r.hint?'<button class="btn line sm hb" type="button">Pedir pista (-15 puntos)</button>':''}</div>`;
      const open=why=>{ $('#ed',F.st).innerHTML=DOOR(true); sfx.ok(); const got=Math.max(20,100-fails*20-(usedHint?15:0)); pts+=got; F.add(got);
        $('.ar-fb',F.st).innerHTML=fbHTML(true,(why||r.why||'')+' <b>La puerta se abre.</b>')+`<button class="btn dark sm nx" type="button">${i+1<R.length?'Pasar a la siguiente sala':'Salir'}</button>`;
        $$('.opt,.esc-form input,.esc-form button',F.st).forEach(x=>x.disabled=true); $('.nx',F.st).addEventListener('click',()=>{i++;room()}); $('.nx',F.st).focus({preventScroll:true}); };
      const wrong=()=>{ fails++; tries++; sfx.bad(); $('.ar-fb',F.st).innerHTML=`<div class="ar-banner bad"><b>La cerradura no cede.</b> Esa no es la respuesta. ${fails>=2&&r.hint&&!usedHint?'Quizá te convenga pedir una pista.':'Relee la escena y el objeto de la sala.'}</div>`; };
      $$('.opt',F.st).forEach(b=>b.addEventListener('click',()=>{ if(+b.dataset.k===r.a) open(); else{ b.classList.add('wrong'); b.disabled=true; wrong(); } }));
      const fm=$('.esc-form',F.st); if(fm) fm.addEventListener('submit',e=>{ e.preventDefault(); const v=normTxt($('input',fm).value); if(!v) return; const ok=(r.answers||[]).some(a=>normTxt(a)===v); if(ok) open(); else wrong(); });
      const hb=$('.hb',F.st); if(hb) hb.addEventListener('click',()=>{ if(!usedHint){ usedHint=true; hints++; } $('.ar-fb',F.st).innerHTML=`<div class="ar-banner"><b>Pista.</b> ${r.hint}</div>`; });
    }
    function end(){
      const total=R.length*100, pct=Math.round(pts/total*100);
      arEnd(F,{score:pts,total,retry:intro,msg:`¡Escapaste! Tiempo: ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')} · intentos fallidos: ${tries} · pistas: ${hints}. ${g.finale||''}`});
    }
    room();
  }
  intro();
}

/* ============================================================
   EXPLORA: un simulador distinto para cada semana, dentro del
   CONTENIDO (se inserta dentro de app.js). La clave es el id de
   la semana, por ejemplo 'u1-semana-7'.
   Cada uno: { t:'título', i:'instrucción', m:function(el){...} }
   ============================================================ */
const wEsc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const wIcon = n=>`<svg class="wic" viewBox="0 0 100 100" aria-hidden="true">${ART.ICON[n]||''}</svg>`;
const wChips = (g,items,on)=>`<div class="wchips" data-g="${g}">${items.map((t,i)=>`<button type="button" class="wchip${i===on?' on':''}" data-v="${i}">${t}</button>`).join('')}</div>`;
function wOn(el,g,fn){
  const bs=$$(`[data-g="${g}"] .wchip`,el);
  bs.forEach(b=>b.addEventListener('click',()=>{bs.forEach(x=>x.classList.remove('on'));b.classList.add('on');fn(+b.dataset.v)}));
}
const wBar = (l,v,max,txt)=>`<div class="wbar"><span>${l}</span><i><b style="width:${Math.max(0,Math.min(100,v/max*100))}%"></b></i><em>${txt===undefined?v+'/'+max:txt}</em></div>`;
const wSel = (k,l,opts,def)=>`<label class="wl">${l}<select data-k="${k}">${opts.map((o,i)=>`<option value="${i}"${i===(def||0)?' selected':''}>${o}</option>`).join('')}</select></label>`;
const wRange = (k,l,min,max,val,step)=>`<label class="wl">${l}: <output data-o="${k}">${val}</output><input type="range" data-k="${k}" min="${min}" max="${max}" value="${val}" step="${step||1}"></label>`;
const wText = (k,l,val,ph)=>`<label class="wl">${l}<input type="text" data-k="${k}" value="${wEsc(val||'')}" placeholder="${wEsc(ph||'')}"></label>`;
const wGet = (el,k)=>$(`[data-k="${k}"]`,el);
function wInput(el,fn){
  $$('input,select,textarea',el).forEach(x=>x.addEventListener('input',()=>{const o=$(`[data-o="${x.dataset.k}"]`,el); if(o) o.textContent=x.value; fn()}));
  fn();
}
const WIDGETS = {};
function widgetHTML(id){
  const w=WIDGETS[id]; if(!w) return '';
  return `<div class="wg"><div class="wg-h"><span>Explora</span><h4>${w.t}</h4><p>${w.i}</p></div><div class="wg-b" data-w="${id}"></div></div>`;
}
function mountWidgets(root){ $$('.wg-b',root).forEach(el=>{const w=WIDGETS[el.dataset.w]; if(w) w.m(el)}); }

/* Explora - Unidad 1 */
const wTable = (head,rows)=>`<div class="tblwrap"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const wBox = (small,big,p)=>`<div class="wbox best"><small>${small}</small><div class="wbig sm">${big}</div><p>${p}</p></div>`;

Object.assign(WIDGETS,{
'u1-semana-1':{t:'¿Dónde quedó mi archivo?',i:'Elige dónde guardaste el inventario y qué problema ocurre.',m(el){
  const W=['Solo en el escritorio','En una memoria USB','En Drive (nube)'], E=['El equipo se daña','No hay internet','Olvidé la memoria en casa'];
  const R=[[[0,'Si no hay otra copia, el archivo puede perderse con el equipo.'],[1,'El archivo está en el equipo: se abre sin internet.'],[1,'La memoria no importa: el archivo está en el equipo.']],
    [[1,'La memoria está aparte del equipo: se abre en otro.'],[1,'La memoria no necesita internet.'],[0,'Sin la memoria no hay archivo, salvo que tengas otra copia.']],
    [[1,'Entra con tu cuenta desde otro equipo.'],[0,'No podrás abrirlo, salvo que hayas activado antes el acceso sin conexión.'],[1,'La memoria no importa: está en tu cuenta.']]];
  let w=0,e=0;
  el.innerHTML=wChips('w',W,0)+wChips('e',E,0)+'<div class="out"></div>';
  const draw=()=>{const r=R[w][e];$('.out',el).innerHTML=wBox(`${W[w]} · ${E[e]}`,r[0]?'Puedes seguir trabajando':'Te quedas sin el archivo',r[1])};
  wOn(el,'w',v=>{w=v;draw()});wOn(el,'e',v=>{e=v;draw()});draw();
}},

'u1-semana-2':{t:'Prueba el nombre de tu archivo',i:'Escribe un nombre y elige la extensión. La lista revisa las normas.',m(el){
  const X=['.xlsx','.docx','.pdf','.png'];
  el.innerHTML=`<div class="wrow">${wText('n','Nombre del archivo','Lista final FINAL','ej. inventario_sensores_v2')}${wSel('x','Extensión',X,0)}</div><div class="wbig sm"></div><ul class="wchk"></ul>`;
  wInput(el,()=>{
    const n=wGet(el,'n').value.trim();
    const C=[['Sin espacios (usa _ o -)',n&&!/\s/.test(n)],['Sin tildes, ñ ni signos raros',n&&/^[A-Za-z0-9_\-\s]+$/.test(n)],['Dice de qué trata (8 letras o más)',n.length>=8],['Incluye versión o fecha (v2, 2027-02-15)',/v\d+|20\d\d/i.test(n)],['Sin «final», «nuevo» ni «copia»',n&&!/final|nuevo|copia/i.test(n)]];
    $('.wbig',el).textContent=(n||'(sin nombre)')+X[+wGet(el,'x').value];
    $('.wchk',el).innerHTML=C.map(c=>`<li class="${c[1]?'ok':'no'}">${c[1]?'Cumple':'Falta'} · ${c[0]}</li>`).join('');
  });
}},

'u1-semana-3':{t:'Encuentra la ruta',i:'Abre carpetas y toca un archivo para ver la ruta completa.',m(el){
  const T={'01_Inventario':{'Sensores':['sensores.xlsx','ficha_ultrasonico.docx'],'Actuadores':['motores.xlsx']},'02_Prestamos':{'2027':['registro_marzo.xlsx','reglas.pdf']},'03_Evidencias':{'Fotos':['caja_A2.jpg'],'Bitacora':['bitacora.docx']}};
  let a=null,b=null,f=null;
  const btn=(t,k,on,pad)=>`<button type="button" class="wchip${on?' on':''}" data-k="${k}" data-t="${t}" style="margin:3px 0 3px ${pad}px">${t}</button>`;
  el.innerHTML='<div class="tree"></div><div class="wres"></div>';
  function draw(){
    let h='<b>Robotica_2027</b>';
    Object.keys(T).forEach(x=>{h+='<div>'+btn(x,'a',a===x,18)+'</div>';
      if(a===x) Object.keys(T[x]).forEach(y=>{h+='<div>'+btn(y,'b',b===y,44)+'</div>';
        if(b===y) T[x][y].forEach(z=>{h+='<div>'+btn(z,'f',f===z,70)+'</div>'})})});
    $('.tree',el).innerHTML=h;
    $('.wres',el).textContent='Ruta: '+['Robotica_2027',a,b,f].filter(Boolean).join(' / ')+(f?' · llegaste al archivo.':'');
    $$('.tree button',el).forEach(x=>x.addEventListener('click',()=>{const k=x.dataset.k,t=x.dataset.t;
      if(k==='a'){a=a===t?null:t;b=f=null} else if(k==='b'){b=b===t?null:t;f=null} else f=t; draw()}));
  }
  draw();
}},

'u1-semana-4':{t:'¿Dibujo, formas, tabla o gráfico?',i:'Elige qué necesitas explicar y mira el recurso que conviene.',m(el){
  const S='#2e3340',O='#e07a2c',P='#eef0f4';
  const r=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${f}" stroke="${S}" stroke-width="2"/>`;
  const Q=[['Los pasos de un préstamo','Formas conectadas',[10,115,220].map((x,i)=>r(x,35,75,40,i===1?O:P)).join('')+`<path d="M87 55h24M192 55h24" stroke="${S}" stroke-width="3"/>`,'Cada forma es un paso y la flecha marca el orden.'],
    ['Las partes de un motor','Dibujo con etiquetas',r(90,30,100,60,P)+r(190,52,45,16,O)+`<path d="M60 20l45 24M262 100l-45 -32" stroke="${S}" stroke-width="2"/>`,'El dibujo muestra la pieza y las líneas nombran cada parte.'],
    ['Cuántas piezas hay por categoría','Gráfico de barras',[[40,70,O],[100,45,P],[160,85,S],[220,30,P]].map(a=>r(a[0],100-a[1],40,a[1],a[2])).join(''),'Las alturas permiten comparar de un vistazo.'],
    ['Código, nombre y estado de cada pieza','Tabla',[0,1,2].map(i=>[0,1,2].map(j=>r(25+j*90,15+i*30,90,30,i?'#fff':O)).join('')).join(''),'Filas y columnas ordenan datos exactos.']];
  el.innerHTML=wChips('q',Q.map(q=>q[0]),0)+'<div class="out"></div>';
  const draw=i=>{const q=Q[i];$('.out',el).innerHTML=wBox('Conviene',q[1],q[3])+`<svg viewBox="0 0 310 115" style="width:100%;max-width:420px;display:block;margin:10px auto" aria-hidden="true">${q[2]}</svg>`};
  wOn(el,'q',draw);draw(0);
}},

'u1-semana-5':{t:'Interruptores binarios',i:'Enciende y apaga los ocho interruptores y observa el número en las tres bases.',m(el){
  const P=[128,64,32,16,8,4,2,1]; let b=[0,0,1,0,1,0,1,0];
  el.innerHTML='<div class="wchips sws" style="justify-content:center"></div><div class="wbig" style="text-align:center"></div><div class="wres"></div>';
  function draw(){
    $('.sws',el).innerHTML=P.map((p,i)=>`<button type="button" class="wchip${b[i]?' on':''}" data-i="${i}" style="min-width:52px">${b[i]}<br><small>${p}</small></button>`).join('');
    const n=P.reduce((a,p,i)=>a+p*b[i],0);
    $('.wbig',el).textContent=n;
    $('.wres',el).textContent=`Binario ${n.toString(2).padStart(8,'0')} · Hexadecimal ${n.toString(16).toUpperCase().padStart(2,'0')} · Suma: ${P.filter((p,i)=>b[i]).join(' + ')||'0'}`;
    $$('.sws button',el).forEach(x=>x.addEventListener('click',()=>{b[+x.dataset.i]^=1;draw()}));
  }
  draw();
}},

'u1-semana-6':{t:'Copia la referencia',i:'Elige el tipo de referencia y mueve la fórmula hacia abajo y hacia la derecha.',m(el){
  const K=['B2 (relativa)','$B$2 (absoluta)','$B2 (columna fija)','B$2 (fila fija)'];
  el.innerHTML=`<div class="wrow">${wSel('t','Referencia original',K,0)}${wRange('f','Filas hacia abajo',0,5,2)}${wRange('c','Columnas a la derecha',0,4,1)}</div><div class="wbig"></div><div class="wres"></div>`;
  wInput(el,()=>{
    const t=+wGet(el,'t').value,f=+wGet(el,'f').value,c=+wGet(el,'c').value;
    const fc=t===1||t===2, ff=t===1||t===3;
    const col=String.fromCharCode(66+(fc?0:c)), fil=2+(ff?0:f);
    $('.wbig',el).textContent='='+(fc?'$':'')+col+(ff?'$':'')+fil;
    $('.wres',el).textContent=`La columna ${fc?'se quedó fija':'avanza con la copia'} y la fila ${ff?'se quedó fija':'avanza con la copia'}.`;
  });
}},

'u1-semana-7':{t:'Cambia las cantidades',i:'Mueve las existencias y observa cómo responden las funciones.',m(el){
  const N=['Ultrasónico','Servomotor','Arduino UNO','Motorreductor','Multímetro'], V=[6,2,5,8,1];
  el.innerHTML=`<div class="wgrid2">${N.map((n,i)=>wRange('v'+i,n,0,12,V[i])).join('')}</div><div class="out"></div>`;
  wInput(el,()=>{
    const v=N.map((n,i)=>+wGet(el,'v'+i).value),s=v.reduce((a,b)=>a+b,0);
    const low=N.filter((n,i)=>v[i]<3);
    $('.out',el).innerHTML=wTable(['Fórmula','Resultado'],[['<code>=SUMA(C2:C6)</code>',s],['<code>=PROMEDIO(C2:C6)</code>',(s/5).toFixed(1)],['<code>=MAX(C2:C6)</code>',Math.max(...v)],['<code>=MIN(C2:C6)</code>',Math.min(...v)],['<code>=CONTAR.SI(C2:C6,"&lt;3")</code>',low.length],['<code>=SI(C2&lt;3,"Reponer","Suficiente")</code>',v[0]<3?'Reponer':'Suficiente']])+`<p class="wnote">Con menos de 3 unidades: ${low.join(', ')||'ninguno'}.</p>`;
  });
}},

'u1-semana-8':{t:'El guardia de la validación',i:'Intenta agregar un registro. La tabla solo acepta datos que cumplan las reglas.',m(el){
  const rows=[['SEN-001','4','Disponible']]; const E=['Disponible','Prestado','En revisión','De baja'];
  el.innerHTML=`<div class="wrow">${wText('c','Código','SEN-001','SEN-002')}${wText('q','Cantidad','3 piezas','número')}${wText('e','Estado','dañado','estado')}</div><div class="wrow"><button type="button" class="wchip on add">Agregar registro</button></div><p class="wnote">Estados permitidos: ${E.join(', ')}. Código: tres letras, guion y tres números.</p><div class="wres"></div><div class="out"></div>`;
  const draw=()=>$('.out',el).innerHTML=wTable(['Código','Cantidad','Estado'],rows);
  $('.add',el).addEventListener('click',()=>{
    const c=wGet(el,'c').value.trim().toUpperCase(),q=wGet(el,'q').value.trim(),e=wGet(el,'e').value.trim(),err=[];
    if(!/^[A-Z]{3}-\d{3}$/.test(c)) err.push('el código no tiene la forma AAA-000');
    else if(rows.some(r=>r[0]===c)) err.push('el código ya existe');
    if(!/^\d+$/.test(q)) err.push('la cantidad debe ser solo un número entero');
    const es=E.find(x=>x.toLowerCase()===e.toLowerCase()); if(!es) err.push('el estado no está en la lista');
    if(err.length) $('.wres',el).textContent='Rechazado: '+err.join('; ')+'.';
    else{rows.push([c,q,es]);$('.wres',el).textContent='Registro aceptado.';draw()}
  });
  draw();
}},

'u1-semana-9':{t:'¿Quién puede hacer qué?',i:'Elige el tipo de dato y cómo lo compartes.',m(el){
  const D=['Lista pública de componentes','Estado y ubicación (interno)','Nombres y teléfonos (personal)'], P=['Lector (cuenta específica)','Comentador (cuenta específica)','Editor (cuenta específica)','Cualquiera con el enlace'];
  let d=0,p=0;
  el.innerHTML=wChips('d',D,0)+wChips('p',P,0)+'<ul class="wchk"></ul><div class="wres"></div>';
  const draw=()=>{
    const can=[[1,0,0],[1,1,0],[1,1,1],[1,0,0]][p];
    $('.wchk',el).innerHTML=['Ver los datos','Dejar comentarios','Cambiar los datos'].map((t,i)=>`<li class="${can[i]?'ok':'no'}">${can[i]?'Puede':'No puede'} · ${t}</li>`).join('');
    $('.wres',el).textContent= d===2&&p===3?'Mala idea: datos personales abiertos a quien reciba el enlace.' : d===2&&p===2?'Solo para quien está a cargo del registro. Revisa que de verdad necesite editar.' : p===3&&d===1?'Los datos internos conviene compartirlos con cuentas específicas.' : d===0?'Una lista pública sin datos personales puede compartirse para ver.' : 'Acceso por cuenta: puedes saber quién entra y quitar el permiso.';
  };
  wOn(el,'d',v=>{d=v;draw()});wOn(el,'p',v=>{p=v;draw()});draw();
}},

'u1-semana-10':{t:'Mostrador de préstamos',i:'Presta y devuelve piezas. El sistema calcula las existencias y avisa.',m(el){
  const I=[['SEN-001','Ultrasónico',6,0],['ACT-004','Servomotor',4,0],['CON-002','Arduino UNO',3,0]];
  el.innerHTML='<div class="out"></div><div class="wres">Todo está en su lugar.</div>';
  function draw(){
    $('.out',el).innerHTML=wTable(['Código','Pieza','Total','Prestadas','Disponibles','Aviso',''],I.map((r,i)=>{const d=r[2]-r[3];return [r[0],r[1],r[2],r[3],`<b>${d}</b>`,d===0?'Agotado':d<3?'Quedan pocas':'Suficiente',`<button type="button" class="wchip" data-p="${i}">Prestar</button> <button type="button" class="wchip" data-d="${i}">Devolver</button>`]}));
    $$('[data-p]',el).forEach(b=>b.addEventListener('click',()=>{const r=I[+b.dataset.p];if(r[3]<r[2]){r[3]++;$('.wres',el).textContent=`Préstamo de ${r[1]} registrado.`}else $('.wres',el).textContent=`No quedan unidades de ${r[1]}.`;draw()}));
    $$('[data-d]',el).forEach(b=>b.addEventListener('click',()=>{const r=I[+b.dataset.d];if(r[3]>0){r[3]--;$('.wres',el).textContent=`Devolución de ${r[1]} registrada.`}else $('.wres',el).textContent=`No hay préstamos pendientes de ${r[1]}.`;draw()}));
  }
  draw();
}}
});

/* Explora - Unidad 2 */
Object.assign(WIDGETS,{
'u2-semana-1':{t:'Reemplaza con cuidado',i:'Cambia una palabra del reglamento y compara las dos formas de buscar.',m(el){
  const TXT='Cada ronda dura tres minutos. Las rondas se anotan al terminar. La ronda final decide el torneo.';
  let whole=0;
  el.innerHTML=`<div class="wrow">${wText('b','Buscar','ronda')}${wText('r','Reemplazar por','turno')}</div>`+wChips('w',['También dentro de otras palabras','Solo palabra completa'],0)+'<div class="wbox"><small>Resultado</small><p class="res"></p></div><div class="wres"></div>';
  const draw=()=>{
    const b=wGet(el,'b').value,r=wGet(el,'r').value;
    if(!b){$('.res',el).textContent=TXT;$('.wres',el).textContent='Escribe la palabra que quieres buscar.';return}
    const q=b.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const re=new RegExp(whole?`(?<![A-Za-zÁÉÍÓÚáéíóúñ])${q}(?![A-Za-zÁÉÍÓÚáéíóúñ])`:q,'gi');
    let n=0;
    $('.res',el).innerHTML=wEsc(TXT).replace(re,()=>{n++;return `<mark>${wEsc(r)}</mark>`});
    $('.wres',el).textContent=`${n} reemplazo${n===1?'':'s'}. Revisa cada uno antes de aceptar.`;
  };
  wOn(el,'w',v=>{whole=v;draw()});wInput(el,draw);
}},

'u2-semana-2':{t:'Ensaya una frase de contraseña',i:'Usa un ejemplo inventado. No escribas ninguna contraseña real.',m(el){
  el.innerHTML=`<div class="wrow">${wText('p','Frase de práctica','robot2027','ej. cometa lenta sobre rio verde')}</div><div class="bars"></div><ul class="wchk"></ul><p class="wnote">Es solo una orientación: nada de lo que escribes aquí se guarda ni se envía.</p>`;
  wInput(el,()=>{
    const p=wGet(el,'p').value;
    const C=[['12 caracteres o más',p.length>=12],['Varias palabras o grupos',p.trim().split(/[\s\-_.]+/).filter(x=>x.length>1).length>=3],['Sin secuencias como 123 o abc',!!p&&!/123|234|345|abc|qwe/i.test(p)],['Sin palabras fáciles de adivinar',!!p&&!/robot|liceo|clave|contrase|password|2027|torneo/i.test(p)]];
    const n=C.filter(c=>c[1]).length;
    $('.bars',el).innerHTML=wBar('Fortaleza orientativa',n,4,['muy débil','débil','regular','buena','muy buena'][n]);
    $('.wchk',el).innerHTML=C.map(c=>`<li class="${c[1]?'ok':'no'}">${c[1]?'Cumple':'Falta'} · ${c[0]}</li>`).join('');
  });
}},

'u2-semana-3':{t:'Combina fila por fila',i:'Elige una fila de la lista y alterna entre el modelo y el resultado.',m(el){
  const D=[['Ana','Pixel','Laberinto','8:00'],['Luis','Voltio','Sumo','9:30'],['Sara','Nova','Seguidor de línea','11:00']];
  let f=0,v=1;
  el.innerHTML=wChips('f',D.map((d,i)=>`Fila ${i+1}: ${d[0]}`),0)+wChips('v',['Ver campos','Vista previa'],1)+'<div class="wbox best"><small>Invitación</small><p class="res" style="font-size:1.05rem;line-height:1.9"></p></div><div class="out"></div>';
  const draw=()=>{
    const d=D[f],c=['Nombre','Equipo','Categoría','Hora'].map((n,i)=>v?`<b>${d[i]}</b>`:`<mark>«${n}»</mark>`);
    $('.res',el).innerHTML=`Hola ${c[0]}:<br>Tu equipo ${c[1]} compite en la categoría ${c[2]}.<br>Te esperamos a las ${c[3]}.`;
    $('.out',el).innerHTML=wTable(['Nombre','Equipo','Categoría','Hora'],D.map((r,i)=>i===f?r.map(x=>`<b>${x}</b>`):r));
  };
  wOn(el,'f',x=>{f=x;draw()});wOn(el,'v',x=>{v=x;draw()});draw();
}},

'u2-semana-4':{t:'El total que hay que actualizar',i:'Cambia los cupos y observa que la fórmula del documento no se recalcula sola.',m(el){
  const N=['Seguidor de línea','Sumo','Laberinto']; let tot=22;
  el.innerHTML=`<div class="wrow">${N.map((n,i)=>wRange('c'+i,n,0,12,[8,8,6][i])).join('')}</div><div class="out"></div><div class="wrow"><button type="button" class="wchip on upd">Actualizar campo (F9)</button></div><div class="wres"></div>`;
  const vals=()=>N.map((n,i)=>+wGet(el,'c'+i).value);
  const draw=()=>{const v=vals(),real=v.reduce((a,b)=>a+b,0);
    $('.out',el).innerHTML=wTable(['Categoría','Cupos'],N.map((n,i)=>[n,v[i]]).concat([['<b>Total</b>',`<b>${tot}</b>`]]));
    $('.wres',el).textContent=tot===real?'El total coincide con los datos.':'El total quedó desactualizado: todavía muestra el valor anterior.';
  };
  $('.upd',el).addEventListener('click',()=>{tot=vals().reduce((a,b)=>a+b,0);draw()});
  wInput(el,draw);
}},

'u2-semana-5':{t:'Prueba tu diploma',i:'Cambia el tamaño del nombre, la cantidad de fuentes y el fondo.',m(el){
  const F=['Una fuente','Dos fuentes','Cinco fuentes'], B=['Blanco con texto oscuro','Pizarra con texto blanco','Gris con texto gris'];
  const fam=['Arial','Georgia','Courier New','Impact','Comic Sans MS'];
  el.innerHTML=`<div class="wrow">${wRange('s','Tamaño del nombre',12,44,18)}${wSel('f','Fuentes',F,2)}${wSel('b','Colores',B,2)}</div><div class="dip" style="border:3px solid #2e3340;border-radius:8px;padding:18px;text-align:center;max-width:460px;margin:12px auto"></div><ul class="wchk"></ul>`;
  wInput(el,()=>{
    const s=+wGet(el,'s').value,f=+wGet(el,'f').value,b=+wGet(el,'b').value;
    const n=[1,2,5][f], col=[['#fff','#2e3340'],['#2e3340','#fff'],['#cdd0d8','#9aa0ad']][b];
    const ff=i=>`font-family:'${fam[i%n]}',sans-serif`;
    const d=$('.dip',el);d.style.background=col[0];d.style.color=col[1];
    d.innerHTML=`<div style="${ff(0)};font-size:13px">TORNEO ROBÓTICA TEC</div><div style="${ff(1)};font-size:${s}px;font-weight:700;margin:8px 0">Nombre Apellido</div><div style="${ff(2)};font-size:15px">Reconocimiento por participar</div><div style="${ff(3)};font-size:12px;margin-top:10px">Guatemala, 2027</div><div style="${ff(4)};font-size:12px">Comité organizador</div>`;
    const C=[['El nombre es lo que más resalta',s>=26],['Usa una o dos fuentes',n<=2],['El texto contrasta con el fondo',b<2]];
    $('.wchk',el).innerHTML=C.map(c=>`<li class="${c[1]?'ok':'no'}">${c[1]?'Cumple':'Revisar'} · ${c[0]}</li>`).join('');
  });
}},

'u2-semana-6':{t:'Un valor, varios formatos',i:'Mueve el valor y cambia el formato. Fíjate en lo que la celda guarda.',m(el){
  const F=['Número con 2 decimales','Moneda (quetzales)','Porcentaje','Entero mostrado'];
  el.innerHTML=`<div class="wrow">${wRange('v','Valor guardado',0,2,0.756,0.001)}${wSel('f','Formato',F,2)}</div><div class="wgrid2"><div class="wbox"><small>Se ve</small><div class="wbig sm a"></div></div><div class="wbox"><small>La celda guarda</small><div class="wbig sm b"></div></div></div><div class="wres"></div>`;
  wInput(el,()=>{
    const v=+wGet(el,'v').value,f=+wGet(el,'f').value;
    $('.a',el).textContent=[v.toFixed(2),'Q '+v.toFixed(2),Math.round(v*100)+'%',String(Math.round(v))][f];
    $('.b',el).textContent=String(v);
    $('.wres',el).textContent=`Si multiplicas esta celda por 100, el resultado usa ${v} y da ${+(v*100).toFixed(1)}.`;
  });
}},

'u2-semana-7':{t:'Filtra las inscripciones',i:'Combina categoría, grado y tipo de condición.',m(el){
  const D=[['Pixel','Laberinto','4to',72],['Voltio','Sumo','5to',88],['Nova','Seguidor de línea','4to',91],['Chispa','Sumo','4to',65],['Orión','Laberinto','5to',80],['Delta','Seguidor de línea','5to',58],['Rayo','Sumo','4to',77]];
  const C=['Todas','Sumo','Laberinto','Seguidor de línea'], G=['Todos','4to','5to']; let c=1,g=1,m=0;
  el.innerHTML=wChips('c',C,1)+wChips('g',G,1)+wChips('m',['Y: deben cumplirse las dos','O: basta con una'],0)+'<div class="wres"></div><div class="out"></div>';
  const draw=()=>{
    const r=D.filter(d=>{const a=!c||d[1]===C[c],b=!g||d[2]===G[g]; if(!c) return b; if(!g) return a; return m?a||b:a&&b}).sort((x,y)=>y[3]-x[3]);
    $('.wres',el).textContent=`${r.length} de ${D.length} equipos visibles, ordenados por puntos de mayor a menor.`;
    $('.out',el).innerHTML=wTable(['Equipo','Categoría','Grado','Puntos'],r);
  };
  wOn(el,'c',v=>{c=v;draw()});wOn(el,'g',v=>{g=v;draw()});wOn(el,'m',v=>{m=v;draw()});draw();
}},

'u2-semana-8':{t:'Arma el resumen',i:'Cambia el campo de filas y la operación de valores.',m(el){
  const D=[];[['Pixel','Laberinto',[20,25,27]],['Voltio','Sumo',[30,28,30]],['Nova','Línea',[31,29,31]],['Chispa','Sumo',[18,22,25]]].forEach(([e,c,p])=>p.forEach((x,i)=>D.push([e,c,'Ronda '+(i+1),x])));
  const F=['Equipo','Categoría','Ronda'], V=['Suma de puntos','Promedio','Máximo']; let f=0,v=0;
  el.innerHTML='<p class="wnote">Filas: agrupar por</p>'+wChips('f',F,0)+'<p class="wnote">Valores: calcular</p>'+wChips('v',V,0)+'<div class="bars"></div><div class="wres"></div>';
  const draw=()=>{
    const g={};D.forEach(d=>(g[d[f]]=g[d[f]]||[]).push(d[3]));
    const r=Object.entries(g).map(([k,a])=>{const s=a.reduce((x,y)=>x+y,0);return [k,v===0?s:v===1?+(s/a.length).toFixed(1):Math.max(...a)]});
    const mx=Math.max(...r.map(x=>x[1]));
    $('.bars',el).innerHTML=r.map(x=>wBar(x[0],x[1],mx,x[1])).join('');
    $('.wres',el).textContent=`${D.length} registros resumidos en ${r.length} filas. Los datos originales no cambian.`;
  };
  wOn(el,'f',x=>{f=x;draw()});wOn(el,'v',x=>{v=x;draw()});draw();
}},

'u2-semana-9':{t:'Graba tu propia macro',i:'Activa la grabación, toca acciones, detén y ejecútala sobre la tabla nueva.',m(el){
  const base=()=>({rows:[['Pixel',72],['Voltio',88],['Nova',91],['Chispa',65]],bold:false,mark:false});
  const A=[['Ordenar por puntos',s=>s.rows.sort((a,b)=>b[1]-a[1])],['Negrita en nombres',s=>s.bold=true],['Resaltar la primera fila',s=>s.mark=true]];
  let s=base(),rec=false,mac=[];
  el.innerHTML=`<div class="wrow"><button type="button" class="wchip rec">Grabar macro</button>${A.map((a,i)=>`<button type="button" class="wchip" data-a="${i}">${a[0]}</button>`).join('')}</div><div class="wrow"><button type="button" class="wchip new">Tabla nueva</button><button type="button" class="wchip on run">Ejecutar macro</button></div><div class="wres"></div><div class="out"></div>`;
  const draw=msg=>{
    $('.out',el).innerHTML=wTable(['Equipo','Puntos'],s.rows.map((r,i)=>r.map(x=>{let t=s.bold?`<b>${x}</b>`:x;return s.mark&&i===0?`<mark>${t}</mark>`:t})));
    $('.rec',el).textContent=rec?'Detener grabación':'Grabar macro';$('.rec',el).classList.toggle('on',rec);
    $('.wres',el).textContent=msg||(mac.length?`Macro: ${mac.map(i=>A[i][0]).join(' → ')}`:'Todavía no hay pasos grabados.');
  };
  $('.rec',el).addEventListener('click',()=>{rec=!rec;if(rec){mac=[];s=base()}draw(rec?'Grabando: cada acción se guarda.':'')});
  $$('[data-a]',el).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.a;A[i][1](s);if(rec)mac.push(i);draw()}));
  $('.new',el).addEventListener('click',()=>{s=base();draw()});
  $('.run',el).addEventListener('click',()=>{if(rec)return draw('Primero detén la grabación.');if(!mac.length)return draw('Graba al menos un paso.');mac.forEach(i=>A[i][1](s));draw('Macro ejecutada: '+mac.length+' paso(s) con un clic.')});
  draw();
}},

'u2-semana-10':{t:'¿Cuánto dura el torneo?',i:'Cambia equipos, formato, duración y número de pistas.',m(el){
  const F=['Eliminación directa','Todos contra todos','Tres rondas por equipo (individual)'];
  el.innerHTML=`<div class="wrow">${wRange('e','Equipos',3,16,8)}${wSel('f','Formato',F,0)}</div><div class="wrow">${wRange('m','Minutos por turno, con preparación',3,12,6)}${wRange('p','Pistas',1,4,1)}</div><div class="wbig"></div><div class="wres"></div>`;
  wInput(el,()=>{
    const e=+wGet(el,'e').value,f=+wGet(el,'f').value,m=+wGet(el,'m').value,p=+wGet(el,'p').value;
    const n=f===0?e-1:f===1?e*(e-1)/2:e*3, t=Math.ceil(n/p)*m;
    $('.wbig',el).textContent=t<60?t+' min':`${Math.floor(t/60)} h ${t%60} min`;
    $('.wres',el).textContent=`${n} ${f===2?'turnos':'partidos'} repartidos en ${p} pista(s). Es una estimación: en eliminación directa las fases pueden tardar más porque dependen unas de otras.`;
  });
}}
});

/* Explora - Unidad 3 */
Object.assign(WIDGETS,{
'u3-semana-1':{t:'¿Qué necesita tu equipo?',i:'Marca lo que necesitas y mira qué herramienta cubre más.',m(el){
  const N=['Botones y modo quiosco','Editar a la vez en línea','Gráficos vinculados con Hojas de cálculo','Plantillas visuales'];
  const H=[['PowerPoint',[1,.5,0,.5]],['Presentaciones de Google',[.5,1,1,.5]],['Canva',[.5,1,0,1]]];
  const on=[1,1,0,0];
  el.innerHTML='<div class="wchips nd"></div><div class="bars"></div><p class="wnote">Valoración orientativa: 1 si lo cubre de forma directa y 0.5 si es parcial o requiere rodeos. Pruébalo antes de decidir.</p>';
  function draw(){
    $('.nd',el).innerHTML=N.map((n,i)=>`<button type="button" class="wchip${on[i]?' on':''}" data-i="${i}">${n}</button>`).join('');
    const tot=on.reduce((a,b)=>a+b,0)||1;
    $('.bars',el).innerHTML=H.map(h=>{const s=h[1].reduce((a,v,i)=>a+v*on[i],0);return wBar(h[0],s,tot,`${s} de ${on.reduce((a,b)=>a+b,0)}`)}).join('');
    $$('.nd button',el).forEach(b=>b.addEventListener('click',()=>{on[+b.dataset.i]^=1;draw()}));
  }
  draw();
}},

'u3-semana-2':{t:'¿Cabe en la visita?',i:'Ajusta tu guion al tiempo que una persona suele dedicar.',m(el){
  el.innerHTML=`<div class="wrow">${wRange('n','Pantallas que recorre',3,25,14)}${wRange('s','Segundos por pantalla',5,60,25,5)}${wRange('d','Minutos disponibles',1,8,3)}</div><div class="wbig"></div><div class="bars"></div><div class="wres"></div>`;
  wInput(el,()=>{
    const n=+wGet(el,'n').value,s=+wGet(el,'s').value,d=+wGet(el,'d').value*60,t=n*s,mx=Math.max(t,d);
    const f=x=>`${Math.floor(x/60)} min ${x%60} s`;
    $('.wbig',el).textContent=f(t);
    $('.bars',el).innerHTML=wBar('Tu recorrido',t,mx,f(t))+wBar('Tiempo del visitante',d,mx,f(d));
    $('.wres',el).textContent=t<=d?'Cabe en la visita.':`Sobra contenido: a ese ritmo solo alcanza a ver ${Math.floor(d/s)} pantallas. Acorta o permite saltar secciones.`;
  });
}},

'u3-semana-3':{t:'Cambia el patrón',i:'Modifica el diseño común y observa las tres diapositivas.',m(el){
  const C=[['Pizarra','#2e3340'],['Naranja','#e07a2c'],['Gris','#566074']], P=['Botón abajo a la derecha','Botón arriba a la derecha'], L=['Título a la izquierda','Título centrado'];
  let c=0,p=0,l=0;
  el.innerHTML=wChips('c',C.map(x=>x[0]),0)+wChips('p',P,0)+wChips('l',L,0)+'<div class="wcols3 sl"></div><div class="wres"></div>';
  const draw=()=>{
    $('.sl',el).innerHTML=['Robots','Proyectos','Torneo'].map((t,i)=>`<svg viewBox="0 0 160 100" style="width:100%;background:#fff;border:2px solid #2e3340;border-radius:6px" role="img" aria-label="Diapositiva ${t}"><rect width="160" height="26" fill="${C[c][1]}"/><text x="${l?80:10}" y="18" text-anchor="${l?'middle':'start'}" font-size="13" font-weight="700" fill="#fff">${t}</text><rect x="12" y="40" width="${[90,70,104][i]}" height="6" fill="#aab0be"/><rect x="12" y="54" width="${[70,98,60][i]}" height="6" fill="#aab0be"/><rect x="108" y="${p?32:76}" width="42" height="17" rx="8" fill="#e07a2c" stroke="#2e3340"/><text x="129" y="${p?44:88}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">Inicio</text></svg>`).join('');
    $('.wres',el).textContent='Un solo cambio en el patrón actualizó las tres diapositivas; el contenido de cada una se conserva.';
  };
  wOn(el,'c',v=>{c=v;draw()});wOn(el,'p',v=>{p=v;draw()});wOn(el,'l',v=>{l=v;draw()});draw();
}},

'u3-semana-4':{t:'Ordena la aparición',i:'Decide cómo empiezan los pasos 2 y 3, y presiona Avanzar.',m(el){
  const M=['Al hacer clic','Con la anterior','Después de la anterior'], N=['Detecta','Decide','Actúa']; let k=0,timers=[];
  el.innerHTML=`<div class="wrow">${wSel('b','Inicio de «Decide»',M,0)}${wSel('c','Inicio de «Actúa»',M,2)}</div><div class="wcols3 st">${N.map(n=>`<div class="wbox"><div class="wbig sm">${n}</div></div>`).join('')}</div><div class="wrow"><button type="button" class="wchip on go">Avanzar (clic)</button><button type="button" class="wchip rs">Reiniciar</button></div><div class="wres"></div>`;
  const boxes=$$('.st .wbox',el);
  const modes=()=>[0,+wGet(el,'b').value,+wGet(el,'c').value];
  const groups=()=>{const g=[];modes().forEach((m,i)=>{if(i===0||m===0)g.push([[i,0]]);else{const q=g[g.length-1],last=q[q.length-1][1];q.push([i,m===1?last:last+1])}});return g};
  const reset=()=>{timers.forEach(clearTimeout);timers=[];k=0;boxes.forEach(b=>b.style.opacity=.15);$('.wres',el).textContent=`Esta secuencia necesita ${groups().length} clic(s).`};
  $('.go',el).addEventListener('click',()=>{const g=groups();if(k>=g.length)return;g[k].forEach(([i,t])=>timers.push(setTimeout(()=>boxes[i].style.opacity=1,t*500)));k++;$('.wres',el).textContent=k<g.length?`Falta(n) ${g.length-k} clic(s).`:'Proceso completo.'});
  $('.rs',el).addEventListener('click',reset);
  $$('select',el).forEach(s=>s.addEventListener('input',reset));
  reset();
}},

'u3-semana-5':{t:'Ordena las tarjetas',i:'Las tarjetas están sueltas. Usa las herramientas hasta que queden en orden.',m(el){
  const mess=()=>[{x:14,y:18,w:74,h:84},{x:104,y:62,w:96,h:60},{x:250,y:36,w:62,h:96}];
  let c=mess();
  el.innerHTML=`<svg viewBox="0 0 340 160" style="width:100%;max-width:520px;display:block;margin:0 auto;background:#fff;border:2px solid #2e3340;border-radius:8px" role="img" aria-label="Tres tarjetas"></svg><div class="wrow">${['Mismo tamaño','Alinear arriba','Distribuir','Desordenar'].map((t,i)=>`<button type="button" class="wchip" data-b="${i}">${t}</button>`).join('')}</div><ul class="wchk"></ul>`;
  const gaps=()=>{const s=[...c].sort((a,b)=>a.x-b.x);return [s[1].x-s[0].x-s[0].w,s[2].x-s[1].x-s[1].w]};
  function draw(){
    $('svg',el).innerHTML=c.map((r,i)=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="8" fill="${['#eef0f4','#fff3e8','#e07a2c'][i]}" stroke="#2e3340" stroke-width="2"/>`).join('');
    const g=gaps();
    const k=[['Mismo tamaño',c.every(r=>r.w===c[0].w&&r.h===c[0].h)],['Alineadas arriba',c.every(r=>r.y===c[0].y)],['Mismo espacio entre ellas',Math.abs(g[0]-g[1])<1&&g[0]>=0]];
    $('.wchk',el).innerHTML=k.map(x=>`<li class="${x[1]?'ok':'no'}">${x[1]?'Listo':'Falta'} · ${x[0]}</li>`).join('');
  }
  const act=[()=>c.forEach(r=>{r.w=78;r.h=84}),()=>{const y=Math.min(...c.map(r=>r.y));c.forEach(r=>r.y=y)},()=>{const tot=c.reduce((a,r)=>a+r.w,0),g=(312-tot)/2;let x=14;c.forEach(r=>{r.x=x;x+=r.w+g})},()=>c=mess()];
  $$('[data-b]',el).forEach(b=>b.addEventListener('click',()=>{act[+b.dataset.b]();draw()}));
  draw();
}},

'u3-semana-6':{t:'El gráfico según la pregunta',i:'Cambia el tipo de gráfico y dónde empieza el eje.',m(el){
  const D=[['A',82],['B',88],['C',94]], T=['Barras','Líneas','Circular'], Z=['Eje desde 0','Eje desde 80']; let t=0,z=0;
  el.innerHTML=wChips('t',T,0)+wChips('z',Z,0)+'<svg viewBox="0 0 340 180" style="width:100%;max-width:480px;display:block;margin:8px auto" role="img" aria-label="Gráfico de puntos por equipo"></svg><div class="wres"></div>';
  const draw=()=>{
    const base=z?80:0,H=v=>(v-base)/(100-base)*130,col=['#566074','#e07a2c','#2e3340'];
    let s='';
    if(t===2){let a=-Math.PI/2;const tot=264;D.forEach((d,i)=>{const b=a+d[1]/tot*Math.PI*2;s+=`<path d="M110 90L${110+70*Math.cos(a)} ${90+70*Math.sin(a)}A70 70 0 0 1 ${110+70*Math.cos(b)} ${90+70*Math.sin(b)}Z" fill="${col[i]}"/><rect x="220" y="${52+i*28}" width="16" height="16" fill="${col[i]}"/><text x="244" y="${65+i*28}" font-size="14" fill="#2e3340">Equipo ${d[0]}: ${d[1]}</text>`;a=b})}
    else{s='<path d="M40 16v140h280" fill="none" stroke="#2e3340" stroke-width="2"/>'+`<text x="34" y="160" text-anchor="end" font-size="12" fill="#2e3340">${base}</text>`;
      if(t===1)s+=`<polyline points="${D.map((d,i)=>`${90+i*90},${156-H(d[1])}`).join(' ')}" fill="none" stroke="#e07a2c" stroke-width="4"/>`;
      D.forEach((d,i)=>{const x=90+i*90,y=156-H(d[1]);s+=t===0?`<rect x="${x-24}" y="${y}" width="48" height="${H(d[1])}" fill="${col[i]}"/>`:`<circle cx="${x}" cy="${y}" r="6" fill="#2e3340"/>`;s+=`<text x="${x}" y="${y-7}" text-anchor="middle" font-size="13" font-weight="700" fill="#2e3340">${d[1]}</text><text x="${x}" y="174" text-anchor="middle" font-size="13" fill="#2e3340">${d[0]}</text>`})}
    $('svg',el).innerHTML=s;
    $('.wres',el).textContent=t===2?'Circular: cuesta ver quién tiene más, y los puntos de equipos distintos no son partes de un todo.':t===1?'Líneas: sugieren un cambio en el tiempo, pero A, B y C son equipos, no momentos.':z?'Atención: al empezar en 80, la diferencia parece mucho mayor de lo que es.':'Barras desde cero: la comparación es fiel.';
  };
  wOn(el,'t',v=>{t=v;draw()});wOn(el,'z',v=>{z=v;draw()});draw();
}},

'u3-semana-7':{t:'Recorre un kiosco',i:'Navega con los botones y revisa el camino que siguió el visitante.',m(el){
  const P={ini:['Índice','¿Qué quieres conocer?',[['Robots','rob'],['Torneo','tor'],['Equipo','equ']]],rob:['Robots','Tres robots hechos en el área.',[['Ficha de Rayo','ray'],['Inicio','ini']]],ray:['Robot Rayo','Sigue una línea con sensores infrarrojos.',[['Anterior','rob'],['Inicio','ini']]],tor:['Torneo','Resultados por categoría.',[['Inicio','ini']]],equ:['Equipo','Quién coordina y quién programa.',[['Créditos','cre']]],cre:['Créditos','Esta pantalla no tiene botones. ¿Qué le falta?',[]]};
  let k='ini',path=['Índice'];
  el.innerHTML='<div class="wbox best"><small>Pantalla</small><div class="wbig sm t"></div><p class="p"></p><div class="wchips b" style="justify-content:center"></div></div><div class="wres"></div><div class="wrow"><button type="button" class="wchip rs">Reiniciar recorrido</button></div>';
  function draw(){
    const s=P[k];$('.t',el).textContent=s[0];$('.p',el).textContent=s[1];
    $('.b',el).innerHTML=s[2].map(([t,d])=>`<button type="button" class="wchip on" data-d="${d}">${t}</button>`).join('');
    $('.wres',el).textContent=(s[2].length?'Camino: '+path.join(' → '):'El visitante quedó atrapado: falta un botón «Inicio».');
    $$('.b button',el).forEach(b=>b.addEventListener('click',()=>{k=b.dataset.d;path.push(P[k][0]);if(path.length>7)path.shift();draw()}));
  }
  $('.rs',el).addEventListener('click',()=>{k='ini';path=['Índice'];draw()});
  draw();
}},

'u3-semana-8':{t:'Vinculado contra pegado',i:'Cambia el dato en la hoja y presiona Actualizar en la presentación.',m(el){
  let linked=40;
  el.innerHTML=`<div class="wrow">${wRange('v','Puntos del equipo A en la hoja',0,100,40,5)}</div><div class="bars"></div><div class="wrow"><button type="button" class="wchip on up">Actualizar gráfico vinculado</button></div><div class="wres"></div>`;
  const draw=()=>{const v=+wGet(el,'v').value;
    $('.bars',el).innerHTML=wBar('Hoja de cálculo',v,100,v)+wBar('Gráfico vinculado',linked,100,linked)+wBar('Gráfico pegado como imagen',40,100,40);
    $('.wres',el).textContent=linked!==v?'La hoja cambió y el vínculo todavía muestra el valor anterior: falta actualizar.':v===40?'Los tres coinciden porque el dato no ha cambiado.':'El vinculado ya coincide con la hoja; la imagen quedó con el dato viejo.';
  };
  $('.up',el).addEventListener('click',()=>{linked=+wGet(el,'v').value;draw()});
  wInput(el,draw);
}},

'u3-semana-9':{t:'Medidor de contraste',i:'Prueba colores y tamaño de letra para una pantalla del kiosco.',m(el){
  const C=[['Blanco','#ffffff'],['Pizarra','#2e3340'],['Naranja','#e07a2c'],['Gris claro','#c8ccd5'],['Amarillo','#ffe14d'],['Azul oscuro','#10245c']];
  el.innerHTML=`<div class="wrow">${wSel('t','Texto',C.map(c=>c[0]),3)}${wSel('f','Fondo',C.map(c=>c[0]),0)}${wRange('s','Tamaño (puntos)',10,48,16)}</div><div class="pv" style="border:2px solid #2e3340;border-radius:8px;padding:22px;text-align:center;margin:10px 0"></div><div class="wbig sm"></div><ul class="wchk"></ul><p class="wnote">La razón de contraste se calcula con la fórmula de las pautas de accesibilidad web (WCAG). 4.5 : 1 es el mínimo habitual para texto normal.</p>`;
  const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]};
  wInput(el,()=>{
    const t=C[+wGet(el,'t').value][1],f=C[+wGet(el,'f').value][1],s=+wGet(el,'s').value;
    const a=lum(t),b=lum(f),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const p=$('.pv',el);p.style.background=f;p.style.color=t;p.style.fontSize=Math.round(s*1.2)+'px';p.textContent='El robot sigue una línea';
    $('.wbig',el).textContent='Contraste '+r.toFixed(1)+' : 1';
    $('.wchk',el).innerHTML=[['Contraste suficiente (4.5 o más)',r>=4.5],['Letra grande para el kiosco (24 puntos o más)',s>=24]].map(x=>`<li class="${x[1]?'ok':'no'}">${x[1]?'Cumple':'Revisar'} · ${x[0]}</li>`).join('');
  });
}},

'u3-semana-10':{t:'Cronometra tu video',i:'Reparte los segundos y revisa la duración total.',m(el){
  const N=['Inicio','Demostración','Explicación','Cierre'], V=[5,30,15,5];
  el.innerHTML=`<div class="wgrid2">${N.map((n,i)=>wRange('v'+i,n+' (segundos)',0,60,V[i])).join('')}</div><div class="tl" style="display:flex;height:34px;border-radius:8px;overflow:hidden;border:2px solid #2e3340;margin:10px 0"></div><div class="wbig sm"></div><div class="wres"></div>`;
  wInput(el,()=>{
    const v=N.map((n,i)=>+wGet(el,'v'+i).value),t=v.reduce((a,b)=>a+b,0)||1;
    $('.tl',el).innerHTML=v.map((x,i)=>x?`<span title="${N[i]}" style="width:${x/t*100}%;background:${['#566074','#e07a2c','#2e3340','#aab0be'][i]}"></span>`:'').join('');
    const s=v.reduce((a,b)=>a+b,0);
    $('.wbig',el).textContent=s+' segundos';
    $('.wres',el).textContent=!v[1]?'Falta la demostración: es la evidencia de que el robot funciona.':!v[3]?'Agrega un cierre con los créditos.':s>75?'Largo para un kiosco: recorta.':v[1]<s*.4?'La demostración debería ocupar la mayor parte.':'Buena proporción para un video corto.';
  });
}}
});

/* ============================================================
   Actividades interactivas con otras mecánicas (dentro de app.js):
   arrastrar y soltar, sopa de letras, unir con líneas,
   completar el texto, atrapar las correctas y armar palabras.
   ============================================================ */

/* ---------------- ARRASTRAR Y SOLTAR ----------------
   zones:[[nombre, icono?]]  items:[[texto, zona, icono? | número de plano]] */
function arrastrar(el,g){
  const pic=v=>typeof v==='number'?`<span class="dd-shot">${wScene(wShots[v][1])}</span>`:v?wIcon(v):'';
  function start(){
    const F=arFrame(el,{}); let picked=null, tries=0, first=null;
    F.st.innerHTML=`<p class="ar-ask">${g.ask||'Arrastra cada tarjeta a su caja (en celular: toca la tarjeta y luego la caja).'}</p><div class="dd-pool">${shuffle(g.items.map((x,i)=>i)).map(i=>`<button type="button" class="dd-item" draggable="true" data-i="${i}">${pic(g.items[i][2])}<span>${g.items[i][0]}</span></button>`).join('')}</div><div class="dd-zones">${g.zones.map((z,i)=>`<div class="dd-zone" data-z="${i}" tabindex="0" role="button" aria-label="Colocar en ${z[0]}"><h5>${z[1]?wIcon(z[1]):''}${z[0]}</h5></div>`).join('')}</div><div class="ar-row"><button type="button" class="btn dark chk">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const clear=()=>{$$('.dd-item.pick',F.st).forEach(x=>x.classList.remove('pick'));picked=null};
    const put=(c,z)=>{if(!c)return;c.classList.remove('ok','bad');z.appendChild(c);clear();sfx.tap()};
    $$('.dd-item',F.st).forEach(c=>{
      c.addEventListener('click',e=>{e.stopPropagation();const was=picked===c;clear();if(!was){picked=c;c.classList.add('pick')}});
      c.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',c.dataset.i);picked=c});
    });
    $$('.dd-zone,.dd-pool',F.st).forEach(z=>{
      z.addEventListener('click',()=>put(picked,z));
      z.addEventListener('keydown',e=>{if(e.target===z&&picked&&(e.key==='Enter'||e.key===' ')){e.preventDefault();put(picked,z)}});
      z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over')});
      z.addEventListener('dragleave',()=>z.classList.remove('over'));
      z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');put($(`.dd-item[data-i="${e.dataTransfer.getData('text/plain')}"]`,F.st),z)});
    });
    $('.chk',F.st).addEventListener('click',()=>{
      if($('.dd-pool .dd-item',F.st)){$('.ar-fb',F.st).innerHTML=fbHTML(false,'Todavía hay tarjetas sin colocar.');return}
      tries++; let good=0;
      $$('.dd-zone .dd-item',F.st).forEach(c=>{const ok=g.items[+c.dataset.i][1]===+c.parentElement.dataset.z;c.classList.toggle('ok',ok);c.classList.toggle('bad',!ok);if(ok)good++});
      if(first===null){first=good;F.add(good*10)}
      if(good===g.items.length){setTimeout(()=>arEnd(F,{score:first,total:g.items.length,retry:start,msg:tries===1?'¡Todo correcto al primer intento!':'Completado. El puntaje muestra tus aciertos del primer intento.'}),700);sfx.ok()}
      else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,`Tienes ${good} de ${g.items.length}. Mueve las tarjetas marcadas y vuelve a revisar.`)}
    });
  }
  start();
}

/* ---------------- SOPA DE LETRAS ----------------  words:[[PALABRA, pista]] */
function sopa(el,g){
  const words=g.words.map(w=>[w[0].toUpperCase(),w[1]]);
  const N=Math.max(11,...words.map(w=>w[0].length));
  function build(){
    for(let t=0;t<60;t++){
      const G=Array.from({length:N},()=>Array(N).fill('')); let ok=true;
      for(const [w] of words.slice().sort((a,b)=>b[0].length-a[0].length)){
        let done=false;
        for(let k=0;k<200&&!done;k++){
          const [dx,dy]=[[1,0],[0,1],[1,1]][Math.floor(Math.random()*3)];
          const x=Math.floor(Math.random()*(N-(w.length-1)*dx)), y=Math.floor(Math.random()*(N-(w.length-1)*dy));
          if([...w].every((c,i)=>!G[y+dy*i][x+dx*i]||G[y+dy*i][x+dx*i]===c)){[...w].forEach((c,i)=>G[y+dy*i][x+dx*i]=c);done=true}
        }
        if(!done){ok=false;break}
      }
      if(ok) return G.map(r=>r.map(c=>c||'ABCDEFGHIJLMNOPRSTUV'[Math.floor(Math.random()*20)]));
    }
    return null;
  }
  function start(){
    const F=arFrame(el,{}), G=build(), found=new Set(); let a=null;
    F.st.innerHTML=`<p class="ar-ask">Toca la primera y la última letra de cada palabra. Las palabras van en horizontal, vertical o diagonal.</p><div class="so"><div class="so-grid" style="grid-template-columns:repeat(${N},1fr)">${G.map((r,y)=>r.map((c,x)=>`<button type="button" data-x="${x}" data-y="${y}">${c}</button>`).join('')).join('')}</div><ol class="so-list">${words.map((w,i)=>`<li data-i="${i}"><span>${w[1]}</span><b>${w[0].length} letras</b></li>`).join('')}</ol></div><div class="ar-fb" aria-live="polite"></div>`;
    const cell=(x,y)=>$(`.so-grid [data-x="${x}"][data-y="${y}"]`,F.st);
    $$('.so-grid button',F.st).forEach(b=>b.addEventListener('click',()=>{
      const p=[+b.dataset.x,+b.dataset.y];
      if(!a){a=p;b.classList.add('sel');sfx.tap();return}
      const dx=p[0]-a[0], dy=p[1]-a[1], n=Math.max(Math.abs(dx),Math.abs(dy));
      cell(a[0],a[1]).classList.remove('sel');
      const cells=[]; if(n&&(!dx||!dy||Math.abs(dx)===Math.abs(dy))) for(let i=0;i<=n;i++) cells.push(cell(a[0]+Math.sign(dx)*i,a[1]+Math.sign(dy)*i));
      a=null;
      const s=cells.map(c=>c.textContent).join(''), r=[...s].reverse().join('');
      const k=words.findIndex((w,i)=>!found.has(i)&&(w[0]===s||w[0]===r));
      if(k<0){sfx.bad();return}
      found.add(k); F.add(10); sfx.ok(); cells.forEach(c=>c.classList.add('hit'));
      const li=$(`.so-list [data-i="${k}"]`,F.st); li.classList.add('done'); $('b',li).textContent=words[k][0];
      if(found.size===words.length) setTimeout(()=>arEnd(F,{score:found.size,total:words.length,retry:start,msg:'¡Encontraste todas las palabras!'}),900);
    }));
  }
  start();
}

/* ---------------- UNIR CON LÍNEAS ----------------  pairs:[[izquierda, derecha, icono?]] */
function conectar(el,g){
  function start(){
    const F=arFrame(el,{lives:4,streak:1}), n=g.pairs.length; let sel=null, done=0, good=0;
    const missed=new Set();
    const L=shuffle(g.pairs.map((p,i)=>i)), R=shuffle(g.pairs.map((p,i)=>i));
    F.st.innerHTML=`<p class="ar-ask">${g.ask||'Toca un elemento de la izquierda y después su pareja de la derecha para trazar la línea.'}</p><div class="cn"><svg class="cn-lines" aria-hidden="true"></svg><div class="cn-col l">${L.map(i=>`<button type="button" data-i="${i}">${g.pairs[i][2]?wIcon(g.pairs[i][2]):''}<span>${g.pairs[i][0]}</span></button>`).join('')}</div><div class="cn-col r">${R.map(i=>`<button type="button" data-i="${i}"><span>${g.pairs[i][1]}</span></button>`).join('')}</div></div>`;
    const box=$('.cn',F.st), svg=$('.cn-lines',F.st), links=[];
    function paint(){const b=box.getBoundingClientRect();svg.innerHTML=links.map(([a,c])=>{const p=a.getBoundingClientRect(),q=c.getBoundingClientRect();return `<line x1="${p.right-b.left}" y1="${p.top+p.height/2-b.top}" x2="${q.left-b.left}" y2="${q.top+q.height/2-b.top}"/>`}).join('')}
    if(window.ResizeObserver) new ResizeObserver(paint).observe(box);
    $$('.cn-col.l button',F.st).forEach(b=>b.addEventListener('click',()=>{if(b.classList.contains('ok'))return;$$('.cn-col button.sel',F.st).forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=b;sfx.tap()}));
    $$('.cn-col.r button',F.st).forEach(b=>b.addEventListener('click',()=>{
      if(!sel||b.classList.contains('ok'))return;
      if(sel.dataset.i===b.dataset.i){
        sel.classList.remove('sel'); sel.classList.add('ok'); b.classList.add('ok'); links.push([sel,b]); paint();
        if(!missed.has(sel.dataset.i)) good++;
        done++; F.hit(); F.add(10); sfx.ok(); sel=null;
      }else{ missed.add(sel.dataset.i); F.miss(); sfx.bad(); const s=sel; [s,b].forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),400)}); }
      if(done===n||F.dead()) setTimeout(()=>arEnd(F,{score:good,total:n,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa el contenido e inténtalo otra vez.':null}),900);
    }));
  }
  start();
}

/* ---------------- COMPLETAR EL TEXTO ----------------  text:['... [palabra] ...'], extra:[distractores] */
function completar(el,g){
  function start(){
    const F=arFrame(el,{}), ans=[]; let picked=null, active=null, first=null, tries=0;
    const lines=g.text.map(t=>t.replace(/\[([^\]]+)\]/g,(m,w)=>{ans.push(w);return `<button type="button" class="cp-gap" data-k="${ans.length-1}">&nbsp;</button>`}));
    const bank=shuffle(ans.concat(g.extra||[]));
    F.st.innerHTML=`<p class="ar-ask">Toca una palabra y luego el espacio donde va (toca un espacio lleno para vaciarlo).</p><div class="cp-bank">${bank.map((w,i)=>`<button type="button" class="cp-word" data-w="${i}">${w}</button>`).join('')}</div><div class="cp-text">${lines.map(l=>`<p>${l}</p>`).join('')}</div><div class="ar-row"><button type="button" class="btn dark chk">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const word=i=>$(`.cp-word[data-w="${i}"]`,F.st);
    function fill(gap,w){
      empty(gap); gap.textContent=w.textContent; gap.dataset.w=w.dataset.w; w.hidden=true;
      $$('.cp-word.pick',F.st).forEach(x=>x.classList.remove('pick')); picked=null;
      $$('.cp-gap.on',F.st).forEach(x=>x.classList.remove('on')); active=null; sfx.tap();
    }
    function empty(gap){ if(gap.dataset.w!==undefined){word(gap.dataset.w).hidden=false;delete gap.dataset.w;gap.innerHTML='&nbsp;';gap.classList.remove('ok','bad')} }
    $$('.cp-word',F.st).forEach(w=>w.addEventListener('click',()=>{
      if(active) return fill(active,w);
      $$('.cp-word.pick',F.st).forEach(x=>x.classList.remove('pick')); picked=w; w.classList.add('pick');
    }));
    $$('.cp-gap',F.st).forEach(gp=>gp.addEventListener('click',()=>{
      if(picked) return fill(gp,picked);
      if(gp.dataset.w!==undefined) return empty(gp);
      $$('.cp-gap.on',F.st).forEach(x=>x.classList.remove('on')); active=gp; gp.classList.add('on');
    }));
    $('.chk',F.st).addEventListener('click',()=>{
      const gaps=$$('.cp-gap',F.st);
      if(gaps.some(x=>x.dataset.w===undefined)){$('.ar-fb',F.st).innerHTML=fbHTML(false,'Completa todos los espacios antes de revisar.');return}
      tries++; let good=0;
      gaps.forEach(x=>{const ok=x.textContent===ans[+x.dataset.k];x.classList.toggle('ok',ok);x.classList.toggle('bad',!ok);if(ok)good++});
      if(first===null){first=good;F.add(good*10)}
      if(good===ans.length){sfx.ok();setTimeout(()=>arEnd(F,{score:first,total:ans.length,retry:start,msg:tries===1?'¡Texto perfecto al primer intento!':'Texto completo. El puntaje muestra tus aciertos del primer intento.'}),900)}
      else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,`${good} de ${ans.length} correctas. Toca las marcadas para cambiarlas.`)}
    });
  }
  start();
}

/* ---------------- ATRAPA LAS CORRECTAS ----------------  rule, good:[], bad:[], seconds? */
function atrapa(el,g){
  const total=g.seconds||40;
  function intro(){
    el.innerHTML=`<div class="rl-intro"><h4>Atrapa solo: ${g.rule}</h4><p>Las tarjetas aparecen y cambian. Tienes <b>${total} segundos</b>. Toca únicamente las que cumplen la regla; las demás restan puntos.</p><button class="btn dark" type="button">Comenzar</button></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{streak:1}); let left=total, good=0, seen=0;
    const pool=shuffle(g.good.map(t=>[t,1]).concat(g.bad.map(t=>[t,0]))); let k=0;
    const next=()=>{const x=pool[k++%pool.length];if(x[1])seen++;return x};
    F.st.innerHTML=`<div class="rl-time"><span class="rl-n">${left}</span> s<div class="rl-bar"><i></i></div></div><p class="ar-ask">Toca solo: ${g.rule}</p><div class="at">${Array.from({length:6},()=>'<button type="button"></button>').join('')}</div>`;
    const cells=$$('.at button',F.st), data=[];
    const load=i=>{const b=cells[i];data[i]=next();b.textContent=data[i][0];b.className='in';b.disabled=false;b.dataset.t=3+Math.floor(Math.random()*3)};
    cells.forEach((b,i)=>{load(i);b.addEventListener('click',()=>{
      if(b.disabled)return; b.disabled=true;
      if(data[i][1]){good++;F.hit();F.add(10);b.className='ok';sfx.ok()}else{F.miss();F.add(-5);b.className='bad';sfx.bad()}
      b.dataset.t=1;
    })});
    const tick=setInterval(()=>{
      if(!el.isConnected){clearInterval(tick);return}
      left--; $('.rl-n',F.st).textContent=left; $('.rl-bar i',F.st).style.width=(left/total*100)+'%';
      if(left<=0){clearInterval(tick);arEnd(F,{score:good,total:Math.max(seen,good),retry:intro,msg:`Atrapaste ${good} de las ${seen} tarjetas correctas que aparecieron.`,review:`<div class="rl-rev"><b>Cumplían la regla:</b> ${g.good.join(' · ')}</div>`});return}
      cells.forEach((b,i)=>{b.dataset.t=b.dataset.t-1;if(+b.dataset.t<=0)load(i)});
    },1000);
  }
  intro();
}

/* ---------------- ARMAR PALABRAS ----------------  words:[[PALABRA, pista]] */
function anagrama(el,g){
  function start(){
    const F=arFrame(el,{streak:1}), q=shuffle(g.words); let i=0, good=0;
    function show(){
      if(i>=q.length) return arEnd(F,{score:good,total:q.length,retry:start});
      const w=q[i][0].toUpperCase(); let mix; do{mix=shuffle([...w]).join('')}while(mix===w&&new Set(w).size>1);
      let typed=[], helped=false, over=false;
      F.st.innerHTML=`<p class="ar-count">Palabra ${i+1} de ${q.length}</p><div class="ar-card"><p class="ar-say">${q[i][1]}</p></div><div class="an-out">${[...w].map(()=>'<span></span>').join('')}</div><div class="an-keys">${[...mix].map((c,k)=>`<button type="button" data-k="${k}">${c}</button>`).join('')}</div><div class="ar-row"><button type="button" class="btn line sm undo">Borrar</button><button type="button" class="btn line sm hint">Dar una pista</button><button type="button" class="btn line sm skip">Saltar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      const keys=$$('.an-keys button',F.st), out=$$('.an-out span',F.st);
      const paint=()=>{out.forEach((s,k)=>s.textContent=typed[k]!==undefined?mix[typed[k]]:'');keys.forEach((b,k)=>b.disabled=typed.includes(k))};
      function end(ok){over=true;if(ok){if(!helped)good++;F.hit();F.add(helped?5:10);sfx.ok()}else{F.miss();sfx.bad()}
        out.forEach((s,k)=>{s.textContent=w[k];s.className=ok?'ok':'bad'});
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,`La palabra es <b>${w}</b>.`)+'<button type="button" class="btn dark sm nx">Continuar</button>';
        $('.nx',F.st).addEventListener('click',()=>{i++;show()});}
      function check(){ if(typed.length!==w.length) return; if(typed.map(k=>mix[k]).join('')===w) end(true); else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,'Todavía no. Borra y reordena.')} }
      keys.forEach((b,k)=>b.addEventListener('click',()=>{if(over)return;typed.push(k);paint();sfx.tap();check()}));
      $('.undo',F.st).addEventListener('click',()=>{if(over)return;typed.pop();paint();$('.ar-fb',F.st).innerHTML=''});
      $('.hint',F.st).addEventListener('click',()=>{if(over)return;helped=true;let n=0;while(n<typed.length&&mix[typed[n]]===w[n])n++;typed=typed.slice(0,n);const k=[...mix].findIndex((c,j)=>c===w[n]&&!typed.includes(j));typed.push(k);paint();check()});
      $('.skip',F.st).addEventListener('click',()=>{if(!over)end(false)});
    }
    show();
  }
  start();
}

/* ============================================================
   Juegos de acción (se insertan dentro de app.js)
   Usan el mismo marco que los demás: arFrame, arEnd, fbHTML, sfx.
   ============================================================ */

/* ---------------- DRON: vuela por la puerta correcta ----------------
   gates:[2 nombres de puerta]  items:[[texto, índice de puerta, explicación]]  n: cuántos por partida */
function dron(el,g){
  function start(){
    const F=arFrame(el,{lives:4,streak:1});
    const q=shuffle(g.items).slice(0,g.n||8), missed=[];
    F.st.innerHTML=`<p class="ar-count">Vuelo <b class="dr-ci">1</b> de ${q.length}</p>
      <p class="dr-name" aria-live="polite"></p>
      <div class="dr-box"><canvas class="dr-cv" tabindex="0" role="img" aria-label="Juego del dron. Barra espaciadora o flecha arriba para subir."></canvas></div>
      <div class="dr-bar"><button type="button" class="btn dark dr-up">Subir</button><button type="button" class="btn line sm dr-pa">Pausa</button><span>Toca el cielo, o usa la barra espaciadora.</span></div>
      <div class="ar-fb"></div>`;
    const cv=$('.dr-cv',F.st), cx=cv.getContext('2d'), fb=$('.ar-fb',F.st), pa=$('.dr-pa',F.st);
    const H=320, R=13, GW=96, GAP=112, TOPS=[24,184];
    let W=0, DX=90, y=H/2, vy=0, gx=0, order=[0,1], state='ready', i=0, good=0, inside=-1, spin=0, last=0, seen=true, old=null, hurt=0;

    function size(){
      const w=Math.max(200,cv.parentNode.clientWidth||600), r=window.devicePixelRatio||1;
      if(w===W&&cv.width) return;
      W=w; cv.width=Math.round(W*r); cv.height=Math.round(H*r); cv.style.height=H+'px'; cx.setTransform(r,0,0,r,0,0); DX=W<460?56:96;
    }
    function newGate(){ gx=Math.max(W+10,DX+(W<460?330:430)); order=Math.random()<.5?[0,1]:[1,0]; inside=-1; }
    function show(){ $('.dr-ci',F.st).textContent=i+1; $('.dr-name',F.st).innerHTML=`<small>${g.ask}</small><b>${q[i][0]}</b>`; newGate(); }

    function flap(){
      if(state==='end') return;
      if(state==='pause'){ state='fly'; pa.textContent='Pausa'; return; }
      state='fly'; vy=-250; sfx.tap();
    }
    function finish(){
      state='end';
      arEnd(F,{score:good,total:q.length,retry:start,
        msg:F.dead()?'Te quedaste sin vidas. Repasa y vuelve a despegar.':null,
        review:missed.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''});
    }
    /* al cruzar (o chocar) se marca abajo y llega el siguiente sin detener el vuelo */
    function answer(ok,crashed){
      const it=q[i], t=`<b>${it[0]}</b>: ${crashed?'chocaste. Va':'va'} por «${g.gates[it[1]]}». ${it[2]||''}`;
      if(ok){ good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); }
      else { F.miss(); sfx.bad(); missed.push(t); }
      fb.innerHTML=`<div class="ar-banner ${ok?'ok':'bad'}"><b>${ok?'Correcto.':'Incorrecto.'}</b> ${t}</div>`;
      old=crashed?null:{gx,order}; if(crashed) hurt=.9;
      i++;
      if(F.dead()||i>=q.length){ state='end'; setTimeout(finish,1700); return; }
      show();
    }
    function update(dt){
      if(hurt>0) hurt-=dt;
      spin+=dt*(state==='pause'?0:26);
      if(state!=='fly') return;
      vy=Math.min(vy+700*dt,330); y+=vy*dt;
      if(y<R){y=R;vy=0} if(y>H-R){y=H-R;vy=0}
      const dx=(W<460?92:118)*dt;
      gx-=dx; if(old){ old.gx-=dx; if(old.gx+GW<0) old=null; }
      if(gx<DX+R && gx+GW>DX-R){
        const k=TOPS.findIndex(t=>y-R*.6>=t && y+R*.6<=t+GAP);
        if(k<0) return answer(false,true);
        inside=k;
      } else if(gx+GW<=DX-R && inside>=0) answer(order[inside]===q[i][1],false);
    }
    function box(x,y0,w,h,c){ cx.fillStyle=c; cx.fillRect(x,y0,w,h); }
    function wall(x,ord){ /* muro con dos puertas */
      box(x,0,GW,H,'#2e3340');
      TOPS.forEach((t,k)=>{ box(x,t,GW,GAP,'#fff3e8'); box(x,t-5,GW,5,'#e07a2c'); box(x,t+GAP,GW,5,'#e07a2c');
        cx.fillStyle='#2e3340'; cx.font='700 '+(g.gates[ord[k]].length>9?13:16)+'px Roboto,Arial,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(g.gates[ord[k]],x+GW/2,t+GAP/2); });
    }
    function draw(){
      box(0,0,W,H,'#e9f1fa');
      cx.fillStyle='#fff';
      [[.12,46],[.46,92],[.8,38]].forEach(([p,cy])=>{const x=W*p; [[0,0,18],[20,-6,22],[42,0,16]].forEach(([a,b,r])=>{cx.beginPath();cx.arc(x+a,cy+b,r,0,7);cx.fill()})});
      box(0,H-8,W,8,'#c9d3e1');
      if(old) wall(old.gx,old.order);
      wall(gx,order);
      /* dron */
      cx.save(); if(hurt>0 && Math.floor(hurt*10)%2) cx.globalAlpha=.25; cx.translate(DX,y); cx.rotate(Math.max(-.25,Math.min(.35,vy/900)));
      box(-20,-9,40,3,'#2e3340'); box(-19,-9,3,8,'#2e3340'); box(16,-9,3,8,'#2e3340');
      const s=Math.abs(Math.sin(spin))*11+3; box(-17.5-s,-13,s*2,3,'#8a93a8'); box(17.5-s,-13,s*2,3,'#8a93a8');
      cx.fillStyle='#e07a2c'; cx.beginPath(); cx.ellipse(0,2,15,10,0,0,7); cx.fill();
      cx.fillStyle='#fff'; cx.beginPath(); cx.arc(6,1,4,0,7); cx.fill(); cx.fillStyle='#2e3340'; cx.beginPath(); cx.arc(7,1,2,0,7); cx.fill();
      box(-8,11,2,5,'#2e3340'); box(6,11,2,5,'#2e3340'); cx.restore();
      if(state==='ready'||state==='pause'){
        const t=state==='pause'?'En pausa. Toca para seguir.':'Toca para volar', w=Math.min(W-20,260);
        const px=Math.max(10,Math.min(W-w-10,DX-20));
        box(px,H-52,w,32,'#2e3340'); cx.fillStyle='#fff'; cx.font='700 14px Roboto,Arial,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(t,px+w/2,H-36);
      }
    }
    function frame(t){
      if(state==='end'||!cv.isConnected) return;
      const dt=Math.min(.033,(t-last)/1000||0); last=t;
      size(); if(seen) update(dt); if(cv.isConnected) draw();
      requestAnimationFrame(frame);
    }
    cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});flap()});
    cv.addEventListener('keydown',e=>{ if(e.code==='Space'||e.key==='ArrowUp'||e.key==='Enter'){e.preventDefault();if(!e.repeat)flap()} });
    $('.dr-up',F.st).addEventListener('click',flap);
    pa.addEventListener('click',()=>{ if(state==='fly'){state='pause';pa.textContent='Seguir'} else if(state==='pause'){state='fly';pa.textContent='Pausa'} });
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[0].isIntersecting; if(!seen&&state==='fly'){state='pause';pa.textContent='Seguir'} }).observe(cv);
    size(); show(); draw(); requestAnimationFrame(frame);
  }
  start();
}

/* ---------------- RANITA: salta a la hoja correcta ----------------
   stages:[{name, from, jumps:[[pregunta, correcta, falsa, falsa, explicación]]}] */
const FROG = `<svg viewBox="0 0 64 56" aria-hidden="true"><ellipse cx="13" cy="46" rx="12" ry="7" fill="#247a49"/><ellipse cx="51" cy="46" rx="12" ry="7" fill="#247a49"/><ellipse cx="32" cy="34" rx="21" ry="19" fill="#2f9e5e"/><ellipse cx="32" cy="41" rx="12" ry="10" fill="#cdeeda"/><circle cx="20" cy="16" r="11" fill="#2f9e5e"/><circle cx="44" cy="16" r="11" fill="#2f9e5e"/><circle cx="20" cy="15" r="7" fill="#fff"/><circle cx="44" cy="15" r="7" fill="#fff"/><circle cx="21" cy="16" r="3.5" fill="#2e3340"/><circle cx="43" cy="16" r="3.5" fill="#2e3340"/><path d="M23 29q9 7 18 0" fill="none" stroke="#2e3340" stroke-width="2.5" stroke-linecap="round"/></svg>`;
function ranita(el,g){
  function start(){
    const F=arFrame(el,{lives:3,streak:1});
    const all=g.stages.flatMap((s,k)=>s.jumps.map((j,n)=>({s,k,n,j}))), missed=[];
    let i=0, good=0, lock=false, tried=false, base='';
    F.st.innerHTML=`<p class="ar-count"></p><p class="rn-ask" aria-live="polite"></p><p class="rn-path"></p>
      <div class="rn-river"><div class="rn-row"></div><div class="rn-base"><span></span></div><div class="rn-frog">${FROG}</div></div>
      <div class="ar-fb"></div>`;
    const river=$('.rn-river',F.st), row=$('.rn-row',F.st), frog=$('.rn-frog',F.st), fb=$('.ar-fb',F.st);
    const home=()=>{ frog.className='rn-frog'; frog.style.left=''; frog.style.top=''; };
    function show(){
      const a=all[i], j=a.j;
      if(a.n===0){ base=a.s.from; path=[]; }
      $('.ar-count',F.st).textContent=`Tramo ${a.k+1} de ${g.stages.length}: ${a.s.name} · salto ${a.n+1} de ${a.s.jumps.length}`;
      $('.rn-ask',F.st).textContent=j[0];
      $('.rn-path',F.st).innerHTML=path.map(p=>`<i>${p}</i>`).join('');
      $('.rn-base span',F.st).textContent=base;
      row.innerHTML=shuffle([1,2,3]).map((x,k)=>`<button type="button" class="rn-pad p${k}" data-x="${x}"><span>${j[x]}</span></button>`).join('');
      home(); lock=false; tried=false;
      $$('.rn-pad',row).forEach(b=>b.addEventListener('click',()=>jump(b)));
    }
    let path=[];
    function jump(b){
      if(lock) return; lock=true;
      const a=all[i], ok=b.dataset.x==='1', r=river.getBoundingClientRect();
      $$('.rn-pad',row).forEach(p=>p.style.animationPlayState='paused');
      const p=b.getBoundingClientRect();
      frog.classList.add('go'); frog.style.left=(p.left-r.left+p.width/2)+'px'; frog.style.top=(p.top-r.top+p.height/2-14)+'px'; sfx.tap();
      setTimeout(()=>{
        if(!frog.isConnected) return;
        if(ok){
          if(!tried) good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); b.classList.add('ok'); fb.innerHTML=fbHTML(true,a.j[4]||'');
          base=a.j[1]; path.push(a.j[1]); i++;
          setTimeout(()=>{ if(!frog.isConnected) return; if(i>=all.length) end(); else show(); },900);
        } else {
          F.miss(); sfx.bad(); b.classList.add('sink'); frog.classList.add('splash'); b.disabled=true;
          if(!tried) missed.push(`${a.j[0]} Respuesta: <b>${a.j[1]}</b>.`); tried=true;
          fb.innerHTML=fbHTML(false,`¡Al agua! «${b.textContent}» no es. Salta a otra hoja.`);
          setTimeout(()=>{ if(!frog.isConnected) return; if(F.dead()) return end(); home(); $$('.rn-pad',row).forEach(x=>x.style.animationPlayState=''); lock=false; },1100);
        }
      },520);
    }
    function end(){
      arEnd(F,{score:good,total:all.length,retry:start,
        msg:F.dead()?'La ranita se cansó. Repasa el recorrido y vuelve a saltar.':null,
        review:missed.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''});
    }
    show();
  }
  start();
}

/* ============================================================
   Marco común de los juegos de acción (se inserta dentro de app.js)
   - Al resolver cada reto se marca abajo «Correcto» o «Incorrecto» y sigue el siguiente.
   - Pausa propia (también si el juego sale de la pantalla).
   ============================================================ */
function juego(el,g,o,build){
  function start(){
    const F=arFrame(el,{lives:o.lives||3,streak:1});
    F.st.innerHTML=`<p class="ar-count"></p><div class="jg-ask" aria-live="polite"></div><div class="jg-area" tabindex="0"></div><div class="jg-bar"></div><div class="ar-fb" aria-live="polite"></div>`;
    const area=$('.jg-area',F.st), bar=$('.jg-bar',F.st), fb=$('.ar-fb',F.st);
    let paused=false, seen=true, was=false, over=false, timers=[], last=0, tick=null, veil=null, pa=null;
    function setPause(v){
      if(over||v===paused) return; paused=v; pa.textContent=v?'Seguir':'Pausa';
      if(v){ veil=document.createElement('button'); veil.type='button'; veil.className='jg-veil'; veil.textContent='En pausa. Toca para seguir.'; veil.addEventListener('click',e=>{e.stopPropagation();setPause(false)}); veil.addEventListener('pointerdown',e=>e.stopPropagation()); area.appendChild(veil); }
      else if(veil){ veil.remove(); veil=null; }
    }
    function finish(){
      if(!area.isConnected) return;
      const m=[...new Set(A.missed)];
      arEnd(F,{score:A.good,total:A.total,retry:start,
        msg:F.dead()?'Se acabaron las vidas. Repasa el contenido y vuelve a intentarlo.':null,
        review:m.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${m.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''});
    }
    function close(){ over=true; setTimeout(finish,1700); }
    function say(cls,head,t){ fb.innerHTML=`<div class="ar-banner ${cls}">${head?`<b>${head}</b> `:''}${t}</div>`; }
    const A={F,area,bar,total:o.total,n:0,good:0,missed:[],
      live:()=>!over&&!paused,
      count(){ $('.ar-count',F.st).textContent=`${o.unit||'Reto'} ${Math.min(A.n+1,A.total)} de ${A.total}`; },
      ask(small,big){ $('.jg-ask',F.st).innerHTML=`<small>${small}</small><b>${big}</b>`; },
      note(t){ say('jg-info','',t); },
      /* resuelve un reto; devuelve true si la partida terminó */
      mark(ok,t){
        if(over) return true;
        A.n++;
        if(ok){ A.good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); } else { F.miss(); sfx.bad(); A.missed.push(t); }
        say(ok?'ok':'bad',ok?'Correcto.':'Incorrecto.',t);
        if(F.dead()||A.n>=A.total){ close(); return true; }
        A.count(); return false;
      },
      /* fallo que resta una vida sin avanzar de reto */
      slip(t){ if(over) return true; F.miss(); sfx.bad(); A.missed.push(t); say('bad','Incorrecto.',t); if(F.dead()){ close(); return true; } return false; },
      later(s,fn){ timers.push({s,fn}); },
      loop(fn){ tick=fn; },
      btn(html,cls,fn){ const b=document.createElement('button'); b.type='button'; b.className='btn '+cls; b.innerHTML=html; b.addEventListener('click',()=>{ if(over) return; if(paused) return setPause(false); fn(b); }); bar.appendChild(b); return b; },
      keys(map){ F.box.addEventListener('keydown',e=>{ const f=map[e.key]; if(!f) return; e.preventDefault(); if(A.live()) f(e); }); }
    };
    function step(dt){
      if(over) return;
      timers.forEach(t=>t.s-=dt);
      const due=timers.filter(t=>t.s<=0); timers=timers.filter(t=>t.s>0); due.forEach(t=>t.fn());
    }
    function frame(t){
      if(over||!area.isConnected) return;
      const dt=Math.min(.033,(t-last)/1000||0); last=t;
      const run=!paused&&seen; if(run) step(dt); if(tick&&!over) tick(run?dt:0);
      requestAnimationFrame(frame);
    }
    build(A);
    pa=document.createElement('button'); pa.type='button'; pa.className='btn line sm jg-pa'; pa.textContent='Pausa'; pa.addEventListener('click',()=>setPause(!paused)); bar.appendChild(pa);
    A.count(); if(tick) tick(0);
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[0].isIntersecting; if(seen) was=true; else if(was) setPause(true); }).observe(area);
    area.focus({preventScroll:true});
    requestAnimationFrame(frame);
  }
  start();
}

/* lienzo adaptable al ancho disponible */
function lienzo(A,H,label){
  const cv=document.createElement('canvas'); cv.className='jg-cv'; cv.setAttribute('role','img'); cv.setAttribute('aria-label',label); A.area.appendChild(cv);
  const cx=cv.getContext('2d');
  const C={cv,cx,W:0,H,
    fit(){ const w=Math.max(200,A.area.clientWidth||600), r=window.devicePixelRatio||1; if(w===C.W) return false; C.W=w; cv.width=Math.round(w*r); cv.height=Math.round(H*r); cv.style.height=H+'px'; cx.setTransform(r,0,0,r,0,0); return true; },
    at(e){ const b=cv.getBoundingClientRect(); return {x:(e.clientX-b.left)*C.W/b.width, y:(e.clientY-b.top)*H/b.height}; },
    box(x,y,w,h,c){ cx.fillStyle=c; cx.fillRect(x,y,w,h); },
    rr(x,y,w,h,r,fill,line){ cx.beginPath(); cx.moveTo(x+r,y); cx.arcTo(x+w,y,x+w,y+h,r); cx.arcTo(x+w,y+h,x,y+h,r); cx.arcTo(x,y+h,x,y,r); cx.arcTo(x,y,x+w,y,r); cx.closePath(); if(fill){cx.fillStyle=fill;cx.fill()} if(line){cx.strokeStyle=line;cx.lineWidth=2.5;cx.stroke()} },
    dot(x,y,r,c){ cx.fillStyle=c; cx.beginPath(); cx.arc(x,y,r,0,7); cx.fill(); },
    font(s){ cx.font='700 '+s+'px Roboto,Arial,sans-serif'; },
    lines(t,max,s){ C.font(s); const out=[]; let l=''; String(t).split(' ').forEach(w=>{ const n=l?l+' '+w:w; if(l&&cx.measureText(n).width>max){out.push(l);l=w}else l=n }); if(l) out.push(l); return out; },
    text(t,x,y,max,s,color){ const ls=C.lines(t,max,s); cx.fillStyle=color; cx.textAlign='center'; cx.textBaseline='middle'; ls.forEach((l,k)=>cx.fillText(l,x,y+(k-(ls.length-1)/2)*(s+3),max)); return ls.length*(s+3); }
  };
  C.fit(); return C;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CHEV={l:'M15 5l-7 7 7 7',r:'M9 5l7 7-7 7',u:'M5 15l7-7 7 7',d:'M5 9l7 7 7-7'};
const chev=(k,name)=>`<svg class="jg-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHEV[k]}"/></svg><span class="jg-sr">${name}</span>`;

/* ---------- Juegos de la unidad 1 ---------- */

/* ATRAPA EL ERROR: las tarjetas asoman; solo se golpean las señales de mala calidad
   items:[[texto, 1 si es error, explicación]] */
function topo(el,g){
  juego(el,g,{lives:3,total:g.n||12,unit:'Tarjeta'},A=>{
    const bad=shuffle(g.items.filter(x=>x[1])), fine=shuffle(g.items.filter(x=>!x[1]));
    const q=shuffle(bad.slice(0,Math.ceil(A.total*.6)).concat(fine.slice(0,Math.floor(A.total*.4))));
    A.area.innerHTML=`<div class="jg-holes">${[0,1,2,3,4,5].map(k=>`<button type="button" class="jg-hole" data-k="${k}" aria-label="Hueco ${k+1}"><span><b></b><i></i></span></button>`).join('')}</div>`;
    const holes=$$('.jg-hole',A.area); let cur=-1, left=0, max=1, prev=-1;
    A.ask(g.ask||'Golpea solo los errores',g.sub||'Deja pasar lo correcto');
    function spawn(){
      let k; do{k=Math.floor(Math.random()*6)}while(k===prev); prev=cur=k;
      max=left=Math.max(3.4,5-A.n*.14);
      $('b',holes[k]).textContent=q[A.n][0]; holes[k].setAttribute('aria-label',q[A.n][0]); holes[k].classList.add('up');
    }
    function resolve(hit){
      const it=q[A.n], k=cur; cur=-1; holes[k].classList.remove('up');
      const ok=hit===!!it[1];
      const t=`«${it[0]}» ${(g.words||['es un error','está bien hecho'])[it[1]?0:1]}. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(.7,spawn);
    }
    holes.forEach((h,k)=>h.addEventListener('click',()=>{ if(A.live()&&k===cur) resolve(true); }));
    const map={}; [1,2,3,4,5,6].forEach(n=>map[n]=()=>{ if(n-1===cur) resolve(true); }); A.keys(map);
    A.loop(dt=>{ if(cur<0) return; left-=dt; $('i',holes[cur]).style.width=Math.max(0,left/max*100)+'%'; if(left<=0) resolve(false); });
    A.peek=()=>({cur,hit:cur>=0&&!!q[A.n][1]});
    A.later(.8,spawn);
  });
}

/* PIRÁMIDE INVERTIDA: se toca el bloque que corresponde a cada piso; sin reloj
   slots:[nombre de cada piso]  stories:[{name, parts:[textos en orden]}] */
function piramide(el,g){
  juego(el,g,{lives:4,total:g.stories.reduce((a,s)=>a+s.parts.length,0),unit:'Bloque'},A=>{
    A.area.innerHTML='<div class="jg-pyr"></div><div class="jg-pool"></div>';
    const pyr=$('.jg-pyr',A.area), pool=$('.jg-pool',A.area);
    let s=0, p=0, lock=false;
    function ask(){ A.ask(`${g.unit||"Historia"} ${s+1} de ${g.stories.length}: ${g.stories[s].name}`,`Toca el bloque para: ${g.slots[p]}`); $$('.jg-slot',pyr).forEach((x,k)=>x.classList.toggle('now',k===p)); }
    function story(){
      const st=g.stories[s]; p=0; lock=false;
      pyr.innerHTML=st.parts.map((_,k)=>`<div class="jg-slot" style="width:${g.up?100-(st.parts.length-1-k)*9:100-k*9}%">${g.slots[k]}</div>`).join('');
      pool.innerHTML=shuffle(st.parts.map((t,k)=>k)).map(k=>`<button type="button" class="jg-pick" data-k="${k}">${st.parts[k]}</button>`).join('');
      $$('.jg-pick',pool).forEach(b=>b.addEventListener('click',()=>pick(b)));
      ask();
    }
    function pick(b){
      if(!A.live()||lock) return;
      const st=g.stories[s], ok=+b.dataset.k===p, slot=$$('.jg-slot',pyr)[p];
      const t=ok?`Ese bloque es ${g.roles[p]}.`:`Para ${g.roles[p]} iba: <b>${st.parts[p]}</b>.`;
      slot.textContent=st.parts[p]; slot.classList.remove('now'); slot.classList.add('full'); if(!ok) slot.classList.add('shown');
      $(`.jg-pick[data-k="${p}"]`,pool).remove(); p++;
      if(A.mark(ok,t)) return;
      if(p>=st.parts.length){ lock=true; A.later(1.6,()=>{ s++; story(); }); } else ask();
    }
    A.loop(()=>{});
    A.peek=()=>({p,lock});
    story();
  });
}

/* TIRO AL BLANCO: tres dianas que apenas se mecen; se toca la licencia correcta
   key:[[sigla, significado]]  targets:[nombres]  items:[[condiciones, nombre correcto, explicación]] */
function tiro(el,g){
  juego(el,g,{lives:4,total:g.items.length,unit:'Disparo'},A=>{
    const q=shuffle(g.items);
    A.area.insertAdjacentHTML('beforebegin',`<ul class="jg-key">${g.key.map(k=>`<li><b>${k[0]}</b> ${k[1]}</li>`).join('')}</ul>`);
    const C=lienzo(A,290,'Tres dianas. Toca la diana correcta, o usa las teclas 1, 2 y 3.');
    let t=0, names=[], dart=null, flash=null, lock=false;
    const R=()=>Math.min(50,C.W/6-3);
    const targets=()=>names.map((name,i)=>{ const m=RM()?0:1; return {name,r:R(),x:C.W*(i*2+1)/6+Math.sin(t*.9+i*2.1)*3*m,y:(i===1?170:105)+Math.cos(t*.8+i*1.6)*10*m}; });
    function ask(){ const right=q[A.n][1]; names=shuffle([right].concat(shuffle(g.targets.filter(x=>x!==right)).slice(0,2))); flash=null; lock=false; A.ask(g.ask||'Toca la diana correcta',q[A.n][0]); }
    function shoot(x,y){ if(!A.live()||dart||lock) return; dart={x,y,u:0}; sfx.tap(); }
    function land(){
      const d=dart; dart=null;
      const h=targets().map(o=>({o,d:Math.hypot(o.x-d.x,o.y-d.y)})).sort((a,b)=>a.d-b.d)[0];
      if(h.d>h.o.r+12) return A.note('Disparo al aire. Toca sobre una diana.');
      const it=q[A.n], ok=h.o.name===it[1];
      flash={name:h.o.name,ok}; lock=true;
      if(!A.mark(ok,ok?`<b>${it[1]}</b>: ${it[2]}`:`Diste en ${h.o.name}. Era <b>${it[1]}</b>: ${it[2]}`)) A.later(1,ask);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); const p=C.at(e); shoot(p.x,p.y); });
    const map={}; [0,1,2].forEach(i=>map[i+1]=()=>{ const o=targets()[i]; shoot(o.x,o.y); }); A.keys(map);
    A.loop(dt=>{
      C.fit(); t+=dt;
      if(dart){ dart.u+=dt/.2; if(dart.u>=1) land(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#f4f5f8');
      targets().forEach(o=>{ const f=flash&&flash.name===o.name;
        C.box(o.x-1,0,2,o.y-o.r,'#c9ced9');
        C.dot(o.x,o.y,o.r,'#2e3340'); C.dot(o.x,o.y,o.r-4,'#fff'); C.dot(o.x,o.y,o.r-8,f?(flash.ok?'#1e9e5a':'#c0392b'):'#e07a2c'); C.dot(o.x,o.y,o.r-14,'#fff');
        const sp=o.name.indexOf('-'), a=sp<0?o.name:o.name.slice(0,sp), b=sp<0?'':o.name.slice(sp+1), s=C.W<420?11:15;
        C.text(a,o.x,o.y-(b?s*.65:0),o.r*1.5,s,'#2e3340'); if(b) C.text(b,o.x,o.y+s*.65,o.r*1.5,s,'#2e3340'); });
      C.rr(C.W/2-26,C.H-18,52,26,8,'#2e3340');
      if(dart){ const u=Math.min(1,dart.u), x=C.W/2+(dart.x-C.W/2)*u, y=C.H-16+(dart.y-C.H+16)*u; C.dot(x,y,8,'#e07a2c'); C.dot(x,y,3,'#2e3340'); }
    });
    A.peek=()=>({T:targets(),want:q[A.n]&&q[A.n][1],busy:!!dart||lock,W:C.W});
    ask();
  });
}

/* PAREJAS EN LAS NUBES: revienta de dos en dos las nubes que van juntas
   waves:[[[concepto, ejemplo] x3]] */
function nubes(el,g){
  juego(el,g,{lives:4,total:g.waves.reduce((a,w)=>a+w.length,0),unit:'Pareja'},A=>{
    A.area.innerHTML='<div class="jg-sky"></div>';
    const sky=$('.jg-sky',A.area); let w=0, t=0, C=[], sel=null, rest=0;
    A.ask('Toca dos nubes que vayan juntas','Un concepto y su ejemplo');
    function wave(){
      sel=null; sky.innerHTML='';
      C=shuffle(g.waves[w].flatMap((p,i)=>[{t:p[0],i,k:1},{t:p[1],i,k:0}]));
      rest=g.waves[w].length;
      C.forEach((c,n)=>{ c.n=n; c.el=document.createElement('button'); c.el.type='button'; c.el.className='jg-cloud'+(c.k?' key':''); c.el.textContent=c.t; c.el.addEventListener('click',()=>pick(c)); sky.appendChild(c.el); });
    }
    function pick(c){
      if(!A.live()||c.gone) return;
      if(sel===c){ sel=null; c.el.classList.remove('sel'); return; }
      if(!sel){ sel=c; c.el.classList.add('sel'); sfx.tap(); return; }
      const a=sel; sel=null; a.el.classList.remove('sel');
      if(a.i===c.i&&a.k!==c.k){
        a.gone=c.gone=true; a.el.classList.add('pop'); c.el.classList.add('pop'); rest--;
        const key=a.k?a:c, ex=a.k?c:a;
        if(!A.mark(true,`<b>${key.t}</b>: ${ex.t}.`) && !rest) A.later(1,()=>{ w++; wave(); });
      } else {
        [a,c].forEach(x=>{ x.el.classList.remove('no'); void x.el.offsetWidth; x.el.classList.add('no'); });
        A.slip(`«${a.t}» no va con «${c.t}».`);
      }
    }
    A.loop(dt=>{
      t+=dt*(RM()?0:1); const W=sky.clientWidth||600, cw=Math.min(220,W/2-16);
      C.forEach(c=>{ const col=c.n%2, row=Math.floor(c.n/2);
        const x=W/4+col*W/2-cw/2+Math.sin(t*.8+c.n*1.7)*7, y=24+row*122+(col?18:0)+Math.cos(t*.65+c.n*2.3)*8;
        c.el.style.width=cw+'px'; c.el.style.transform=`translate(${x}px,${y}px)`; });
    });
    A.peek=()=>({C:C.map(c=>({i:c.i,k:c.k,gone:!!c.gone,el:c.el})),w});
    wave();
  });
}

/* ---------- Juegos de la unidad 2 ---------- */

/* CORTES AL RITMO: el problema avanza por la línea de tiempo; se aplica la herramienta en la zona
   tools:[nombres]  items:[[problema, índice de herramienta, explicación]] */
function ritmo(el,g){
  juego(el,g,{lives:3,total:g.n||9,unit:'Problema'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    A.area.classList.add('jg-narrow');
    A.area.innerHTML=`<div class="jg-track"><div class="jg-hit"><span>${g.zone||'Zona de edición'}</span></div><div class="jg-clip" hidden><b>Problema</b></div></div>`;
    const track=$('.jg-track',A.area), hit=$('.jg-hit',A.area), clip=$('.jg-clip',A.area);
    let x=0, on=false, W=0, cw=150;
    const zoneR=()=>cw*.65+30;
    function spawn(){ W=track.clientWidth||500; cw=Math.min(160,W*.5); x=W; on=true; clip.hidden=false; clip.className='jg-clip'; A.ask(g.ask||'¿Con qué herramienta se arregla?',q[A.n][0]); }
    function resolve(k){
      const it=q[A.n]; on=false; const ok=k===it[1];
      clip.classList.add(ok?'ok':'bad');
      const t=k<0?`Se pasó: «${it[0]}» se arregla con <b>${g.tools[it[1]]}</b>. ${it[2]||''}`:`«${it[0]}»: <b>${g.tools[it[1]]}</b>. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(.9,spawn);
    }
    function press(k){ if(!A.live()||!on) return; if(x>zoneR()*.75) return A.note('Todavía no llega a la zona marcada.'); resolve(k); }
    const map={}; g.tools.forEach((n,k)=>{ A.btn(`${n}`,'dark jg-tool',()=>press(k)); map[k+1]=()=>press(k); }); A.keys(map);
    A.loop(dt=>{
      W=track.clientWidth||500; hit.style.width=(zoneR()+cw*.6)+'px';
      if(!on) return;
      x-=dt*(RM()?55:Math.min(110,W*.2)); clip.style.width=cw+'px'; clip.style.transform=`translateX(${x}px)`;
      if(x<-cw*.4) resolve(-1);
    });
    A.peek=()=>({on,ready:on&&x<=zoneR()*.75,k:q[A.n]&&q[A.n][1]});
    A.later(.8,spawn);
  });
}

/* ENCESTA EL FORMATO: se arrastra para apuntar y al soltar se lanza
   hoops:[3 proporciones]  items:[[situación, índice, explicación]] */
function cesta(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Tiro'},A=>{
    const q=shuffle(g.items).slice(0,A.total), G=900, RY=170;
    const C=lienzo(A,370,'Tres canastas. Arrastra para apuntar y suelta para lanzar; o usa flechas y barra espaciadora.');
    let order=shuffle([0,1,2]), aim=null, ball=null, drag=false, got=null;
    const X=i=>C.W*(i*2+1)/6, rw=()=>Math.min(70,C.W/3-20), home=()=>({x:C.W/2,y:C.H-30});
    function vel(){ const h0=home(), ay=clamp(aim.y,24,h0.y-60), vy=-Math.sqrt(2*G*(h0.y-ay)), T=-vy/G; return {vx:(aim.x-h0.x)/T,vy,T}; }
    function ask(){ order=shuffle([0,1,2]); got=null; A.ask(g.ask||'Encesta en el formato que conviene',q[A.n][0]); }
    function shoot(){ if(!A.live()||ball||got) return; const v=vel(), h=home(); ball={x:h.x,y:h.y,vx:v.vx,vy:v.vy}; sfx.tap(); }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()||ball) return; drag=true; aim=C.at(e); try{C.cv.setPointerCapture(e.pointerId)}catch(_){} });
    C.cv.addEventListener('pointermove',e=>{ if(drag) aim=C.at(e); });
    C.cv.addEventListener('pointerup',e=>{ if(!drag) return; drag=false; aim=C.at(e); shoot(); });
    C.cv.addEventListener('pointercancel',()=>{ drag=false; });
    const mv=(dx,dy)=>()=>{ aim={x:clamp(aim.x+dx,0,C.W),y:clamp(aim.y+dy,24,C.H-90)}; };
    A.keys({ArrowLeft:mv(-10,0),ArrowRight:mv(10,0),ArrowUp:mv(0,-12),ArrowDown:mv(0,12),' ':shoot,Enter:shoot});
    A.btn('Lanzar','dark',shoot);
    function score(slot){
      const it=q[A.n], k=order[slot], ok=k===it[1]; got={slot,ok}; ball=null;
      if(!A.mark(ok,ok?`<b>${g.hoops[it[1]]}</b>: ${it[2]}`:`Entró en ${g.hoops[k]}. Convenía <b>${g.hoops[it[1]]}</b>: ${it[2]}`)) A.later(1,ask);
    }
    function update(dt){
      for(let n=0;n<3&&ball;n++){
        const d=dt/3, py=ball.y; ball.vy+=G*d; ball.x+=ball.vx*d; ball.y+=ball.vy*d;
        if(ball.vy>0&&py<RY&&ball.y>=RY){ const s=[0,1,2].find(i=>Math.abs(ball.x-X(i))<rw()/2-3); if(s!==undefined){ score(s); return; } }
        if(ball.y>C.H+20||ball.x<-20||ball.x>C.W+20){ ball=null; A.note('No entró.'); }
      }
    }
    A.loop(dt=>{
      if(C.fit()||!aim) aim={x:C.W/2,y:90};
      if(dt) update(dt);
      const cx=C.cx; C.box(0,0,C.W,C.H,'#f4f5f8'); C.box(0,C.H-14,C.W,14,'#d9a066');
      [0,1,2].forEach(i=>{ const x=X(i), w=rw(), f=got&&got.slot===i, name=g.hoops[order[i]], p=name.split(':').map(Number), s=34/Math.max(p[0],p[1]);
        cx.strokeStyle='#9aa1b4'; cx.lineWidth=1.5; cx.beginPath(); for(let k=0;k<=4;k++){ cx.moveTo(x-w/2+k*w/4,RY); cx.lineTo(x-w*.32+k*w*.16,RY+40); } cx.moveTo(x-w*.32,RY+40); cx.lineTo(x+w*.32,RY+40); cx.stroke();
        C.box(x-w/2,RY-3,w,6,f?(got.ok?'#1e9e5a':'#c0392b'):'#e07a2c'); C.dot(x-w/2,RY,4,'#2e3340'); C.dot(x+w/2,RY,4,'#2e3340');
        C.text(name,x,RY+58,w+14,16,'#2e3340');
        if(p.length===2&&s>0) C.rr(x-p[0]*s/2,RY+88-p[1]*s/2,p[0]*s,p[1]*s,3,'#fff','#2e3340'); });
      const h=home();
      // La guía punteada llega hasta la altura del aro: donde termina, ahí cae el balón
      if(!ball&&!got){ const v=vel(), top=h.y+v.vy*v.T/2, end=top<RY?v.T+Math.sqrt(2*(RY-top)/G):v.T; for(let k=1;k<=18;k++){ const tt=end*k/18; C.dot(h.x+v.vx*tt,h.y+v.vy*tt+G*tt*tt/2,k===18?5:3,k===18?'#e07a2c':'#8a93a8'); }cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.arc(aim.x,clamp(aim.y,24,h.y-60),9,0,7); cx.stroke(); }
      const b=ball||(got?{x:X(got.slot),y:RY+18}:h);
      C.dot(b.x,b.y,11,'#e07a2c'); cx.strokeStyle='#2e3340'; cx.lineWidth=1.5; cx.beginPath(); cx.arc(b.x,b.y,11,0,7); cx.moveTo(b.x-11,b.y); cx.lineTo(b.x+11,b.y); cx.moveTo(b.x,b.y-11); cx.lineTo(b.x,b.y+11); cx.stroke();
    });
    A.peek=()=>({W:C.W,H:C.H,G,RY,slot:order.indexOf(q[A.n]&&q[A.n][1]),X:[0,1,2].map(X),home:home(),busy:!!ball||!!got,aim(x,y){aim={x,y}}});
    ask();
  });
}

/* CATAPULTA: la marca recorre el suelo; se lanza cuando está sobre la caja correcta
   items:[[enunciado, correcta, falsa, falsa, explicación]] */
function catapulta(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Lanzamiento'},A=>{
    const q=shuffle(g.items).slice(0,A.total), GY=250;
    const C=lienzo(A,300,'Catapulta. Toca o usa la barra espaciadora para lanzar cuando la marca esté sobre la caja.');
    let boxes=[], ph=0, shot=null, hit=null, lock=false;
    const X=i=>C.W*[.40,.63,.86][i], cw=()=>Math.min(60,C.W*.17), mark=()=>{ const u=ph%2; return C.W*.24+(C.W*.72)*(u<1?u:2-u); };
    function ask(){ boxes=shuffle([1,2,3]).map(k=>({k,t:q[A.n][k]})); hit=null; lock=false; A.ask(g.ask||'Lanza a la caja correcta',q[A.n][0]); }
    function fire(){ if(!A.live()||shot||lock) return; shot={tx:mark(),u:0}; sfx.tap(); }
    function land(){
      const s=shot; shot=null;
      const i=[0,1,2].find(i=>Math.abs(s.tx-X(i))<=cw()/2+5);
      if(i===undefined) return A.note('Cayó fuera de las cajas.');
      const it=q[A.n], ok=boxes[i].k===1; hit={i,ok,s:0}; lock=true;
      if(!A.mark(ok,ok?`<b>${it[1]}</b>. ${it[4]}`:`Diste en «${boxes[i].t}». Era <b>${it[1]}</b>. ${it[4]}`)) A.later(1.1,ask);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); fire(); });
    A.keys({' ':fire,Enter:fire});
    A.btn('Lanzar','dark',fire);
    A.loop(dt=>{
      C.fit();
      if(!shot&&!lock) ph+=dt*(RM()?.4:.62);
      if(shot){ shot.u+=dt/.75; if(shot.u>=1) land(); }
      if(hit) hit.s+=dt;
      const cx=C.cx, w=cw(); C.box(0,0,C.W,C.H,'#e9f1fa'); C.box(0,GY,C.W,C.H-GY,'#c9d3e1'); C.box(0,GY,C.W,4,'#2e3340');
      boxes.forEach((b,i)=>{ const x=X(i), f=hit&&hit.i===i;
        cx.save(); cx.translate(x,GY-22); if(f){ cx.translate(Math.min(hit.s,.7)*40,Math.min(0,-90*hit.s+120*hit.s*hit.s)); cx.rotate(Math.min(hit.s,.7)*2.2); }
        C.rr(-w/2,-22,w,44,6,f?(hit.ok?'#1e9e5a':'#c0392b'):'#d98b4a','#2e3340'); cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(-w/2+5,-17); cx.lineTo(w/2-5,17); cx.moveTo(w/2-5,-17); cx.lineTo(-w/2+5,17); cx.stroke(); cx.restore();
        const lw=Math.min(130,C.W*.23-4), s=C.W<420?11:14, n=C.lines(b.t,lw-8,s).length, bh=n*(s+3)+12, ly=GY-62-(i===1?52:0);
        C.rr(x-lw/2,ly-bh/2,lw,bh,8,'#fff','#2e3340'); C.text(b.t,x,ly,lw-8,s,'#2e3340'); });
      const bx=Math.max(26,C.W*.08);
      C.box(bx-14,GY-12,30,12,'#2e3340'); C.dot(bx-9,GY,7,'#2e3340'); C.dot(bx+11,GY,7,'#2e3340');
      cx.strokeStyle='#8a5a2b'; cx.lineWidth=6; cx.beginPath(); cx.moveTo(bx,GY-10); cx.lineTo(shot?bx+16:bx-14,GY-40); cx.stroke();
      if(shot){ const u=Math.min(1,shot.u); C.dot(bx+(shot.tx-bx)*u,(GY-40)+18*u-4*150*u*(1-u),10,'#e07a2c'); }
      else { C.dot(bx-14,GY-46,10,'#e07a2c');
        if(!lock){ const m=mark(); cx.fillStyle='#e07a2c'; cx.beginPath(); cx.moveTo(m,GY+8); cx.lineTo(m-10,GY+26); cx.lineTo(m+10,GY+26); cx.closePath(); cx.fill(); C.box(m-1,GY-6,2,14,'#e07a2c'); } }
    });
    A.peek=()=>({mark:mark(),want:X(boxes.findIndex(b=>b.k===1)),busy:!!shot||lock,w:cw()});
    ask();
  });
}

/* FOTÓGRAFO CON PERMISO: se mueve el encuadre y la foto solo puede incluir a quienes autorizaron
   yes:[etiquetas con permiso]  no:[etiquetas sin permiso, explicación] */
function foto(el,g){
  const body=c=>`<svg viewBox="0 0 44 90" aria-hidden="true"><circle cx="22" cy="15" r="13" fill="#e9b48a"/><path d="M9 13c0-12 26-14 26 0-8-5-18-5-26 0z" fill="#2e3340"/><circle cx="17" cy="16" r="1.8" fill="#2e3340"/><circle cx="27" cy="16" r="1.8" fill="#2e3340"/><path d="M17 22q5 4 10 0" fill="none" stroke="#2e3340" stroke-width="1.6"/><rect x="7" y="30" width="30" height="34" rx="11" fill="${c}"/><rect x="12" y="60" width="8" height="28" rx="4" fill="#2e3340"/><rect x="24" y="60" width="8" height="28" rx="4" fill="#2e3340"/></svg>`;
  juego(el,g,{lives:3,total:g.n||6,unit:'Foto'},A=>{
    A.area.innerHTML='<div class="jg-scene"><div class="jg-view"></div></div>';
    const sc=$('.jg-scene',A.area), view=$('.jg-view',A.area);
    let P=[], fx=.5, lock=false, drag=false;
    A.ask('Encuadra solo a quienes puedes publicar','Mueve el marco y toma la foto');
    const fw=()=>(sc.clientWidth||600)<420?.4:.3;
    /* cada persona camina en su mitad: así las etiquetas de una misma fila nunca se enciman */
    const range=side=>{ const W=sc.clientWidth||600, lo=Math.max(.08,39/W), gap=80/W; return side?[.5+gap/2,1-lo]:[lo,.5-gap/2]; };
    function scene(){
      P.forEach(p=>p.el.remove()); lock=false; view.className='jg-view';
      const yes=shuffle(g.yes).slice(0,2).map(t=>({t,ok:true})), no=shuffle(g.no).slice(0,2).map(t=>({t,ok:false}));
      const cols=shuffle(['#e07a2c','#565d6e','#3b7dc4','#2f9e5e']);
      P=shuffle(yes.concat(no)).map((p,i)=>{ p.side=i<2?0:1; const r=range(p.side); p.x=r[0]+Math.random()*(r[1]-r[0]); p.v=(Math.random()<.5?-1:1)*(.035+Math.random()*.05); p.el=document.createElement('div'); p.el.className='jg-p'+(i%2?' back':''); p.el.innerHTML=body(cols[i])+`<small>${p.t}</small>`; sc.insertBefore(p.el,view); return p; });
    }
    const inside=()=>P.filter(p=>Math.abs(p.x-fx)<=fw()/2);
    function snap(){
      if(!A.live()||lock) return;
      const got=inside(); if(!got.length) return A.note('La foto salió vacía.');
      const bad=got.filter(p=>!p.ok), ok=!bad.length; lock=true; view.classList.add(ok?'ok':'bad');
      const list=a=>a.map(p=>`«${p.t}»`).join(' y ');
      if(!A.mark(ok,ok?`Puedes publicarla: salió ${list(got)}.`:`Salió ${list(bad)}: sin permiso esa foto no se publica.`)) A.later(1.3,scene);
    }
    function move(e){ const b=sc.getBoundingClientRect(); fx=clamp((e.clientX-b.left)/b.width,fw()/2,1-fw()/2); }
    sc.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()) return; drag=true; move(e); try{sc.setPointerCapture(e.pointerId)}catch(_){} });
    sc.addEventListener('pointermove',e=>{ if(drag&&A.live()) move(e); });
    ['pointerup','pointercancel'].forEach(n=>sc.addEventListener(n,()=>drag=false));
    const nudge=d=>()=>{ fx=clamp(fx+d,fw()/2,1-fw()/2); };
    A.btn(chev('l','Mover marco a la izquierda'),'line sm',nudge(-.08)); A.btn('Tomar foto','dark',snap); A.btn(chev('r','Mover marco a la derecha'),'line sm',nudge(.08));
    A.keys({ArrowLeft:nudge(-.05),ArrowRight:nudge(.05),' ':snap,Enter:snap});
    A.loop(dt=>{
      if(!lock) P.forEach(p=>{ const r=range(p.side); p.x+=p.v*dt*(RM()?.5:1); if(p.x<r[0]){p.x=r[0];p.v=Math.abs(p.v)} if(p.x>r[1]){p.x=r[1];p.v=-Math.abs(p.v)} });
      const f=fw(); fx=clamp(fx,f/2,1-f/2); view.style.left=(fx-f/2)*100+'%'; view.style.width=f*100+'%';
      P.forEach(p=>p.el.style.left=p.x*100+'%');
    });
    A.peek=()=>({P:P.map(p=>({x:p.x,ok:p.ok})),fw:fw(),lock,aim(x){fx=x}});
    scene();
  });
}

/* ---------- Juegos de la unidad 3 ---------- */

/* PESCA DE OPERADORES: se mueve la lancha y baja el anzuelo
   items:[[necesidad, operador correcto, explicación]] */
function pesca(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Pesca'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    const C=lienzo(A,350,'Mar con peces. Toca el agua para lanzar el anzuelo en ese punto, o usa flechas y barra espaciadora.');
    let F=[], bx=300, tx=300, hy=0, st='idle', fish=null, t=0;
    const TOP=62, HOOK0=70;
    function school(){
      const right=q[A.n][1], others=shuffle(g.items.map(x=>x[1]).filter(x=>x!==right)).slice(0,3);
      F=shuffle([right].concat(others)).map((name,i)=>{ C.font(13); const w=Math.min(C.cx.measureText(name).width+30,C.W-30);
        return {name,w,x:w/2+Math.random()*(C.W-w),y:122+i*60,v:(i%2?-1:1)*(22+Math.random()*26)*(RM()?.5:1)}; });
      fish=null; hy=HOOK0; st='idle'; A.ask(g.ask||'Pesca la respuesta que resuelve',q[A.n][0]);
    }
    function cast(x){ if(!A.live()||st!=='idle') return; if(x!==undefined) tx=clamp(x,14,C.W-14); st='move'; sfx.tap(); }
    function land(){
      const it=q[A.n], f=fish, ok=f.name===it[1]; st='wait';
      if(!A.mark(ok,ok?`<b>${it[1]}</b>: ${it[2]}`:`Pescaste ${f.name}. Servía <b>${it[1]}</b>: ${it[2]}`)) A.later(.9,school);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); cast(C.at(e).x); });
    const mv=d=>()=>{ if(st==='idle'){ bx=tx=clamp(bx+d,14,C.W-14); } };
    A.keys({ArrowLeft:mv(-22),ArrowRight:mv(22),' ':()=>cast(),ArrowDown:()=>cast(),Enter:()=>cast()});
    A.btn(chev('l','Mover lancha a la izquierda'),'line sm',mv(-30)); A.btn('Lanzar','dark',()=>cast()); A.btn(chev('r','Mover lancha a la derecha'),'line sm',mv(30));
    function update(dt){
      t+=dt;
      F.forEach(f=>{ if(f===fish) return; f.x+=f.v*dt; if(f.x<f.w/2){f.x=f.w/2;f.v=Math.abs(f.v)} if(f.x>C.W-f.w/2){f.x=C.W-f.w/2;f.v=-Math.abs(f.v)} });
      if(st==='move'){ const d=tx-bx, s=420*dt; if(Math.abs(d)<=s){bx=tx;st='drop'} else bx+=Math.sign(d)*s; }
      else if(st==='drop'){ hy+=250*dt; const f=F.find(f=>Math.abs(bx-f.x)<f.w/2-4&&Math.abs(hy-f.y)<14); if(f){fish=f;st='reel'} else if(hy>=C.H-8) st='reel'; }
      else if(st==='reel'){ hy-=330*dt; if(fish){fish.x=bx;fish.y=hy+10} if(hy<=HOOK0){ hy=HOOK0; if(fish) land(); else st='idle'; } }
    }
    A.loop(dt=>{
      if(C.fit()){ bx=tx=C.W/2; school(); }
      if(dt) update(dt);
      const cx=C.cx; C.box(0,0,C.W,C.H,'#eef4fb'); C.box(0,TOP,C.W,C.H-TOP,'#bcd9f0'); C.box(0,C.H-10,C.W,10,'#d9c08f');
      cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); for(let x=-30+(t*14)%30;x<C.W+30;x+=30){ cx.moveTo(x,TOP+4); cx.quadraticCurveTo(x+7,TOP-3,x+15,TOP+4); } cx.stroke();
      cx.strokeStyle='#2e3340'; cx.lineWidth=1.5; cx.beginPath(); cx.moveTo(bx,28); cx.lineTo(bx,hy); cx.stroke();
      cx.lineWidth=3; cx.beginPath(); cx.arc(bx-5,hy,5,0,Math.PI); cx.stroke();
      cx.fillStyle='#2e3340'; cx.beginPath(); cx.moveTo(bx-44,TOP-16); cx.lineTo(bx+44,TOP-16); cx.lineTo(bx+28,TOP+6); cx.lineTo(bx-28,TOP+6); cx.closePath(); cx.fill();
      C.dot(bx-18,TOP-32,8,'#e9b48a'); C.box(bx-26,TOP-25,16,10,'#e07a2c'); cx.strokeStyle='#8a5a2b'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(bx-12,TOP-20); cx.lineTo(bx,28); cx.stroke();
      F.forEach(f=>{ const d=f.v>0?1:-1, c=f===fish?'#e07a2c':'#2e3340';
        cx.fillStyle=c; cx.beginPath(); cx.moveTo(f.x-d*(f.w/2-4),f.y); cx.lineTo(f.x-d*(f.w/2+14),f.y-13); cx.lineTo(f.x-d*(f.w/2+14),f.y+13); cx.closePath(); cx.fill();
        C.rr(f.x-f.w/2,f.y-17,f.w,34,17,'#fff',c); C.text(f.name,f.x,f.y+1,f.w-14,13,'#2e3340'); C.dot(f.x+d*(f.w/2-7),f.y-7,2.4,c); });
    });
    A.peek=()=>({F:F.map(f=>({name:f.name,x:f.x,y:f.y,v:f.v,w:f.w})),want:q[A.n]&&q[A.n][1],st,bx,cast});
    bx=tx=C.W/2; school();
  });
}

/* PORTERO DE FUENTES: se atajan las dudosas y se dejan entrar las confiables
   items:[[fuente, 1 si es dudosa, explicación]] */
function portero(el,g){
  juego(el,g,{lives:3,total:g.n||9,unit:g.unit||'Turno'},A=>{
    const bad=shuffle(g.items.filter(x=>x[1])), fine=shuffle(g.items.filter(x=>!x[1]));
    const q=shuffle(bad.slice(0,Math.ceil(A.total/2)).concat(fine.slice(0,Math.floor(A.total/2))));
    const C=lienzo(A,350,'Portería. Arrastra al portero, o usa las flechas.');
    let kx=300, ball=null, res=null, drag=false;
    const kw=()=>Math.min(100,C.W*.3), LY=292;
    function kick(){ res=null; ball={sx:C.W*(.3+Math.random()*.4),tx:26+Math.random()*(C.W-52),u:0}; A.ask(g.ask||'Ataja lo peligroso; deja entrar lo seguro',q[A.n][0]); }
    function arrive(){
      const it=q[A.n], blocked=Math.abs(ball.tx-kx)<kw()/2+10, ok=blocked===!!it[1];
      res={blocked,ok,x:ball.tx}; ball=null;
      const t=`«${it[0]}» ${(g.words||['es peligroso','es seguro'])[it[1]?0:1]}. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(1.1,kick);
    }
    const set=x=>{ kx=clamp(x,kw()/2,C.W-kw()/2); };
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()) return; drag=true; set(C.at(e).x); try{C.cv.setPointerCapture(e.pointerId)}catch(_){} });
    C.cv.addEventListener('pointermove',e=>{ if(A.live()&&(drag||e.pointerType==='mouse')) set(C.at(e).x); });
    ['pointerup','pointercancel'].forEach(n=>C.cv.addEventListener(n,()=>drag=false));
    A.btn(chev('l','Mover portero a la izquierda'),'dark',()=>set(kx-Math.max(50,C.W*.16))); A.btn(chev('r','Mover portero a la derecha'),'dark',()=>set(kx+Math.max(50,C.W*.16)));
    A.keys({ArrowLeft:()=>set(kx-34),ArrowRight:()=>set(kx+34)});
    A.loop(dt=>{
      if(C.fit()) kx=C.W/2;
      if(ball){ ball.u+=dt/(RM()?6:4.4); if(ball.u>=1) arrive(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#4c9f63'); for(let k=0;k<7;k+=2) C.box(0,k*50,C.W,50,'#55aa6c');
      cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); cx.arc(C.W/2,20,46,0,Math.PI); cx.stroke();
      C.box(8,LY+16,C.W-16,40,'#e9f1fa'); cx.strokeStyle='#c3cddd'; cx.lineWidth=1; cx.beginPath(); for(let x=8;x<C.W-8;x+=14){cx.moveTo(x,LY+16);cx.lineTo(x,LY+56)} cx.moveTo(8,LY+36); cx.lineTo(C.W-8,LY+36); cx.stroke();
      C.box(6,LY+12,C.W-12,6,'#fff');
      const k=kw();
      C.dot(kx,LY-22,11,'#e9b48a'); C.rr(kx-17,LY-12,34,26,8,'#e07a2c','#2e3340');
      cx.strokeStyle='#e07a2c'; cx.lineWidth=9; cx.lineCap='round'; cx.beginPath(); cx.moveTo(kx-15,LY-4); cx.lineTo(kx-k/2+8,LY-12); cx.moveTo(kx+15,LY-4); cx.lineTo(kx+k/2-8,LY-12); cx.stroke(); cx.lineCap='butt';
      C.dot(kx-k/2+6,LY-12,8,'#fff'); C.dot(kx+k/2-6,LY-12,8,'#fff');
      const draw=(x,y,r)=>{ C.dot(x,y,r,'#fff'); cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.arc(x,y,r,0,7); cx.stroke(); C.text('?',x,y+1,r*2,Math.round(r),'#2e3340'); };
      if(ball){ const u=ball.u, x=ball.sx+(ball.tx-ball.sx)*u, y=34+(LY-14-34)*u*u*.55+(LY-48)*u*.45; draw(x,Math.min(y,LY-10),10+u*11);
        C.box(ball.tx-16,LY+4,32,4,'rgba(255,255,255,.75)'); }
      if(res){ draw(res.x,res.blocked?LY-38:LY+34,20); C.rr(C.W/2-90,120,180,38,10,res.ok?'#1e9e5a':'#c0392b'); C.text(res.blocked?'Atajada':'Entró',C.W/2,139,170,17,'#fff'); }
    });
    A.peek=()=>({tx:ball&&ball.tx,bad:!!(q[A.n]&&q[A.n][1]),W:C.W,set,kw:kw()});
    kx=C.W/2; A.later(.8,kick);
  });
}

/* MENSAJERO DE TRÁMITES: la moto cambia de carril hacia la institución correcta
   places:[nombres]  items:[[pedido, índice, explicación]] */
function moto(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Entrega'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    const C=lienzo(A,370,'Calle de tres carriles. Toca un carril o usa las flechas.');
    let lane=1, px=0, gate=null, road=0, flash=null;
    const X=i=>C.W*(i*2+1)/6, MY=320;
    function send(){ const it=q[A.n]; const others=shuffle(g.places.map((_,k)=>k).filter(k=>k!==it[1])).slice(0,2); gate={y:-36,k:shuffle([it[1]].concat(others))}; flash=null; A.ask(g.ask||'Lleva cada pedido a su destino',it[0]); }
    function arrive(){
      const it=q[A.n], k=gate.k[lane], ok=k===it[1]; flash={lane,ok,k:gate.k}; gate=null;
      if(!A.mark(ok,ok?`<b>${g.places[it[1]]}</b> ${it[2]}`:`Llegaste a ${g.places[k]}. Lo correcto: <b>${g.places[it[1]]}</b> ${it[2]}`)) A.later(.9,send);
    }
    const go=l=>{ lane=clamp(l,0,2); sfx.tap(); };
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(A.live()) go(Math.floor(C.at(e).x/(C.W/3))); });
    A.btn(chev('l','Carril izquierdo'),'dark',()=>go(lane-1)); A.btn(chev('r','Carril derecho'),'dark',()=>go(lane+1));
    A.keys({ArrowLeft:()=>go(lane-1),ArrowRight:()=>go(lane+1),1:()=>go(0),2:()=>go(1),3:()=>go(2)});
    function sign(i,y,name,c){ const w=C.W/3-10, s=C.W<420?11:15; C.rr(X(i)-w/2,y-27,w,54,10,c,'#2e3340'); C.text(name,X(i),y+1,w-8,s,c==='#fff'?'#2e3340':'#fff'); }
    A.loop(dt=>{
      if(C.fit()) px=X(lane);
      road=(road+dt*(gate?150:60))%48; px+=(X(lane)-px)*Math.min(1,dt*14);
      if(gate){ gate.y+=dt*(RM()?52:72); if(gate.y>=MY-46) arrive(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#565d6e'); C.box(0,0,4,C.H,'#fff'); C.box(C.W-4,0,4,C.H,'#fff');
      [1,2].forEach(k=>{ for(let y=-48+road;y<C.H;y+=48) C.box(C.W*k/3-2,y,4,26,'#f2c14e'); });
      if(gate) gate.k.forEach((k,i)=>sign(i,gate.y,g.places[k],'#fff'));
      if(flash) flash.k.forEach((k,i)=>sign(i,MY-52,g.places[k],i===flash.lane?(flash.ok?'#1e9e5a':'#c0392b'):'#fff'));
      C.rr(px-6,MY-16,12,18,5,'#1e2129'); C.rr(px-6,MY+24,12,18,5,'#1e2129');
      C.rr(px-13,MY-4,26,36,9,'#e07a2c','#2e3340'); C.box(px-19,MY-6,38,5,'#2e3340');
      C.rr(px-12,MY+16,24,18,4,'#fff','#2e3340'); C.dot(px,MY+6,9,'#2e3340');
    });
    A.peek=()=>({lane,want:gate?gate.k.indexOf(q[A.n][1]):-1,go});
    px=X(1); A.later(.8,send);
  });
}

/* CULEBRITA DEL BIENESTAR: come la letra del hábito saludable
   good:[hábitos]  bad:[señales de alerta] */
function culebra(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Ronda'},A=>{
    const aw=A.area.clientWidth||600, side=Math.min(30,Math.floor(Math.max(200,aw)/(aw<420?11:15)));
    const C=lienzo(A,side*11,'Tablero de la culebrita. Usa las flechas o toca hacia donde quieres girar.');
    const goods=shuffle(g.good), bads=shuffle(g.bad), ROWS=11;
    let cols=15, cell=30, ox=0, oy=0, body=[], dir=[1,0], queue=[], foods=[], acc=0, wait=3.5, grow=0;
    function layout(){ cols=C.W<420?11:15; cell=Math.min(30,Math.floor(C.W/cols)); ox=(C.W-cols*cell)/2; oy=(C.H-ROWS*cell)/2; body=[[3,5],[2,5],[1,5]]; dir=[1,0]; queue=[]; }
    const mod=(a,n)=>((a%n)+n)%n;
    function serve(){
      const h=body[0], pick=[{t:goods[A.n%goods.length],good:true},{t:bads[(A.n*2)%bads.length],good:false},{t:bads[(A.n*2+1)%bads.length],good:false}];
      foods=[];
      shuffle(pick).forEach((f,i)=>{ let p,n=0; do{ p=[Math.floor(Math.random()*cols),Math.floor(Math.random()*ROWS)]; n++; }
        while(n<400&&(body.some(b=>b[0]===p[0]&&b[1]===p[1])||foods.some(o=>Math.abs(o.p[0]-p[0])+Math.abs(o.p[1]-p[1])<4)||Math.abs(p[0]-h[0])+Math.abs(p[1]-h[1])<4||(dir[0]?p[1]===h[1]:p[0]===h[0])));
        f.p=p; f.l='ABC'[i]; foods.push(f); });
      A.ask(g.ask||'Come la letra correcta',`<ul class="jg-legend">${foods.map(f=>`<li><i>${f.l}</i>${f.t}</li>`).join('')}</ul>`);
    }
    function turn(d){ if(!A.live()) return; const last=queue.length?queue[queue.length-1]:dir; if((d[0]&&last[0])||(d[1]&&last[1])) { wait=0; return; } if(queue.length<2) queue.push(d); wait=0; }
    function move(){
      if(queue.length) dir=queue.shift();
      const h=[mod(body[0][0]+dir[0],cols),mod(body[0][1]+dir[1],ROWS)];
      body.unshift(h); if(grow>0) grow--; else body.pop();
      const f=foods.find(f=>f.p[0]===h[0]&&f.p[1]===h[1]);
      if(f){ const right=foods.find(x=>x.good); if(f.good) grow+=2;
        if(!A.mark(f.good,f.good?`«${f.t}» ${(g.words||[])[0]||"es correcta"}.`:`«${f.t}» ${(g.words||[])[1]||"no es correcta"}. Era «${right.t}».`)){ serve(); acc=-1.2; } }
    }
    const U=[0,-1],D=[0,1],L=[-1,0],R=[1,0];
    A.keys({ArrowUp:()=>turn(U),ArrowDown:()=>turn(D),ArrowLeft:()=>turn(L),ArrowRight:()=>turn(R)});
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); const p=C.at(e), h=body[0], dx=p.x-(ox+(h[0]+.5)*cell), dy=p.y-(oy+(h[1]+.5)*cell); if(dir[0]) turn(dy<0?U:D); else turn(dx<0?L:R); });
    A.bar.classList.add('jg-pad');
    A.btn(chev('l','Izquierda'),'dark',()=>turn(L)); A.btn(chev('u','Arriba'),'dark',()=>turn(U)); A.btn(chev('d','Abajo'),'dark',()=>turn(D)); A.btn(chev('r','Derecha'),'dark',()=>turn(R));
    A.loop(dt=>{
      if(C.fit()){ layout(); serve(); }
      if(dt){ if(wait>0) wait-=dt; else { acc+=dt; const s=RM()?.45:.3; while(acc>=s&&A.live()){ acc-=s; move(); } } }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#e6e8ee');
      for(let x=0;x<cols;x++) for(let y=0;y<ROWS;y++) C.box(ox+x*cell,oy+y*cell,cell,cell,(x+y)%2?'#f4f5f8':'#fff');
      body.forEach((b,i)=>{ C.rr(ox+b[0]*cell+1.5,oy+b[1]*cell+1.5,cell-3,cell-3,7,i?'#565d6e':'#2e3340'); });
      const h=body[0]; C.dot(ox+(h[0]+.5)*cell+dir[0]*4-dir[1]*5,oy+(h[1]+.5)*cell+dir[1]*4-dir[0]*5,3,'#fff'); C.dot(ox+(h[0]+.5)*cell+dir[0]*4+dir[1]*5,oy+(h[1]+.5)*cell+dir[1]*4+dir[0]*5,3,'#fff');
      foods.forEach(f=>{ const x=ox+(f.p[0]+.5)*cell, y=oy+(f.p[1]+.5)*cell; C.dot(x,y,cell/2,'#e07a2c'); C.text(f.l,x,y+1,cell,Math.round(cell*.6),'#fff'); });
    });
    layout(); serve();
    A.peek=()=>({head:body[0],dir,cols,ROWS,foods:foods.map(f=>({p:f.p,good:f.good})),turn,wait});
  });
}

/* ---------- Juegos propios de Laboratorio I ---------- */

/* INTERRUPTORES: se encienden bits hasta formar el número pedido (sin reloj)
   bits:[16,8,4,2,1]  targets:[números] */
function bits(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Número'},A=>{
    const W=g.bits||[16,8,4,2,1], q=shuffle(g.targets).slice(0,A.total);
    A.area.innerHTML='<div class="jg-bits"></div>';
    const box=$('.jg-bits',A.area); let v=W.map(()=>0), lock=false;
    function draw(cls){ box.innerHTML=W.map((w,i)=>`<button type="button" class="jg-bit${v[i]?' on':''}${cls?' '+cls:''}" data-i="${i}" aria-pressed="${!!v[i]}" aria-label="Interruptor de valor ${w}"><b>${v[i]}</b><small>${w}</small></button>`).join(''); }
    function ask(){ v=W.map(()=>0); lock=false; draw(); A.ask('Enciende los interruptores que forman',q[A.n]); }
    function toggle(i){ if(!A.live()||lock) return; v[i]^=1; sfx.tap(); draw(); }
    function send(){
      if(!A.live()||lock) return;
      const n=q[A.n], sum=W.reduce((a,w,i)=>a+w*v[i],0), ok=sum===n, bin=n.toString(2).padStart(W.length,'0');
      const parts=W.filter((w,i)=>bin[i]==='1').join(' + '); lock=true; draw(ok?'ok':'bad');
      if(!A.mark(ok,(ok?'':`Formaste ${sum}. `)+`<b>${n} = ${bin}</b> en binario (${parts}).`)) A.later(1.4,ask);
    }
    box.addEventListener('click',e=>{ const b=e.target.closest('.jg-bit'); if(b) toggle(+b.dataset.i); });
    A.btn('Entregar número','dark',send);
    const map={}; W.forEach((w,i)=>map[i+1]=()=>toggle(i)); A.keys(map);
    A.peek=()=>({n:q[A.n],lock,W,v:v.slice(),toggle,send});
    ask();
  });
}

/* CUADRÍCULA DE CELDAS: marcar la celda o el rango que se pide
   items:[[orden, 'B2:C4' o 'B6;C6', explicación]] */
function celdas(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Selección'},A=>{
    const cols=g.cols||5, rows=g.rows||6, L='ABCDEFGH', q=shuffle(g.items).slice(0,A.total);
    const expand=s=>{ const out=new Set(); s.split(';').forEach(p=>{ const [a,b=a]=p.split(':'); for(let c=L.indexOf(a[0]);c<=L.indexOf(b[0]);c++) for(let r=+a.slice(1);r<=+b.slice(1);r++) out.add(L[c]+r); }); return out; };
    let h='<span></span>'+Array.from({length:cols},(_,c)=>`<span>${L[c]}</span>`).join('');
    for(let r=1;r<=rows;r++) h+=`<span>${r}</span>`+Array.from({length:cols},(_,c)=>`<button type="button" data-c="${L[c]}${r}" aria-label="Celda ${L[c]}${r}" aria-pressed="false"></button>`).join('');
    A.area.innerHTML=`<div class="jg-sheet" style="grid-template-columns:38px repeat(${cols},1fr)">${h}</div>`;
    const cells=$$('.jg-sheet button',A.area); let lock=false;
    function ask(){ lock=false; cells.forEach(b=>{b.className='';b.setAttribute('aria-pressed','false')}); A.ask('Marca en la hoja y confirma',q[A.n][0]); }
    cells.forEach(b=>b.addEventListener('click',()=>{ if(!A.live()||lock) return; b.setAttribute('aria-pressed',String(b.classList.toggle('on'))); sfx.tap(); }));
    function send(){
      if(!A.live()||lock) return;
      if(!cells.some(b=>b.classList.contains('on'))) return A.note('Marca al menos una celda.');
      const it=q[A.n], want=expand(it[1]); let ok=true; lock=true;
      cells.forEach(b=>{ const w=want.has(b.dataset.c), p=b.classList.contains('on'); if(w!==p) ok=false; b.className=w&&p?'ok':w?'miss':p?'bad':''; });
      if(!A.mark(ok,(ok?'':`Era <b>${it[1].replace(/;/g,' y ')}</b>. `)+(it[2]||''))) A.later(1.6,ask);
    }
    A.btn('Confirmar selección','dark',send);
    A.peek=()=>({want:[...expand(q[A.n][1])],lock,send,cells});
    ask();
  });
}

/* ============================================================
   Una ilustración propia por semana (dentro de app.js). Se coloca
   en el desarrollo del contenido, después de la primera sección.
   Clave: id de la semana. Cada una: [pie de figura, () => dibujo].
   Lienzo 640 × 360. Colores: naranja, gris pizarra y blanco.
   ============================================================ */
const iS='#2e3340', iO='#e07a2c', iL='#fff3e8', iG='#566074', iM='#aab0be', iP='#eef0f4', iW='#fff', iSk='#f6c9a0';
const iT=(x,y,t,fs,fill,anchor,w)=>`<text x="${x}" y="${y}" font-size="${fs||18}" fill="${fill||iS}" text-anchor="${anchor||'middle'}" font-weight="${w||700}" font-family="Roboto,Segoe UI,Arial,sans-serif">${t}</text>`;
const iR=(x,y,w,h,fill,r,st,sw,extra)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r===undefined?10:r}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw||3}"`:''} ${extra||''}/>`;
const iC=(x,y,r,fill,st,sw)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw||3}"`:''}/>`;
const iP_=(d,fill,st,sw,extra)=>`<path d="${d}" fill="${fill||'none'}"${st?` stroke="${st}" stroke-width="${sw||3}" stroke-linecap="round" stroke-linejoin="round"`:''} ${extra||''}/>`;
const iA=(d,c)=>iP_(d,'none',c||iO,4,'marker-end="url(#iah)"');
const iIc=(n,x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s/100})">${ART.ICON[n]||''}</g>`;
const iLines=(x,y,w,n,gap,c)=>Array.from({length:n},(_,i)=>iR(x,y+i*(gap||12),i===n-1?w*.6:w,5,c||iM,2.5)).join('');
const iCheck=(x,y,ok)=>iC(x,y,12,ok?iO:iG)+iP_(ok?`M${x-6} ${y}l4 5 8-9`:`M${x-5} ${y-5}l10 10M${x+5} ${y-5}l-10 10`,'none',iW,3);
/* persona sencilla: (x,y) es el centro de la cabeza */
const iMan=(x,y,s,shirt)=>`<g transform="translate(${x} ${y}) scale(${s||1})">${iP_('M-34 82q0-52 34-52t34 52z',shirt||iO,iS,3)}${iC(0,0,24,iSk,iS,3)}${iP_('M-24 -2q0-30 25-28t23 28q-10-14-24-12t-24 12z',iS)}${iC(-8,1,2.6,iS)}${iC(8,1,2.6,iS)}${iP_('M-7 11q7 6 14 0','none',iS,2.4)}</g>`;
const iScreen=(x,y,w,h)=>iR(x,y,w,h,iS,10)+iR(x+8,y+8,w-16,h-16,iW,4)+iR(x+w/2-12,y+h,24,18,iG,2)+iR(x+w/2-44,y+h+16,88,8,iS,4);
const iPhone=(x,y,w,h)=>iR(x,y,w,h,iS,16)+iR(x+6,y+14,w-12,h-30,iW,5)+iC(x+w/2,y+h-8,3.5,iW);
const iTag=(x,y,w,t,fill,col,fs)=>iR(x-w/2,y-18,w,28,fill||iS,14)+iT(x,y+2,t,fs||16,col||iW);

const ILLUS = {};
function illusHTML(id){
  const x=ILLUS[id]; if(!x) return '';
  return `<figure class="art illus"><svg viewBox="0 0 640 360" role="img" aria-label="${x[0]}"><defs><marker id="iah" markerWidth="4" markerHeight="4" refX="2.6" refY="2" orient="auto"><path d="M0 0L4 2L0 4z" fill="${iO}"/></marker></defs>${x[1]()}</svg><figcaption>${x[0]}</figcaption></figure>`;
}

/* Ilustraciones Unidad 1 */
const iPage=(x,y,w,h)=>iP_(`M${x} ${y}h${w-22}l22 22v${h-22}h${-w}z`,iW,iS,3)+iP_(`M${x+w-22} ${y}v22h22`,iP,iS,3);
const iFolder=(x,y,w,h,c)=>iP_(`M${x} ${y+6}v${h-6}h${w}v${-(h-12)}h${-w*.5}l-6-6h${-(w*.5-6)}z`,c||iO,iS,2.5);
const iPlaca=(x,y,w,h)=>iR(x,y,w,h,iS,8)+iR(x-8,y+10,20,18,iM,2,iS,2)+iR(x+w*.4,y+h*.42,w*.4,h*.24,'#14171f',3)
  +Array.from({length:5},(_,i)=>iR(x+18+i*13,y+5,7,7,iO,1)+iR(x+18+i*13,y+h-12,7,7,iO,1)).join('');

Object.assign(ILLUS,{
'u1-semana-1':['El escritorio muestra ventanas y archivos; la nube guarda una copia a la que se llega por internet.',()=>
  iScreen(30,40,380,240)+iR(38,246,364,26,iS,0)+iR(46,251,18,16,iO,3)+iR(74,251,50,16,iG,3)+iR(130,251,50,16,iG,3)
  +[66,114,162].map((y,i)=>iFolder(58,y,36,28,i===2?iM:iO)).join('')
  +iR(130,68,254,162,iW,6,iS,3)+iR(130,68,254,26,iG,6)+iC(340,81,5,iW)+iC(355,81,5,iW)+iC(370,81,5,iO)+iT(142,86,'Explorador',13,iW,'start')
  +iR(140,104,66,116,iP,3)+iLines(148,116,50,5,18)
  +iFolder(222,112,46,36)+iFolder(300,112,46,36)+iPage(224,166,40,50)+iPage(302,166,40,50)
  +iT(220,330,'Escritorio · ventana · barra de tareas',15)
  +iP_('M482 168q-34 0-30-30 4-26 36-20 10-30 46-26 34 4 40 32 36-2 36 24 0 20-26 20z',iL,iS,3)+iT(530,142,'Nube',19,iS)
  +iA('M412 138h30')+iA('M531 176v28',iG)
  +iPhone(508,214,46,82)+iFolder(517,240,28,22)
  +iT(531,326,'Se abre en otro equipo',13,iG,'middle',400)],

'u1-semana-2':['Un nombre claro dice qué es, de qué trata y qué versión es; la extensión indica el tipo.',()=>
  [[30,170,'inventario','qué es'],[208,150,'_sensores','de qué'],[366,90,'_v2','versión'],[464,146,'.xlsx','extensión']].map(([x,w,t,l],i)=>
    iR(x,50,w,60,i===3?iO:iP,10,iS,3)+iT(x+w/2,88,t,24,i===3?iW:iS)+iP_(`M${x+w/2} 112v18`,'none',iO,4)+iT(x+w/2,152,l,16,iO)).join('')
  +iR(30,180,270,156,iP,14)+iT(165,208,'Nombres que confunden',16)
  +['nuevo(1).docx','FINAL final ya.docx','asdf.png'].map((t,i)=>iCheck(58,240+i*34,false)+iT(82,245+i*34,t,15,iS,'start',400)).join('')
  +iR(340,180,270,156,iL,14,iO,3)+iT(475,208,'La extensión indica',16)
  +[['.docx','documento'],['.xlsx','hoja de cálculo'],['.pdf','lectura'],['.png','imagen']].map(([e,d],i)=>iT(368,238+i*27,e,15,iO,'start')+iT(446,238+i*27,d,15,iS,'start',400)).join('')],

'u1-semana-3':['Un árbol de directorios: una carpeta principal, ramas por tema y archivos al final.',()=>
  iP_('M320 66v36M120 102h400M120 102v26M320 102v26M520 102v26','none',iS,3)
  +iR(240,24,160,44,iO,8)+iT(320,52,'Robotica_2027',16,iW)
  +[[120,'01_Inventario',['sensores.xlsx','fichas.docx']],[320,'02_Prestamos',['registro.xlsx','reglas.pdf']],[520,'03_Evidencias',['fotos','bitacora.docx']]].map(([x,t,fs])=>
    iP_(`M${x-56} 168v82h16M${x-56} 200h16`,'none',iG,3)+iR(x-75,128,150,40,iS,8)+iT(x,154,t,15,iW)
    +fs.map((f,i)=>iR(x-40,184+i*50,122,32,iW,6,iS,2)+iT(x+21,205+i*50,f,13,iS,'middle',400)).join('')).join('')
  +iR(70,296,500,38,iP,19)+iT(320,320,'Ruta: Robotica_2027 / 01_Inventario / sensores.xlsx',14)],

'u1-semana-4':['Un dibujo, unas formas conectadas y un gráfico explican lo que un párrafo no logra.',()=>
  iPage(40,24,340,314)+iT(205,58,'Ficha: sensor ultrasónico',16)
  +iR(66,80,132,66,iS,8)+iC(99,113,22,iM)+iC(165,113,22,iM)+iC(99,113,9,iG)+iC(165,113,9,iG)+iLines(220,90,130,4,14)
  +[[66,'mide'],[180,'decide'],[294,'avisa']].map(([x,t])=>iR(x,170,74,34,iL,8,iO,2)+iT(x+37,192,t,14)).join('')+iA('M142 187h28')+iA('M256 187h28')
  +iP_('M80 224v94h270','none',iS,3)+[[100,70,iO],[160,44,iG],[220,84,iO],[280,30,iM]].map(([x,h,c])=>iR(x,317-h,38,h,c,3)).join('')
  +[[113,'Dibujo'],[187,'Formas'],[275,'Gráfico']].map(([y,t])=>iP_(`M390 ${y}h50`,'none',iO,3,'stroke-dasharray="6 6"')+iTag(500,y+4,110,t)).join('')],

'u1-semana-5':['El mismo número, 42, escrito en decimal, en binario y en hexadecimal.',()=>
  iR(40,28,200,306,iS,18)+iR(58,48,164,56,iW,6)+iT(210,88,'42',32,iS,'end')
  +['7','8','9','÷','4','5','6','×','1','2','3','−','0','A','B','+'].map((t,i)=>{const x=58+(i%4)*42,y=122+Math.floor(i/4)*50;return iR(x,y,36,42,i%4===3?iO:iW,7)+iT(x+18,y+28,t,17,i%4===3?iW:iS)}).join('')
  +iT(438,62,'Binario: 101010',22)
  +[32,16,8,4,2,1].map((p,i)=>{const on=[1,0,1,0,1,0][i],x=274+i*56;return iT(x+24,98,p,14,iG)+iR(x,108,48,58,on?iO:iP,8,iS,3)+iT(x+24,147,on,26,on?iW:iS)}).join('')
  +iT(438,200,'32 + 8 + 2 = 42',20,iO)
  +iR(274,232,328,94,iL,14,iO,3)+iT(438,270,'Hexadecimal: 2A',23)+iT(438,303,'2 × 16 + 10 = 42',17,iG)],

'u1-semana-6':['Cada celda tiene una dirección: la letra de su columna y el número de su fila.',()=>{
  const X=[100,250,350,450,580], D=[['Componente','Cant.','Precio','Total'],['Sensor','4','35','140'],['Motor','6','28','168'],['LED','20','1','20']];
  return iR(60,20,520,36,iW,6,iS,2)+iT(84,44,'D2',16,iO,'start')+iP_('M134 26v24','none',iM,2)+iT(152,44,'fx   =B2*C2',16,iS,'start')
  +iR(60,70,40,34,iS,0)+['A','B','C','D'].map((l,i)=>iR(X[i],70,X[i+1]-X[i],34,iS,0,iW,1)+iT((X[i]+X[i+1])/2,93,l,16,iW)).join('')
  +D.map((r,j)=>{const y=104+j*38;return iR(60,y,40,38,iP,0,iM,1)+iT(80,y+25,j+1,15,iG)+r.map((t,i)=>iR(X[i],y,X[i+1]-X[i],38,j>0&&(i===1||i===2)?iL:iW,0,iM,1)+iT((X[i]+X[i+1])/2,y+25,t,15,iS,'middle',j?400:700)).join('')}).join('')
  +iR(250,142,200,114,'none',0,iG,3,'stroke-dasharray="7 6"')+iR(450,142,130,38,'none',0,iO,5)
  +iTag(350,296,150,'Rango B2:C4',iG)+iTag(515,296,120,'Celda D2',iO)
  +iT(320,340,'Columna con letra, fila con número',15)}],

'u1-semana-7':['Una función recibe un rango de datos, aplica una regla y devuelve un resultado.',()=>
  iT(84,40,'C2:C7',16,iO)+[4,6,2,0,8,1].map((v,i)=>iR(40,56+i*40,90,40,i%2?iP:iW,0,iS,2)+iT(85,83+i*40,v,18)).join('')
  +iP_('M132 176h50M182 75v210','none',iO,4)
  +[['=SUMA(C2:C7)','21'],['=PROMEDIO(C2:C7)','3.5'],['=MAX(C2:C7)','8'],['=CONTAR.SI(C2:C7,"<3")','3']].map(([f,r],i)=>{const y=50+i*70;
    return iA(`M182 ${y+25}h28`)+iR(220,y,248,50,iS,10)+iT(344,y+31,f,15,iW)+iA(`M470 ${y+25}h22`)+iR(504,y,106,50,iL,10,iO,3)+iT(557,y+33,r,22)}).join('')
  +iT(320,346,'Mismo rango, distintas preguntas',15)],

'u1-semana-8':['Cada columna es un campo, cada fila es un registro y la clave no se repite.',()=>{
  const X=[40,160,350,480,600], D=[['Código','Nombre','Categoría','Estado'],['SEN-001','Ultrasónico','Sensor','Disponible'],['ACT-004','Servomotor','Actuador','Prestado'],['CON-002','Arduino UNO','Control','Disponible']];
  return D.map((r,j)=>{const y=90+j*40;return r.map((t,i)=>iR(X[i],y,X[i+1]-X[i],40,j===0?iS:j===2?iL:iW,0,iM,1)+iT((X[i]+X[i+1])/2,y+26,t,15,j?iS:iW,'middle',j?400:700)).join('')}).join('')
  +iR(40,90,120,160,'none',0,iO,5)
  +iTag(100,50,130,'Clave única')+iA('M100 62v20')+iTag(540,50,100,'Campo',iS)+iA('M540 62v20',iS)
  +iTag(320,294,230,'La fila marcada: un registro',iS)+iA('M320 274v-18',iS)
  +iT(320,340,'Formulario y validación cuidan lo que entra',15)}],

'u1-semana-9':['No todas las personas pueden ver ni cambiar lo mismo: el permiso depende de la tarea.',()=>
  iPage(250,50,140,190)+iP_('M298 130v-14a22 22 0 0 1 44 0v14','none',iO,8)+iR(288,128,64,52,iO,8)+iC(320,150,6,iW)+iR(317,150,6,18,iW,2)+iT(320,218,'Datos personales',14)
  +iMan(95,66,.75)+iT(95,156,'Lector: ve',15)+iA('M146 104L240 126')
  +iMan(545,66,.75,iG)+iT(545,156,'Comentador: opina',15)+iA('M494 104L400 126')
  +iMan(545,236,.75,iS)+iT(545,324,'Editor: cambia',15)+iA('M494 258L400 206')
  +iR(48,226,130,62,iP,10,iS,3)+iT(113,263,'Respaldo',16)+iA('M242 210L190 236',iG)+iT(113,314,'copia aparte',14,iG,'middle',400)
  +iT(320,290,'Solo quien lo necesita',15,iO)],

'u1-semana-10':['Cada pieza del área se identifica con categoría y código, y se registra su cantidad, estado y lugar.',()=>
  ['Sensor','Actuador','Controlador','Herramienta'].map((n,i)=>{const x=24+i*154,c=x+65;
    const d=[iR(c-45,82,90,50,iS,8)+iC(c-21,107,16,iM)+iC(c+21,107,16,iM)+iP_(`M${c-14} 132v14M${c} 132v14M${c+14} 132v14`,'none',iS,3),
      iR(c-36,90,72,52,iS,6)+iC(c-14,90,12,iM,iS,2)+iR(c-16,70,58,10,iO,5)+iP_(`M${c+36} 124h14`,'none',iO,4),
      iPlaca(c-44,78,92,62),
      iR(c-32,64,64,86,iO,10,iS,3)+iR(c-23,74,46,24,iW,4)+iC(c,122,14,iS)+iP_(`M${c} 122l7-7`,'none',iW,3)][i];
    return iR(x,40,130,196,iW,14,iS,3)+d+iT(c,178,n,15)+iTag(c,214,98,['SEN-001','ACT-004','CON-002','HER-003'][i],iS,iW,14)}).join('')
  +iR(24,258,592,76,iP,14)+iT(320,290,'Registro: código · cantidad · estado · ubicación',17)+iT(320,316,'SEN-001 · 4 unidades · disponible · caja A2',14,iG,'middle',400)]
});

/* Ilustraciones Unidad 2 */
Object.assign(ILLUS,{
'u2-semana-1':['Primero se escribe; los estilos convierten el texto en una estructura que se entiende.',()=>
  iT(140,28,'Sin estilos',17)+iPage(40,42,200,296)+iLines(60,72,160,17,15)
  +iT(308,160,'aplicar estilos',14,iO)+iA('M256 184h100')
  +iT(488,28,'Con estilos',17)+iPage(376,42,224,296)
  +iR(396,64,164,26,iO,5)+iT(478,82,'Título 1',14,iW)
  +[104,184,264].map(y=>iR(396,y,108,22,iS,4)+iT(450,y+16,'Título 2',13,iW)).join('')
  +iLines(396,136,180,3,13)+[218,234,250].map((y,i)=>iC(402,y+2,6,iO)+iLines(416,y,150,1)).join('')+iLines(396,298,180,2,13)],

'u2-semana-2':['La contraseña controla quién abre el archivo; los permisos, quién lee, comenta o edita.',()=>
  iPage(60,40,150,200)+iP_('M113 112v-14a22 22 0 0 1 44 0v14','none',iS,8)+iR(103,110,64,50,iO,8)+iC(135,132,6,iW)+iR(132,132,6,16,iW,2)
  +iR(78,188,114,32,iW,6,iS,2)+iT(135,211,'••••••',20)
  +iT(135,284,'Contraseña',19)+iT(135,310,'pide una clave al abrir',14,iG,'middle',400)
  +iP_('M296 40v290','none',iM,3,'stroke-dasharray="8 8"')
  +[['Cuenta 1','Lector',iM],['Cuenta 2','Comentador',iG],['Cuenta 3','Editor',iO]].map(([n,r,c],i)=>{const y=56+i*68;
    return iR(332,y,280,54,iP,12)+iC(362,y+27,15,c,iS,2)+iT(388,y+32,n,15,iS,'start',400)+iTag(544,y+31,114,r,iS,iW,14)}).join('')
  +iT(472,284,'Permisos',19)+iT(472,310,'cada cuenta, un nivel',14,iG,'middle',400)],

'u2-semana-3':['Un documento modelo y una lista de datos se combinan en un documento para cada persona.',()=>
  iPage(24,60,150,210)+iT(99,112,'Hola «Nombre»',15)+iT(99,142,'equipo «Equipo»',14,iO)+iLines(42,164,112,5,16)+iT(99,302,'Documento principal',14)
  +iT(196,180,'+',34,iO)
  +[['Nombre','Equipo'],['Ana','Pixel'],['Luis','Voltio'],['Sara','Nova']].map((r,j)=>r.map((t,i)=>iR(218+i*85,90+j*38,85,38,j?iW:iS,0,iM,1)+iT(260+i*85,115+j*38,t,14,j?iS:iW,'middle',j?400:700)).join('')).join('')
  +iT(303,302,'Origen de datos',14)+iA('M398 166h40')
  +[['Ana','Pixel'],['Luis','Voltio'],['Sara','Nova']].map(([n,e],i)=>{const y=52+i*76;return iR(452,y,160,64,iW,8,iS,3)+iR(452,y,10,64,iO,3)+iT(536,y+28,'Hola '+n,16)+iT(536,y+49,'equipo '+e,13,iG,'middle',400)}).join('')
  +iT(532,302,'Uno por cada fila',14)],

'u2-semana-4':['Una tabla reúne datos y calcula su total; un hipervínculo lleva a donde hace falta.',()=>
  iPage(50,20,340,320)+iT(220,52,'Hoja informativa',17)
  +[['Categoría','Cupos'],['Seguidor de línea','8'],['Sumo','8'],['Laberinto','6'],['Total','22']].map((r,j)=>{const y=70+j*34;
    return iR(74,y,190,34,j===0?iS:j===4?iL:iW,0,iM,1)+iR(264,y,102,34,j===0?iS:j===4?iL:iW,0,iM,1)+iT(169,y+22,r[0],14,j?iS:iW,'middle',j&&j<4?400:700)+iT(315,y+22,r[1],14,j?iS:iW,'middle',j&&j<4?400:700)}).join('')
  +iT(200,274,'Formulario de inscripción',15,iO)+iP_('M108 281h184','none',iO,2)
  +iT(200,312,'Croquis de la pista',15,iO)+iP_('M130 319h140','none',iO,2)
  +iA('M370 223h80')+iTag(522,228,124,'Fórmula',iS)
  +iA('M304 269L448 276')+iR(456,250,156,70,iW,8,iS,3)+iR(456,250,156,20,iS,8)+iLines(470,282,126,3,11)
  +iT(534,342,'Página enlazada',13)],

'u2-semana-5':['La jerarquía guía la mirada: primero el nombre, luego el motivo y al final los detalles.',()=>
  iR(30,40,424,280,iW,8,iS,4)+iR(44,54,396,252,'none',4,iO,3)
  +iT(242,98,'TORNEO ROBÓTICA TEC',16,iG)+iT(242,174,'Nombre Apellido',34)+iT(242,214,'Reconocimiento por participar',16,iS,'middle',400)
  +iT(242,246,'Guatemala, 2027',13,iG,'middle',400)+iP_('M80 282h110M294 282h110','none',iS,2)
  +[[162,'Nombre'],[216,'Motivo'],[270,'Detalles']].map(([y,t],i)=>iP_(`M${[390,372,316][i]} ${[162,210,252][i]}L480 ${y}`,'none',iM,2,'stroke-dasharray="5 6"')+iC(498,y,18,iO)+iT(498,y+6,i+1,17,iW)+iT(526,y+6,t,16,iS,'start')).join('')],

'u2-semana-6':['Al copiar la fórmula hacia abajo, la referencia relativa avanza y la fija se queda.',()=>
  iR(496,30,116,56,iO,10)+iT(554,66,'E1 = 30',20,iW)
  +[['Fila','Total','Porcentaje'],['2','24','=B2/$E$1'],['3','27','=B3/$E$1'],['4','21','=B4/$E$1']].map((r,j)=>{const y=104+j*48;
    return [[70,80],[150,110],[260,200]].map(([x,w],i)=>iR(x,y,w,48,j?(i===2?iL:iW):iS,0,iM,1)+iT(x+w/2,y+31,r[i],i===2&&j?18:16,j?iS:iW,'middle',j?400:700)).join('')}).join('')
  +iP_('M460 176L500 88M460 224L528 88M460 272L560 88','none',iO,2.5,'stroke-dasharray="6 6"')
  +iA('M48 176v100')+iT(320,336,'B2, B3, B4 cambian · $E$1 no cambia',17)],

'u2-semana-7':['El filtro deja pasar las filas que cumplen la condición y oculta las demás sin borrarlas.',()=>
  ['Equipo A · Sumo','Equipo B · Línea','Equipo C · Sumo','Equipo D · Laberinto','Equipo E · Sumo','Equipo F · Línea'].map((t,i)=>{const s=i%2===0;return iR(24,30+i*46,196,38,s?iL:iP,8,s?iO:iM,s?3:2)+iT(122,55+i*46,t,14,iS,'middle',s?700:400)}).join('')
  +iT(122,332,'Todos los registros',14)
  +iT(322,66,'Categoría = Sumo',15,iO)+iP_('M262 88h120l-44 68v74l-32 22v-96z',iL,iS,3)
  +iA('M224 126h38')+iA('M344 222h66')
  +iT(516,142,'Filas visibles',15)+['A','C','E'].map((e,i)=>iR(420,160+i*46,196,38,iL,8,iO,3)+iT(518,185+i*46,'Equipo '+e+' · Sumo',14)).join('')],

'u2-semana-8':['Una tabla dinámica convierte muchas filas en un resumen que se puede graficar.',()=>
  iR(20,50,172,254,iW,8,iS,3)+iR(20,50,172,32,iS,8)+iT(106,72,'Registros',15,iW)+iLines(36,98,140,13,15)+iT(106,334,'Detalle',14)
  +iA('M200 178h42')
  +[['Equipo','Puntos'],['A','52'],['B','47'],['C','61'],['Total','160']].map((r,j)=>{const y=88+j*36;return r.map((t,i)=>iR(254+i*92,y,92,36,j===0?iS:j===4?iL:iW,0,iM,1)+iT(300+i*92,y+24,t,15,j?iS:iW,'middle',j&&j<4?400:700)).join('')}).join('')
  +iT(346,334,'Tabla dinámica',14)+iA('M444 178h28')
  +iP_('M486 90v180h134','none',iS,3)+[[52,0],[47,1],[61,2]].map(([v,i])=>iR(496+i*40,270-v*2.6,30,v*2.6,i===2?iO:iG,3)+iT(511+i*40,292,'ABC'[i],15)+iT(511+i*40,260-v*2.6,v,13)).join('')
  +iT(552,334,'Gráfico',14)],

'u2-semana-9':['Una macro repite con un botón los pasos que antes se hacían a mano.',()=>
  ['Seleccionar la tabla','Ordenar por total','Aplicar formato','Volver al inicio'].map((t,i)=>{const y=30+i*76;return iR(28,y,220,50,iP,10,iS,3)+iC(54,y+25,13,iS)+iT(54,y+30,i+1,13,iW)+iT(158,y+31,t,14)+(i<3?iA(`M138 ${y+52}v18`,iG):'')}).join('')
  +iA('M256 180h20')+iC(330,180,44,iW,iS,4)+iC(330,180,22,iO)+iT(330,252,'Grabar',16)
  +iA('M382 180h36')+iR(430,148,184,64,iO,14,iS,3)+iT(522,187,'Posiciones',19,iW)
  +iP_('M546 196l2 46 12-11 9 20 11-5-9-19 17-2z',iW,iS,3)
  +iT(522,294,'Un clic, todos los pasos',15)],

'u2-semana-10':['Un torneo claro tiene reglas antes, registro durante y resultados que se pueden comprobar.',()=>
  [['Antes','Reglamento','e inscripciones'],['Durante','Rondas','y puntajes'],['Después','Resultados','y diplomas']].map(([t,a,b],i)=>{const x=24+i*208;
    return iR(x,30,176,246,i===1?iL:iP,16,iS,3)+iT(x+88,62,t,18,iO)+iT(x+88,226,a,15)+iT(x+88,248,b,15,iS,'middle',400)}).join('')
  +iPage(80,82,64,104)+iLines(90,112,44,5,13)
  +iR(272,116,80,48,iS,10)+iC(295,136,7,iO)+iC(329,136,7,iO)+iC(290,172,13,iG,iS,3)+iC(334,172,13,iG,iS,3)+iC(368,98,19,iW,iS,3)+iP_('M368 98V86M368 98l9 6','none',iO,3)
  +iP_('M500 92h56v28q0 32-28 32t-28-32z',iO,iS,3)+iP_('M500 100h-16q0 24 20 26M556 100h16q0 24-20 26','none',iS,3)+iR(522,152,12,22,iS,2)+iR(502,174,52,12,iS,3)
  +iA('M202 150h24')+iA('M410 150h24')
  +iR(50,298,540,40,iL,20,iO,2)+iT(320,323,'Transparencia: cada puntaje queda con ronda y juez',15)]
});

/* Ilustraciones Unidad 3 */
const iHome=(x,y,r)=>iC(x,y,r||13,iS)+iP_(`M${x-7} ${y}l7-7 7 7M${x-5} ${y-1}v8h10v-8`,'none',iW,2.4);

Object.assign(ILLUS,{
'u3-semana-1':['Una presentación puede acompañar a quien expone o dejar que cada visitante la recorra.',()=>
  iScreen(28,60,180,122)+iR(50,80,100,14,iO,4)+iLines(50,108,130,4,14)+iMan(252,112,.9)
  +iT(152,270,'Con presentador',18)+iT(152,296,'avanza quien habla',14,iG,'middle',400)
  +iP_('M318 40v280','none',iM,3,'stroke-dasharray="8 8"')
  +iR(392,36,172,180,iS,14)+iR(402,46,152,160,iW,6)+iT(478,72,'Elige un tema',14)
  +[[414,88],[482,88],[414,144],[482,144]].map(([x,y],i)=>iR(x,y,60,46,i?iP:iO,8,iS,2)).join('')
  +iR(471,216,14,24,iS,2)+iR(439,240,78,10,iS,4)+iMan(600,132,.65,iG)+iA('M582 118L546 108')
  +iT(478,280,'Kiosco',18)+iT(478,306,'avanza el visitante',14,iG,'middle',400)],

'u3-semana-2':['El storyboard es el mapa: cada tarjeta es una pantalla y cada flecha es un botón.',()=>{
  const card=(x,y,t)=>iR(x,y,120,66,iW,8,iS,3)+iR(x,y,120,16,iO,6)+iT(x+60,y+46,t,16);
  return iA('M320 90v30')+iA('M292 194L108 244')+iA('M310 194L248 244')+iA('M330 194L392 244')+iA('M348 194L532 244')
  +card(260,20,'Portada')+card(260,126,'Índice')+card(30,250,'Robots')+card(180,250,'Proyectos')+card(340,250,'Torneo')+card(490,250,'Equipo')
  +iA('M56 246Q60 168 252 156',iG)+iT(92,160,'volver',15,iG)
  +iT(506,70,'1 tarjeta =',15)+iT(506,92,'1 pantalla',15,iO)+iT(320,346,'Se prueba en papel antes de construir',15)}],

'u3-semana-3':['El patrón define lo común y todas las diapositivas que usan ese diseño lo heredan.',()=>{
  const base=(x,y,w,h,st)=>iR(x,y,w,h,iW,8,st,st===iO?4:3)+iR(x+10,y+10,24,18,iO,3)+iR(x+42,y+14,w-62,10,iS,3)+iHome(x+w-20,y+h-18,12);
  return iP_('M320 134v32M120 166h400M120 166v28M320 166v28M520 166v28','none',iS,3)
  +base(230,20,180,112,iO)+iTag(488,84,110,'Patrón')
  +[40,240,440].map(x=>base(x,196,160,108,iS)).join('')
  +iLines(56,238,100,4,12)+iR(256,234,96,52,iP,6)+iP_('M262 280l24-28 18 16 20-22 24 34z',iG)
  +iP_('M456 234v52h96','none',iS,2.5)+[[466,26],[492,44],[518,34]].map(([x,h])=>iR(x,285-h,18,h,iO,2)).join('')
  +iT(320,340,'Cambias el patrón y cambian todas',16)}],

'u3-semana-4':['La transición pasa de una diapositiva a otra; la animación mueve objetos dentro de una.',()=>
  iR(70,40,160,98,iW,8,iS,3)+iT(150,100,'1',34)+iA('M240 89h58')+iR(310,40,160,98,iL,8,iS,3)+iT(390,100,'2',34)+iTag(550,94,130,'Transición',iS)
  +iT(270,162,'entre diapositivas',14,iG,'middle',400)
  +iR(70,188,400,140,iW,8,iS,3)
  +iC(140,244,28,iO,iS,3)+iC(270,244,28,iL,iO,3)+iC(400,244,28,'none',iM,3)+iA('M174 244h56')+iA('M304 244h56',iM)
  +[['detecta',140],['decide',270],['actúa',400]].map(([t,x])=>iT(x,306,t,15)).join('')
  +iTag(550,262,130,'Animación')+iT(550,296,'dentro de una',14,iG,'middle',400)],

'u3-semana-5':['Alinear, distribuir y agrupar convierte objetos sueltos en una composición ordenada.',()=>
  iT(138,42,'Sueltos',18)+iR(44,70,70,88,iP,8,iS,3)+iR(146,118,84,62,iP,8,iS,3)+iR(70,214,94,84,iP,8,iS,3)+iC(204,246,24,iO,iS,3)
  +iA('M258 180h60')
  +iT(476,42,'Alineados y agrupados',18)+iR(336,68,280,226,'none',12,iO,3,'stroke-dasharray="9 8"')
  +[350,440,530].map((x,i)=>iR(x,100,74,162,iP,10,iS,3)+iC(x+37,138,22,i===1?iO:iG,iS,3)+iLines(x+12,182,50,5,13)).join('')
  +iP_('M330 100h292','none',iO,2,'stroke-dasharray="3 5"')
  +iT(476,328,'mismo tamaño, mismo espacio',15)],

'u3-semana-6':['El gráfico compara cantidades; el organigrama muestra quién coordina a quién.',()=>
  iT(164,42,'¿Quién tiene más?',17)+iP_('M44 70v220h236','none',iS,3)
  +[[68,120,'A',iG],[140,186,'B',iO],[212,90,'C',iG]].map(([x,h,l,c])=>iR(x,289-h,46,h,c,4)+iT(x+23,312,l,16)).join('')
  +iP_('M318 30v300','none',iM,3,'stroke-dasharray="8 8"')
  +iT(478,42,'¿Quién coordina a quién?',16)
  +iP_('M478 118v34M384 152h188M384 152v28M478 152v28M572 152v28','none',iS,3)
  +iR(418,70,120,48,iO,10,iS,3)+iT(478,100,'Coordina',16,iW)
  +[[384,'Código'],[478,'Diseño'],[572,'Prensa']].map(([x,t])=>iR(x-41,180,82,44,iP,8,iS,3)+iT(x,208,t,14)+iP_(`M${x} 224v28`,'none',iS,3)+iC(x-14,266,13,iL,iS,2)+iC(x+14,266,13,iL,iS,2)).join('')
  +iT(478,316,'equipos de trabajo',14,iG,'middle',400)],

'u3-semana-7':['Cada botón del índice lleva a una sección, y desde cualquier pantalla se puede volver.',()=>
  iScreen(30,56,224,176)+iT(142,90,'Índice',17)+['Robots','Torneo','Equipo'].map((t,i)=>iR(62,102+i*38,160,30,iO,8)+iT(142,122+i*38,t,14,iW)).join('')
  +['Robots','Torneo','Equipo'].map((t,i)=>{const y=24+i*106;return iR(402,y,208,92,iW,8,iS,3)+iT(418,y+26,t,15,iS,'start')+iLines(418,y+42,120,3,13)+iHome(584,y+66)}).join('')
  +iA('M226 117L394 70')+iA('M226 155L394 176')+iA('M226 193L394 282')
  +iA('M396 314Q220 344 150 262',iG)+iT(116,320,'Inicio: volver',15,iG)],

'u3-semana-8':['El gráfico vinculado sigue a la hoja de cálculo; la imagen pegada se queda como estaba.',()=>
  iT(120,82,'Hoja: dato nuevo',15)
  +[['Equipo','Puntos'],['A','90'],['B','45'],['C','60']].map((r,j)=>r.map((t,i)=>iR(30+i*90,96+j*40,90,40,j===0?iS:(j===1&&i===1?iL:iW),0,iM,1)+iT(75+i*90,122+j*40,t,15,j?iS:iW,'middle',j?400:700)).join('')).join('')
  +iR(120,136,90,40,'none',0,iO,4)
  +[[28,'Vinculado',[88,44,58],iO],[198,'Imagen pegada',[34,44,58],iG]].map(([y,t,v,c])=>iR(398,y,214,138,iW,8,iS,3)+iT(505,y+24,t,15)+v.map((h,i)=>iR(432+i*56,y+124-h,36,h,i?iM:c,3)).join('')).join('')
  +iA('M218 140L390 92')+iT(292,92,'actualiza',14,iO)
  +iP_('M218 208L390 262','none',iG,3,'stroke-dasharray="8 8"')+iCheck(304,235,false)+iT(284,276,'no cambia',14,iG)],

'u3-semana-9':['Buen contraste, letra grande y texto alternativo permiten que más personas entiendan.',()=>
  iR(34,40,262,184,iW,10,iS,3)+iT(165,80,'robot rayo',12,iM,'middle',400)+iT(165,102,'sigue una línea con sensores infrarrojos',9,iM,'middle',400)+iR(95,120,140,76,iP,6)+iLines(60,204,200,1,10,iP)
  +iCheck(165,252,false)+iT(165,290,'Cuesta leer',17)
  +iR(344,40,262,184,iS,10)+iT(475,82,'ROBOT RAYO',26,iW)+iT(475,110,'Sigue una línea',18,iW)
  +iR(405,124,140,58,iW,6)+iR(444,140,62,28,iS,7)+iC(458,170,7,iO)+iC(492,170,7,iO)
  +iR(384,190,182,24,iO,12)+iT(475,207,'texto alternativo',13,iW)
  +iCheck(475,252,true)+iT(475,290,'Se entiende',17)
  +iT(320,336,'contraste · tamaño · descripción',16,iO)],

'u3-semana-10':['Un proyecto se comunica con su problema, su solución, su evidencia y lo que falta mejorar.',()=>
  [['Problema','qué se quería'],['Solución','qué se hizo'],['Evidencia','qué se midió'],['Mejora','qué falta']].map(([t,s],i)=>{const x=24+i*154,c=x+65;
    const d=[iC(c,134,38,iL,iO,4)+iT(c,150,'?',44,iO),
      iR(c-40,110,80,46,iS,10)+iC(c-18,130,7,iO)+iC(c+18,130,7,iO)+iC(c-22,164,11,iG,iS,3)+iC(c+22,164,11,iG,iS,3),
      iP_(`M${c-44} 96v74h90`,'none',iS,3)+[[-32,30],[-8,48],[16,66]].map(([d,h])=>iR(c+d,169-h,18,h,iO,2)).join(''),
      iP_(`M${c+32} 120a37 37 0 1 0 6 28`,'none',iO,9)+iP_(`M${c+18} 124l24 4 3-26z`,iO)][i];
    return iR(x,62,130,222,iP,14,iS,3)+d+iT(c,224,t,17)+iT(c,254,s,13,iG,'middle',400)+(i<3?iA(`M${x+134} 150h14`):'')}).join('')
  +iT(320,328,'Con créditos y datos honestos',17)]
});

const PJX=(function(){
/* ---------------- ejemplos «Así se puede ver» ----------------
   Cada fase trae uno o más ejemplos con datos inventados. El tipo (k) decide cómo se dibuja. */
const table = (head,rows)=>`<div class="pj-scroll"><table class="pj-t"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td data-h="${head[i]}">${c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const docBox = (title,body)=>`<div class="pj-doc"><div class="pj-doc-h">${title}</div><div class="pj-doc-b">${body}</div></div>`;
const esc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ARROW = {A:'<path d="M20 33V9M9 19L20 8l11 11"/>',I:'<path d="M31 33V21a6 6 0 0 0-6-6H10M17 7l-9 8 9 8"/>',D:'<path d="M9 33V21a6 6 0 0 1 6-6h15M23 7l9 8-9 8"/>'};
const arrow = c=>`<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ARROW[c]}</svg>`;
const CMD = {A:'Avanzar',I:'Girar a la izquierda',D:'Girar a la derecha'};
const face = n=>`<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#fff3e8" stroke="#2e3340" stroke-width="3"/><circle cx="17" cy="19" r="3" fill="#2e3340"/><circle cx="31" cy="19" r="3" fill="#2e3340"/><path d="${['M15 30q9 9 18 0','M15 32h18','M15 35q9-9 18 0'][n]}" fill="none" stroke="#2e3340" stroke-width="3" stroke-linecap="round"/></svg>`;

const EX = {
  tabla:e=>table(e.h,e.r),
  ficha:e=>docBox(e.head||e.t,`<dl class="pj-dl">${e.d.map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`),
  /* programa por bloques: [tipo, texto, nivel]  tipo: e evento · a acción · c control · s sensor */
  bloques:e=>`<ol class="blk">${e.p.map(b=>`<li class="b-${b[0]}" style="--l:${b[2]||0}">${b[1]}</li>`).join('')}</ol>`,
  codigo:e=>`<pre class="cod" tabindex="0"><code>${esc(e.c)}</code></pre>`,
  /* flujo: texto, o ['?', pregunta, si, no] */
  flujo:e=>`<ol class="flu">${e.s.map(s=>Array.isArray(s)?`<li class="dec"><b>${s[1]}</b><div><p><span>Sí</span>${s[2]}</p><p><span>No</span>${s[3]}</p></div></li>`:`<li>${s}</li>`).join('')}</ol>`,
  barras:e=>`<div class="pj-bars"><b>${e.q}</b>${e.rows.map(r=>`<div class="pj-bar"><span>${r[0]}</span><i><u style="width:${Math.round(r[1]/e.max*100)}%"></u></i><em>${r[2]!==undefined?r[2]:r[1]+' de '+e.max}</em></div>`).join('')}</div>${e.antes?`<div class="pj-two"><div class="pj-before"><span>${e.antes[0]}</span><p>${e.antes[1]}</p></div><div class="pj-after"><span>${e.despues[0]}</span><p>${e.despues[1]}</p></div></div>`:''}`,
  dos:e=>`<div class="pj-two"><div class="pj-before"><span>${e.antes[0]}</span><p>${e.antes[1]}</p></div><div class="pj-after"><span>${e.despues[0]}</span><p>${e.despues[1]}</p></div></div>`,
  laminas:e=>`<ol class="pj-slides">${e.s.map(x=>`<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>`,
  reflexion:e=>docBox('Reflexión escrita · fragmento',e.q.map((q,i)=>`<p class="pj-q">${q}</p><p class="pj-hand">${e.a[i]}</p>`).join('')),
  afiche:e=>`<div class="pj-poster"><small>Liceo TEC presenta</small><b>${e.b}</b><span>${e.sub}</span><ol>${e.s.map((x,i)=>`<li><em>${i+1}</em>${x}</li>`).join('')}</ol><span>${e.pie}</span></div>`,
  /* reto en cuadrícula, para programar rutas */
  ruta:e=>`<div class="pj-maze" data-maze='${JSON.stringify({n:e.n||4,start:e.start,goal:e.goal,walls:e.walls,meta:e.meta||'la bandera'})}'><div class="pj-grid" data-grid style="--n:${e.n||4}"></div><div class="pj-ctl"><p><b>Reto:</b> ${e.reto}</p><div class="cmds">${['I','A','D'].map(c=>`<button type="button" data-cmd="${c}" aria-label="${CMD[c]}" title="${CMD[c]}">${arrow(c)}<span>${CMD[c]}</span></button>`).join('')}</div><ol data-prog aria-label="Tu programa"></ol><div><button type="button" class="pj-btn" data-run>Ejecutar</button><button type="button" class="pj-btn line" data-clear>Borrar</button></div><p class="pj-msg" data-msg aria-live="polite">Arma tu programa tocando las flechas.</p></div></div>`,
  /* sensor simulado: zonas [hasta, estado, acción] en orden creciente */
  sensor:e=>`<div class="sen" data-zones='${JSON.stringify(e.zones)}' data-unit="${e.unit}"><label><span>${e.label}</span><output></output><input type="range" min="${e.min}" max="${e.max}" value="${e.val}" step="${e.step||1}"></label><div class="sen-r" aria-live="polite"><i></i><div><b></b><p></p></div></div></div>`,
  /* circuito: interruptor y la opción de quitar un LED */
  circuito:e=>{
    const led=(x,y,k)=>`<g class="led" data-led="${k}" transform="translate(${x} ${y})"><circle class="halo" r="25"/><circle class="bulb" r="15"/><path d="M-6 4l6-10 6 10" fill="none" stroke="#2e3340" stroke-width="2.5"/></g>`;
    const bat='<g><rect x="14" y="62" width="44" height="66" rx="6" fill="#2e3340"/><rect x="28" y="54" width="16" height="9" fill="#2e3340"/><text x="36" y="90" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">+</text><text x="36" y="118" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">−</text></g>';
    const serie=`<svg viewBox="0 0 320 180" role="img" aria-label="Circuito en serie: dos LED en el mismo camino"><path class="wire" d="M36 54V30h264v120H36v-22" /><g>${led(140,30,'1')}${led(230,30,'2')}</g>${bat}</svg>`;
    const para=`<svg viewBox="0 0 320 180" role="img" aria-label="Circuito en paralelo: cada LED tiene su propio camino"><path class="wire" d="M36 54V30h244v120H36v-22M170 30v120"/>${led(170,90,'1')}${led(280,90,'2')}${bat}</svg>`;
    return `<div class="cir"><div class="cir-g"><figure data-c="serie">${serie}<figcaption>En serie</figcaption></figure><figure data-c="paralelo">${para}<figcaption>En paralelo</figcaption></figure></div><div class="cir-b"><button type="button" class="pj-btn" data-sw aria-pressed="false">Cerrar el interruptor</button><button type="button" class="pj-btn line" data-out aria-pressed="false">Quitar el LED 1</button></div><p class="pj-msg" aria-live="polite">El circuito está abierto: no pasa corriente.</p></div>`;
  },
  caras:e=>`<div class="car3">${e.items.map(t=>`<div class="car3-r"><p>${t}</p><div role="group" aria-label="${t}">${['Lo logré','Casi','Me falta practicar'].map((l,i)=>`<button type="button" aria-pressed="false">${face(i)}<span>${l}</span></button>`).join('')}</div></div>`).join('')}<p class="pj-msg" aria-live="polite">Toca una carita en cada fila.</p></div>`,
  dibujo:e=>`<figure class="dib"><svg viewBox="${e.vb||'0 0 400 200'}" role="img" aria-label="${e.alt}">${e.svg}</svg></figure>`
};

function exampleBlock(list){
  const pane = e=>EX[e.k](e)+(e.note?`<p class="pj-note">${e.note}</p>`:'');
  return `<div class="pj-ex"><div class="pj-ex-h"><h3>Así se puede ver</h3><span>Ejemplo con datos inventados</span></div>
  ${list.length>1?`<div class="pj-tabs" role="group" aria-label="Ejemplos de la fase">${list.map((e,i)=>`<button type="button" class="${i?'':'on'}" aria-pressed="${!i}" data-tab="${i}">${e.t}</button>`).join('')}</div>`:''}
  ${list.map((e,i)=>`<div class="pj-pane" data-pane="${i}"${i?' hidden':''}>${list.length>1?'':`<h4>${e.t}</h4>`}${pane(e)}</div>`).join('')}</div>`;
}

function mountExamples(root){
  $$('.pj-ex',root).forEach(ex=>$$('[data-tab]',ex).forEach(b=>b.addEventListener('click',()=>{
    $$('[data-tab]',ex).forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});
    $$('[data-pane]',ex).forEach(p=>p.hidden=p.dataset.pane!==b.dataset.tab);
  })));
  $$('.pj-maze',root).forEach(mountMaze);
  $$('.sen',root).forEach(s=>{
    const z=JSON.parse(s.dataset.zones), i=$('input',s), o=$('output',s), r=$('.sen-r',s);
    const upd=()=>{
      const v=+i.value, k=z.findIndex(x=>v<=x[0]), n=k<0?z.length-1:k;
      o.textContent=v+' '+s.dataset.unit; $('b',r).textContent=z[n][1]; $('p',r).textContent=z[n][2];
      r.dataset.z=n;
    };
    i.addEventListener('input',upd); upd();
  });
  $$('.cir',root).forEach(c=>{
    const sw=$('[data-sw]',c), out=$('[data-out]',c), msg=$('.pj-msg',c);
    let on=false, gone=false;
    const upd=()=>{
      $$('figure',c).forEach(f=>$$('.led',f).forEach(l=>{
        const first=l.dataset.led==='1';
        l.classList.toggle('gone',gone&&first);
        l.classList.toggle('lit',on&&!(gone&&(first||f.dataset.c==='serie')));
      }));
      c.classList.toggle('on',on);
      sw.textContent=on?'Abrir el interruptor':'Cerrar el interruptor'; sw.setAttribute('aria-pressed',on);
      out.textContent=gone?'Poner el LED 1':'Quitar el LED 1'; out.setAttribute('aria-pressed',gone);
      msg.textContent=!on?'El circuito está abierto: no pasa corriente.':gone?'Sin el LED 1: en serie se apaga todo; en paralelo el LED 2 sigue encendido.':'Pasa corriente: los dos circuitos encienden. Ahora quita un LED.';
    };
    sw.addEventListener('click',()=>{on=!on;upd()}); out.addEventListener('click',()=>{gone=!gone;upd()}); upd();
  });
  $$('.car3',root).forEach(c=>{
    const rows=$$('.car3-r',c);
    rows.forEach(r=>$$('button',r).forEach(b=>b.addEventListener('click',()=>{
      $$('button',r).forEach(x=>x.setAttribute('aria-pressed',x===b));
      const n=rows.filter(x=>x.querySelector('[aria-pressed="true"]')).length;
      $('.pj-msg',c).textContent=n<rows.length?`Llevas ${n} de ${rows.length}.`:'Muy bien: así se hace tu autoevaluación. Cuéntale a alguien cuál quieres practicar.';
    })));
  });
}

function mountMaze(box){
  const c=JSON.parse(box.dataset.maze), N=c.n;
  const grid=$('[data-grid]',box), list=$('[data-prog]',box), msg=$('[data-msg]',box);
  let prog=[], bot, timer=0;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    const i=document.createElement('i'), k=x+','+y;
    i.dataset.k=k; if(c.walls.includes(k)) i.className='wall'; if(k===c.goal) i.className='goal';
    grid.appendChild(i);
  }
  const u=document.createElement('u'); u.innerHTML='<svg viewBox="0 0 40 40" role="img" aria-label="Robot"><rect x="4" y="4" width="32" height="32" rx="9" fill="#e07a2c"/><path d="M20 9l10 14H10z" fill="#fff"/></svg>';
  const draw=()=>{ grid.querySelector(`[data-k="${bot.x},${bot.y}"]`).appendChild(u); u.style.transform=`rotate(${bot.turn*90}deg)`; };
  const reset=()=>{ clearInterval(timer); timer=0; bot={x:c.start[0],y:c.start[1],turn:c.start[2]||0}; draw(); };
  const show=at=>{ list.innerHTML=prog.map((p,i)=>`<li class="${i===at?'on':''}" aria-label="${CMD[p]}">${arrow(p)}</li>`).join(''); };
  $$('[data-cmd]',box).forEach(b=>b.addEventListener('click',()=>{ if(prog.length>=16){msg.textContent='El programa admite 16 instrucciones.';return} reset(); prog.push(b.dataset.cmd); show(); msg.textContent=prog.length+(prog.length===1?' instrucción.':' instrucciones.')+' Toca «Ejecutar».'; }));
  $('[data-clear]',box).addEventListener('click',()=>{ prog=[]; reset(); show(); msg.textContent='Arma tu programa tocando las flechas.'; });
  $('[data-run]',box).addEventListener('click',()=>{
    reset(); if(!prog.length){ msg.textContent='Primero agrega instrucciones.'; return; }
    let i=0; msg.textContent='Ejecutando…';
    const end=t=>{ clearInterval(timer); timer=0; msg.textContent=t; };
    timer=setInterval(()=>{
      if(i>=prog.length) return end('Terminó el programa y no llegó a '+c.meta+'. Cambia las instrucciones.');
      const p=prog[i]; show(i); i++;
      if(p==='I') bot.turn--; else if(p==='D') bot.turn++;
      else{
        const d=((bot.turn%4)+4)%4, x=bot.x+[0,1,0,-1][d], y=bot.y+[-1,0,1,0][d];
        if(x<0||y<0||x>=N||y>=N||c.walls.includes(x+','+y)) return end('Chocó en la instrucción '+i+'. Revisa ese paso.');
        bot.x=x; bot.y=y;
      }
      draw();
      if(bot.x+','+bot.y===c.goal) end('Llegó a '+c.meta+' con '+i+' instrucciones.');
    },450);
  });
  reset();
}

return {exampleBlock,mountExamples};
})();
/* ============================================================
   Un diseño distinto para cada diagrama (dentro de app.js).
   La clave es el «figTitle» de la sección; los textos salen de
   los datos (fig.items, cols, cells o rows); los ejemplos
   ilustrativos se escriben aquí. Si un título no está aquí, se usa el
   dibujo genérico de art.js.
   ============================================================ */
const dgIco = n=>`<svg viewBox="0 0 100 100" aria-hidden="true">${ART.ICON[n]||''}</svg>`;
const dgN = i=>`<i class="dg-n">${i+1}</i>`;

/* dibujos pequeños para el instructivo de modelado 3D */
const dgCube = (x,y,s,hole)=>`<path d="M${x} ${y}l${s} ${s*.35}v${s}l${-s} ${-s*.35}z" fill="#e07a2c"/><path d="M${x+s} ${y+s*.35}l${s*.7} ${-s*.4}v${s}l${-s*.7} ${s*.4}z" fill="#b8651f"/><path d="M${x} ${y}l${s*.7} ${-s*.4}l${s} ${s*.35}l${-s*.7} ${s*.4}z" fill="#f2a65a"/>${hole?`<ellipse cx="${x+s*.85}" cy="${y-.02*s}" rx="${s*.3}" ry="${s*.13}" fill="#2e3340"/>`:''}`;
const DG_3D = [
  '<g fill="none" stroke="#2e3340" stroke-width="2.5" stroke-dasharray="6 4"><rect x="14" y="30" width="40" height="40"/><rect x="68" y="30" width="40" height="40"/><circle cx="88" cy="50" r="11"/></g><path d="M20 80h28M74 80h28" stroke="#e07a2c" stroke-width="3"/>',
  dgCube(8,36,26)+'<path d="M62 34v36a12 5 0 0 0 24 0V34" fill="#566074"/><ellipse cx="74" cy="34" rx="12" ry="5" fill="#aab0be"/><circle cx="104" cy="62" r="13" fill="#2e3340"/><circle cx="99" cy="57" r="4" fill="#aab0be"/>',
  dgCube(28,32,36,true)+'<path d="M58 2v18M52 14l6 8 6-8" fill="none" stroke="#2e3340" stroke-width="3"/>',
  dgCube(34,30,30)+'<g stroke="#2e3340" stroke-width="2" fill="none"><path d="M22 30v30M18 30h8M18 60h8M34 78l30 11M33 74l-2 8M66 84l-2 8"/></g><text x="12" y="49" font-size="11" fill="#2e3340" text-anchor="middle" font-weight="700">20</text>',
  '<path d="M30 12h40l20 20v50H30z" fill="#fff" stroke="#2e3340" stroke-width="3"/><path d="M70 12v20h20" fill="none" stroke="#2e3340" stroke-width="3"/><rect x="38" y="50" width="44" height="20" rx="4" fill="#e07a2c"/><text x="60" y="64" font-size="12" fill="#fff" text-anchor="middle" font-weight="700">.STL</text>'
];

const DIAG = {
/* U1 S1: mapa de metro */
'Recorrido de una noticia del liceo': it=>{
  const ic=['camera','laptop','globe','megaphone','chat'];
  return `<ol class="dg-metro">${it.map((x,i)=>`<li class="${i>2?'l2':'l1'}"><span class="st">${dgIco(ic[i])}</span><b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol><p class="dg-key"><i class="l1"></i>Línea del sitio <i class="l2"></i>Línea de redes</p>`;
},
/* U1 S6: escalera */
'Cinco pasos para usar un recurso con respeto': it=>
  `<ol class="dg-stairs">${it.map((x,i)=>`<li style="--i:${i}">${dgN(i)}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`,
/* U1 S10: pase de abordar */
'Cinco controles antes de publicar': it=>
  `<div class="dg-pass"><div class="head"><span>Pase de publicación</span><span>Cinco controles</span></div><ol>${it.map((x,i)=>`<li><em>Control ${i+1}</em><b>${x[0]}</b><small>${x[1]}</small><span class="back">${i?'Si falla, vuelve a: '+it[i-1][0]:'Aquí empieza'}</span></li>`).join('')}</ol></div>`,
/* U2 S2: tira de película */
'De la idea a la grabación': it=>{
  const ic=['lightbulb','document','image','calendar','camera'], holes=`<div class="holes">${'<i></i>'.repeat(26)}</div>`;
  return `<div class="dg-film">${holes}<ol>${it.map((x,i)=>`<li><em>Toma ${i+1}</em>${dgIco(ic[i])}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>${holes}</div>`;
},
/* U2 S6: caminos que se separan y vuelven a unirse */
'Mapa de rutas de un video interactivo': it=>{
  const box=(x,c)=>`<div class="n ${c}"><b>${x[0]}</b><small>${x[1]}</small></div>`;
  return `<div class="dg-road"><p class="dg-hint">Toca una ruta para recorrerla.</p>${box(it[0],'on')}<span class="v on"></span>${box(it[1],'q on')}<div class="fork"><span class="h a"></span><span class="h b"></span></div><div class="two"><button type="button" class="n r" data-r="a"><b>${it[2][0]}</b><small>${it[2][1]}</small></button><button type="button" class="n r" data-r="b"><b>${it[3][0]}</b><small>${it[3][1]}</small></button></div><div class="fork up"><span class="h a"></span><span class="h b"></span></div>${box(it[4],'end')}</div>`;
},
/* U2 S7: instructivo de armado */
'Cómo se construye un modelo con formas básicas': it=>
  `<ol class="dg-manual">${it.map((x,i)=>`<li>${dgN(i)}<svg viewBox="0 0 120 92" aria-hidden="true">${DG_3D[i]}</svg><b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`,
/* U2 S9: árbol de decisión con rombos */
'Ruta para decidir antes de publicar': it=>{
  const side=[['No','Pasa directo a la licencia'],['No','Pasa a la licencia'],['Sí','También autoriza el adulto responsable']];
  return `<div class="dg-tree">${it.map((x,i)=>i<3
    ?`<div class="row"><div class="ask"><span class="rombo">?</span><div><b>${x[0]}</b><small>${i===0?'Fotos, video o voz':i===1?x[1]:'Revisa las edades'}</small></div></div><div class="side"><em>${side[i][0]}</em><span>${side[i][1]}</span></div></div><span class="down">${i===2?'Sigue':'Sí'}</span>`
    :`<div class="row one"><div class="do ${i===4?'last':''}"><b>${x[0]}</b><small>${x[1]}</small></div></div>${i<4?'<span class="down">Después</span>':''}`).join('')}</div>`;
},
/* U2 S10: un mensaje viral en el celular */
'Cinco pasos antes de compartir': it=>{
  const found=['El mensaje apura: «urgente», «reenvíalo». La prisa es una señal de alerta.','Te lo reenvió un contacto. No aparece quién lo publicó primero.','Ningún medio confiable ni cuenta oficial lo menciona.','Los labios no coinciden con la voz y las sombras cambian entre cuadros.','Con lo que encontraste, ¿qué haces?'];
  return `<div class="dg-phone" data-found='${JSON.stringify(found)}' data-steps='${JSON.stringify(it)}'><div class="cel"><div class="top">Grupo del salón</div><div class="msg"><b>¡URGENTE!</b> Miren este video antes de que lo borren. Reenvíenlo.<div class="vid"><span></span></div></div><small>Ejemplo inventado</small></div><div class="inv"><div class="dots">${it.map((x,i)=>`<button type="button" data-i="${i}" aria-label="Paso ${i+1}">${i+1}</button>`).join('')}</div><h5></h5><p class="q"></p><p class="f"></p><div class="dec" hidden>${['Compartir','Corregir','Descartar'].map((t,i)=>`<button type="button" data-d="${i}">${t}</button>`).join('')}</div><p class="dg-out" aria-live="polite"></p><button type="button" class="next">Siguiente paso</button></div></div>`;
},
/* U3 S4: diagrama de secuencia */
'Qué ocurre cuando abres una página': it=>{
  const m=[['1','2',0],['2','3',0],['3','2',1],['2','2',0],['2','1',1]];
  return `<div class="dg-seq"><div class="actors"><span>Tú</span><span>Navegador</span><span>Servidor</span></div><div class="lanes">${it.map((x,i)=>{
    const [a,b,back]=m[i], self=a===b;
    return `<div class="msg ${self?'self':''} ${back?'back':''} c${Math.min(a,b)}${Math.max(a,b)}">${dgN(i)}<span class="t">${x[1]}</span>${self?'':'<span class="dg-ar"></span>'}</div>`}).join('')}</div></div>`;
},
/* U3 S6: pantallas del trámite */
'Recorrido ideal del ciudadano': it=>{
  const scr=['<span class="sbar"></span><span class="ln"></span><span class="ln s"></span><span class="ln"></span>',
    '<span class="li"></span><span class="li"></span><span class="li"></span>',
    '<span class="field"></span><span class="field"></span><span class="btnx"></span>',
    '<span class="ok">✓</span><span class="ln s mid"></span>',
    '<span class="track"><i class="d"></i><i class="d"></i><i></i></span><span class="ln"></span>'];
  return `<ol class="dg-phones">${it.map((x,i)=>`<li><div class="mini">${scr[i]}</div>${dgN(i)}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`;
},
/* U3 S7: estante de libros */
'Etapas de una edición de calidad': it=>
  `<div class="dg-shelf" data-items='${JSON.stringify(it)}'><p class="dg-hint">Los libros van en orden. Toca cada uno.</p><div class="books">${it.map((x,i)=>`<button type="button" class="book b${i}" data-i="${i}"><i>${i+1}</i><span>${x[0]}</span></button>`).join('')}</div><div class="plank"></div><p class="dg-out" aria-live="polite"><b>1. ${it[0][0]}:</b> ${it[0][1]}.</p></div>`,
/* U1 S9: sellos en la hoja de entrega */
'Cuatro pasos antes de entregar un trabajo apoyado en IA': it=>
  `<div class="dg-stamps"><p class="dg-hint">Hoja de entrega: toca cada casilla para sellarla.</p><div class="grid">${it.map((x,i)=>`<button type="button" class="stamp" aria-pressed="false"><span>Paso ${i+1}</span><b>${x}</b></button>`).join('')}</div><p class="dg-out" aria-live="polite">0 de ${it.length} sellos.</p></div>`,
/* U3 S3: boletín de la fuente */
'Cinco criterios para decidir en qué fuentes confiar': it=>
  `<div class="dg-card"><p class="dg-hint">Califica una fuente tuya: 1 débil, 2 aceptable, 3 fuerte.</p>${it.map(x=>`<div class="crit"><b>${x}</b><span>${[1,2,3].map(v=>`<button type="button" data-v="${v}" aria-label="${x}: ${v}">${v}</button>`).join('')}</span></div>`).join('')}<p class="dg-out" aria-live="polite">Califica los cinco criterios.</p></div>`,
/* U3 S9: la burbuja se va cerrando */
'Cómo se refuerza lo que ves': it=>
  `<div class="dg-bubble"><div class="rings">${it.map((x,i)=>`<div class="ring r${i}"><span>${i+1}</span></div>`).join('')}</div><ol>${it.map(x=>`<li>${x}</li>`).join('')}</ol></div>`,
/* U3 S10: panal de diseño */
'Cinco pasos para producir con propósito': it=>
  `<ol class="dg-hex">${it.map((x,i)=>`<li><div>${dgN(i)}<b>${x}</b></div></li>`).join('')}</ol><p class="dg-key">Al terminar, se vuelve a escuchar a la comunidad.</p>`
};

/* ---------- comparaciones (antes: columnas iguales) ---------- */
const dgE = t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const dgUl = a=>`<ul>${a.map(t=>`<li>${dgE(t)}</li>`).join('')}</ul>`;
/* un solo panel visible a la vez */
const dgPanels = (cols,first)=>cols.map((c,i)=>`<div class="dg-panel" data-p="${i}"${i===first?'':' hidden'}><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('');

/* escena de realidad virtual, aumentada y mixta */
const dgHeart = (x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 26C-30 6-30-22-11-22c6 0 10 4 11 8 1-4 5-8 11-8 19 0 19 28-11 48z" fill="#e07a2c" stroke="#b8651f" stroke-width="2"/>`;
const DG_ROOM = '<rect width="320" height="200" fill="#eef0f4"/><rect y="150" width="320" height="50" fill="#d9dce3"/><rect x="24" y="24" width="70" height="56" fill="#fff" stroke="#aab0be" stroke-width="3"/><path d="M59 24v56M24 52h70" stroke="#aab0be" stroke-width="2"/><rect x="70" y="132" width="180" height="10" rx="3" fill="#566074"/><path d="M84 142v40M236 142v40" stroke="#566074" stroke-width="7"/>';
const DG_XR = [
  /* virtual */
  '<rect width="320" height="200" fill="#2e3340"/><circle cx="262" cy="42" r="18" fill="#f2a65a"/><path d="M0 160h320v40H0z" fill="#566074"/><path d="M92 160l14-26h12l10-24h10l8-22h28l8 22h10l10 24h12l14 26z" fill="#aab0be"/><path d="M146 88V66h28v22M152 66V54h16v12" fill="#d9dce3"/><path d="M150 160l6-72h8l6 72z" fill="#d9dce3"/><path d="M0 0h320v200H0z M40 22q-24 0-24 28v100q0 28 24 28h68q20 0 30-18q8-14 22-14t22 14q10 18 30 18h68q24 0 24-28V50q0-28-24-28z" fill="#111319" fill-rule="evenodd"/>',
  /* aumentada */
  DG_ROOM+dgHeart(160,96,1.1)+'<g fill="none" stroke="#2e3340" stroke-width="5"><path d="M96 52V36h24M224 52V36h-24M96 150v16h24M224 150v16h-24"/></g><text x="160" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2e3340">Se ve encima, a través de la cámara</text>',
  /* mixta */
  DG_ROOM+dgHeart(150,108,1.1)+'<rect x="112" y="112" width="52" height="20" rx="2" fill="#2e3340"/><path d="M118 118h40M118 125h30" stroke="#aab0be" stroke-width="2"/><path d="M232 74q-14-8-30 4l-26 14q-4 8 8 8l16-6q-4 14 14 14q22-2 34-14z" fill="#fff" stroke="#2e3340" stroke-width="2.5"/><text x="160" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2e3340">El libro real lo tapa y tu mano lo mueve</text>'
];

Object.assign(DIAG,{
/* U1 S2: ¿en qué grupo cae cada programa? */
'Libre, propietario y en la nube': cols=>{
  const apps=[['GIMP','0'],['Audacity','0'],['LibreOffice','0'],['Photoshop de escritorio','1'],['Word de escritorio','1'],['Canva','12'],['Google Docs','12'],['Genially','12']];
  const ic=[
    '<rect x="12" y="30" width="36" height="26" rx="5" fill="#e07a2c"/><path d="M20 30V18a10 10 0 0 1 20 0" fill="none" stroke="#2e3340" stroke-width="5" transform="translate(14 -2)"/>',
    '<rect x="12" y="30" width="36" height="26" rx="5" fill="#2e3340"/><path d="M20 30V18a10 10 0 0 1 20 0v12" fill="none" stroke="#2e3340" stroke-width="5"/>',
    '<path d="M16 48a12 12 0 0 1 1-24a15 15 0 0 1 28-1a12.5 12.5 0 0 1-1 25z" fill="#aab0be" stroke="#2e3340" stroke-width="3"/>'];
  return `<div class="dg-soft"><p class="dg-hint">Toca un programa y mira en qué grupos cae.</p><div class="apps">${apps.map(a=>`<button type="button" data-g="${a[1]}">${a[0]}</button>`).join('')}</div><p class="dg-out" aria-live="polite">Algunos caen en dos grupos.</p><div class="groups">${cols.map((c,i)=>`<div class="g" data-n="${dgE(c[0])}"><svg viewBox="0 0 64 60" aria-hidden="true">${ic[i]}</svg><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('')}</div></div>`;
},
/* U1 S4: hoja impresa y pantalla */
'Dos formas de contar lo mismo': cols=>{
  const para=n=>`<p>${'<span><i></i></span>'.repeat(n)}</p>`;
  return `<div class="dg-read"><div class="two"><div><div class="sheet"><span class="h"></span>${para(6)}${para(5)}</div><b>${dgE(cols[0][0])}</b>${dgUl(cols[0][1])}</div><div><div class="screen"><span class="h"></span><span class="sub"></span>${para(2)}<span class="sub"></span><p class="bul"><span><i></i></span><span><i></i></span><span><i></i></span></p><span class="link"></span></div><b>${dgE(cols[1][0])}</b>${dgUl(cols[1][1])}</div></div><button type="button" class="eye" aria-pressed="false">Ver por dónde pasa la vista</button></div>`;
},
/* U1 S5: la misma noticia en cuatro géneros */
'Un torneo de robótica, cuatro maneras de contarlo': cols=>{
  const ex=[
    ['Equipo del colegio gana torneo de robótica','El club de robótica ganó el sábado el torneo intercolegial, realizado en el gimnasio.'],
    ['Tres horas para un abrazo','A las ocho nadie hablaba en el gimnasio. Tres horas después, el equipo saltaba abrazado alrededor de su robot.'],
    ['«El sensor falló diez minutos antes»','— ¿Qué fue lo más difícil? — Que el sensor dejara de responder justo antes de competir.'],
    ['La robótica merece más espacio','Creemos que el colegio debe apoyar el club: enseña a resolver problemas en equipo.']];
  return `<div class="dg-paper dg-tabs"><div class="mast">El Semanario Escolar</div><div class="dg-bar" role="group" aria-label="Género">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${dgE(c[0])}</button>`).join('')}</div>${cols.map((c,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><h5>${ex[i][0]}</h5><div class="cols"><p>${ex[i][1]}</p><div><b>Cómo reconocerlo</b>${dgUl(c[1])}</div></div></div>`).join('')}<small class="fake">Textos de ejemplo inventados.</small></div>`;
},
/* U2 S5: un cuadro que cambia de proporción */
'El mismo mensaje, tres formatos': cols=>
  `<div class="dg-ratio dg-tabs" data-shape="0"><div class="dg-bar" role="group" aria-label="Formato">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${dgE(c[0])}</button>`).join('')}</div><div class="stage"><div class="frame"><svg viewBox="0 0 100 100" aria-hidden="true">${ART.ICON.robot||ART.ICON.camera||''}</svg><div><strong>Feria de robótica</strong><span>Sábado, 9:00</span></div></div></div>${dgPanels(cols,0)}</div>`,
/* U3 S2: dos búsquedas, con la buena explicada por partes */
'Una pregunta bien escrita ahorra tiempo': cols=>{
  const q=cols[1][1][0], m=/^(".*?")\s+(.*?)\s+(filetype:\S+)$/.exec(q);
  const parts=m?[[m[1],'frase exacta'],[m[2],'quién y dónde'],[m[3],'tipo de archivo']]:[[q,'']];
  const lupa='<svg class="lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="3"/></svg>';
  return `<div class="dg-query"><div class="one weak"><em>${dgE(cols[0][0])}</em><div class="bar">${lupa}<span>${dgE(cols[0][1][0])}</span></div>${dgUl(cols[0][1].slice(1))}</div><div class="one good"><em>${dgE(cols[1][0])}</em><div class="bar">${lupa}<span class="parts">${parts.map((p,i)=>`<span class="p p${i}"><code>${dgE(p[0])}</code><small>${p[1]}</small></span>`).join('')}</span></div>${dgUl(cols[1][1].slice(1))}</div></div>`;
},
/* U3 S4: la misma página, capa por capa */
'Estructura, aspecto y comportamiento': cols=>
  `<div class="dg-layers"><p class="dg-hint">Activa las capas y prueba el botón «Inscribirme».</p><div class="switches"><button type="button" class="on" disabled>HTML</button><button type="button" data-l="css" aria-pressed="false">+ CSS</button><button type="button" data-l="js" aria-pressed="false">+ JavaScript</button></div><div class="win"><div class="lbar"><i></i><i></i><i></i></div><div class="page"><h1>Club de robótica</h1><p>Nos reunimos los viernes.</p><button type="button" class="go">Inscribirme</button><p class="ans"></p></div></div><p class="dg-out" aria-live="polite">Solo HTML: hay contenido, sin diseño ni respuesta.</p><div class="legend">${cols.map((c,i)=>`<div class="${i?'':'on'}"><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('')}</div></div>`,
/* U3 S5: de lo más rápido a lo de mayor control */
'Ventajas y límites de cada camino': cols=>{
  const ic=[
    '<rect x="6" y="8" width="52" height="44" rx="5" fill="#fff" stroke="#2e3340" stroke-width="3"/><rect x="13" y="15" width="38" height="9" fill="#e07a2c"/><path d="M13 33h38M13 42h26" stroke="#aab0be" stroke-width="4"/>',
    '<rect x="6" y="30" width="24" height="22" rx="3" fill="#2e3340"/><rect x="34" y="30" width="24" height="22" rx="3" fill="#aab0be"/><rect x="20" y="6" width="24" height="22" rx="3" fill="#e07a2c"/>',
    '<rect x="4" y="8" width="56" height="44" rx="5" fill="#2e3340"/><path d="M22 20L12 30l10 10M42 20l10 10-10 10" fill="none" stroke="#fff" stroke-width="4"/><path d="M36 18l-8 24" stroke="#e07a2c" stroke-width="4"/>'];
  return `<div class="dg-spec"><div class="axis"><span>Más rápido de empezar</span><span>Más control</span></div><ol>${cols.map((c,i)=>`<li><svg viewBox="0 0 64 60" aria-hidden="true">${ic[i]}</svg><b>${dgE(c[0])}</b>${dgUl(c[1])}</li>`).join('')}</ol></div>`;
},
/* U3 S8: del mundo real al digital */
'Tres formas de mezclar lo real y lo digital': cols=>
  `<div class="dg-xr dg-tabs"><p class="dg-hint">Muévete del mundo real al digital.</p><div class="line"><span>Real</span><div class="dg-bar" role="group" aria-label="Tipo de realidad">${[1,2,0].map((i,k)=>`<button type="button" data-t="${i}" class="${k?'':'on'}">${dgE(cols[i][0].replace('Realidad ',''))}</button>`).join('')}</div><span>Digital</span></div><div class="view">${DG_XR.map((g,i)=>`<svg class="dg-panel" data-p="${i}"${i===1?'':' hidden'} viewBox="0 0 320 200" role="img" aria-label="${dgE(cols[i][0])}">${g}</svg>`).join('')}</div>${dgPanels(cols,1)}</div>`
});

/* ---------- cuadrantes, maquetas, capas y embudo ---------- */
Object.assign(DIAG,{
/* U1 S3: arma la publicación con dos interruptores. Celdas: [arriba izq, arriba der, abajo izq, abajo der] */
'Información y presentación van juntas': (cells,f)=>
  `<div class="dg-eval" data-info="0" data-look="0"><p class="dg-hint">Cambia las dos cosas en esta publicación inventada y mira qué resulta.</p><div class="switches"><button type="button" data-k="info" aria-pressed="false">${f.x}: <span>${f.xl[0]}</span></button><button type="button" data-k="look" aria-pressed="false">${f.y}: <span>${f.xl[0]}</span></button></div><div class="ev-post"><strong>Robots que aprenden a clasificar</strong><div class="body"><span class="pic"></span><p>El club probó un sensor de color para separar piezas.</p><p>El robot acertó la mayoría de intentos.</p></div><div class="ev-src"><span class="no">Sin autor, sin fecha, sin fuente</span><span class="yes">Autor, fecha y fuente a la vista</span></div></div><div class="verdict" aria-live="polite">${[2,0,3,1].map((c,i)=>`<div class="v v${i}"><b>${cells[c][0]}</b><span>${cells[c][1]}</span></div>`).join('')}</div></div>`,
/* U2 S1: cuatro carteles reales, elige el que usarías */
'Dos decisiones que mejoran casi cualquier diseño': cells=>
  `<div class="dg-posters"><p class="dg-hint">Mismo texto, cuatro diseños. Toca el que pondrías en la puerta del aula.</p><div class="grid">${['soft','good','chaos','flat'].map((c,i)=>`<button type="button" data-i="${i}" aria-label="Cartel ${i+1}"><span class="poster ${c}"><span class="t">Feria de robótica</span><span class="d">Sábado 9:00</span><span class="p">Gimnasio. Entrada libre.</span></span><span class="tag"><b>${cells[i][0]}</b><small>${cells[i][1]}</small></span></button>`).join('')}</div><p class="dg-out" aria-live="polite">Todavía no has elegido.</p></div>`,
/* U1 S7: resultado de búsqueda con puntos numerados */
'Un resultado de búsqueda y sus metadatos': (rows,f)=>{
  const pin=i=>`<button type="button" class="pin${i?'':' on'}" data-i="${i}" aria-label="${dgE(rows[i][0])}">${i+1}</button>`;
  return `<div class="dg-serp"><p class="dg-hint">Toca cada número.</p><div class="win"><div class="url">${pin(2)}<span>${dgE(f.bar)}</span></div><div class="sr-res"><div class="txt"><div class="line">${pin(0)}<span class="title">Torneo de robótica: así competimos</span></div><div class="line">${pin(1)}<span class="desc">Conoce cómo el club diseñó, probó y mejoró su robot antes del torneo.</span></div></div><div class="img">${pin(3)}<span>Estudiantes ajustan las ruedas de un robot</span></div></div></div><div class="info" aria-live="polite">${rows.map((r,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><b>${i+1}. ${dgE(r[0])}</b><small>${dgE(r[1])}</small></div>`).join('')}</div><small class="fake">Ejemplo inventado.</small></div>`;
},
/* U2 S8: plano de una página */
'Las cuatro zonas de la mayoría de páginas': (rows,f)=>{
  const z=(i,tag,deco)=>`<div class="z pz-${tag}"><code>&lt;${tag}&gt;</code><b>${dgE(rows[i][0].replace(/\s*\(.*\)/,''))}</b>${deco}<small>${dgE(rows[i][1])}</small></div>`;
  return `<div class="dg-plan"><div class="url">${dgE(f.bar)}</div>${z(0,'header','')}${z(1,'nav','<span class="menu"><i></i><i></i><i></i><i></i></span>')}${z(2,'main','<span class="deco"><i class="h"></i><i></i><i></i><i class="img"></i></span>')}${z(3,'footer','')}</div>`;
},
/* U1 S8: el dominio por partes, de derecha a izquierda */
'Un dominio se lee de derecha a izquierda': it=>{
  const parts=['aula','liceotec','edu','gt'];
  return `<div class="dg-domain"><div class="addr">${parts.map((p,k)=>{const i=3-k;return `${k?'<i>.</i>':''}<span class="s s${i}"><code>${p}</code><em>${i+1}</em></span>`}).join('')}</div><div class="dir"><span>Se lee en este sentido</span></div><ol>${it.map((x,i)=>`<li class="s${i}">${dgN(i)}<div><b>${x[0]} <code>${parts[3-i]}</code></b><small>${x[1]}</small></div></li>`).join('')}</ol></div>`;
},
/* U2 S3: editor de video en miniatura */
'Capas de una línea de tiempo de edición': it=>{
  const wave=Array.from({length:40},(_,i)=>`<i style="height:${25+((i*37)%70)}%"></i>`).join('');
  const track=(k,i,inner)=>`<div class="track tk-${k}"><button type="button" data-k="${k}" aria-pressed="true" aria-label="${it[i][0]}: mostrar u ocultar">${['Video','Audio','Texto'][i]}</button><div class="clips">${inner}<span class="head"></span></div></div>`;
  return `<div class="dg-edit"><p class="dg-hint">Mueve el cursor de tiempo. Apaga una pista y fíjate que las otras no cambian.</p><div class="screen" data-clip="0"><span class="scene">Presentación del robot</span><span class="sub">Club de robótica</span><span class="vu"><i></i><i></i><i></i><i></i></span></div>${track('video',0,'<span class="c">Presentación</span><span class="c">Armado</span><span class="c">Prueba</span>')}${track('audio',1,`<span class="wave">${wave}</span>`)}${track('text',2,'<span class="c">Título</span><span class="c">Subtítulos</span>')}<input type="range" min="0" max="99" value="10" aria-label="Cursor de tiempo"><button type="button" class="export">${it[3][0]}</button><p class="dg-out" aria-live="polite"></p><ul>${it.map(x=>`<li><b>${x[0]}:</b> ${x[1]}</li>`).join('')}</ul></div>`;
},
/* U3 S1: muchos resultados que se van filtrando (el ejemplo es el de la tabla) */
'Cómo se reduce el tema hasta una investigación manejable': it=>{
  const ex=['Energía','¿Cómo se puede reducir el consumo de electricidad en el aula de computación del liceo?','Datos de consumo, artículos divulgativos y entrevista a mantenimiento.','De cada fuente: título, autoría, fecha y enlace.'];
  return `<div class="dg-sift" data-s="0"><p class="dg-hint">Desliza para estrechar la búsqueda.</p><div class="dots" aria-hidden="true">${Array.from({length:60},(_,i)=>`<i class="${i%20===7?'k3':i%4===1?'k1':''}"></i>`).join('')}</div><input type="range" min="0" max="3" value="0" step="1" aria-label="Etapa de la investigación"><div class="marks">${it.map((x,i)=>`<button type="button" data-i="${i}" class="${i?'':'on'}">${x[0]}</button>`).join('')}</div>${it.map((x,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><b>${x[0]}: ${x[1].toLowerCase()}</b><small>${ex[i]}</small></div>`).join('')}<small class="fake">Los puntos son una representación, no un conteo real.</small></div>`;
}
});

/* U3 S4: el mismo envío, con y sin cifrado (usa las pestañas de .dg-tabs) */
Object.assign(DIAG,{
'Lo que puede ver alguien en tu misma red': cols=>{
  const candado='<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M10 20v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#2e3340" stroke-width="5"/><rect x="4" y="20" width="32" height="22" rx="5" fill="#e07a2c"/><circle cx="20" cy="31" r="4" fill="#fff"/></svg>';
  return `<div class="dg-https dg-tabs" data-shape="0"><div class="dg-bar" role="group" aria-label="Protocolo">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${c[0]}</button>`).join('')}</div><div class="path"><span class="end">Tu navegador</span><div class="wire"><div class="pack"><code class="plain">usuario: ana<br>clave: robot123</code><span class="safe">${candado}Cifrado</span></div></div><span class="end">Servidor</span></div><div class="spy"><b>Alguien en tu misma red ve:</b><code class="plain">usuario: ana · clave: robot123</code><code class="safe">9f#Qm2 x7!kT4 Lp0@zR 8d$Wc1</code></div>${dgPanels(cols,0)}<small class="fake">Datos de ejemplo inventados.</small></div>`;
}
});

/* U3 S8: circuito armado como se ve en Tinkercad Circuits (dibujo propio, no es una captura) */
Object.assign(DIAG,{
'Un circuito como se ve en Tinkercad Circuits': it=>{
  const badge=(x,y,n)=>`<g><circle cx="${x}" cy="${y}" r="12" fill="#2e3340" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">${n}</text></g>`;
  const pinsA=Array.from({length:10},(_,i)=>`<circle cx="${85+i*10}" cy="121" r="2.4" fill="#c9a227"/>`).join('');
  const pinsB=Array.from({length:8},(_,i)=>`<circle cx="${195+i*10}" cy="121" r="2.4" fill="#c9a227"/>`).join('');
  const powA=Array.from({length:8},(_,i)=>`<circle cx="${105+i*10}" cy="291" r="2.4" fill="#c9a227"/>`).join('');
  const powB=Array.from({length:8},(_,i)=>`<circle cx="${195+i*10}" cy="291" r="2.4" fill="#c9a227"/>`).join('');
  const svg=`<svg viewBox="0 0 680 318" role="img" aria-label="Circuito con un LED y una resistencia en una placa de pruebas, conectado a una placa Arduino Uno, como se ve en Tinkercad Circuits">
<defs>
<pattern id="tcHole" x="320" y="146" width="12" height="12" patternUnits="userSpaceOnUse"><rect x="3.5" y="3.5" width="5" height="5" rx="1" fill="#5b6070" opacity=".8"/></pattern>
<pattern id="tcGrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#d5d9e2"/></pattern>
</defs>
<rect x="1" y="1" width="678" height="316" rx="12" fill="#fff" stroke="#cfd3dc" stroke-width="2"/>
<rect x="2" y="40" width="676" height="274" fill="url(#tcGrid)"/>
<path d="M1 13a12 12 0 0 1 12-12h654a12 12 0 0 1 12 12v27H1z" fill="#2e3340"/>
<text x="20" y="26" font-size="15" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">Circuito 1</text>
<g class="tc-btn tc-b-code" data-tc="code" role="button" tabindex="0" aria-pressed="false" aria-label="Código: mostrar u ocultar el programa">
<rect class="hit" x="428" y="0" width="104" height="40"/><rect class="bx" x="438" y="8" width="88" height="24" rx="5"/>
<text x="482" y="25" text-anchor="middle" font-size="13" font-family="Roboto,Arial,sans-serif">Código</text></g>
<g class="tc-btn tc-b-run" data-tc="run" role="button" tabindex="0" aria-pressed="false" aria-label="Iniciar o detener la simulación">
<rect class="hit" x="532" y="0" width="148" height="40"/><rect class="bx" x="534" y="8" width="136" height="24" rx="5"/>
<text class="t-run" x="602" y="25" text-anchor="middle" font-size="12" font-weight="700" font-family="Roboto,Arial,sans-serif">Iniciar simulación</text>
<text class="t-stop" x="602" y="25" text-anchor="middle" font-size="12" font-weight="700" font-family="Roboto,Arial,sans-serif">Detener simulación</text></g>

<g data-part="placa-de-pruebas">
<rect x="300" y="84" width="370" height="216" rx="8" fill="#f1efe9" stroke="#c9c5b8" stroke-width="2"/>
<rect x="312" y="207" width="346" height="22" fill="#e1ded3"/>
<line x1="320" y1="96" x2="656" y2="96" stroke="#d9534f" stroke-width="2.5"/>
<line x1="320" y1="126" x2="656" y2="126" stroke="#3a6fb0" stroke-width="2.5"/>
<path d="M303 104h8M307 100v8" stroke="#d9534f" stroke-width="2"/><path d="M303 116h8" stroke="#3a6fb0" stroke-width="2"/>
<rect x="320" y="98" width="336" height="24" fill="url(#tcHole)"/>
<rect x="320" y="146" width="336" height="60" fill="url(#tcHole)"/>
<rect x="320" y="230" width="336" height="60" fill="url(#tcHole)"/>
</g>

<g data-part="arduino">
<rect x="14" y="112" width="266" height="190" rx="10" fill="#00979d" stroke="#00767b" stroke-width="3"/>
<rect x="4" y="132" width="50" height="52" rx="3" fill="#b8bcc6" stroke="#8a91a1" stroke-width="2"/>
<rect x="4" y="226" width="54" height="46" rx="4" fill="#2e3340"/><circle cx="24" cy="249" r="9" fill="#566074"/>
<circle cx="76" cy="164" r="8" fill="#e8ecef" stroke="#9aa0ad" stroke-width="2"/>
<rect x="80" y="114" width="100" height="14" rx="2" fill="#2e3340"/><rect x="190" y="114" width="80" height="14" rx="2" fill="#2e3340"/>
${pinsA}${pinsB}
<rect x="100" y="284" width="90" height="14" rx="2" fill="#2e3340"/><rect x="190" y="284" width="80" height="14" rx="2" fill="#2e3340"/>
${powA}${powB}
<rect x="110" y="214" width="124" height="30" rx="2" fill="#2e3340"/><circle cx="118" cy="229" r="3" fill="#00979d"/>
<text x="96" y="196" font-size="24" font-weight="700" fill="#fff" opacity=".92" font-family="Roboto,Arial,sans-serif">UNO</text>
<circle cx="115" cy="121" r="4.6" fill="none" stroke="#2e3340" stroke-width="2"/><circle cx="125" cy="121" r="4.6" fill="none" stroke="#e07a2c" stroke-width="2"/>
</g>

<g data-part="cables" fill="none" stroke-linecap="round">
<path d="M115 121C115 92 350 88 350 116" stroke="#2e3340" stroke-width="5"/>
<path d="M125 121C125 52 410 50 410 152" stroke="#e07a2c" stroke-width="5"/>
<path d="M482 116V152" stroke="#2e3340" stroke-width="5"/>
</g>
<g stroke="#fff" stroke-width="1.5"><circle cx="115" cy="121" r="4" fill="#2e3340"/><circle cx="350" cy="116" r="4" fill="#2e3340"/><circle cx="482" cy="116" r="4" fill="#2e3340"/><circle cx="482" cy="152" r="4" fill="#2e3340"/><circle cx="125" cy="121" r="4" fill="#e07a2c"/><circle cx="410" cy="152" r="4" fill="#e07a2c"/></g>

<g data-part="resistencia">
<path d="M410 164H422M458 164H470" stroke="#9aa0ad" stroke-width="3" fill="none"/>
<circle cx="410" cy="164" r="3" fill="#6b7280"/><circle cx="470" cy="164" r="3" fill="#6b7280"/>
<rect x="422" y="157" width="36" height="14" rx="7" fill="#d9b88f"/>
<rect x="428" y="157" width="4" height="14" fill="#c0392b"/><rect x="435" y="157" width="4" height="14" fill="#c0392b"/><rect x="442" y="157" width="4" height="14" fill="#7a4a21"/><rect x="451" y="157" width="4" height="14" fill="#c9a227"/>
</g>

<g data-part="led">
<circle class="tc-halo" cx="476" cy="182" r="38" fill="#ff5a5a" opacity=".12"/><circle class="tc-halo" cx="476" cy="182" r="28" fill="#ff5a5a" opacity=".18"/>
<path d="M470 194V200M482 194V200" stroke="#9aa0ad" stroke-width="3"/>
<circle cx="470" cy="200" r="2.6" fill="#6b7280"/><circle cx="482" cy="200" r="2.6" fill="#6b7280"/>
<path class="tc-dome" d="M464 194V182a12 12 0 0 1 24 0V194z" fill="#cf8a8a"/>
<rect class="tc-flange" x="461" y="192" width="30" height="4" rx="2" fill="#b87272"/>
<path d="M468 182a8 8 0 0 1 6-7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>
</g>

${badge(200,160,1)}${badge(267,72,2)}${badge(440,136,3)}${badge(432,198,4)}${badge(352,262,5)}
<g class="tc-codep" font-family="Consolas,'Courier New',monospace">
<rect x="492" y="46" width="184" height="264" rx="6" fill="#fff" stroke="#cfd3dc" stroke-width="2"/>
<path d="M492 52a6 6 0 0 1 6-6h172a6 6 0 0 1 6 6v20H492z" fill="#2e3340"/>
<text x="504" y="64" font-size="12" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">Código · Texto</text>
<rect class="tc-hl tc-hl-hi" x="494" y="174" width="180" height="37" fill="#fff3e8"/>
<rect class="tc-hl tc-hl-lo" x="494" y="212" width="180" height="37" fill="#fff3e8"/>
${["void setup() {","  pinMode(13, OUTPUT);","}","","void loop() {","  digitalWrite(13, HIGH);","  delay(1000);","  digitalWrite(13, LOW);","  delay(1000);","}"].map((t,i)=>`<text x="500" y="${92+i*19}" font-size="9" fill="#9aa0ad">${i+1}</text><text x="516" y="${92+i*19}" font-size="10" fill="#2e3340">${t.replace(/^ +/,m=>'&#160;'.repeat(m.length))}</text>`).join('')}
<line x1="494" y1="274" x2="674" y2="274" stroke="#e1e4ea"/>
<circle class="tc-ind" cx="660" cy="291" r="6" fill="#cf8a8a"/>
<text class="tc-st tc-st-off" x="504" y="295" font-size="11" fill="#566074" font-family="Roboto,Arial,sans-serif">Simulación detenida</text>
<text class="tc-st tc-st-hi" x="504" y="295" font-size="11" font-weight="700" fill="#2e3340" font-family="Roboto,Arial,sans-serif">Pin 13 = HIGH (LED encendido)</text>
<text class="tc-st tc-st-lo" x="504" y="295" font-size="11" font-weight="700" fill="#2e3340" font-family="Roboto,Arial,sans-serif">Pin 13 = LOW (LED apagado)</text>
</g>
</svg>`;
  return `<div class="dg-tc">${svg}<ol class="dg-tc-l">${it.map((x,i)=>`<li>${dgN(i)}<span><b>${dgE(x[0])}</b>${dgE(x[1])}</span></li>`).join('')}</ol></div>`;
}
});

function figVariant(s){
  const fn=DIAG[s.figTitle]; if(!fn) return null;
  const f=s.fig; return fn(f.items||f.cols||f.cells||f.rows, f);
}
function mountFigs(root){
  /* circuito estilo Tinkercad: «Iniciar simulación» hace parpadear el LED y «Código» muestra el programa */
  $$('.dg-tc',root).forEach(w=>{
    const run=$('[data-tc="run"]',w), code=$('[data-tc="code"]',w); let t=0, on=false;
    const tap=(b,fn)=>{ b.addEventListener('click',fn); b.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } }); };
    const step=()=>{ on=!on; w.classList.toggle('lit',on); w.dataset.ph=on?'hi':'lo'; };
    const stop=()=>{ clearInterval(t); t=0; on=false; w.classList.remove('run','lit'); delete w.dataset.ph; run.setAttribute('aria-pressed','false'); };
    tap(run,()=>{ if(t){ stop(); return; } on=false; step(); t=setInterval(step,1000); w.classList.add('run'); run.setAttribute('aria-pressed','true'); });
    tap(code,()=>{ const open=w.classList.toggle('code'); code.setAttribute('aria-pressed',open); });
  });
  /* publicación con dos interruptores */
  $$('.dg-eval',root).forEach(el=>{
    $$('[data-k]',el).forEach(b=>b.addEventListener('click',()=>{
      const k=b.dataset.k, v=el.dataset[k]==='1'?'0':'1';
      el.dataset[k]=v; b.setAttribute('aria-pressed',v==='1');
      $('span',b).textContent=v==='1'?'alta':'baja';
    }));
  });
  /* carteles */
  $$('.dg-posters',root).forEach(el=>{
    const bs=$$('[data-i]',el), fb=['Se sabe qué leer primero, pero el texto casi no se ve. Prueba otro.','Buena elección: el título manda y todo se lee sin esfuerzo.','Cuesta leerlo y no se sabe por dónde empezar. Prueba otro.','Se lee, pero todo pesa igual: no se sabe qué es lo importante. Prueba otro.'];
    bs.forEach(b=>b.addEventListener('click',()=>{
      b.classList.add('open'); bs.forEach(x=>x.classList.toggle('on',x===b));
      $('.dg-out',el).textContent=fb[+b.dataset.i];
    }));
  });
  /* puntos del resultado de búsqueda */
  $$('.dg-serp',root).forEach(el=>{
    const pins=$$('.pin',el);
    pins.forEach(b=>b.addEventListener('click',()=>{
      pins.forEach(x=>x.classList.toggle('on',x===b));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',p.dataset.p!==b.dataset.i));
    }));
  });
  /* editor de video */
  $$('.dg-edit',root).forEach(el=>{
    const screen=$('.screen',el), range=$('input',el), out=$('.dg-out',el);
    const move=()=>{
      const t=+range.value, clip=t<34?0:t<67?1:2;
      screen.dataset.clip=clip;
      $('.scene',el).textContent=['Presentación del robot','Armado de las piezas','Prueba en la pista'][clip];
      $('.sub',el).textContent=t<34?'Club de robótica':clip===1?'Primero armamos la base.':'Ahora lo probamos.';
      $$('.vu i',el).forEach((b,i)=>b.style.height=(25+((t*(i+3)*7)%75))+'%');
      $$('.head',el).forEach(h=>h.style.left=t+'%');
    };
    range.addEventListener('input',move);
    $$('[data-k]',el).forEach(b=>b.addEventListener('click',()=>{
      const on=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',on); el.classList.toggle('no-'+b.dataset.k,!on); out.textContent='';
    }));
    $('.export',el).addEventListener('click',()=>{
      const off=$$('[aria-pressed=false]',el).map(b=>b.textContent.toLowerCase());
      out.textContent=off.length?`Ojo: el archivo saldría sin ${off.join(' ni ')}.`:'Listo: se unen las tres pistas en un solo archivo.';
    });
    move();
  });
  /* filtrar resultados */
  $$('.dg-sift',root).forEach(el=>{
    const range=$('input',el), bs=$$('.marks button',el);
    const show=i=>{el.dataset.s=i; range.value=i;
      bs.forEach((b,j)=>b.classList.toggle('on',j===i));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',+p.dataset.p!==i));
    };
    range.addEventListener('input',()=>show(+range.value));
    bs.forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i)));
  });
  /* pestañas de las comparaciones */
  $$('.dg-tabs',root).forEach(el=>{
    const bs=$$('.dg-bar button',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      bs.forEach(x=>x.classList.toggle('on',x===b));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',p.dataset.p!==b.dataset.t));
      if(el.dataset.shape!==undefined) el.dataset.shape=b.dataset.t;
    }));
  });
  /* programas y grupos */
  $$('.dg-soft',root).forEach(el=>{
    const bs=$$('.apps button',el), gs=$$('.g',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      const on=b.dataset.g.split('').map(Number);
      bs.forEach(x=>x.classList.toggle('on',x===b));
      gs.forEach((g,i)=>g.classList.toggle('on',on.includes(i)));
      $('.dg-out',el).textContent=`${b.textContent}: ${on.map(i=>gs[i].dataset.n.toLowerCase()).join(' y ')}.`;
    }));
  });
  /* recorrido de la vista */
  $$('.dg-read',root).forEach(el=>{
    const b=$('.eye',el);
    b.addEventListener('click',()=>{
      const on=el.classList.toggle('seen'); b.setAttribute('aria-pressed',on); b.textContent=on?'Quitar el recorrido':'Ver por dónde pasa la vista';
    });
  });
  /* capas de una página */
  $$('.dg-layers',root).forEach(el=>{
    const page=$('.page',el), ans=$('.ans',el), out=$('.dg-out',el), on={css:false,js:false};
    let n=0;
    const say=()=>out.textContent=on.css&&on.js?'Las tres capas: contenido, diseño y respuesta.':on.css?'HTML y CSS: ya tiene diseño, pero el botón no responde.':on.js?'HTML y JavaScript: el botón responde, aunque se ve sin diseño.':'Solo HTML: hay contenido, sin diseño ni respuesta.';
    $$('[data-l]',el).forEach(b=>b.addEventListener('click',()=>{
      const l=b.dataset.l; on[l]=!on[l];
      b.classList.toggle('on',on[l]); b.setAttribute('aria-pressed',on[l]);
      page.classList.toggle('css',on.css); $$('.legend>div',el)[l==='css'?1:2].classList.toggle('on',on[l]);
      if(!on.js){ans.textContent=''; n=0} say();
    }));
    $('.go',el).addEventListener('click',()=>{
      if(on.js) ans.textContent=`¡Inscripción recibida! (${++n})`;
      else out.textContent='El botón no hace nada: falta JavaScript.';
    });
  });
  /* rutas */
  $$('.dg-road',root).forEach(el=>{
    $$('.r',el).forEach(b=>b.addEventListener('click',()=>{el.classList.remove('go-a','go-b'); el.classList.add('go-'+b.dataset.r)}));
  });
  /* mensaje viral */
  $$('.dg-phone',root).forEach(el=>{
    const found=JSON.parse(el.dataset.found), it=JSON.parse(el.dataset.steps), next=$('.next',el), out=$('.dg-out',el);
    let k=0;
    const show=i=>{k=i;
      $('h5',el).textContent=`${i+1}. ${it[i][0]}`; $('.q',el).textContent=it[i][1]; $('.f',el).textContent=found[i];
      $$('.dots button',el).forEach((b,j)=>{b.classList.toggle('on',j===i); b.classList.toggle('done',j<i)});
      $('.dec',el).hidden=i!==it.length-1; out.textContent=''; next.textContent=i===it.length-1?'Volver al inicio':'Siguiente paso';
    };
    $$('.dots button',el).forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i)));
    next.addEventListener('click',()=>show((k+1)%it.length));
    const fb=['No: sin origen y sin confirmación, compartirlo puede dañar a alguien.','Sirve si ya lo habías compartido: avisa que no está confirmado y da la razón.','Bien. No lo reenvíes y explica a quien te lo mandó lo que revisaste.'];
    $$('[data-d]',el).forEach(b=>b.addEventListener('click',()=>out.textContent=fb[+b.dataset.d]));
    show(0);
  });
  /* libros */
  $$('.dg-shelf',root).forEach(el=>{
    const it=JSON.parse(el.dataset.items), bs=$$('.book',el);
    const show=i=>{bs.forEach((b,j)=>b.classList.toggle('on',j===i)); $('.dg-out',el).innerHTML=`<b>${i+1}. ${it[i][0]}:</b> ${it[i][1]}.`};
    bs.forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i))); show(0);
  });
  /* sellos */
  $$('.dg-stamps',root).forEach(el=>{
    const bs=$$('.stamp',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');
      const n=bs.filter(x=>x.getAttribute('aria-pressed')==='true').length;
      $('.dg-out',el).textContent=n===bs.length?'Hoja completa: revisas, declaras y respondes por el resultado.':`${n} de ${bs.length} sellos.`;
    }));
  });
  /* boletín CRAAP */
  $$('.dg-card',root).forEach(el=>{
    const rows=$$('.crit',el), val=rows.map(()=>0);
    rows.forEach((r,i)=>$$('button',r).forEach(b=>b.addEventListener('click',()=>{
      val[i]=+b.dataset.v; $$('button',r).forEach(x=>x.classList.toggle('on',x===b));
      const left=val.filter(v=>!v).length, sum=val.reduce((a,v)=>a+v,0), weak=rows.filter((_,j)=>val[j]===1).map(x=>$('b',x).textContent);
      $('.dg-out',el).textContent=left?`Faltan ${left} por calificar.`:`Total ${sum} de 15. ${weak.length?'Revisa antes de usarla: '+weak.join(', ')+'.':sum>=13?'Fuente sólida.':'Úsala junto con otra fuente.'}`;
    })));
  });
}

const GAMES = {bits,celdas,dron,ranita,topo,piramide,tiro,nubes,ritmo,cesta,catapulta,foto,pesca,portero,moto,culebra,match,order,classify,flip,terminal,hotspot,semaforo,caza,cuadricula,ruleta,escenario,armar,caida,lab,crucigrama,reloj,escape:escapeRoom,arrastrar,sopa,conectar,completar,atrapa,anagrama,quiz:(el,g)=>quiz(el,g.items,{label:g.label||'Caso'})};
const KIND = {bits:'Juego de interruptores',celdas:'Juego de cuadrícula',dron:'Juego de vuelo',topo:'Juego de reflejos',piramide:'Juego de armado',tiro:'Tiro al blanco',nubes:'Parejas en las nubes',ritmo:'Juego de ritmo',cesta:'Juego de puntería',catapulta:'Juego de catapulta',foto:'Juego de encuadre',pesca:'Juego de pesca',portero:'Juego de portería',moto:'Juego de carriles',culebra:'Juego de la culebrita',ranita:'Juego de saltos',match:'Emparejamiento',order:'Ordenar pasos',classify:'Clasificación',flip:'Memoria',terminal:'Simulación',hotspot:'Diagrama interactivo',semaforo:'Verdadero o falso',caza:'Detección de errores',cuadricula:'Pizarrón',ruleta:'Ruleta de retos',escenario:'Toma de decisiones',armar:'Constructor',caida:'Clasificación al vuelo',lab:'Laboratorio de código',crucigrama:'Crucigrama',reloj:'Reto contrarreloj',escape:'Escape room',arrastrar:'Arrastrar y soltar',sopa:'Sopa de letras',conectar:'Unir con líneas',completar:'Completar el texto',atrapa:'Reto de reflejos',anagrama:'Armar palabras',quiz:'Casos'};
function gameSteps(g){
  const t=String(g.hint||'').replace(/<[^>]+>/g,'').trim();
  const parts=t?t.split(/(?<=[.!?])\s+/).filter(Boolean):[];
  return parts.length?parts:['Lee con calma lo que se pide.','Responde y revisa la retroalimentación.','Puedes repetir la actividad todas las veces que quieras.'];
}
function gameBlock(g){
  return `<div class="game"><div class="game-head"><h3>${g.title}</h3><span class="kindtag">${KIND[g.type]||'Actividad'}</span></div><div class="gintro"><h4>Instrucciones</h4><ol>${gameSteps(g).map(x=>`<li>${x}</li>`).join('')}</ol><button type="button" class="gplay">Empezar actividad</button></div><div class="gbody" data-type="${g.type}" hidden></div></div>`;
}
function mountGames(root,list){
  $$('.gbody',root).forEach((el,k)=>{ const g=list[k]; if(!g||!GAMES[g.type]) return;
    const intro=$('.gintro',el.parentNode), btn=$('.gplay',el.parentNode);
    btn.addEventListener('click',()=>{ intro.hidden=true; el.hidden=false; GAMES[g.type](el,g); },{once:true});
  });
}

/* ---------------- Bloques de contenido ---------------- */
const LVL = {1:'Nivel 1 · Panorama general',2:'Nivel 2 · De cerca',3:'Nivel 3 · En detalle'};
function planHTML(p){
  if(!p) return '';
  return `<div class="plan"><h4>Lo que trabajamos esta semana</h4><p class="ind"><b>Indicador de logro.</b> ${p.ind}</p><div class="plan-grid"><div><b>Saber</b><span>${p.con}</span></div><div><b>Hacer</b><span>${p.pro}</span></div><div><b>Ser</b><span>${p.act}</span></div></div></div>`;
}
const cleanH = h=>{const t=String(h).replace(/^(Panorama|De cerca|En detalle|Ilustración):\s*/,'').trim();return t.replace(/^([¿¡«"']*)(\S)/,(m,a,c)=>a+c.toUpperCase())};
const isDeep = s=>!s.lab && (/^Ejemplo guiado/.test(s.h||'') || ((s.lvl===3||!s.lvl) && !s.fig && !s.art));
function sectionHTML(s,fv){
  let h = `<div class="sec${s.lvl?' lv'+s.lvl:''}">${s.lvl?`<div class="lvl"><span class="dots">${[1,2,3].map(k=>`<i class="${k<=s.lvl?'on':''}"></i>`).join('')}</span>${LVL[s.lvl]}</div>`:''}${s.h?`<h3><span class="dot"></span>${cleanH(s.h)}</h3>`:''}${s.lead?`<p class="lead">${s.lead}</p>`:''}`;
  (Array.isArray(s.p)?s.p:s.p?[s.p]:[]).forEach(p=>h+=`<p>${p}</p>`);
  if(s.flow) h+=`<ol class="flow${fv?' fv-'+fv:''}">${s.flow.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(s.cards) h+=`<div class="kcards">${s.cards.map((k,n)=>`<div class="kc"><span class="n">${n+1}</span><b>${k[0]}</b><p>${k[1]}</p></div>`).join('')}</div>`;
  if(s.vs) h+=`<div class="vs">${s.vs.map(c=>`<div class="${c.c||''}"><h4>${c.h}</h4><ul>${c.list.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;
  if(s.list) h+=`<ul>${s.list.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  if(s.ol) h+=`<ol>${s.ol.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(s.kv) h+=`<div class="kv">${s.kv.map(k=>`<div><b>${k[0]}</b><span>${k[1]}</span></div>`).join('')}</div>`;
  if(s.table) h+=`<div class="tblwrap"><table><thead><tr>${s.table.head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if(s.art) h+=`<figure class="art">${ART.map[s.art]()}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  const own = s.fig?figVariant(s):null;
  if(own) h+=`<figure class="art dg"><div class="art-t">${s.figTitle}</div>${own}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  else if(s.fig) h+=`<figure class="art"><div class="art-t">${s.figTitle||''}</div>${ART.fig(s.fig)}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  if(s.code) h+=`<pre class="codeblock"><code>${String(s.code).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</code></pre>`;
  if(s.lab) h+=`<div class="labbody"></div>`;
  if(s.term) h+=`<pre class="term">${s.term}</pre>`;
  (Array.isArray(s.note)?s.note:s.note?[s.note]:[]).forEach(n=>{const d=NOTE[n.k||'tip'];h+=`<div class="note ${d[0]}"><b class="t">${n.t||d[1]}</b>${n.x}</div>`});
  return h+'</div>';
}
/* imágenes y páginas interactivas (src/data/media.js) */
const escH = t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function imgHTML(m){
  return `<figure class="photo"${m.w?` style="max-width:${m.w}px"`:''}><h4>${m.title}</h4><img src="${m.src}" alt="${escH(m.alt)}" loading="lazy"><figcaption>${m.cap}<small>Imagen: <a href="${m.page}" target="_blank" rel="noopener">${escH(m.by)}</a> · <a href="${m.licurl}" target="_blank" rel="noopener">${m.lic}</a> · Wikimedia Commons</small></figcaption></figure>`;
}
function labHTML(m){
  return `<div class="xlab"><span class="xk">${m.kind}</span><h4>${m.title}</h4><ol>${m.do.map(x=>`<li>${x}</li>`).join('')}</ol>${m.code?`<pre class="codeblock"><code>${escH(m.code)}</code></pre>`:''}<div class="xbtns">${m.embed?`<button type="button" class="xopen" data-src="${m.embed}" data-title="${escH(m.title)}">Abrir aquí</button>`:''}${m.links?m.links.map((l,i)=>`<a class="${m.embed||i?'alt':''}" href="${l[1]}" target="_blank" rel="noopener">Abrir ${l[0]}</a>`).join(''):`<a class="${m.embed?'alt':''}" href="${m.url}" target="_blank" rel="noopener">Abrir en otra pestaña</a>`}</div><div class="xframe" hidden></div><small>${m.note}</small></div>`;
}
function mountLabs(root){
  root.querySelectorAll('.xopen').forEach(b=>b.addEventListener('click',()=>{
    const box=b.closest('.xlab').querySelector('.xframe');
    if(box.hidden){
      box.innerHTML=`<iframe src="${b.dataset.src}" title="${escH(b.dataset.title)}" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><p>Puede tardar unos segundos en cargar. Si queda en blanco, usa «Abrir en otra pestaña».</p>`;
      box.hidden=false; b.textContent='Cerrar';
    }else{ box.hidden=true; box.innerHTML=''; b.textContent='Abrir aquí'; }
  }));
}
function contentHTML(P){
  /* las listas de pasos cambian de estilo de una semana a otra */
  const m=/u(\d)-semana-(\d+)/.exec(P.id||'')||[0,0,0], fv=['linea','chev','num','zig','nota'][(Number(m[1])*2+Number(m[2]))%5];
  const secs = P.sections.map(s=>isDeep(s)?`<details class="deep"><summary>${cleanH(s.h)}</summary>${sectionHTML(s,fv)}</details>`:sectionHTML(s,fv));
  secs.splice(Math.min(2,secs.length),0,widgetHTML(P.id));
  secs.splice(1,0,illusHTML(P.id));   // la ilustración va en el desarrollo, no al inicio
  const facts = P.facts?`<div class="facts">${P.facts.map(f=>`<div><b>${f[0].replace(/</g,'&lt;')}</b>${f[1]}</div>`).join('')}</div>`:'';
  const media = P.media||[];
  const labs = media.filter(x=>x.t==='lab');
  secs.splice(Math.min(4,secs.length),0,...media.filter(x=>x.t==='img').map(imgHTML));   // imágenes a media lectura
  return facts+secs.join('')+(labs.length?'<h3 class="rec-h">Explóralo tú</h3>'+labs.map(labHTML).join(''):'');
}
function videoHTML(v){
  if(!v) return '';
  const q = v.q?`https://www.youtube.com/results?search_query=${encodeURIComponent(v.q)}`:null;
  if(v.id) return `<h3 class="rec-h">Video recomendado</h3><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" referrerpolicy="strict-origin-when-cross-origin" title="${v.title||'Video'}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="vcap">${v.title||''}${v.title?' · ':''}<a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">Abrir en YouTube</a></p>${v.why?`<p class="vwhy"><b>Qué observar:</b> ${v.why}</p>`:''}`;
  return `<h3 class="rec-h">Video sugerido</h3><div class="videoalt"><div class="pl">&#9654;&#xFE0E;</div><div><b>Busca un video de apoyo sobre este tema</b><br><span class="vcap">Consulta los recursos de abajo o <a href="${q}" target="_blank" rel="noopener">búscalo en YouTube</a>.</span></div></div>`;
}
function resourcesHTML(list){
  if(!list||!list.length) return '';
  const card=r=>`<a class="res" href="${r[1]}" target="_blank" rel="noopener"><span class="rt">${r[2]||'Recurso'}</span><b>${r[0]}</b>${r[3]?`<span class="rs">${r[3]}</span>`:''}</a>`;
  const first=list.slice(0,3), rest=list.slice(3);
  return `<h3 class="rec-h">Para profundizar</h3><div class="reslist">${first.map(card).join('')}</div>${rest.length?`<details class="more"><summary>Ver ${rest.length} recurso${rest.length>1?'s':''} más</summary><div class="reslist">${rest.map(card).join('')}</div></details>`:''}`;
}
function sourcesHTML(list){
  if(!list||!list.length) return '';
  return `<details class="more"><summary>Fuentes consultadas (${list.length})</summary><ul class="src">${list.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul></details>`;
}
function checklistHTML(items,key){
  return `<div class="progress"><i></i></div><ul class="check" data-key="${key}">${items.map((t,k)=>`<li data-k="${k}"><input type="checkbox"><span>${t}</span></li>`).join('')}</ul><div class="stat-row"><span class="cnt"></span></div>`;
}
function mountChecklists(root){
  $$('ul.check',root).forEach(ul=>{
    const key='c:'+ul.dataset.key; let saved=[]; try{saved=JSON.parse(store.get(key)||'[]')}catch(e){}
    const lis=$$('li',ul), bar=ul.previousElementSibling.firstElementChild, cnt=ul.nextElementSibling.firstElementChild;
    const upd=()=>{const n=lis.filter(l=>l.classList.contains('done')).length;bar.style.width=(n/lis.length*100)+'%';cnt.innerHTML=`Completado: <b>${n}</b> de ${lis.length}`+(n===lis.length?' ':'');store.set(key,JSON.stringify(lis.map((l,k)=>l.classList.contains('done')?k:-1).filter(k=>k>=0)))};
    lis.forEach((li,k)=>{
      const cb=$('input',li); if(saved.includes(k)){li.classList.add('done');cb.checked=true}
      li.addEventListener('click',e=>{ if(e.target!==cb) cb.checked=!cb.checked; li.classList.toggle('done',cb.checked); upd(); });
    });
    upd();
  });
}

/* ---------------- Tipos de página ---------------- */
/* Cada semana es UNA página de desplazamiento vertical con cinco secciones:
   1 CONTENIDO · 2 VIDEO O RECURSO DE APOYO · 3 ACTIVIDADES E INSTRUCCIONES DE TRABAJO
   · 4 ACTIVIDAD INTERACTIVA · 5 MINI QUIZ. Los objetivos no se muestran como sección. */
function secHead(id,title){ return `<div class="wsec-h" id="${id}"><h2>${title}</h2><hr></div>`; }
function practiceHTML(pr,key){
  const tools = pr.tools||pr.materials;
  const dl = Array.isArray(pr.deliverables)?pr.deliverables:(pr.deliver?[pr.deliver]:[]);
  return `<div class="prac"><div class="prac-head">${pr.kind?`<span class="kind">${pr.kind}</span>`:''}<h3>${pr.title}</h3></div>
    <div class="meta">${pr.mode?`<span>Modalidad: ${pr.mode}</span>`:''}${tools?`<span>Herramientas: ${tools}</span>`:''}</div>
    ${pr.intro?`<p>${pr.intro}</p>`:''}
    <h4 class="prac-h">Instrucciones paso a paso</h4>${checklistHTML(pr.steps,key)}
    ${dl.length?`<div class="note safe"><b class="t">Entregable${dl.length>1?'s':''}</b>${dl.length>1?`<ul>${dl.map(x=>`<li>${x}</li>`).join('')}</ul>`:dl[0]}</div>`:''}
    ${pr.criteria&&pr.criteria.length?`<details class="more"><summary>Revisa antes de entregar</summary><ul class="sq crit">${pr.criteria.map(x=>`<li>${x}</li>`).join('')}</ul></details>`:''}</div>`;
}
function weekPage(P,ctx){
  const col = P.color, pr = P.practice, games = (P.games||[]).slice(0,2), quizOn = P.quiz&&P.quiz.length;
  let h = `<div class="wkpage" style="--c:${col}">`;
  if(ctx.mode==='embed') h+=`<div class="week-head"><div><span class="badge">${P.unitLabel} · Semana ${P.n}</span><h2>${P.title}</h2><p>${P.summary}</p></div></div>`;
  h+=`<nav class="wnav" aria-label="Secciones de la semana">${[['contenido','Contenido'],['recurso','Video'],['actividades','Actividades'],['actividad-interactiva','Actividad interactiva'],['mini-quiz','Mini quiz']].filter(x=>x[0]!=='actividad-interactiva'||games.length).map(x=>`<a href="#${x[0]}">${x[1]}</a>`).join('')}</nav>`;
  h+=`<section class="wsec">${secHead('contenido','Contenido')}${contentHTML(P)}</section>`;
  h+=`<section class="wsec">${secHead('recurso','Video o recurso de apoyo')}${videoHTML(P.video)}${resourcesHTML(P.resources)}${sourcesHTML(P.sources)}</section>`;
  h+=`<section class="wsec">${secHead('actividades','Actividades e instrucciones de trabajo')}${practiceHTML(pr,P.id)}</section>`;
  if(games.length){
    h+=`<section class="wsec">${secHead('actividad-interactiva','Actividad interactiva')}${games.map(gameBlock).join('')}</section>`;
  }
  if(quizOn) h+=`<section class="wsec">${secHead('mini-quiz','Mini quiz')}<p class="wsec-intro">Comprueba lo aprendido. No afecta tu nota: es para practicar. Las respuestas cambian de lugar en cada intento.</p><div id="quizmount"></div></section>`;
  h+=`</div>`;
  return {html:h, mount(root){
    mountWidgets(root); mountLabs(root); mountFigs(root);
    const labs=P.sections.filter(s=>s.lab).map(s=>s.lab);
    $$('.labbody',root).forEach((el,k)=>{ if(labs[k]) lab(el,Object.assign({id:P.id+'-l'+k},labs[k])); });
    if(games.length) mountGames(root,games);
    if(quizOn) quiz($('#quizmount',root),P.quiz,{key:P.id});
    mountChecklists(root);
    const hs=location.hash.replace('#',''); if(hs){ const t=document.getElementById(hs); if(t) setTimeout(()=>t.scrollIntoView(),50); }
  }};
}

/* ============================================================
   Páginas de proyecto: objetivo, ruta por fases, y en cada fase
   instrucciones semanales, un ejemplo y su rúbrica.
   Textos, rúbricas, ejemplos y portadas: src/data/projects.js
   ============================================================ */
const PJ_ICO = {
  ask:'<path d="M18 18a6 6 0 1 1 9 5c-2 1.4-3 2.6-3 5"/><path d="M24 35v.5"/><circle cx="24" cy="24" r="21"/>',
  flag:'<path d="M12 44V6M12 8h24l-5 8 5 8H12"/>',
  box:'<path d="M24 4l18 9v22l-18 9-18-9V13zM6 13l18 9 18-9M24 22v22"/>',
  tool:'<path d="M31 6a11 11 0 0 0-10 15L6 36l6 6 15-15a11 11 0 0 0 15-10l-7 7-8-2-2-8z"/>',
  spark:'<path d="M24 4l5 14 15 6-15 6-5 14-5-14-15-6 15-6z"/>',
  globe:'<circle cx="24" cy="24" r="20"/><path d="M4 24h40M24 4c-12 12-12 28 0 40M24 4c12 12 12 28 0 40"/>',
  check:'<rect x="7" y="7" width="34" height="34" rx="6"/><path d="M15 24l7 7 12-14"/>'
};
const pjIco = n=>`<svg class="pj-ico" viewBox="0 0 48 48" aria-hidden="true">${PJ_ICO[n]}</svg>`;
const pjCover = P=>`<svg class="pj-cover" viewBox="0 0 320 200" role="img" aria-label="${P.coverAlt}"><rect x="22" y="12" width="276" height="176" rx="18" fill="#2e3340"/><rect x="34" y="24" width="252" height="152" rx="8" fill="#fff"/>${P.cover}</svg>`;

const PJ_LVL = ['Excelente','Bueno','En proceso','Inicial'];
const PJ_PTS = [2.5,2,1,0];
const pjPts = f=>f.rubric.length*PJ_PTS[0];
function pjRubric(f){
  if(!f.rubric.length) return '<p class="pj-nopts">Esta fase no tiene punteo: sirve para conocer el reto y organizarte.</p>';
  return `<div class="pj-rt-h"><h3>Rúbrica de esta fase</h3><b>${pjPts(f)} puntos</b></div><table class="pj-rt"><thead><tr><th scope="col">Criterio</th>${PJ_LVL.map(l=>`<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${f.rubric.map(([nom,...desc])=>`<tr><th scope="row">${nom}<em>${PJ_PTS[0]} pts</em></th>${desc.map((t,i)=>{const u=PJ_PTS[i]===1?'pt':'pts';return `<td data-h="${PJ_LVL[i]} · ${PJ_PTS[i]} ${u}"><b>${PJ_PTS[i]} ${u}</b>${t}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
}
const pjRango = f=>{const a=f.weeks[0].n,b=f.weeks[f.weeks.length-1].n;return a===b?`Semana ${a}`:`Semanas ${a} a ${b}`};

function projectPage(P,ctx){
  const emb = ctx.mode==='embed', x=P.ficha;
  const card=(ic,t,body,cls)=>`<div class="pj-card${cls?' '+cls:''}">${pjIco(ic)}<h4>${t}</h4>${body}</div>`;
  const total = P.phases.reduce((a,f)=>a+pjPts(f),0);
  let h = `<div class="pj">`;
  if(emb) h += `<div class="pj-head"><h2>${P.title}</h2><p>${P.summary}</p></div>`;
  h += `<nav class="pj-route-nav" aria-label="Partes del proyecto">${P.phases.map((f,i)=>`<button type="button" data-go="f${i+1}"><b>${i+1}</b><span>${f.name}</span><small>${pjRango(f)}</small><em>${pjPts(f)?pjPts(f)+' puntos':'Sin punteo'}</em></button>`).join('')}</nav>`;
  h += `<div class="pband"><h2>Objetivo</h2></div><div class="pj-wide">
    <div class="pj-hero">${pjCover(P)}<div><h3>Objetivo General del Proyecto</h3><p>${P.goal}</p></div></div>
    <div class="pj-question">${pjIco('ask')}<div><h4>Pregunta guía</h4><p>${x.pregunta}</p></div></div>
    <div class="pj-cards">${card('flag','Reto o situación motivadora',`<p>${x.reto}</p>`)}${card('box','Producto final',`<p>${x.producto}</p>`,'main')}${card('spark','Gran idea',`<p>${x.idea}</p>`)}${card('globe','Enfoque IB',`<p>${x.ib}</p>`)}${card('tool','Herramientas y plataformas',`<p>${x.herramientas}</p>`,'wide')}${card('check','Evaluación',`<p>${x.evaluacion}</p><ul class="pj-pts">${P.phases.filter(pjPts).map(f=>`<li>${f.name}<b>${pjPts(f)} pts</b></li>`).join('')}<li class="sum">Total<b>${total} pts</b></li></ul>`,'wide')}</div></div>`;
  P.phases.forEach((f,k)=>{
    h += `<div class="pband" id="f${k+1}"><h2>FASE ${['I','II','III','IV'][k]}: ${f.name}</h2></div><div class="pj-wide">
      <p class="pj-goal"><b>Objetivo:</b> ${f.goal}</p>
      <h3 class="pj-sub">Instrucciones y evidencias</h3>
      <ol class="pj-weeks">${f.weeks.map(w=>`<li><div class="pj-wn"><small>Semana</small><b>${w.n}</b></div><div><h4>${w.tarea}</h4><small class="pj-grado">Semana ${w.grado} del grado</small><p>${w.body}</p><p class="pj-evid">${pjIco('check')}<span><b>Evidencia:</b> ${w.evid}</span></p></div></li>`).join('')}</ol>
      ${PJX.exampleBlock(f.ex)}
      ${pjRubric(f)}</div>`;
  });
  h += `<div class="pband"><h2>GALERÍA DE EVIDENCIAS</h2></div><div class="pcol">${emb?'<p class="pj-galnote">Las fotos de este proyecto están en el menú <b>Proyectos</b>, en «Galería de Evidencias».</p>':`<a class="gbtn" href="${ctx.href(P.gallery)}">Ir a la Galería</a>`}</div></div>`;
  return {html:h,mount(root){
    $$('[data-go]',root).forEach(b=>b.addEventListener('click',()=>{
      const t=root.querySelector('#'+b.dataset.go);
      if(t) window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-(document.body.classList.contains('embed')?0:68),behavior:'smooth'});
    }));
    PJX.mountExamples(root);
  }};
}

function projectsPage(P,ctx){
  return {html:`<div class="pj-list">${P.projects.map((p,i)=>`<a class="pj-item" href="${ctx.href(p.id)}">${pjCover(p)}<span class="pj-num">${p.n}</span><div><small>${ORD[i]} unidad</small><h3>${p.title}</h3><p>${p.ask}</p><span class="pj-go">Entrar al proyecto</span></div></a>`).join('')}</div>`,mount(){}};
}


function galleryPage(P,ctx){
  const tiles = [1,2,3,4,5,6].map(k=>`<div class="gt">Espacio para evidencia ${k}</div>`).join('');
  return {html:`<div class="gal"><p class="j">Fotografías y capturas del trabajo realizado por los estudiantes durante el proyecto.</p><div class="gg">${tiles}</div><a class="gbtn line" href="${ctx.href(P.project)}">Volver al proyecto</a></div>`,mount(){}};
}

const ORD = ['1ra','2da','3ra'];

function unitPage(P,ctx){
  const rows = P.weeks.map(w=>`<div class="wk"><a class="c" href="${ctx.href(w.id)}" aria-label="Semana ${w.n}">${w.n}</a><div class="wk-r"><div class="wh" role="button" tabindex="0"><h2>Semana ${w.n}</h2><span class="chev"></span></div><hr><div class="wb"><p><a href="${ctx.href(w.id)}"><b>${w.title}</b></a></p><p>${w.summary}</p></div></div></div>`).join('');
  return {html:`<div class="wklist">${rows}</div>`,mount(root){
    $$('.wh',root).forEach(wh=>{const wb=wh.parentElement.querySelector('.wb');const tg=()=>{wb.classList.toggle('open');wh.classList.toggle('open')};wh.addEventListener('click',tg);wh.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}})});
  }};
}

function contentsPage(P,ctx){
  const S=ctx.site;
  return {html:`<div class="circles big">${S.units.map((u,i)=>`<a class="ci" href="${ctx.href(u.id)}"><span class="c">${i+1}</span><span class="lb">${ORD[i]} unidad</span></a>`).join('')}</div>`,mount(){}};
}

const SVG_TELESCOPE = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-32 50 42)"><rect x="22" y="32" width="56" height="16" rx="3"/><rect x="10" y="29" width="12" height="22" rx="3"/><rect x="78" y="28" width="9" height="24" rx="3"/></g><rect x="44" y="50" width="12" height="9" rx="1"/><path d="M50 59 L40 92 M50 59 L50 92 M50 59 L60 92"/></svg>';
const SVG_STAR = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"><polygon points="50,11 61,38 90,38 67,56 76,86 50,68 24,86 33,56 10,38 39,38"/></svg>';
const SVG_PEOPLE = '<svg viewBox="0 0 120 120" fill="none" stroke="#30343f" stroke-width="12" stroke-linejoin="round"><circle cx="78" cy="34" r="18"/><path d="M48 92 V86 a30 30 0 0 1 60 0 V92 Z"/><circle cx="40" cy="62" r="16"/><path d="M12 112 V106 a28 28 0 0 1 56 0 V112 Z"/></svg>';

function homePage(P,ctx){
  return {html:`<section class="welcome"><div class="wh" role="button" tabindex="0"><h2>¡Bienvenidos a nuestro espacio digital educativo!</h2><span class="chev"></span></div><hr><div class="wb"><p>Aquí encontrarás los contenidos de cada semana, las prácticas, los proyectos ABP de cada unidad y actividades para repasar.</p></div></section>
  <section class="vm">
    <div class="vm-i"><div class="c">${SVG_TELESCOPE}</div><h3>Visión</h3><p>Ser una institución educativa líder en el oriente del país, reconocida por formar estudiantes éticos, autónomos, emprendedores y líderes, mediante una propuesta pedagógica innovadora que integra metodologías ágiles, inteligencia emocional, inteligencia artificial, robótica, experimentación e investigación científica.</p></div>
    <div class="vm-i"><div class="c">${SVG_STAR}</div><h3>Misión</h3><p>Brindar una educación de excelencia que forme estudiantes íntegros, autónomos y emprendedores a través de un modelo innovador que integra metodologías ágiles, inteligencia artificial y robótica.</p><p>Como institución líder en innovación metodológica, ofrecemos un enfoque moderno, flexible y efectivo de enseñanza-aprendizaje que prepara a nuestros estudiantes para enfrentar con éxito los retos del mundo actual.</p></div>
  </section>
  <section class="perfil"><h2>Perfil del Estudiante</h2><p>Al terminar el curso de Laboratorio I, el estudiante de 4to Bachillerato en Computación:</p><hr>
    <div class="perfil-g"><div><ul class="sq">
      <li>Administra información (la almacena, procesa y difunde) con herramientas de productividad de forma eficiente y segura.</li>
      <li>Organiza y analiza datos para tomar decisiones y comunicar los resultados de proyectos tecnológicos y de robótica.</li>
      <li>Evalúa críticamente la información y actúa con ética en el manejo de datos personales y confidenciales.</li>
    </ul><p class="vals"><b>Valores:</b> seguridad en sí mismos, empatía, liderazgo, trabajo en equipo, conciencia ambiental, conciencia social, creatividad y pensamiento crítico.</p></div><div class="pi">${SVG_PEOPLE}</div></div></section>`,
  mount(root){
    const wh=$('.wh',root), wb=$('.wb',root);
    const tg=()=>{wb.classList.toggle('open');wh.classList.toggle('open')};
    wh.addEventListener('click',tg);
    wh.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}});
  }};
}

function gamesPage(P,ctx){
  const S=ctx.site;
  const list = S.units.map(u=>`<h3 style="margin-top:18px;color:${u.color}">${u.label} · ${u.name}</h3><div class="chips" style="margin-top:6px">${u.weeks.filter(w=>w.games.length).map(w=>ctx.mode==='site'?`<a class="btn line sm" href="${ctx.href(w.id)}#actividad-interactiva" style="font-family:inherit">S${w.n} · ${w.games.join(' · ')}</a>`:`<span class="btn line sm" style="font-family:inherit">S${w.n} · ${w.games.join(' · ')}</span>`).join('')}</div>`).join('');
  return {html:`<div class="note"><b class="t">Retos extra</b>Estas actividades interactivas no pertenecen a una semana específica: úsalas como calentamiento o repaso antes de un examen.</div>${P.games.map(gameBlock).join('')}${ctx.mode==='site'?`<h2 class="section-title">Actividades interactivas por semana</h2>${list}`:''}`,mount(root){mountGames(root,P.games)}};
}

function glossaryPage(P,ctx){
  return {html:`<input class="search" id="gq" type="search" placeholder="Buscar término (ej. celda, macro, patrón…)" aria-label="Buscar"><div class="gl" id="gl">${P.terms.map(t=>`<div data-k="${(t[0]+' '+t[1]).toLowerCase()}"><b>${t[0]}</b><small>${t[2]}</small>${t[1]}</div>`).join('')}</div><p id="gn" style="display:none;color:var(--muted);text-align:center">No se encontró ese término.</p>`,mount(root){
    const q=$('#gq',root);q.addEventListener('input',()=>{const v=q.value.toLowerCase().trim();let n=0;$$('#gl div',root).forEach(d=>{const s=!v||d.dataset.k.includes(v);d.style.display=s?'':'none';if(s)n++});$('#gn',root).style.display=n?'none':'block'});
  }};
}

const TYPES={contents:contentsPage,week:weekPage,project:projectPage,gallery:galleryPage,projects:projectsPage,unit:unitPage,home:homePage,games:gamesPage,glossary:glossaryPage};

/* ---------------- Marco del sitio ---------------- */
function navHTML(S,ctx,P){
  const on = (id,types)=>(P.id===id||P.parent===id||(types&&types.includes(P.type)))?' on':'';
  const items = [`<div class="item"><a class="top${on('index')}" href="${ctx.href('index')}">Inicio</a></div>`];
  items.push(`<div class="item has"><a class="top${on('contenidos',['contents','unit','week'])}" href="${ctx.href('contenidos')}">Contenidos</a><div class="drop">${S.units.map(u=>`<a class="${P.unitId===u.id||P.id===u.id?'on':''}" href="${ctx.href(u.id)}">${u.label}</a>`).join('')}</div></div>`);
  items.push(`<div class="item has"><a class="top${on('proyectos',['projects','project','gallery'])}" href="${ctx.href('proyectos')}">Proyectos</a><div class="drop">${S.projects.map(p=>`<a class="${P.id===p.id?'on':''}" href="${ctx.href(p.id)}">Proyecto U${p.n}</a><a class="${P.id===p.gallery?'on':''}" href="${ctx.href(p.gallery)}">Galería de Evidencias U${p.n}</a>`).join('')}</div></div>`);
  return items.join('');
}

function pagerHTML(P,ctx){
  if(P.type!=='week') return '';
  const u=ctx.site.units.find(x=>x.id===P.unitId), k=u.weeks.findIndex(w=>w.id===P.id);
  const prev=u.weeks[k-1], next=u.weeks[k+1], nu=ctx.site.units[ctx.site.units.indexOf(u)+1];
  const card=(cls,href,lab,tit)=>`<a class="pg ${cls}" href="${href}"><span class="pg-l">${lab}</span><span class="pg-t">${tit}</span></a>`;
  const L = prev ? card('prev',ctx.href(prev.id),'← Semana anterior',`Semana ${prev.n}: ${prev.title}`)
                 : card('prev',ctx.href(u.id),'← Volver',`${u.label}: todas las semanas`);
  const R = next ? card('next',ctx.href(next.id),'Semana siguiente →',`Semana ${next.n}: ${next.title}`)
         : nu ? card('next end',ctx.href(nu.id),'Siguiente unidad →',`${nu.label}: ${nu.name}`)
              : card('next end',ctx.href('proyectos'),'Continuar →','Proyectos');
  return `<nav class="pgr" aria-label="Cambiar de semana">${L}${R}</nav>`;
}

function heroText(P){
  switch(P.type){
    case 'home': return {h:'Laboratorio I',it:true,tag:'EduTEC'};
    case 'week': return {h:'Semana '+P.n};
    case 'unit': return {h:'Semanas de Trabajo',it:true};
    case 'contents': return {h:'Unidades',it:true};
    case 'projects': return {h:'Unidades',it:true};
    case 'project': return {h:P.title,it:true,tag:P.summary};
    case 'gallery': return {h:P.title,it:true};
    case 'games': return {h:'Actividades interactivas'};
    default: return {h:P.title};
  }
}
let LOGO_SRC=null;
function logoImg(cls,fallback){
  if(!LOGO_SRC) return fallback.includes('remove')?'':'<div class="wordmark">LICEO TEC</div>';
  return `<img class="${cls}" src="${LOGO_SRC}" alt="Liceo TEC" onerror="${fallback}">`;
}
function bandHTML(P,ctx){
  switch(P.type){
    case 'home': return `<section class="band logo-band">${logoImg('band-logo',"this.outerHTML='<div class=&quot;wordmark&quot;>LICEO TEC</div>'")}</section>`;
    case 'week': return `<section class="band"><h2>${P.title}</h2></section>`;
    case 'project': return '';
    case 'gallery': return `<section class="band"><p class="it">Evidencias del proyecto de la unidad ${P.n}</p></section>`;
    case 'unit': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a cada sesión de clases!</p></section>`;
    case 'contents': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a la unidad correspondiente!</p></section>`;
    case 'projects': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a los proyectos!</p></section>`;
    default: return `<section class="band"><h2>${P.title}</h2></section>`;
  }
}

function render(P,site,mode){
  const ctx={site,mode,href:id=>id==='index'?'index.html':id+'.html'};
  LOGO_SRC=site.logo||null;
  const comp=TYPES[P.type](P,ctx);
  const app=document.getElementById('app');
  if(mode==='embed'){
    document.body.classList.add('embed');
    app.innerHTML=`<div class="wrap${P.type==='project'?' full':''}">${comp.html}</div>`;
    comp.mount(app); return;
  }
  const ht=heroText(P);
  document.title = (P.type==='home'?'':P.title+' · ')+site.title;
  app.innerHTML=`<header class="site-header" id="hdr"><div class="in"><button class="burger" aria-label="Menú"><span></span><span></span><span></span></button><a class="brand" href="${ctx.href('index')}">${logoImg('hd-logo',"this.remove()")}<span>${site.shortTitle}</span></a><nav class="nav">${navHTML(site,ctx,P)}</nav></div></header>
  <section class="hero"><div class="in"><h1${ht.it?' class="it"':''}>${ht.h}</h1><span class="bar"></span>${ht.tag?`<p class="tag">${ht.tag}</p>`:''}</div></section>${bandHTML(P,ctx)}
  <main class="wrap${P.type==='unit'?' wide':''}${P.type==='home'?' home':''}${P.type==='project'?' full':''}">${comp.html}</main>
  <footer class="site-footer"><div class="fbs"><a class="fb" href="${ctx.href('index')}">Página Principal</a><a class="fb" href="${ctx.href('contenidos')}">Unidades de Trabajo</a></div></footer>`;
  const hdr=$('#hdr',app), nav=$('.nav',app);
  const sync=()=>hdr.classList.toggle('solid',window.scrollY>40||nav.classList.contains('open'));
  window.addEventListener('scroll',sync,{passive:true});
  $('.burger',app).addEventListener('click',()=>{nav.classList.toggle('open');sync()});
  sync();
  comp.mount(app);
}

window.RST={render};
})();
