/* The party: up to four heroes in one world. Loaded before the rules, which reach it through SS.party.
   One hero at a time is "in focus". SS.G.player, G.map, G.log and friends always mean the focused hero's, so rules
   written for one hero work for any of them: PT.as(hero, fn) borrows the focus for the length of fn.
   A solo game has a party of one and G.online unset, and then none of the turn-order rules below apply. */
(function(){ 'use strict'; const SS=window.SS;
const PT=SS.party={MAX:4,IDLE:60000,local:null};
const E=()=>SS.engine, on=()=>!!(SS.G&&SS.G.online&&!SS.replica);
PT.on=()=>!!(SS.G&&SS.G.online);
const each=(l,f)=>{ for(const x of l.slice()) f(x); };
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nm=h=>'<b>'+h.name+'</b>';

/* ---------- focus ---------- */
const MINE={targeting:['tgt',null],resting:['resting',false],restTurns:['restTurns',0],log:['log',null],turn:['turn',0]};
PT.wrap=G=>{ const def=(k,get,set)=>Object.defineProperty(G,k,{get,set,enumerable:false,configurable:true});
  Object.defineProperty(G,'_f',{value:G.party[0],writable:true,enumerable:false,configurable:true});
  def('player',()=>G._f,v=>{ G._f=v; });
  def('mapId',()=>G._f?G._f.at:null,v=>{ G._f.at=v; });
  def('map',()=>G._f&&G.mapStates[G._f.at]||null,m=>{ if(m){ G.mapStates[m.id]=m; G._f.at=m.id; } });
  for(const k in MINE){ const [f,d]=MINE[k]; def(k,()=>{ const v=G._f&&G._f[f]; return v===undefined?d:v; },v=>{ if(G._f) G._f[f]=v; }); }
  return G; };
PT.as=(h,fn)=>{ const G=SS.G; if(!G||!h||G._f===h) return fn(); const was=G._f; G._f=h; try{ return fn(); } finally{ G._f=was; } };
// every hero sees with their own eyes: map.vis is the focused hero's view, map.seen is the shared chart
PT.eyes=m=>{ if(Object.getOwnPropertyDescriptor(m,'vis')&&Object.getOwnPropertyDescriptor(m,'vis').get) return m; const spare=new Uint8Array(m.w*m.h); delete m.vis;
  Object.defineProperty(m,'vis',{enumerable:false,configurable:true,
    get(){ const p=SS.G&&SS.G._f; if(!p) return spare; if(p._visM!==m){ p._visM=m; p._vis=new Uint8Array(m.w*m.h); } return p._vis; },
    set(v){ const p=SS.G&&SS.G._f; if(p&&v){ p._visM=m; p._vis=v; } }});
  return m; };

/* a hero somebody rolled may come from another computer, so everything about it is checked here.
   opt: {base:{str..cha}, species, skills:[], look:{}}; the people's bonuses are added on top of the rolls */
// a hero's own number: it ties somebody in a game to the hero its player keeps in their pool
PT.isPid=v=>typeof v==='string'&&/^[a-z0-9]{12,24}$/.test(v);
const hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v:d;
PT.tidyHero=(o,classId)=>{ const pid=PT.isPid(o.pid)?o.pid:undefined; if(!o.base) return {owner:o.owner,pid}; const C=SS.DATA.classes.find(c=>c.id===classId)||SS.DATA.classes[0], sp=SS.DATA.species.find(s=>s.id===o.species)||SS.DATA.species[0], attrs={};
  for(const k of SS.srd.ATTRS) attrs[k]=SS.clamp(Math.round(+o.base[k])||10,3,18)+(sp.attrs[k]||0);
  const can=PT.firstSkills(C), skills=[...new Set([].concat(o.skills||[]))].filter(s=>can.includes(s)).slice(0,3), l=o.look||{};
  return {owner:o.owner,pid,species:sp.id,attrs,skills:skills.length?skills:C.skills.slice(),look:PT.tidyLook(l,sp.id,l.beard)}; };
PT.tidyLook=(l,race,beard)=>({race:race==='baseline'?undefined:race,skin:hex(l.skin,'#c49a76'),hair:hex(l.hair,'#5b3d25'),shirt:hex(l.shirt,'#6b5c44'),pants:'#4a4034',long:l.long?1:0,bun:l.bun?1:0,bald:l.bald?1:0,curly:l.curly?1:0,fem:l.fem?1:0,beard:!l.fem&&+beard>0?true:undefined,beardLen:l.fem?0:SS.clamp(Math.round(+beard)||0,0,9),visor:l.visor?hex(l.visor,'#4fe0ff'):undefined,arm:l.arm?1:0});
// first skills a class can start with: tier one, not passive, and usable with what the class carries
PT.firstSkills=C=>{ const main=(SS.DATA.items[(C.equip||{}).main]||{}).wclass, shield=!!(C.equip||{}).off; return Object.values(SS.DATA.skills).filter(s=>C.trees.includes(s.tree)&&(s.tier||1)===1&&!s.passive&&(!s.weapon||[].concat(s.weapon).includes(main))&&(s.tree!=='shields'||shield)).map(s=>s.id); };
/* heroes saved before the six abilities (agi, per, vit, wil), and orcs, who are no longer among the peoples */
PT.modern=h=>{ if(h.species&&!SS.DATA.species[h.species]){ h.species='baseline'; if(h.look) delete h.look.race; } return h; };
PT.cleanName=n=>String(n||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,22)||'Stranger';

PT.up=h=>!!h&&!h.dead&&!h.down&&h.hp>0&&!h.away;
PT.heroes=()=>{ const G=SS.G; return G?G.party.filter(h=>!h.away&&h.at===G._f.at&&!(h.dead&&!G.online)):[]; };
PT.active=()=>SS.G.party.filter(h=>!h.away);
PT.find=uid=>SS.G&&SS.G.party.find(h=>h.uid===uid)||null;
PT.nearest=a=>{ const G=SS.G; if(!G.online) return G._f; let b=null,d=1e9; for(const h of PT.heroes()){ const q=SS.dist(a,h)+(PT.up(h)?0:200); if(q<d){d=q;b=h;} } return b||G._f; };
PT.all=fn=>{ if(!on()) return fn(); each(PT.active(),h=>PT.as(h,fn)); };
PT.share=n=>on()?Math.max(1,Math.round(n/PT.active().length)):n; // a sum split between everybody
// who earns something from a fallen enemy
PT.sharers=a=>{ if(!on()) return [SS.G._f]; const f=PT.fightOf(SS.G._f), l=PT.heroes().filter(h=>SS.dist(h,a)<=18||(f&&PT.fightOf(h)===f)); return l.length?l:[SS.G._f]; };
// log lines about something that happens in the world reach everyone close by
SS.near=h=>{ if(!on()) return SS.log(h); const f=SS.G._f; for(const x of PT.heroes()) if(x===f||SS.dist(x,f)<=16) PT.as(x,()=>SS.log(h)); };
PT.tell=h=>{ if(!SS.G) return; if(!on()) return SS.log(h); for(const x of SS.G.party) PT.as(x,()=>SS.log(h)); };

/* ---------- who notices what ---------- */
const ALONE={levelup:1,gold:1,pickup:1,equip:1,useItem:1,rest:1,step:1,mapchange:1,gameover:1,turn:1,log:1,open:1,yourturn:1,deathsave:1}, EVERYONE={quest:1,ending:1,party:1};
PT.route=(e,d)=>{ if(!on()) return SS.show(e,d); const f=SS.G._f; PT.dirty=true;
  if(e==='log') return;
  for(const h of SS.G.party){ if(h.away||!(EVERYONE[e]||(ALONE[e]?h===f:h.at===f.at))) continue;
    if(h===PT.local) PT.as(h,()=>SS.show(e,d)); else if(h._send) h._send('e',e,d); } };
// windows and messages open on the screen of the hero they concern
PT.hookUi=()=>{ const wrap=(o,k,tag)=>{ const f=o&&o[k]; if(!f||f.party) return; o[k]=function(...a){ const h=SS.G&&SS.G._f; if(on()&&h!==PT.local){ if(k==='narrator'&&SS.engine) SS.engine.stop(); if(h&&h._send) h._send(tag,k,a); return; } return f.apply(this,a); }; o[k].party=f; };
  const ui=SS.ui; for(const k of ['toast','narrator','locationTitle','worldMap','container','trade','give','roadEvent','sleepFade','closeSide']) wrap(ui,k,'u');
  if(ui.dialogue) for(const k of ['show','close']) wrap(ui.dialogue,k,'d');
  if(SS.render) wrap(SS.render,'shake','r'); if(SS.audio) wrap(SS.audio,'sfx','s');
  const mo=ui.modalOpen; if(mo&&!mo.party){ ui.modalOpen=()=>on()&&SS.G._f!==PT.local?false:mo(); ui.modalOpen.party=mo; } };

const COL=['#f0d9a0','#7fc4e8','#b7e08a','#e6a3d8']; PT.color=h=>COL[Math.max(0,SS.G.party.filter(x=>!x.away||x.uid===h.uid).findIndex(x=>x.uid===h.uid))%4];

/* ---------- fights: who is in one, and whose turn it is ---------- */
const FR=()=>SS.G._fights||(SS.G._fights=[]);
PT.fight=()=>{ const G=SS.G; if(!G||!G.online) return null; if(SS.replica) return G._fight||null; const f=PT.fightOf(G._f); return f?{round:f.round,order:PT.order(f)}:null; };
PT.fightOf=h=>on()&&SS.G._fights?FR().find(f=>f.ents.some(e=>e.t==='h'&&e.uid===h.uid))||null:null;
const heroesOf=f=>f.ents.filter(e=>e.t==='h').map(e=>PT.find(e.uid)).filter(Boolean);
const init=a=>SS.srd.d20()+SS.srd.mod((a.attrs&&a.attrs.dex)||10)+SS.rnd()*.9;
const hunting=a=>!a.dead&&a.faction==='hostile'&&a.ai&&(a.ai.state==='alert'||a.ai.state==='flee');
const sort=f=>f.ents.sort((a,b)=>b.init-a.init);
const groupKey=a=>a.faction==='ally'?'allies':'m:'+a.id;
const members=(f,k)=>SS.G.map.actors.filter(a=>!a.dead&&a._ft===f.id&&groupKey(a)===k);
// heroes who may act now: the next unspent hero in the order and any others directly after
function block(f){ const o=[]; for(const e of f.ents){ if(f.acted.has(e.id)) continue; if(e.t!=='h') break; o.push(e.uid); } return o; }
PT.mine=h=>{ if(SS.replica) return !h.wait; if(!on()) return true; const f=PT.fightOf(h); return !f||block(f).includes(h.uid); };
let fid=1;
function join(f,h){ if(f.ents.some(e=>e.uid===h.uid)) return false; f.ents.push({id:'h:'+h.uid,t:'h',uid:h.uid,init:init(h)}); h._calm=0; h._since=0; sort(f);
  PT.as(h,()=>{ E().stop(); if(SS.G.resting&&SS.survival) SS.survival.stopRest('A fight breaks out!'); }); return true; }
function dropHero(f,h){ f.ents=f.ents.filter(e=>e.uid!==h.uid); f.acted.delete('h:'+h.uid); h._calm=0; h.wait=false; if(!f.ents.some(e=>e.t==='h')) end(f); }
function end(f){ const G=SS.G; G._fights=FR().filter(x=>x!==f); const m=G.mapStates[f.map]; if(m) for(const a of m.actors) if(a._ft===f.id) a._ft=null; for(const h of G.party) if(!PT.fightOf(h)) h.wait=false; PT.dirty=true; }
PT.leave=h=>{ if(!on()) return; const f=PT.fightOf(h); if(!f) return; dropHero(f,h); const o=heroesOf(f)[0]; if(o&&FR().includes(f)) later(()=>{ if(FR().includes(f)) PT.as(heroesOf(f)[0],()=>advance(f)); }); };
const later=f=>SS.later(()=>{ if(on()) f(); },30);

PT.refresh=()=>{ if(!on()) return; const G=SS.G,m=G.map; if(!m) return; const hs=PT.heroes(), foes=m.actors.filter(hunting);
  const sees=new Map(); for(const h of hs) sees.set(h,PT.as(h,()=>foes.filter(a=>a.ai.state==='alert'&&SS.dist(a,h)<=20&&E().visible(a.x,a.y))));
  const group=new Map(hs.map((h,i)=>[h,i])), hot=h=>sees.get(h).length>0;
  const unite=(a,b)=>{ const x=group.get(a),y=group.get(b); if(x!==y) for(const h of hs) if(group.get(h)===y) group.set(h,x); };
  for(let i=0;i<hs.length;i++) for(let j=i+1;j<hs.length;j++){ const a=hs[i],b=hs[j]; if(!hot(a)&&!hot(b)) continue;
    if((hot(a)&&hot(b)&&sees.get(a).some(x=>sees.get(b).includes(x)))||(SS.dist(a,b)<=6&&E().los(a.x,a.y,b.x,b.y))) unite(a,b); }
  const live=new Set();
  for(const g of new Set(group.values())){ const crew=hs.filter(h=>group.get(h)===g); if(!crew.some(hot)) continue;
    let f=null; for(const h of crew){ const q=PT.fightOf(h); if(!q||q===f) continue; if(!f){ f=q; continue; }
      for(const e of q.ents) if(!f.ents.some(x=>x.id===e.id)) f.ents.push(e); for(const k of q.acted) f.acted.add(k); for(const a of m.actors) if(a._ft===q.id) a._ft=f.id; G._fights=FR().filter(x=>x!==q); sort(f); }
    const fresh=!f; if(fresh){ f={id:fid++,map:m.id,ents:[],acted:new Set(),round:1,calm:0}; FR().push(f); }
    f.calm=0; live.add(f); let came=[]; for(const h of crew) if(join(f,h)) came.push(h);
    for(const h of crew) if(hot(h)) h._calm=0;
    if(fresh&&crew.length>1) for(const h of crew) PT.as(h,()=>SS.log('<span class=sk>A fight begins.</span> Turn order: '+f.ents.filter(e=>e.t==='h').map(e=>esc(PT.find(e.uid).name)).join(', ')+'.'));
    else if(!fresh) for(const h of came) for(const x of heroesOf(f)) PT.as(x,()=>SS.log(nm(h)+' joins the fight.')); }
  for(const f of FR().filter(f=>f.map===m.id)){ const crew=heroesOf(f), rng=a=>Math.min(...crew.map(h=>SS.dist(h,a)));
    if(!crew.length){ end(f); continue; }
    let any=false; for(const a of m.actors){ if(a.dead) continue; const near=hunting(a)?rng(a)<=(a._ft===f.id?24:16):a.faction==='ally'&&rng(a)<=12;
      if(a._ft===f.id&&!near) a._ft=null; else if(near&&!a._ft) a._ft=f.id; if(a._ft===f.id&&hunting(a)) any=true;
      if(a._ft===f.id){ const k=groupKey(a); if(!f.ents.some(e=>e.id===k)){ f.ents.push({id:k,t:'m',init:init(a)}); sort(f); } } }
    if(!any){ end(f); continue; }
    if(!f.run&&!f.kick){ f.kick=true; later(()=>{ f.kick=false; const o=heroesOf(f)[0]; if(o&&FR().includes(f)) PT.as(o,()=>advance(f)); }); } // a new or changed order may begin with a monster
    f.hot=live.has(f); f.ents=f.ents.filter(e=>e.t==='h'||members(f,e.id).length); PT.scale(f); } };

function act(a){ PT.as(PT.nearest(a),()=>{ try{ if(SS.combat.canAct(a)||a.ai&&a.ai.charge) SS.ai.act(a); }catch(e){ console.error(e); } if(!a.dead) SS.combat.tickActor(a); }); }
function look(){ for(const h of PT.heroes()) PT.as(h,()=>{ E().computeFov(); E().spotCheck(); }); }
// creatures that are in no fight move when the hero nearest to them does
const idle=(who)=>each(SS.G.map.actors,a=>{ if(!a.dead&&!a._ft){ const h=PT.nearest(a); if(who(h)&&SS.dist(a,h)<=40) act(a); } });
function round(f){ f.acted.clear(); f.round++; const crew=heroesOf(f); if(!f.hot&&++f.calm>=2) return end(f); idle(h=>crew.includes(h)); look(); PT.refresh(); }
function advance(f){ if(f.run) return; f.run=true; try{ turns(f); } finally{ f.run=false; } }
function turns(f){ for(let n=0;n<80&&FR().includes(f);n++){ const e=f.ents.find(e=>!f.acted.has(e.id));
    if(!e){ round(f); continue; }
    if(e.t==='h'){ call(f); return; }
    f.acted.add(e.id); for(const a of members(f,e.id)) if(!a.dead) act(a); look(); PT.refresh(); }
  if(FR().includes(f)) call(f); }
function call(f){ const b=block(f), many=heroesOf(f).length>1; for(const h of heroesOf(f)){ const mine=b.includes(h.uid); if(mine&&h._turnOn!==f.id+':'+f.round){ h._turnOn=f.id+':'+f.round; h._since=Date.now(); if(many&&PT.up(h)) PT.as(h,()=>SS.emit('yourturn',{})); } h.wait=!mine; auto(h); } PT.dirty=true; }
PT.order=f=>f.ents.map(e=>e.t==='h'?{h:e.uid,done:f.acted.has(e.id)}:{m:(members(f,e.id)[0]||{}).name||'',n:members(f,e.id).length,ally:e.id==='allies',done:f.acted.has(e.id)});

// the focused hero has spent their turn
PT.endTurn=()=>{ const G=SS.G,p=G._f,f0=PT.fightOf(p); if(f0&&!PT.mine(p)) return;
  p.turn=(p.turn||0)+1; G.minutes+=.5/Math.max(1,PT.active().length);
  if(!f0&&!p.down) idle(h=>h===p);
  if(!p.down&&!p.dead){ SS.combat.tickActor(p); if(!p.down&&SS.survival) SS.survival.tick(); if(!p.down) SS.combat.calcStats(p); }
  E().computeFov(); if(!p.down){ E().spotCheck(); E().detect(1); } SS.emit('turn',{turn:p.turn});
  if(f0){ f0.acted.add('h:'+p.uid); p._calm=(p._calm||0)+1; }
  PT.refresh();
  if(f0&&FR().includes(f0)&&p._calm>=3&&heroesOf(f0).includes(p)&&!heroesOf(f0).some(h=>h!==p&&(h._calm||0)<2&&SS.dist(h,p)<=6)){ dropHero(f0,p); }
  for(const f of FR().filter(f=>f.map===p.at)) if(f===f0||heroesOf(f).includes(p)) PT.as(heroesOf(f)[0],()=>advance(f));
  auto(p); PT.dirty=true; };

/* turns that play themselves: the stunned and the fallen */
function auto(h){ if(h._auto||h.away||h.dead||!PT.mine(h)) return; const stun=!h.down&&!SS.combat.canAct(h); if(!h.down&&!stun) return; const G=SS.G, f=PT.fightOf(h);
  h._auto=SS.later(()=>{ h._auto=null; if(SS.G!==G||h.away||h.dead||!PT.mine(h)) return; PT.as(h,()=>{ if(h.down) save(h); if(h.dead||(!h.down&&SS.combat.canAct(h)&&!stun)) return auto(h); PT.endTurn(); }); },stun?450:f?900:4500); }
PT.auto=auto;
PT.clock=()=>{ if(!on()) return; const t=Date.now(); for(const f of FR().slice()){ const crew=heroesOf(f); if(crew.filter(PT.up).length<2) continue;
    for(const u of block(f)){ const h=PT.find(u); if(h&&PT.up(h)&&h._since&&t-h._since>PT.IDLE){ PT.as(h,()=>{ SS.near(nm(h)+' hesitates.'); E().stop(); PT.endTurn(); }); break; } } } };

/* ---------- falling and getting up (SRD death saves) ---------- */
PT.fall=(h,killer)=>{ if(h.down||h.dead) return; h.down={s:0,f:0}; h.hp=0; h.statuses=[]; h.tgt=null; SS.combat.calcStats(h); h.hp=0;
  PT.as(h,()=>{ E().stop(); if(SS.G.resting&&SS.survival) SS.survival.stopRest(); }); SS.near('<span class=dmg>'+nm(h)+' is down!</span> Reach them and click to help them up.'); PT.as(h,()=>SS.emit('down',{actor:h,killer:killer&&killer.name||null})); later(()=>auto(h)); };
// how the saves go is for the fallen player alone; the others only know that somebody is down
const saves=(h,d,r,end)=>PT.as(h,()=>{ d.last=r; PT.dirty=true; SS.emit('deathsave',{roll:r,s:Math.min(3,d.s),f:Math.min(3,d.f),end:end||null}); });
PT.hurtDown=(h,crit)=>{ const d=h.down; d.stable=false; d.s=0; d.f+=crit?2:1; PT.as(h,()=>SS.log('You are struck while down.')); saves(h,d,0,d.f>=3?'dead':null); if(d.f>=3) die(h); };
PT.rise=(h,hp)=>{ if(!h.down) return; h.down=null; h.hp=Math.max(1,Math.min(h.maxHp,Math.round(hp))); SS.combat.calcStats(h); PT.as(h,()=>{ SS.near(nm(h)+' is back on their feet.'); E().computeFov(); PT.refresh(); }); PT.dirty=true; };
function save(h){ const d=h.down, danger=SS.G.map.actors.some(a=>hunting(a)&&SS.dist(a,h)<=9);
  if(d.stable){ d.n=(d.n||0)+1; if(!danger||d.n>12) return PT.rise(h,h.maxHp*.1); return; }
  const r=SS.srd.d20(); if(r===1) d.f+=2; else if(r>=10&&r<20) d.s++; else if(r<10) d.f++;
  const end=r===20?'up':d.f>=3?'dead':d.s>=3?'stable':null; saves(h,d,r,end); PT.as(h,()=>SS.log('Death saving throw: <b>'+r+'</b> ('+Math.min(3,d.s)+' of 3 saved, '+Math.min(3,d.f)+' of 3 failed).'));
  if(end==='up') PT.rise(h,1); else if(end==='dead') die(h); else if(end) d.stable=true; }
function die(h){ const G=SS.G, lost=Math.floor((h.gold||0)*.25), id=G.flags.visited_lowmarket?'lowmarket':G.flags.visited_drains?'drains':'relay'; PT.tell('<span class=dmg>'+nm(h)+' is down</span> and is carried back to '+(id==='lowmarket'?'Lantern Row':id==='drains'?'the drain gate':'the landing pad')+'.');
  PT.as(h,()=>{ PT.leave(h); h.down=null; h.hp=1; h.gold-=lost; E().loadMap(id,'start'); h.hp=Math.max(1,Math.round(h.maxHp*.5)); h.statuses=[]; h.morale=Math.max(0,(h.morale||0)-20); SS.combat.calcStats(h);
    if(SS.ui&&SS.ui.narrator) SS.ui.narrator('You fell',"You wake under a foil blanket with every bone complaining. Someone carried you here."+(lost?' '+lost+' creds went to whoever did the carrying.':'')+' The others are still out there.'); }); }
PT.help=t=>{ const p=SS.G._f; if(!t.down||SS.dist(p,t)>1) return false; const band=SS.inv.takeId(p,'bandage',1); SS.near(nm(p)+' helps '+nm(t)+' up'+(band?' and binds the worst of it':'')+'.'); PT.rise(t,t.maxHp*(band?.35:.2)); E().endTurn(); return true; };

/* ---------- coming and going ---------- */
PT.away=h=>{ if(h.away) return; const f=PT.fightOf(h); PT.as(h,()=>E().stop()); if(f) PT.leave(h); SS.unlater(h._auto); h._auto=null; h.away=true; h._send=null; PT.dirty=true; };
// absent heroes keep their place in the story, but not at the table: somebody new may sit down
PT.free=()=>PT.MAX-PT.active().length;
// whoever joins, for the first time or again, turns up where the host is now
PT.back=h=>{ const G=SS.G, o=G.party[0], from=G.mapStates[h.at], to=G.mapStates[o.at]; h.away=false; h._road=h._cont=h._shop=h._give=null;
  if(from&&to&&from!==to){ const mine=from.actors.filter(a=>!a.dead&&a.faction==='ally'&&a.lead===h.uid); from.actors=from.actors.filter(a=>!mine.includes(a)); PT.as(o,()=>{ for(const a of mine){ const q=E().freeNear(o.x,o.y); a.x=q[0]; a.y=q[1]; to.actors.push(a); } }); }
  h.at=o.at; PT.as(h,()=>{ h.x=h.y=-99; const q=E().freeNear(o.x,o.y); h.x=q[0]; h.y=q[1]; SS.combat.calcStats(h); E().computeFov(); PT.refresh(); auto(h); }); PT.dirty=true; };
// a newcomer steps in beside the host, as they are: levels are earned, alone or together
PT.add=h=>{ const G=SS.G, by=G.party[0];
  h.at=by.at; h.log=h.log||[]; G.party.push(h); PT.as(h,()=>{ h.x=h.y=-99; const q=E().freeNear(by.x,by.y); h.x=q[0]; h.y=q[1]; SS.combat.calcStats(h); h.hp=h.maxHp; h.en=h.maxEn; E().computeFov(); PT.refresh(); }); PT.dirty=true; return h; };
// a place nobody is in goes quiet, and whoever holds it licks their wounds
PT.empty=m=>{ if(!on()||SS.G.party.some(h=>h.at===m.id&&!h.away)) return; for(const a of m.actors) if(!a.dead&&a.faction==='hostile'&&a.ai){ a._ft=null; a.hp=a.maxHp; a.statuses=[]; a.ai.charge=null; a.ai.wind=null; if(a.ai.state==='alert'||a.ai.state==='flee'){ a.ai.state=a.ai.patrol?'patrol':'idle'; a.ai.notice=0; a.ai.last=null; a.ai.target=null; } } if(m.lights) m.lights=m.lights.filter(l=>!l.tele); };

/* ---------- difficulty: the SRD's XP budget ----------
   A map is written as a fair fight for one hero of the level people usually are when they get there. The heroes who are really in a fight have a budget between
   them; whatever it exceeds one hero's by is spent on more monsters, then on tougher ones. Too small a budget weakens them. */
PT.ratio=f=>{ const G=SS.G; let b=0; for(const h of heroesOf(f)) b+=SS.srd.budget(h.level,G.diff); b*=1+PT.TEAM*(heroesOf(f).length-1); return (heroesOf(f).length>1?.85:1)*b/SS.srd.budget(SS.srd.EXPECT[G.map.id]||G.map.level||1,'normal'); };
function tough(m,k){ const o=m.tough||1; if(k===o) return; const q=k/o; m.tough=k; if(m.base){ m.base.hp=Math.round(m.base.hp*q); m.base.maxHp=m.base.hp; } m.baseHp=Math.round((m.baseHp||m.maxHp)*q); m.hp=Math.max(1,Math.round(m.hp*q)); m.maxHp=Math.round(m.maxHp*q);
  m.dmgK=k>=1?Math.min(2.2,1+(k-1)*PT.BITE):Math.max(.75,k); m.xp=Math.round(m.xp0*Math.max(1,k)); SS.combat.calcStats(m); }
// people who fight side by side are worth more than their number
PT.TEAM=.12; PT.BITE=.32; PT.CROWD=2;
PT.scale=f=>{ const G=SS.G, r=Math.min(PT.ratio(f),12), foes=G.map.actors.filter(a=>!a.dead&&a._ft===f.id&&a.faction==='hostile'), due=foes.filter(a=>!a.extra&&(a.sr===undefined||(a.sr<r-.01&&r>1))); if(!due.length) return;
  let owed=0,base=0; for(const a of due){ if(a.xp0===undefined) a.xp0=a.xp||10; owed+=a.xp0*(r-Math.max(1,a.sr||1)); base+=a.xp0; }
  if(r<=1){ for(const a of due){ tough(a,Math.max(.7,.4+.6*r)); a.sr=r; } return; }
  for(const a of due) if((a.tough||1)<1) tough(a,1);
  // reinforcements: ordinary creatures of the same kind, or of the same place when a boss stands alone
  const plain=a=>!a.tag&&(SS.DATA.monsters[a.id]||{}).ai!=='boss'; let kinds=due.filter(plain).map(a=>a.id); if(!kinds.length){ const lv=(G.map.level||1)+1; kinds=G.map.actors.filter(a=>!a.dead&&a.faction==='hostile'&&plain(a)&&a.level<=lv).map(a=>a.id); }
  const cap=heroesOf(f).length*PT.CROWD; let n=foes.length, left=owed, came=0;
  for(let t=0;kinds.length&&t<8&&n<cap;t++){ const id=SS.pick(kinds), d=SS.DATA.monsters[id]; if(d.xp>left*.8) continue; const q=hidden(f); if(!q) break; const a=SS.makeMob(id,q[0],q[1],{}); a.extra=true; a.xp0=a.xp; a.sr=r; a._ft=f.id; a.ai.state='alert'; const h=SS.pick(heroesOf(f)); a.ai.last=[h.x,h.y]; G.map.actors.push(a); left-=d.xp; n++; came++; if(!f.ents.some(e=>e.id===groupKey(a))){ f.ents.push({id:groupKey(a),t:'m',init:init(a)}); sort(f); } }
  if(came) SS.near('<span class=dmg>More of them are coming!</span>');
  for(const a of due){ a.sr=r; tough(a,(a.tough||1)+left/base); } };
function hidden(f){ const m=SS.G.map, hs=PT.heroes(), crew=heroesOf(f).filter(PT.up); if(!crew.length) return null;
  for(let t=0;t<50;t++){ const h=SS.pick(crew),x=h.x+SS.ri(-14,14),y=h.y+SS.ri(-14,14); if(Math.min(...hs.map(o=>SS.dist(o,{x,y})))<7||!E().walkable(x,y)) continue; if(hs.some(o=>PT.as(o,()=>E().visible(x,y)))) continue;
    const p=E().path(x,y,h.x,h.y,{adjacent:true,max:1500}); if(p.length&&p.length<=24) return [x,y]; } return null; }
})();
