/* Phones: no menu bar. Tap your hero for the menu; fight buttons come up by the thumbs when an enemy is near.
   Everything here is only on screen when ui.phone() says so (see hud.js); css/phone.css does the rest. */
(function(){ 'use strict'; const SS=window.SS, ui=SS.ui; if(typeof document==='undefined') return;
const el=SS.el, esc=s=>ui.esc(s), E=SS.engine; let R=null, X={}, last={}, aim=null, line=0, ring=null;
const set=(k,v,f)=>{ if(last[k]!==v){ last[k]=v; f(); } };
const icon=(kind,id)=>{ let c=ui.art(kind,id); if(c&&c.c) c=c.c; return c?ui.cv(c):el('span','ph-no','•'); };
const round=(cls,label,pic,fn)=>{ const b=el('button','ph-b hit '+(cls||'')); b.setAttribute('aria-label',label); b.append(pic); b.onclick=e=>{ e.stopPropagation(); ui.tooltip.hide(); b.blur(); fn(); tick(); }; return b; };

/* ---------- the menu around the hero ---------- */
const rest=()=>E.inCombat()?ui.toast('Enemies are near. You cannot rest.'):SS.survival.rest();
const MENU=[['inventory','Bag'],['character','Hero',p=>p.statPts],['skills','Skills',p=>p.skillPts],['journal','Journal'],['map','Map'],['rest','Rest',0,rest],['wait','Wait',0,()=>E.playerWait()],['search','Search',0,()=>E.search()],['settings','Settings']];
ui.ring=function(){ const G=SS.G; if(!G||!G.player||G.over||ui.modalOpen()) return; if(E.busy) E.stop(); const m=ring=ui.modal('ph-ring',{onClose:()=>{ ring=null; }}); m.el.setAttribute('role','menu'); m.el.onclick=()=>m.close();
  function draw(){ m.el.innerHTML=''; const W=innerWidth, H=innerHeight, size=H<330?50:60, rx=Math.min(190,W/2-size/2-10), ry=Math.min(W>H?132:172,(H-size-30)/2), cx=W/2, cy=Math.min(H/2,H-ry-size/2-22); m.el.style.setProperty('--y',H/2+'px');
    MENU.forEach(([id,name,n,act],i)=>{ const a=-Math.PI/2+i*2*Math.PI/MENU.length, b=round('ph-m',name,icon('uiIcon',id),()=>{ m.close(); if(act) act(); else ui.openPanel(id); }), k=n&&n(G.player); b.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(cx+Math.cos(a)*rx-size/2)+'px;top:'+(cy+Math.sin(a)*ry-size/2)+'px'; b.append(el('em','',name)); if(k>0) b.append(el('s','',k)); m.el.append(b); }); }
  m.draw=draw; draw(); try{ SS.audio.sfx('panel'); }catch(e){} };

/* a tap on your own hero opens the menu; what lies underfoot has a button of its own */
ui.heroTap=(px,py)=>{ const G=SS.G, p=G&&G.player; if(!ui.phone()||!p||G.over||G.targeting||E.busy) return false; const s=SS.render.worldToScreen((p.x+.5)*32,(p.y+.25)*32); if(Math.hypot(px-s[0],py-s[1])>27) return false; ui.ring(); return true; };

/* ---------- the enemy the big button is for ---------- */
const foes=()=>SS.G.map.actors.filter(a=>a.faction==='hostile'&&!a.dead&&E.visible(a.x,a.y));
function target(l){ const p=SS.G.player; if(aim&&l.includes(aim)) return aim; return aim=l.slice().sort((a,b)=>SS.dist(p,a)-SS.dist(p,b)||a.hp-b.hp)[0]||null; }
SS.onView('attack',e=>{ if(SS.G&&e.att===SS.G.player&&e.def) aim=e.def; }); SS.onView('move',e=>{ if(SS.G&&e.actor===SS.G.player) aim=null; });

/* ---------- build ---------- */
function build(){ R=el('div'); R.id='ph'; document.getElementById('hud').append(R); last={}; X={};
  X.v=el('button','ph-v hit','<span class="ph-face"></span><span class="ph-bars"><i class="hp"><b></b><u></u></i><i class="en"><b></b><u></u></i></span>'); X.v.setAttribute('aria-label','Menu'); X.v.onclick=()=>{ X.v.blur(); ui.ring(); };
  X.goal=el('button','ph-goal hit'); X.goal.onclick=()=>{ X.goal.blur(); ui.openPanel('journal'); };
  X.log=el('div','ph-log'); X.right=el('div','ph-right'); X.left=el('div','ph-left'); X.foe=el('div','ph-foe'); X.under=el('div','ph-under'); R.append(X.v,X.goal,X.log,X.right,X.left,X.foe,X.under); }

const ARC=[[180,84],[135,88],[90,84],[180,148],[157,150],[135,150],[113,150],[90,148]];
function buttons(p,G){ const hb=p.hotbar||[], sk=[], it=[]; hb.forEach((v,i)=>{ if(typeof v==='string') sk.push([v,i]); else if(v&&v.item){ const n=ui.hud.count(v.item), w=ui.hud.worn(v.item); if(n&&!w) it.push([v.item,i,n]); } });
  const main=p.equip&&p.equip.main;
  set('right',JSON.stringify([main&&main.id,G.targeting,sk.map(([v])=>{ const d=SS.DATA.skills[v]||{}; return [v,Math.ceil((p.cds||{})[v]||0),p.en<(d.energy||0)]; })]),()=>{ X.right.innerHTML='';
    X.right.append(round('ph-big'+(G.targeting?' on':''),G.targeting?'Use on this enemy':'Attack',G.targeting?icon('skillIcon',G.targeting):main?icon('itemIcon',main.id):icon('uiIcon','skills'),()=>{ const t=target(foes()); if(t) E.playerClick(t.x,t.y); }));
    sk.slice(0,8).forEach(([v,i],k)=>{ const d=SS.DATA.skills[v]||{}, cd=Math.ceil((p.cds||{})[v]||0), b=round('ph-s'+(G.targeting===v?' on':'')+(cd||p.en<(d.energy||0)?' off':''),d.name||v,icon('skillIcon',v),()=>ui.hud.useSlot(i)), [a,r]=ARC[k]; b.style.right=61-Math.cos(a*Math.PI/180)*r-27+'px'; b.style.bottom=59+Math.sin(a*Math.PI/180)*r-27+'px'; if(cd) b.append(el('u','',cd)); else if(d.energy) b.append(el('small','',d.energy)); X.right.append(b); }); });
  set('left',JSON.stringify(it),()=>{ X.left.innerHTML=''; X.left.append(round('','Wait a turn',icon('uiIcon','wait'),()=>E.playerWait())); it.slice(0,5).forEach(([id,i,n])=>{ const b=round('',(SS.DATA.items[id]||{}).name||id,icon('itemIcon',id),()=>ui.hud.useSlot(i)); if(n>1) b.append(el('s','',n)); X.left.append(b); }); }); }

function tick(){ const G=SS.G, on=!!(ui.phone()&&G&&G.player&&G.map); if(!R||!R.isConnected){ if(!on||!document.getElementById('hud')) return; build(); } set('on',on,()=>R.classList.toggle('hidden',!on)); if(!on) return; const p=G.player, l=foes(), open=ui.modalOpen(), near=l.some(a=>SS.dist(p,a)<=6||a.ai&&a.ai.state==='alert'), fight=(near||!!G.targeting)&&!open;
  if(ring&&(p.dead||G.over)) ring.close();
  set('face',[p.uid,p.level,JSON.stringify(p.look||''),p.look?Object.values(p.equip||{}).map(i=>i&&i.id).join():''].join(),()=>{ const f=X.v.firstChild; f.innerHTML=''; const own=!!p.look&&p.own, c=own?ui.art('actor',Object.assign({},p,{dead:false,down:null}),0):ui.art('portrait',p.portrait||p.classId), k=c&&(c.c||c); if(k) f.append(own?ui.headOf(k,p):ui.cv(k)); f.classList.toggle('own',own); });
  set('pts',(p.statPts||0)+(p.skillPts||0),()=>{ const o=X.v.querySelector('s'); if(o) o.remove(); const n=(p.statPts||0)+(p.skillPts||0); if(n) X.v.append(el('s','',n)); });
  const cap=Math.max(1,p.maxHp||1), full=Math.max(cap,p.baseMaxHp||cap), [h,n]=X.v.querySelectorAll('i');
  set('hp',[Math.ceil(p.hp),cap,full].join(),()=>{ h.firstChild.style.width=SS.clamp(p.hp/full*100,0,100)+'%'; h.lastChild.textContent=Math.max(0,Math.ceil(p.hp))+' / '+Math.round(cap); h.classList.toggle('low',p.hp<cap*.3); });
  set('en',Math.floor(p.en)+','+p.maxEn,()=>{ n.firstChild.style.width=SS.clamp(p.en/(p.maxEn||1)*100,0,100)+'%'; n.lastChild.textContent=Math.floor(p.en)+' / '+Math.round(p.maxEn); });
  const q=ui.hud.goal; set('goal',q&&!fight?q.id+q.text:'',()=>{ X.goal.classList.toggle('hidden',!q||fight); if(q) X.goal.innerHTML='<b>'+esc(q.name)+'</b>'+ui.hud.brief(q.text); });
  // the last thing that happened stays for a moment
  const L=G.log||[], z=L[L.length-1]; set('log',(p._ln||0)+'|'+L.length+'|'+JSON.stringify(z||''),()=>{ line=Date.now()+4500; X.log.innerHTML=L.slice(-2).map(t=>'<div>'+(typeof t==='string'?t:t.html||t.text||'')+'</div>').join(''); }); set('say',Date.now()<line&&!open,()=>X.log.classList.toggle('gone',!(Date.now()<line&&!open)));
  set('fight',fight,()=>R.classList.toggle('fight',fight)); if(fight) buttons(p,G);
  const t=fight?target(l):null; set('foe',t?[t.uid,Math.ceil(t.hp),t.maxHp,G.targeting,t.ai&&t.ai.state].join():'',()=>{ X.foe.classList.toggle('hidden',!t); if(t) X.foe.innerHTML='<b>'+esc(t.name)+'</b><i><b style="width:'+SS.clamp(t.hp/t.maxHp*100,0,100)+'%"></b></i>'+Math.max(0,Math.ceil(t.hp))+' / '+Math.round(t.maxHp)+(t.ai&&t.ai.state!=='alert'?', '+(t.ai.state==='sleep'?'asleep':'unaware'):''); });
  if(t){ const c=SS.render.worldToScreen((t.x+.5)*32,t.y*32); X.foe.style.visibility=c[0]<0||c[0]>innerWidth||c[1]<40||c[1]>innerHeight?'hidden':''; const s=SS.render.worldToScreen((t.x+(t.x<p.x?0:1))*32,t.y*32), w=X.foe.offsetWidth, x=t.x<p.x?s[0]-w-8:s[0]+8; X.foe.style.transform='translate('+Math.round(SS.clamp(x,8,innerWidth-w-8))+'px,'+Math.round(SS.clamp(s[1]-26,78,innerHeight-70))+'px)'; }
  const u=!open&&!fight&&!E.busy?E.underfoot():''; set('under',u,()=>{ X.under.innerHTML=''; if(u){ const b=el('button','btn hit',u); b.onclick=()=>{ b.blur(); E.playerClick(p.x,p.y); tick(); }; X.under.append(b); } }); }
setInterval(()=>{ try{ tick(); }catch(e){ console.error(e); } },120);
SS.onView('turn',()=>setTimeout(()=>{ try{ tick(); }catch(e){} },15));
addEventListener('resize',()=>{ if(ring) ring.draw(); });
})();
