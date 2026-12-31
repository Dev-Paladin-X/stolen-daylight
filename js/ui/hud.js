(function(){ 'use strict';
const SS=window.SS; const ui=SS.ui=SS.ui||{}; const hud=ui.hud={};
const $=(t,c,h)=>{const e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e;};
const root=()=>document.getElementById('ui')||document.body;
const esc=ui.esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* a phone is a touch screen with a short side; tablets and computers keep the bar. ?phone in the address forces it, for testing */
const small=()=>/[?&]phone\b/.test(location.search)?Math.min(innerWidth,innerHeight)<600:matchMedia('(pointer: coarse)').matches&&(innerWidth<600||Math.min(screen.width,screen.height)<600);
ui.phone=()=>typeof document!=='undefined'&&document.documentElement.classList.contains('phone');
if(typeof document!=='undefined'&&typeof matchMedia!=='undefined'){ const see=()=>document.documentElement.classList.toggle('phone',small()); see(); addEventListener('resize',see); }
// head and shoulders of a hero drawn from their own look
ui.headOf=(c,h)=>{ const k=document.createElement('canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data; let top=0; find:for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(d[(j*c.width+i)*4+3]>200){top=j;break find;} k.width=k.height=24; k.className='px'; k.getContext('2d').drawImage(c,Math.round(c.width/2)-11,Math.max(0,top-2),24,24,0,0,24,24); return k; };
/* cached art canvases can only live in one parent, so clone them */
ui.cv=function(src,w,h){ const c=$('canvas','px'); if(!src){c.width=c.height=1;return c;}
  c.width=src.width;c.height=src.height; c.getContext('2d').drawImage(src,0,0); if(w)c.style.width=w+'px'; if(h)c.style.height=h+'px'; return c; };
const art=ui.art=function(fn,...a){ try{ return SS.art&&SS.art[fn]?SS.art[fn](...a):null; }catch(e){ return null; } };

/* ---------- modal stack ---------- */
const stack=ui._modals=[];
ui.modal=function(cls,o){ o=o||{}; const el=$('div','modal '+(cls||'')); root().appendChild(el);
  const m={el,o,closed:false,close(){ if(m.closed)return; m.closed=true; const i=stack.indexOf(m); if(i>=0)stack.splice(i,1); el.remove(); ui.tooltip.hide(); if(o.onClose)o.onClose(); }};
  stack.push(m); return m; };
ui.modalOpen=function(){ if(stack.length||ui.panelOpen)return true; if(typeof document==='undefined')return false; return !!document.querySelector('#ui .modal:not(.hidden)'); };
if(typeof document!=='undefined'&&window.addEventListener) window.addEventListener('keydown',e=>{
  const m=stack[stack.length-1]; if(!m)return;
  if(e.target&&e.target.tagName==='INPUT'&&e.key!=='Escape'&&e.key!=='Enter'){ e.stopImmediatePropagation(); return; }
  if(m.o.onKey&&m.o.onKey(e)){ e.preventDefault(); e.stopImmediatePropagation(); return; }
  if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); if(m.o.onEsc)m.o.onEsc(); else if(!m.o.noEsc)m.close(); return; }
  if(e.key!=='Tab'&&e.key!=='Enter'&&e.key!==' '&&!e.metaKey&&!e.ctrlKey)e.stopImmediatePropagation();
  else if(e.key!=='Tab')e.stopPropagation();
},true);

/* ---------- tooltip / toast / title ---------- */
let tip;
ui.tooltip={ show(html,x,y){ if(!tip||!tip.isConnected){tip=$('div','tooltip');root().appendChild(tip);} tip.innerHTML=html; tip.style.display='block';
    const w=tip.offsetWidth,h=tip.offsetHeight; let L=x+16,T=y+16; if(L+w>innerWidth-6)L=x-w-12; if(T+h>innerHeight-6)T=y-h-12; tip.style.left=Math.max(4,L)+'px'; tip.style.top=Math.max(4,T)+'px'; },
  hide(){ if(tip)tip.style.display='none'; } };
ui.tip=function(el,html){ const f=e=>{const h=typeof html==='function'?html():html; if(h)ui.tooltip.show(h,e.clientX,e.clientY);};
  el.addEventListener('mouseenter',f); el.addEventListener('mousemove',f); el.addEventListener('mouseleave',()=>ui.tooltip.hide()); return el; };
let toastEl,locEl;
ui.toast=function(t){ if(!toastEl||!toastEl.isConnected){toastEl=$('div');toastEl.id='hud-toast';root().appendChild(toastEl);} const d=$('div','',t); toastEl.appendChild(d); while(toastEl.children.length>4)toastEl.firstChild.remove(); setTimeout(()=>d.remove(),2800); };
ui.locationTitle=function(n){ if(!n)return; if(!locEl||!locEl.isConnected){locEl=$('div');locEl.id='hud-loc';root().appendChild(locEl);} locEl.className=''; locEl.innerHTML='<span>'+esc(n)+'</span>'; void locEl.offsetWidth; locEl.className='show'; };

ui.skillTip=function(id){ const d=SS.DATA.skills&&SS.DATA.skills[id]; if(!d)return ''; const p=SS.G&&SS.G.player;
  let h='<h4>'+esc(d.name)+'</h4><div>'+(d.desc||'')+'</div>';
  if(d.passive)h+='<div class="dimtxt">Passive</div>'; else h+='<div class="dimtxt" style="margin-top:5px">Energy <b>'+(d.energy||0)+'</b> &nbsp; Cooldown <b>'+(d.cd||0)+'</b> &nbsp; Range <b>'+(!d.range?'self':d.range===1?'melee':d.range)+'</b></div>';
  if(d.weapon)h+='<div class="dimtxt">Requires: '+[].concat(d.weapon).join(', ')+'</div>';
  if(p&&!d.passive){const c=can(id); if(c&&!c.ok&&c.why)h+='<div class="bad">'+esc(c.why)+'</div>';} return h; };
function can(id){ try{ return SS.skills.canUse(SS.G.player,id); }catch(e){ return {ok:true}; } }
function itemOf(id){ const p=SS.G.player; return (p.inv||[]).find(i=>i.id===id); }
function count(id){ return (SS.G.player.inv||[]).reduce((n,i)=>n+(i.id===id?(i.qty||1):0),0); }

/* ---------- build ---------- */
let R=null,E={},last={};
const FALL={inventory:'⚱',character:'☥',skills:'✦',journal:'✎',map:'⚑',rest:'☾',wait:'⧗',settings:'⚙',minimap:'▦'};
function mbtn(name,label,key,fn){ const b=$('button','btn slot mbtn'); b.tabIndex=-1; const c=art('uiIcon',name); if(c){ const k=ui.cv(c,24,24); b.appendChild(k);} else {b.textContent=FALL[name]||'•';b.style.padding='0';}
  b.setAttribute('aria-label',label); b.onclick=()=>{ui.tooltip.hide();fn();b.blur();}; ui.tip(b,'<b>'+label+'</b>'+(key?' <kbd>'+key+'</kbd>':'')); return b; }
const panel=n=>()=>{ if(ui.openPanel)ui.openPanel(n); };
hud.init=function(r){ R=$('div'); R.id='hud'; (r||root()).appendChild(R); last={}; E={};
  const add=(id,cls,par)=>{const e=$('div',cls||'');e.id=id;(par||R).appendChild(e);return e;};
  E.quests=add('hud-quests'); E.status=add('hud-status'); E.clock=add('hud-clock'); E.log=add('hud-log');
  E.mini=add('hud-mini','panel hidden'); E.miniC=$('canvas'); E.mini.appendChild(E.miniC);
  E.enemy=add('hud-enemy','panel hidden'); E.target=add('hud-target','hidden'); E.hint=add('hud-hint','hit hidden');
  const b=add('hud-bottom'); const l=$('div','panel hud-side l'),m=$('div','panel'),rr=$('div','panel hud-side r'); m.id='hud-main'; b.append(l,m,rr);
  E.bChar=mbtn('character','Character','C',panel('character')); E.bSk=mbtn('skills','Skills','K',panel('skills'));
  l.append(mbtn('inventory','Inventory','I',panel('inventory')),E.bChar,E.bSk,mbtn('journal','Journal','J',panel('journal')));
  rr.append(mbtn('map','Minimap','M',()=>hud.toggleMap()),mbtn('wait','Wait a turn','Space',()=>SS.engine.playerWait()),mbtn('rest','Rest','R',()=>{ if(SS.engine.inCombat&&SS.engine.inCombat())return ui.toast('Enemies are near. You cannot rest.'); SS.survival.rest(); }),mbtn('settings','Settings','Esc',panel('settings')));
  const bars=$('div','bars'); m.appendChild(bars);
  E.hp=$('div','bar hp hit','<i class="f"></i><i class="lost"></i><span></span>'); E.en=$('div','bar en hit','<i class="f"></i><span></span>'); bars.append(E.hp,E.en);
  ui.tip(E.hp,()=>'<b>Health</b><br>Untreated injuries lower the health you can recover. Bandages, splints and salves restore body parts.'); ui.tip(E.en,()=>'<b>Energy</b><br>Spent on skills. Returns slowly each turn, faster while resting.');
  const hb=$('div','hotbar'); m.appendChild(hb); E.slots=[];
  for(let i=0;i<10;i++){ const s=$('div','slot'); s.draggable=true; s.dataset.hotbar=i; hb.appendChild(s); E.slots.push(s);
    s.onclick=()=>hud.useSlot(i); s.oncontextmenu=e=>{e.preventDefault(); if(SS.G){SS.ops.run('hotbar',i,null);ui.tooltip.hide();hud.update();}};
    s.ondragstart=e=>{ const v=SS.G&&SS.G.player.hotbar[i]; if(!v)return e.preventDefault(); e.dataTransfer.setData('text/plain',JSON.stringify({slot:i})); };
    s.ondragover=e=>{e.preventDefault();s.classList.add('over');}; s.ondragleave=()=>s.classList.remove('over');
    s.ondrop=e=>{e.preventDefault();s.classList.remove('over');drop(i,e.dataTransfer.getData('text/plain')||'');};
    ui.tip(s,()=>{ const v=SS.G&&SS.G.player.hotbar[i]; if(!v)return '<span class="dimtxt">Empty slot. Drag a skill or consumable here.</span>'; const f='<div class="dimtxt">Right-click to clear</div>';
      if(typeof v==='string')return ui.skillTip(v)+f; const d=SS.DATA.items[v.item]||{}; return '<h4>'+esc(d.name||v.item)+'</h4>'+(d.desc||'')+'<div class="dimtxt">'+(worn(v.item)?'Equipped':'Carried: '+count(v.item))+'</div>'+f; }); }
  E.xp=$('div','xpbar hit','<i></i>'); m.appendChild(E.xp); ui.tip(E.xp,()=>{const p=SS.G&&SS.G.player;return p?'<b>Level '+p.level+'</b><br>Experience '+Math.floor(p.xp)+' / '+xpn(p):'';});
  if(hud._t)clearInterval(hud._t); hud._t=setInterval(()=>{ if(SS.G)hud.update(); },120); hud.update(); };
const brief=t=>{ t=String(t||'').replace(/<[^>]+>/g,''); const S=t.split(/(?<=[.!?])\s+/); let o=S[S.length-1]; if(o.length<18&&S.length>1)o=S[S.length-2]+' '+o; return o.length>110?o.slice(0,107).replace(/\s+\S*$/,'').replace(/[.,;:]+$/,'')+'...':o; };
const MAIN=/^(relay9|saints|orison|nighttrain|maker|daybreak)$/;
const worn=id=>Object.values(SS.G.player.equip||{}).some(i=>i&&i.id===id);
hud.brief=brief; hud.worn=worn; hud.count=id=>count(id);
const xpn=p=>{try{return Math.round(SS.combat.xpNext(p.level));}catch(e){return 100;}};
function drop(i,s){ if(!SS.G)return; let o=null; try{o=JSON.parse(s);}catch(e){ const m=/^(skill|item):(.+)$/.exec(s); o=m?{[m[1]]:m[2]}:{id:s}; }
  if(!o||typeof o!=='object')return;
  if(o.slot!=null){ SS.ops.run('swapHot',i,o.slot); }
  else { let sk=o.skill||o.skillId, it=o.item||o.itemId; const inv=o.uid!=null&&(SS.G.player.inv||[]).find(k=>k.uid===o.uid); if(inv)it=inv.id; if(it&&it.id)it=it.id;
    if(!sk&&!it&&o.id){ if(SS.DATA.skills[o.id])sk=o.id; else if(SS.DATA.items[o.id])it=o.id; }
    if(sk&&SS.DATA.skills[sk]){ if(SS.DATA.skills[sk].passive)return ui.toast('Passive skills are always active.'); SS.ops.run('hotbar',i,sk); }
    else if(it&&SS.DATA.items[it]){ if(!SS.DATA.items[it].use&&!SS.DATA.items[it].slot)return ui.toast('Only usable items fit here.'); SS.ops.run('hotbar',i,{item:it}); } }
  hud.update(); }
hud.useSlot=function(i){ const G=SS.G; if(!G||G.over)return; const v=G.player.hotbar[i]; if(!v)return;
  if(typeof v!=='string'){ const it=itemOf(v.item); if(!it)return ui.toast(worn(v.item)?'Already equipped.':'You have none left.'); SS.ops.run('useHeld',v.item); return; }
  if(G.targeting===v)return SS.engine.cancelTarget();
  const c=can(v); if(c&&!c.ok&&(G.player.cds[v]>0||G.player.en<(SS.DATA.skills[v].energy||0)))return ui.toast(esc(c.why||'Not ready.'));
  const d=SS.DATA.skills[v]; if(d.target==='self'||!d.target)SS.engine.useSkill(v,G.player.x,G.player.y); else SS.engine.beginTarget(v); };
let mini=false; hud.toggleMap=function(){ mini=!mini; if(E.mini)E.mini.classList.toggle('hidden',!mini); last.mini=null; hud.update(); };
function set(k,v,fn){ if(last[k]!==v){last[k]=v;fn();} }
function drawMini(){ const M=SS.G.map,p=SS.G.player,c=E.miniC,s=Math.max(2,Math.floor(190/Math.max(M.w,M.h))); c.width=M.w*s;c.height=M.h*s; const x=c.getContext('2d'); x.fillStyle='#0b090e';x.fillRect(0,0,c.width,c.height);
  const col={grass:'#3e4a2a',forest:'#35402a',dirt:'#4a3b2a',road:'#6d583c',mud:'#40352a',water:'#28465a',shallow:'#3b6074',bridge:'#7a6040',wood:'#614a30',void:'#0b090e',chasm:'#0b090e'};
  for(let j=0;j<M.h;j++)for(let i=0;i<M.w;i++){ const k=j*M.w+i; if(!M.seen[k])continue; const t=M.t[k]; x.fillStyle=t&&t.startsWith('w_')?'#77718a':col[t]||'#454350'; x.globalAlpha=M.vis[k]?1:.6; x.fillRect(i*s,j*s,s,s); } x.globalAlpha=1;
  const dot=(i,j,f,z)=>{x.fillStyle='#000';x.fillRect(i*s-1,j*s-1,s+z+2,s+z+2);x.fillStyle=f;x.fillRect(i*s,j*s,s+z,s+z);};
  for(const e of M.exits||[])if(M.seen[e.y*M.w+e.x])dot(e.x,e.y,'#e8c860',0);
  for(const a of M.actors||[])if(!a.dead&&M.vis[a.y*M.w+a.x])dot(a.x,a.y,a.faction==='hostile'?'#d8453a':'#74b862',0); for(const h of SS.party.heroes())if(h!==p)dot(h.x,h.y,SS.party.color(h),1); dot(p.x,p.y,'#fff',1); }
hud.update=function(){ if(!R||!R.isConnected)return; const G=SS.G; set('on',!!G,()=>R.classList.toggle('hidden',!G)); if(!G||!G.player)return; const p=G.player;
  const cap=Math.max(1,p.maxHp||1); const full=Math.max(cap,p.baseMaxHp||cap);
  set('hp',[Math.ceil(p.hp),cap,full].join(),()=>{const k=E.hp.children; k[0].style.width=SS.clamp(p.hp/full*100,0,100)+'%'; k[1].style.width=(1-cap/full)*100+'%'; k[2].textContent=Math.max(0,Math.ceil(p.hp))+' / '+Math.round(cap)+(full>cap?' ('+Math.round(full)+')':'');});
  set('en',Math.floor(p.en)+','+p.maxEn,()=>{E.en.children[0].style.width=SS.clamp(p.en/(p.maxEn||1)*100,0,100)+'%';E.en.children[1].textContent=Math.floor(p.en)+' / '+Math.round(p.maxEn);});
  set('xp',p.xp+','+p.level,()=>{E.xp.firstChild.style.width=SS.clamp(p.xp/xpn(p)*100,0,100)+'%';});
  badge(E.bChar,'b1',p.statPts||0); badge(E.bSk,'b2',p.skillPts||0);
  const hb=p.hotbar||[];
  for(let i=0;i<10;i++){ const v=hb[i],s=E.slots[i]; let sig='',cd=0,off=false,n='';
    if(typeof v==='string'){ const d=SS.DATA.skills[v]||{}; cd=Math.ceil((p.cds&&p.cds[v])||0); n=d.energy||''; const c=can(v); off=p.en<(d.energy||0)||!!(c&&!c.ok&&!/target|range|reach|sight/i.test(c.why||'')); sig=v; }
    else if(v&&v.item){ n=count(v.item); const w=worn(v.item); off=!n&&!w; if((SS.DATA.items[v.item]||{}).slot)n=''; sig='i:'+v.item+(w?'*':''); }
    set('s'+i,[sig,cd,off,n,G.targeting===v&&!!v].join('|'),()=>{ s.className='slot'+(off?' off':'')+(v&&G.targeting===v?' tgt':'')+(sig.endsWith('*')?' worn':''); s.innerHTML='<span class="n">'+(i+1)%10+'</span>';
      if(!v)return; const c=typeof v==='string'?art('skillIcon',v):art('itemIcon',v.item); if(c){ const k=ui.cv(c); if(typeof v==='string')k.style.width=k.style.height='38px'; s.appendChild(k); }
      if(n!=='')s.appendChild($('span','c',n)); if(cd>0)s.appendChild($('span','cd',cd)); }); }
  let fx=[]; try{fx=SS.survival.effects()||[];}catch(e){}
  set('fx',fx.map(f=>f.id+f.turns+f.kind+f.name).join(),()=>{ E.status.innerHTML=''; ui.tooltip.hide(); for(const f of fx){ const d=$('div','stat '+(f.kind||'')); const c=art('statusIcon',f.id); if(c)d.appendChild(ui.cv(c)); if(f.turns>0&&f.turns<999)d.appendChild($('em','',f.turns)); ui.tip(d,'<h4 class="'+(f.kind||'')+'">'+esc(f.name)+'</h4>'+(f.desc||'')+(f.turns>0&&f.turns<999?'<div class="dimtxt">'+f.turns+' turns left</div>':'')); E.status.appendChild(d);} });
  let qs=[]; try{qs=SS.quest.active()||[];}catch(e){} hud.goal=qs.slice().reverse().sort((a,b)=>MAIN.test(b.id)-MAIN.test(a.id))[0]||null;
  set('q',qs.map(q=>q.id+q.text).join('|'),()=>{E.quests.innerHTML=qs.slice().reverse().sort((a,b)=>MAIN.test(b.id)-MAIN.test(a.id)).slice(0,3).map(q=>'<div class="q"><b>'+esc(q.name)+'</b><span>'+brief(q.text)+'</span></div>').join('')+(qs.length>3?'<div class="dimtxt" style="font-size:12px">'+(qs.length-3)+' more in the journal</div>':'');});
  const L=G.log||[]; set('log',(p._ln||0)+'|'+L.length+'|'+JSON.stringify(L[L.length-1]||''),()=>{E.log.innerHTML=L.slice(-7).map((l,i,a)=>'<div'+(i<a.length-5?' class="old"':'')+'>'+(typeof l==='string'?l:l.html||l.text||'')+'</div>').join('');});
  const mn=Math.floor(G.minutes||0),h=Math.floor(mn/60)%24; set('clk',mn+(G.map?G.map.name:''),()=>{E.clock.innerHTML=esc(G.map&&G.map.name||'')+'<br><span class="dimtxt">Day '+(1+Math.floor(mn/1440))+', '+String(h).padStart(2,'0')+':'+String(mn%60).padStart(2,'0')+'</span>';});
  let foe=null; const hv=SS.render&&SS.render.hover; if(hv&&G.map&&!ui.modalOpen()){ try{ const a=SS.engine.actorAt(hv[0],hv[1]); if(a&&a!==p&&!a.dead&&SS.engine.visible(a.x,a.y))foe=a; }catch(e){} }
  set('foe',foe?[foe.uid,foe.hp,(foe.statuses||[]).map(s=>s.id+s.turns).join(),foe.ai&&foe.ai.state].join():'',()=>{ E.enemy.classList.toggle('hidden',!foe); if(!foe)return; const H=foe.faction==='hostile';
    E.enemy.innerHTML='<h4>'+esc(foe.name)+'</h4><div class="dimtxt">'+(H?'Level '+(foe.level||1)+(foe.ai&&foe.ai.state==='sleep'?', asleep':foe.ai&&foe.ai.state!=='alert'?', unaware':''):foe.kind==='player'?(foe.down?'Down. Click to help them up':'Level '+foe.level+' companion'):foe.faction==='ally'?'Ally':'Click to talk')+'</div>'+(H||foe.kind==='player'||foe.faction==='ally'?'<div class="bar hp"><i class="f" style="width:'+SS.clamp(foe.hp/foe.maxHp*100,0,100)+'%"></i><span>'+Math.max(0,Math.ceil(foe.hp))+' / '+Math.round(foe.maxHp)+'</span></div>':'')+((foe.statuses||[]).length?'<div class="sts">'+foe.statuses.map(s=>esc(s.id.replace(/_/g,' '))+(s.turns<999?' '+s.turns:'')).join(', ')+'</div>':''); });
  const t=G.targeting; set('tg',t||'',()=>{E.target.classList.toggle('hidden',!t); if(t){const d=SS.DATA.skills[t]||{};E.target.innerHTML='<span class="sk">'+esc(d.name||t)+'</span>: '+(ui.phone()?'tap an enemy, or the big button':'choose a target. Right-click or Esc cancels.');}});
  if(E.hint)hints(G,t);
  if(mini&&G.map)set('mini',[G.turn,p.x,p.y,G.mapId].join(),drawMini);
};
/* one-time control hints */
const HINTS={move:'<b>Move:</b> click a tile, or use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>',attack:'<b>Attack:</b> click an enemy. Skills are on <kbd>1</kbd> to <kbd>0</kbd>, then click a target',inventory:'<b>Inventory:</b> press <kbd>I</kbd> to equip, eat and use what you carry',rest:'<b>Rest:</b> press <kbd>R</kbd> when no enemy is near to recover health and energy'};
if(typeof matchMedia!=='undefined'&&matchMedia('(pointer: coarse)').matches) Object.assign(HINTS,{move:'<b>Move:</b> tap where you want to go. Tap a building to walk to its door. Pinch to zoom',attack:'<b>Attack:</b> tap an enemy. For a skill, tap it on the bar, then tap a target',inventory:'<b>Inventory:</b> tap the backpack to equip, eat and use what you carry',rest:'<b>Rest:</b> tap the tent when no enemy is near to recover health and energy'});
const PHONE={move:'<b>Move:</b> tap where you want to go. Pinch to zoom',attack:'<b>Attack:</b> tap an enemy, or the big button. Skills are around it',inventory:'<b>Menu:</b> tap your hero. Your things are in the bag',rest:'<b>Rest:</b> tap your hero, then the tent, when no enemy is near'};
let seen=null,steps=0,hint=null;
function load(){ if(seen)return; try{seen=JSON.parse(localStorage.getItem('daylight_hints'))||{};}catch(e){seen={};} }
function did(k){ load(); if(seen[k])return; seen[k]=1; try{localStorage.setItem('daylight_hints',JSON.stringify(seen));}catch(e){} }
function hints(G,t){ load(); if(ui.panelOpen==='inventory')did('inventory'); if(G.resting)did('rest'); const p=G.player; let k=null;
  if(!ui.modalOpen()&&!t&&!G.over){ const foe=(G.map.actors||[]).some(a=>a.faction==='hostile'&&!a.dead&&SS.engine.visible(a.x,a.y));
    k=!seen.move?'move':foe?(!seen.attack?'attack':null):!seen.rest&&p.hp<p.maxHp*.75?'rest':!seen.inventory&&steps>6?'inventory':null; }
  set('hint',k||'',()=>{ hint=k; E.hint.classList.toggle('hidden',!k); if(k){ E.hint.innerHTML=(ui.phone()?PHONE:HINTS)[k]+' '; const b=$('button','hx','Got it'); b.onclick=()=>{did(k);b.blur();hud.update();}; E.hint.appendChild(b); } }); }
if(SS.on){ SS.onView('move',e=>{ if(SS.G&&e.actor===SS.G.player){steps++;did('move');} }); SS.onView('attack',e=>{ if(SS.G&&e.att===SS.G.player)did('attack'); }); }
function badge(b,k,n){ set(k,n,()=>{const o=b.querySelector('.badge'); if(o)o.remove(); if(n>0)b.appendChild($('span','badge',n));}); }
if(SS.on){ SS.onView('levelup',()=>{ if(SS.G)ui.toast('<span class="gold">You reached level '+SS.G.player.level+'</span>'); }); }
})();
