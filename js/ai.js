(function(){ 'use strict'; const SS=window.SS;
const AI=SS.ai={};

const DEF=m=>SS.DATA.monsters[m.id]||null;
const SP=m=>(DEF(m)||{}).special||{};
const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const clone=o=>JSON.parse(JSON.stringify(o||{}));

SS.makeMob=function(id,x,y,opts){
  opts=opts||{}; 
  const d=SS.DATA.monsters[id]||SS.DATA.monsters.magpie, hp=opts.hp||d.hp, base={
    hp,maxHp:hp,en:d.en,maxEn:d.en,acc:d.acc,dodge:d.dodge,crit:d.crit,prot:d.prot,blockPower:d.blockPower,
    resist:clone(d.resist),dmg:clone(d.dmg),vision:d.vision,range:d.range};
  const p=f=>{const v=Math.max(4,Math.round(hp*f));return {hp:v,max:v};};
  const a={uid:SS.uid(),kind:'mob',id:d.id,name:opts.name||d.name,sprite:d.id,x,y,dir:SS.chance(50)?1:-1,
    faction:opts.faction||d.faction||'hostile',level:d.level,xp:d.xp,attrs:clone(d.attrs),
    hp,maxHp:hp,en:d.en,maxEn:d.en,base,stats:{},
    parts:{head:p(.3),torso:p(.5),larm:p(.3),rarm:p(.3),lleg:p(.3),rleg:p(.3)},
    statuses:[],cds:{},skills:d.skills.slice(),equip:{},inv:[],gold:SS.ri(d.gold[0],d.gold[1]),loot:d.loot,
    wclass:d.wclass,machine:!!d.machine,beast:!!d.beast,
    tag:opts.tag||null,group:opts.group||null,dead:false,dialogue:opts.dialogue||null,
    ai:{state:opts.sleep?'sleep':(opts.patrol&&opts.patrol.length?'patrol':'idle'),kind:d.ai,patrol:opts.patrol||null,pi:0,home:[x,y],
      face:SS.pick(D8).slice(),notice:0,lost:0,target:null,last:null,cd:{}}};
  const s=a.stats={dmgMul:100,accuracy:d.acc,crit:d.crit,critMul:150,fumble:3,dodge:d.dodge,block:d.blockPower?15:0,blockPower:d.blockPower,
    prot:d.prot,armorPen:0,counter:0,vision:d.vision,stealth:0,magicPower:100,hpRegen:0,enRegen:1,bleedRes:d.machine?100:0,stunRes:d.level*4,
    painRes:0,moveRes:0,bleedChance:0,stunChance:0,dazeChance:0,knockChance:0,weaponDmg:clone(d.dmg),range:d.range};
  for(const k of ['slash','pierce','blunt','rend','fire','frost','shock','poison','arcane','unholy','sacred']) s['resist_'+k]=d.resist[k]||0;
  if(opts.items&&SS.inv) for(const it of opts.items){ try{ typeof it==='string'?SS.inv.addId(a,it,1):SS.inv.addId(a,it.id,it.qty||1);}catch(e){} }
  return a;
};

// ---------- helpers
const has=(a,id)=>SS.combat&&SS.combat.hasStatus?!!SS.combat.hasStatus(a,id):(a.statuses||[]).some(s=>s.id===id);
const stat=(a,id,t,p,src)=>{ if(!a.dead) SS.combat.addStatus(a,id,t,p||1,src); };
const near=(a,b)=>SS.dist(a,b)<=1;
const los=(a,b)=>SS.engine.los(a.x,a.y,b.x,b.y);
const foes=(a,b)=>{const g=f=>f==='player'||f==='ally'; return (a.faction==='hostile'&&g(b.faction))||(g(a.faction)&&b.faction==='hostile');};
const state=m=>{ const i=m.ai=m.ai||{state:'idle'}; i.home=i.home||[m.x,m.y]; i.cd=i.cd||{}; i.face=i.face||[m.dir||1,0]; i.notice=i.notice||0; i.lost=i.lost||0; return i; };
// cooldowns count the creature's own turns
const tick=m=>m.ai.tk||0;
const ready=(m,k)=>(state(m).cd[k]||0)<=tick(m);
const setCd=(m,k,n)=>{ m.ai.cd[k]=tick(m)+n; };
const shout=(m,t)=>{ if(t) SS.emit('shout',{actor:m,text:t}); };
const seenBy=m=>SS.engine.visible(m.x,m.y);
const say=(m,h)=>{ if(seenBy(m)) SS.near(h); };
const free=(x,y)=>{ const G=SS.G; return x>=0&&y>=0&&x<G.map.w&&y<G.map.h&&SS.engine.walkable(x,y)&&!SS.engine.actorAt(x,y); };
const byUid=u=>{ const G=SS.G; return SS.party.find(u)||G.map.actors.find(a=>a.uid===u); };
function face(m,x,y){ const dx=Math.sign(x-m.x),dy=Math.sign(y-m.y); if(dx||dy) m.ai.face=[dx,dy]; if(dx) m.dir=dx; }
const doorAt=(x,y)=>(SS.G.map.doors||[]).find(d=>d.x===x&&d.y===y);
let budget={t:-1,n:0}, lit={k:'',v:1};

function playerLit(p){ // 0..1
  const G=SS.G,k=G.mapId+':'+p.uid+':'+G.minutes+':'+p.x+','+p.y; if(lit.k===k) return lit.v;
  let v=1-(G.map.dark||0);
  if(G.map.outdoors&&G.minutes!=null){ const h=(G.minutes/60)%24; if(h<5||h>21) v=Math.min(v,.35); }
  for(const s in p.equip||{}){ const it=p.equip[s],d=it&&SS.DATA.items[it.id]; if(d&&d.light) v=1; }
  if(v<1){ for(const l of G.map.lights||[]) if(SS.dist(l,p)<=(l.r||3)*.7) v=Math.max(v,.9);
    for(const q of G.map.props||[]){ const P=SS.PROPS[q.id]; if(P&&P.light&&SS.dist(q,p)<=P.light.r*.7){ v=Math.max(v,.9); break; } } }
  lit={k,v:Math.max(.3,v)}; return lit.v;
}
function sees(m,t){
  if(has(m,'blind')) return SS.dist(m,t)<=1;
  const d=SS.dist(m,t), alert=m.ai.state==='alert'; let r=(m.stats&&m.stats.vision)||(m.base&&m.base.vision)||8;
  if(alert) r+=3; else { r*=.55+.45*playerLit(t); r*=1-SS.clamp((t.stats&&t.stats.stealth)||0,0,80)/130;
    const f=m.ai.face,dot=f[0]*(t.x-m.x)+f[1]*(t.y-m.y); if(dot<=0) r=Math.min(r*.35,2); }
  return d<=Math.max(1,r)&&los(m,t);
}
function targets(m){ const G=SS.G,out=[]; for(const h of SS.party.heroes()) if(foes(m,h)&&SS.party.up(h)) out.push(h);
  for(const a of G.map.actors) if(!a.dead&&a!==m&&foes(m,a)) out.push(a); return out; }
function pickTarget(m){ let best=null,bs=1e9; for(const t of targets(m)){ const d=SS.dist(m,t); if(d>16||!sees(m,t)) continue;
    const s=d+(t.uid===m.ai.target?-1.5:0)+(t.kind==='player'?-.5:0); if(s<bs){bs=s;best=t;} } return best; }

AI.alert=function(m,quiet){
  if(!m||m.dead||m.faction!=='hostile') return; const i=state(m), was=i.state; if(was==='alert'||was==='flee') return;
  i.state='alert'; i.lost=0; i.notice=1; if(!i.last){ const p=SS.party.nearest(m); i.last=[p.x,p.y]; }
  SS.emit('spotted',{actor:m});
  if(!quiet){ const d=DEF(m); if(d&&d.barks.length&&(SS.chance(60)||m.ai.kind==='boss')) shout(m,SS.pick(d.barks)); AI.callHelp(m); }
};
AI.callHelp=function(m){
  for(const a of SS.G.map.actors){ if(a===m||a.dead||a.faction!=='hostile') continue; const i=state(a); if(i.state==='alert'||i.state==='flee') continue;
    const d=SS.dist(a,m); if((m.group&&a.group===m.group&&d<=30)||(d<=6&&i.state!=='sleep'&&los(a,m))){ i.last=m.ai.last?m.ai.last.slice():null; AI.alert(a,true); } }
};

// ---------- movement
function step(m,x,y){
  if(x===m.x&&y===m.y) return false;
  if(has(m,'immobilize')||has(m,'net')||SP(m).still) return false;
  const d=doorAt(x,y);
  if(d&&!d.open){ if(d.locked||d.secret||SP(m).phase||m.beast||(DEF(m)&&DEF(m).beast)) return false; d.open=true; SS.emit('door',{door:d}); face(m,x,y); return true; }
  if(!free(x,y)) return false;
  const fx=m.x,fy=m.y; face(m,x,y); m.x=x; m.y=y; SS.emit('move',{actor:m,fx,fy}); return true;
}
function greedy(m,x,y,away){
  let best=null,b=away?-1e9:1e9; const sg=away?1:-1;
  for(const [dx,dy] of D8){ const nx=m.x+dx,ny=m.y+dy,dr=doorAt(nx,ny); if(!free(nx,ny)&&!(dr&&!dr.open&&!dr.locked&&!dr.secret)) continue;
    const s=Math.max(Math.abs(nx-x),Math.abs(ny-y))+.1*(Math.abs(nx-x)+Math.abs(ny-y)); if(away?s>b:s<b){b=s;best=[nx,ny];} }
  const cur=Math.max(Math.abs(m.x-x),Math.abs(m.y-y))+.1*(Math.abs(m.x-x)+Math.abs(m.y-y));
  return best&&(b-cur)*sg>-.2?step(m,best[0],best[1]):false;
}
function goTo(m,x,y,adj){
  if(SS.dist(m,{x,y})<=(adj?1:0)) return false;
  const bt=SS.G.player.uid+SS.G.turn; if(budget.t!==bt) budget={t:bt,n:0};
  if(budget.n++<16){ let p=SS.engine.path(m.x,m.y,x,y,{adjacent:!!adj,doors:!(DEF(m)&&DEF(m).beast)}); 
    if(p&&p.length){ let n=p[0]; if(n[0]===m.x&&n[1]===m.y) n=p[1]; if(n&&step(m,n[0],n[1])) return true; } }
  return greedy(m,x,y);
}
function wander(m,r,pct){ if(!SS.chance(pct)) return; const [dx,dy]=SS.pick(D8),x=m.x+dx,y=m.y+dy,h=m.ai.home;
  if(Math.max(Math.abs(x-h[0]),Math.abs(y-h[1]))>r){ if(SS.dist(m,{x:h[0],y:h[1]})>r) goTo(m,h[0],h[1]); return; }
  if(!doorAt(x,y)) step(m,x,y); else face(m,x,y); }
function kite(m,t,keep){ // choose a neighbouring tile near the wanted range, with line of sight and something to hide beside
  let best=null,b=-1e9; const score=(x,y)=>{ let s=-Math.abs(Math.max(Math.abs(x-t.x),Math.abs(y-t.y))-keep)*2; if(!SS.engine.los(x,y,t.x,t.y)) s-=3;
    const cx=x+Math.sign(t.x-x),cy=y+Math.sign(t.y-y); for(const [ax,ay] of [[cx,y],[x,cy]]) if((ax!==x||ay!==y)&&!SS.engine.walkable(ax,ay,true)) s+=.7; return s; };
  const cur=score(m.x,m.y); for(const [dx,dy] of D8){ const x=m.x+dx,y=m.y+dy; if(!free(x,y)) continue; const s=score(x,y); if(s>b){b=s;best=[x,y];} }
  return best&&b>cur?step(m,best[0],best[1]):false;
}
function flankTile(m,t){ const mates=SS.G.map.actors.filter(a=>a!==m&&!a.dead&&a.faction===m.faction&&near(a,t)); if(!mates.length) return null;
  for(const a of mates){ const x=2*t.x-a.x,y=2*t.y-a.y; if(free(x,y)) return [x,y]; } return null; }

// ---------- attacks
function strike(m,t){
  const s=SP(m), n=s.multi||1; face(m,t.x,t.y);
  if(s.heavy&&ready(m,'heavy')){
    if(s.heavy.telegraph&&!m.ai.wind){ m.ai.wind=true; say(m,'<b>'+m.name+'</b> '+s.heavy.telegraph+'!'); shout(m,'!!'); return; }
    m.ai.wind=null; setCd(m,'heavy',s.heavy.cd); const r=SS.combat.attack(m,t,{mul:s.heavy.mul})||{};
    if(r.hit&&!r.block&&SS.chance(50)) stat(t,s.heavy.status,s.heavy.status==='bleed'?4:1,2,m); return; }
  for(let k=0;k<n;k++){ if(t.dead||t.hp<=0||m.dead) break;
    let mul=n>1?(s.multiMul||.75):1; if(s.martial&&SS.G.map.actors.some(a=>a!==m&&!a.dead&&a.faction===m.faction&&near(a,t))) mul*=s.martial;
    const r=SS.combat.attack(m,t,{mul})||{};
    if(r.hit&&!r.block){ const o=s.onHit; if(o&&SS.chance(o.chance)) stat(t,o.status,o.turns,o.power||2,m); if(s.drain&&r.dmg) SS.combat.heal(m,Math.round(r.dmg*s.drain)); } }
}
function shoot(m,t){ const d=DEF(m); proj(m,t,(d&&d.projectile)||'tracer'); SS.combat.attack(m,t,{ranged:true}); }
const proj=(m,t,kind)=>{ face(m,t.x,t.y); SS.emit('projectile',{fx:m.x,fy:m.y,tx:t.x,ty:t.y,kind}); };
const fxs=(m,id,t,tiles,fx)=>SS.emit('skill',{actor:m,id,tx:t.x,ty:t.y,tiles:tiles||[[t.x,t.y]],fx});
const hurt=(m,t,am)=>{ if(m.dmgK) for(const k in am) am[k]*=m.dmgK; return SS.combat.damage(t,am,{src:m}); };
const resisted=(t,pct)=>SS.chance(SS.clamp(pct+(((t.attrs&&t.attrs.wis)||10)-10)*3,5,85));
function summon(m,id,n,max){ const G=SS.G,g='sum_'+m.uid; if(G.map.actors.filter(a=>!a.dead&&a.group===g).length>=max) return false; let made=0;
  for(let r=1;r<=3&&made<n;r++) for(let dy=-r;dy<=r&&made<n;dy++) for(let dx=-r;dx<=r&&made<n;dx++){ const x=m.x+dx,y=m.y+dy; if(Math.max(Math.abs(dx),Math.abs(dy))!==r||!free(x,y)||!SS.engine.los(m.x,m.y,x,y)) continue;
    const a=SS.makeMob(id,x,y,{group:g}); a.xp=Math.round(a.xp/3); a.gold=-1; a.extra=true; a._ft=m._ft; a.ai.state='alert'; a.ai.last=m.ai.last?m.ai.last.slice():null; G.map.actors.push(a); made++; }
  return made>0; }
const SPELL={
  blink(m,t){ if(SS.dist(m,t)>2) return false; let b=null,bs=-1; for(let k=0;k<40;k++){ const x=m.x+SS.ri(-6,6),y=m.y+SS.ri(-6,6); if(!free(x,y)||!SS.engine.los(m.x,m.y,x,y)) continue; const s=SS.dist({x,y},t); if(s>bs){bs=s;b=[x,y];} }
    if(!b||bs<4) return false; const fx=m.x,fy=m.y; m.x=b[0]; m.y=b[1]; fxs(m,'blink',m,[[fx,fy],b],'arcane'); SS.emit('move',{actor:m,fx,fy}); say(m,'<b>'+m.name+'</b> breaks into blue light and is somewhere else.'); setCd(m,'blink',12); return true; },
  packet(m,t){ proj(m,t,'arcane'); fxs(m,'packet_storm',t,null,'arcane'); hurt(m,t,{arcane:SS.ri(9,14)+m.level}); setCd(m,'packet',3); return true; },
  heat_bolt(m,t){ proj(m,t,'fire'); hurt(m,t,{fire:SS.ri(9,15)}); if(SS.chance(25)) stat(t,'burn',3,2,m); setCd(m,'heat_bolt',2); return true; },
  firebomb(m,t){ if(SS.dist(m,t)<3) return false; const T=[]; for(let y=-1;y<=1;y++) for(let x=-1;x<=1;x++) if(!SS.engine.opaque(t.x+x,t.y+y)) T.push([t.x+x,t.y+y]);
    telegraph(m,T,'fire','#ff7a2a','marks the ground with a red ring',[18,28],'burn'); setCd(m,'firebomb',9); return true; },
  jolt(m,t){ proj(m,t,'shock'); fxs(m,'jolt',t,null,'shock'); hurt(m,t,{shock:SS.ri(8,14)}); if(SS.chance(20)) stat(t,'daze',2,1,m); setCd(m,'jolt',2); return true; },
  drain_code(m,t){ proj(m,t,'arcane'); const d=SS.ri(9,15)+Math.floor(m.level/2); hurt(m,t,{unholy:d}); SS.combat.heal(m,Math.round(d/3)); setCd(m,'drain_code',3); return true; },
  net(m,t){ if(SS.dist(m,t)<2||has(t,'net')) return false; proj(m,t,'net'); if(SS.chance(SS.clamp(80-((t.stats&&t.stats.dodge)||0),30,90))){ stat(t,'net',2,1,m); say(t,'<b>'+t.name+'</b> is caught in a cable net!'); } else SS.emit('miss',{actor:t}); setCd(m,'net',7); return true; },
  lock(m,t){ proj(m,t,'arcane'); if(resisted(t,35)) say(m,'<b>'+t.name+'</b> shakes off the lock.'); else stat(t,'immobilize',2,1,m); setCd(m,'lock',8); return true; },
  scramble(m,t){ proj(m,t,'arcane'); if(!resisted(t,40)) stat(t,'confusion',2,1,m); setCd(m,'scramble',8); return true; },
  // a line of tiles lights up, then burns
  beam(m,t){ const T=[],dx=t.x-m.x,dy=t.y-m.y,L=Math.max(Math.abs(dx),Math.abs(dy))||1; for(let k=1;k<=9;k++){ const x=Math.round(m.x+dx*k/L),y=Math.round(m.y+dy*k/L); if(SS.engine.opaque(x,y)) break; T.push([x,y]); if(!SS.engine.opaque(x+(dy?1:0),y+(dx&&!dy?1:0))) T.push([x+(dy?1:0),y+(dx&&!dy?1:0)]); }
    if(!T.length) return false; telegraph(m,T,'fire','#fff0b0','turns the mirror. A line of white light creeps across the floor',[24,36],'burn'); setCd(m,'beam',7); return true; },
  shriek(m,t){ if(SS.dist(m,t)>5) return false; shout(m,'SILENCE!'); for(const q of targets(m)) if(SS.dist(m,q)<=5&&los(m,q)){ hurt(m,q,{unholy:SS.ri(10,18)}); if(!resisted(q,35)) stat(q,'fear',2,1,m); } fxs(m,'shriek',m,null,'arcane'); setCd(m,'shriek',12); return true; },
  blackout(m,t){ fxs(m,'blackout',t,null,'arcane'); say(m,'<b>'+m.name+'</b> cuts the feed to your eyes.'); if(!resisted(t,30)) stat(t,'blind',3,1,m); setCd(m,'blackout',12); return true; },
  flashbang(m,t){ if(SS.dist(m,t)<2) return false; proj(m,t,'fire'); fxs(m,'flashbang',t,null,'holy'); say(m,'<b>'+m.name+'</b> throws a flash charge.'); if(!resisted(t,35)) stat(t,'blind',2,1,m); else stat(t,'daze',2,1,m); setCd(m,'flashbang',10); return true; },
  call_eyes(m){ if(!summon(m,'mirror_eye',1,2)) return false; shout(m,'OPEN.'); fxs(m,'summon',m,null,'holy'); setCd(m,'call_eyes',28); return true; }
};
function cast(m,t){ const L=SP(m).spells; if(!L) return false; const d=SS.dist(m,t); if(d>8||!los(m,t)) return false;
  for(const id of L) if(ready(m,id)&&SPELL[id]&&(id==='blink'||SS.chance(75))&&SPELL[id](m,t)) return true; return false; }

// one-turn warnings: tiles glow, then the effect lands on whoever is still standing there
function clearTele(uid){ const M=SS.G.map; if(M.lights) M.lights=M.lights.filter(l=>l.tele!==uid); lit.k=''; }
function telegraph(m,T,type,color,text,dmg,status){ m.ai.charge={T,type,dmg,status}; say(m,'<b>'+m.name+'</b> '+text+'! <span class=dmg>Move!</span>'); shout(m,'!!!');
  SS.G.map.lights=SS.G.map.lights||[]; T.forEach((p,k)=>{ if(k%2===0||T.length<12) SS.G.map.lights.push({x:p[0],y:p[1],r:1.6,color,tele:m.uid}); }); SS.emit('telegraph',{actor:m,tiles:T,color}); }
function release(m){ const c=m.ai.charge; m.ai.charge=null; clearTele(m.uid); const mid=c.T[c.T.length>>1]||[m.x,m.y]; face(m,mid[0],mid[1]);
  SS.emit('projectile',{fx:m.x,fy:m.y,tx:mid[0],ty:mid[1],kind:c.type});
  SS.emit('skill',{actor:m,id:'blast',tx:mid[0],ty:mid[1],tiles:c.T,fx:c.type});
  for(const t of targets(m)) if(c.T.some(p=>p[0]===t.x&&p[1]===t.y)){ hurt(m,t,{[c.type]:SS.ri(c.dmg[0],c.dmg[1])}); if(t.hp>0) stat(t,c.status,4,3,m); } }
function cone(m,t,r){ const T=[],L=Math.hypot(t.x-m.x,t.y-m.y)||1,ux=(t.x-m.x)/L,uy=(t.y-m.y)/L;
  for(let y=-r;y<=r;y++) for(let x=-r;x<=r;x++){ const d=Math.hypot(x,y); if(d<.5||d>r+.3||(x*ux+y*uy)/d<.82) continue; const X=m.x+x,Y=m.y+y;
    if(X<0||Y<0||X>=SS.G.map.w||Y>=SS.G.map.h||SS.engine.opaque(X,Y)||!SS.engine.los(m.x,m.y,X,Y)) continue; T.push([X,Y]); } return T; }
function breakOff(m){ const G=SS.G; clearTele(m.uid); m.ai.charge=null; shout(m,'RETURN TO DEPOT.'); SS.near('<b>'+m.name+'</b> loses a leg, then another. It turns, walks through the yard wall and does not come back.');
  m.fled=true; m.dead=true; if(m.tag) G.flags[m.tag+'_dead']=true; G.map.actors=G.map.actors.filter(a=>a!==m);
  const crew=SS.party.sharers(m); for(const h of crew) SS.party.as(h,()=>SS.combat.addXp(Math.ceil(m.xp/crew.length))); SS.emit('death',{actor:m,killer:G.player,fled:true}); }

// ---------- brains
function combatTurn(m,t){
  const s=SP(m),k=m.ai.kind||(DEF(m)||{}).ai||'melee',d=SS.dist(m,t),canSee=los(m,t),range=(m.stats&&m.stats.range)||(m.base&&m.base.range)||1,f=m.hp/m.maxHp;
  if(m.ai.wind&&!near(m,t)){ m.ai.wind=null; setCd(m,'heavy',2); }
  if(s.breath&&canSee&&d<=s.breath.range&&ready(m,'breath')){ const T=cone(m,t,s.breath.range); if(T.length){ setCd(m,'breath',s.breath.cd); face(m,t.x,t.y); telegraph(m,T,s.breath.type,s.breath.color,s.breath.text,s.breath.dmg,s.breath.status); return; } }
  if(s.rally&&!m.ai.rallied&&f<.6){ m.ai.rallied=true; const d0=DEF(m); shout(m,d0&&SS.pick(d0.barks)); for(const a of SS.G.map.actors) if(!a.dead&&a.faction===m.faction&&SS.dist(a,m)<=8){ if(a.ai&&a.ai.state!=='alert') AI.alert(a,true); stat(a,'warcry',4,1,m); } return; }
  if(cast(m,t)) return;
  if(k==='ranged'||(k==='caster'&&!s.melee&&range>1)){
    const keep=s.keep||4; if(d<=2&&SS.chance(65)&&kite(m,t,keep)) return;
    if(canSee&&d<=range){ if(near(m,t)&&range>1&&DEF(m).wclass==='gun'){ SS.combat.attack(m,t,{mul:.7}); return; } shoot(m,t); return; }
    goTo(m,t.x,t.y,true); return; }
  if(k==='caster'&&!near(m,t)&&canSee&&s.keep>1&&d<=7){ kite(m,t,s.keep); return; }
  if(near(m,t)){ strike(m,t); return; }
  const moves=s.fast&&d>4&&SS.chance(50)?2:1;
  if(s.slow){ m.ai.lag=!m.ai.lag; if(m.ai.lag) return; }
  for(let n=0;n<moves;n++){ if(near(m,t)) break; const ft=s.flank&&d<=4?flankTile(m,t):null; if(ft&&goTo(m,ft[0],ft[1])) continue; if(!goTo(m,t.x,t.y,true)) break; }
}
function fleeTurn(m,t){ const i=m.ai; i.flee=(i.flee||0)+1; if(!t||SS.dist(m,t)>10||i.flee>14){ if(m.hp<m.maxHp*.5) m.hp=Math.min(m.maxHp,m.hp+1); if(i.flee>14){ i.state='alert'; i.flee=0; i.brave=true; } return; }
  if(!greedy(m,t.x,t.y,true)&&near(m,t)) strike(m,t); }

function hostile(m){
  const G=SS.G,i=m.ai,s=SP(m),pd=SS.dist(m,G.player);
  if(i.state==='sleep'){ if(pd>8) return; const st=(G.player.stats&&G.player.stats.stealth)||0; if(SS.chance(SS.clamp((9-pd)*2.2-st*.15,0,30))&&los(m,G.player)) AI.alert(m); return; }
  if(i.broken){ breakOff(m); return; }
  if(i.charge){ release(m); return; }
  if(i.state==='idle'||i.state==='patrol'){
    if(pd>24&&i.state==='idle') return;
    const t=pickTarget(m); if(t){ const d=SS.dist(m,t); i.notice+=d<=3?1:.55; face(m,t.x,t.y); i.last=[t.x,t.y]; if(i.notice>=1||s.ambush){ i.target=t.uid; AI.alert(m); return; } shout(m,'?'); return; }
    i.notice=Math.max(0,i.notice-.15);
    if(s.ambush) return;
    if(i.patrol&&i.patrol.length){ i.state='patrol'; const p=i.patrol[i.pi%i.patrol.length]; if(SS.dist(m,{x:p[0],y:p[1]})<=1){ i.pi=(i.pi+1)%i.patrol.length; return; } if(!goTo(m,p[0],p[1])&&(i.stuck=(i.stuck||0)+1)>3){ i.stuck=0; i.pi=(i.pi+1)%i.patrol.length; } return; }
    if(SS.dist(m,{x:i.home[0],y:i.home[1]})>3){ goTo(m,i.home[0],i.home[1]); return; }
    if(SS.chance(12)) i.face=SS.pick(D8).slice(); wander(m,2,8); return;
  }
  const t=pickTarget(m);
  if(i.state==='flee'||has(m,'fear')){ fleeTurn(m,t||(i.target&&byUid(i.target))); return; }
  if(has(m,'confusion')&&SS.chance(50)){ const [dx,dy]=SS.pick(D8); step(m,m.x+dx,m.y+dy); return; }
  if(t){ i.target=t.uid; i.last=[t.x,t.y]; i.lost=0;
    if(s.fleeAt&&!i.brave&&m.hp<m.maxHp*s.fleeAt&&SS.chance(60)){ i.state='flee'; i.flee=0; shout(m,SS.pick(['Not dying here!','Run!','No, no, no!'])); AI.callHelp(m); fleeTurn(m,t); return; }
    combatTurn(m,t); return; }
  i.lost++; if(i.lost>10||!i.last){ i.state=i.patrol?'patrol':'idle'; i.notice=0; i.target=null; i.last=null; return; }
  if(s.slow){ i.lag=!i.lag; if(i.lag) return; }
  if(!goTo(m,i.last[0],i.last[1])){ wander(m,99,60); i.lost++; }
}
function ally(m){
  const G=SS.G,L=G.online&&m.lead&&SS.party.heroes().find(h=>h.uid===m.lead),p=L||G.player; if(!L) m.lead=p.uid; let t=null,b=99;
  for(const a of G.map.actors){ if(a.dead||a.faction!=='hostile'||!a.ai) continue; const d=SS.dist(m,a); if(d>8||d>=b||(a.ai.state!=='alert'&&a.ai.state!=='flee')||!los(m,a)) continue; b=d; t=a; }
  const pd=SS.dist(m,p);
  if(t&&pd<=9){ const r=(m.stats&&m.stats.range)||1; if(b<=1||(r>1&&b<=r)){ face(m,t.x,t.y); if(b>1) proj(m,t,'tracer'); SS.combat.attack(m,t,{ranged:b>1}); return; } if(goTo(m,t.x,t.y,true)) return; }
  if(!t&&m.hp<m.maxHp&&tick(m)%4===0) m.hp++;
  if(m.ai.stay) return;
  if(pd>2) goTo(m,p.x,p.y,true); else if(pd<=1&&SS.chance(6)) wander(m,99,100); else m.ai.home=[m.x,m.y];
}
function npc(m){ if(SS.dist(m,SS.G.player)>22) return; if(SS.dist(m,SS.G.player)<=1){ face(m,SS.G.player.x,SS.G.player.y); return; }
  const r=m.wander!=null?m.wander:(m.ai.wander!=null?m.ai.wander:0); if(r>0) wander(m,r,22); }
AI.wander=npc; AI.follow=ally;

AI.act=function(m){
  const G=SS.G; if(!G||G.over||!m||m.dead||m.hp<=0) return; state(m); m.ai.tk=tick(m)+1;
  const d=SS.dist(m,G.player);
  if(d>28&&m.ai.state!=='alert'&&m.faction!=='ally') return;
  if(SS.combat.canAct&&!SS.combat.canAct(m)){ if(m.ai.charge){ m.ai.charge=null; clearTele(m.uid); say(m,"<b>"+m.name+"</b>'s attack is broken off!"); } return; }
  if(m.faction==='ally') return ally(m);
  if(m.faction==='hostile') return hostile(m);
  npc(m);
};

// ---------- reactions
SS.on('attack',e=>{ const d=e&&e.def,a=e&&e.att; if(!d||!a||d.kind==='player'||d.dead||!SS.G) return;
  if(d.kind==='mob'&&d.faction==='neutral'&&a.kind==='player') d.faction='hostile';
  if(foes(a,d)&&d.faction==='hostile'){ const i=state(d); i.last=[a.x,a.y]; i.target=a.uid; AI.alert(d); } });
SS.on('damage',e=>{ const m=e&&e.actor,G=SS.G; if(!G||!m||m.kind!=='mob'||m.dead||m.hp<=0) return; const s=SP(m),i=state(m);
  if(m.faction==='hostile'&&(i.state==='idle'||i.state==='sleep'||i.state==='patrol')) AI.alert(m);
  if(s.breakAt&&m.hp<=m.maxHp*s.breakAt) i.broken=true;
  if(s.split&&m.hp>=16&&(e.amount||0)>=3&&SS.chance(e.type==='slash'||e.type==='shock'?90:25)){
    const c=D8.find(o=>free(m.x+o[0],m.y+o[1])); if(c){ const h=Math.floor(m.hp/2),a=SS.makeMob(m.id,m.x+c[0],m.y+c[1],{hp:h,group:m.group}); a.xp=m.xp=Math.ceil(m.xp/2); a.gold=-1; a.loot=null; a.ai.state='alert'; a.ai.last=[G.player.x,G.player.y]; for(const k of ['sr','dmgK','tough','extra','_ft']) if(m[k]!==undefined) a[k]=m[k]; a.xp0=a.xp; m.xp0=m.xp;
      m.hp=m.maxHp=m.baseHp=h; if(m.base) m.base.hp=m.base.maxHp=h; G.map.actors.push(a); say(m,'<b>'+m.name+'</b> splits in two!'); } } });
SS.on('status',e=>{ const m=e&&e.actor; if(m&&m.ai&&m.ai.charge&&/^(stun|sleep)$/.test(e.id)){ m.ai.charge=null; clearTele(m.uid); say(m,'The attack of <b>'+m.name+'</b> is broken off!'); } });
SS.on('death',e=>{ const m=e&&e.actor,G=SS.G; if(!G||!m||m.kind!=='mob'||m.fled) return; const s=SP(m); if(m.ai&&m.ai.charge){ m.ai.charge=null; clearTele(m.uid); }

  if(s.rise&&!m.risen&&!m.tag&&SS.chance(s.rise)){ m.risen=true; (G.map.rising=G.map.rising||[]).push({a:m,n:SS.ri(3,5)}); } });
SS.on('turn',()=>{ const G=SS.G; if(!G||!G.map||!G.map.rising||!G.map.rising.length) return;
  G.map.rising=G.map.rising.filter(r=>{ const m=r.a; if(r.n==null) r.n=3; if(SS.party.nearest(m)!==G.player||--r.n>0) return true; if(!free(m.x,m.y)) return r.n>-10;
    m.dead=false; m.statuses=[]; m.hp=Math.ceil(m.maxHp*.35); m.xp=Math.ceil(m.xp*.3); m.extra=true; m.gold=-1; m.loot=null; m.inv=[]; for(const k in m.parts) m.parts[k].hp=m.parts[k].max;
    m.ai.state='alert'; m.ai.last=[G.player.x,G.player.y]; m.ai.lost=0; if(!G.map.actors.includes(m)) G.map.actors.push(m); shout(m,'...resuming...'); say(m,'<b>'+m.name+'</b> drags itself upright again!'); return false; }); });
})();
