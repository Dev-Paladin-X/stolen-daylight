(function(){ 'use strict';
const SS=window.SS;
const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const SAVE='daylight_save_';
const PT=SS.party, as=PT.as;
// walking and stunned are per hero: each may be on a walk of their own
const E=SS.engine={get busy(){ return !!(SS.G&&SS.G.player&&SS.G.player._busy); },set busy(v){ if(SS.G&&SS.G.player) SS.G.player._busy=!!v; }};
let inTurn=false;
const P=()=>SS.G&&SS.G.player, M=()=>SS.G&&SS.G.map;
const cap=s=>String(s||'').replace(/_/g,' ');
const safe=(f,d)=>{ try{ return f(); }catch(e){ console.error(e); return d; } };
const inb=(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h;
const has=(a,s)=>!!(SS.combat&&SS.combat.hasStatus(a,s));
const canAct=a=>SS.combat?SS.combat.canAct(a):true;
const itemName=it=>{ const d=SS.inv.def(it)||{}; return (d.name||cap(it.id))+(it.qty>1?' x'+it.qty:''); };
const modal=()=>!!(SS.ui&&SS.ui.modalOpen&&SS.ui.modalOpen());
const over=(r,x,y)=>x>=r.x&&x<r.x+(r.w||1)&&y>=r.y&&y<r.y+(r.h||1);

// ---------- geometry helpers ----------
const pw=p=>p.w||(SS.PROPS[p.id]||{}).w||1, ph=p=>p.h||(SS.PROPS[p.id]||{}).h||1;
const onProp=(p,x,y)=>x>=p.x&&x<p.x+pw(p)&&y<=p.y&&y>p.y-ph(p);
const usable=p=>!!(p.onUse||p.text||(p.items&&p.items.length)||p.loot||p.gold||p.locked||p.flag||(SS.PROPS[p.id]||{}).container||USE[p.id]);
const USE={heater:1,bed:1,bedroll:1,med_bed:1,couch:1,tap:1,charger:1,switchbox:1,fire_barrel:1};
function propsAt(x,y){ const m=M(); return m?m.props.filter(p=>!p.removed&&onProp(p,x,y)):[]; }
function propAt(x,y){ const l=propsAt(x,y); return l.find(usable)||l[l.length-1]||null; }
function doorAt(x,y){ const m=M(); return m&&m.doors.find(d=>d.x===x&&d.y===y)||null; }
const itemsAt=(x,y)=>M()?M().items.filter(i=>i.x===x&&i.y===y):[];
function propDist(p,a){ const x=SS.clamp(a.x,p.x,p.x+pw(p)-1), y=SS.clamp(a.y,p.y-ph(p)+1,p.y); return Math.max(Math.abs(a.x-x),Math.abs(a.y-y)); }
E.propAt=propAt; E.propsAt=propsAt; E.doorAt=doorAt; E.itemsAt=itemsAt;

E.terrain=(x,y)=>{ const m=M(); return m&&inb(m,x,y)?m.t[y*m.w+x]:'void'; };
E.actorAt=(x,y)=>{ const G=SS.G; if(!G||!G.map) return null; for(const p of PT.heroes()) if(p.x===x&&p.y===y) return p;
  for(const a of G.map.actors){ if(a.dead) continue; const s=a.size||1;
    if(x>=a.x&&x<a.x+s&&y<=a.y&&y>a.y-s) return a; } return null; };
E.walkable=(x,y,ignoreActors)=>{ const m=M(); if(!m||!inb(m,x,y)) return false;
  const t=SS.TERRAIN[E.terrain(x,y)]; if(!t||!t.walk) return false;
  const d=doorAt(x,y); if(d&&!d.open) return false;
  for(const p of m.props) if(!p.removed&&(SS.PROPS[p.id]||{}).block&&onProp(p,x,y)) return false;
  return ignoreActors?true:!E.actorAt(x,y); };
E.opaque=(x,y)=>{ const m=M(); if(!m||!inb(m,x,y)) return true;
  const t=SS.TERRAIN[E.terrain(x,y)]; if(!t||t.opaque) return true;
  const d=doorAt(x,y); if(d&&!d.open) return true;
  return m.props.some(p=>!p.removed&&(SS.PROPS[p.id]||{}).opaque&&onProp(p,x,y)); };
// one-shot grids: bit1 blocked, bit2 opaque, bit4 closed door
function grid(){ const m=M(), g=new Uint8Array(m.w*m.h);
  for(let i=0;i<g.length;i++){ const t=SS.TERRAIN[m.t[i]]; g[i]=t?((t.walk?0:1)|(t.opaque?2:0)):3; }
  for(const p of m.props){ if(p.removed) continue; const d=SS.PROPS[p.id]||{}; if(!d.block&&!d.opaque) continue;
    for(let y=p.y-ph(p)+1;y<=p.y;y++) for(let x=p.x;x<p.x+pw(p);x++) if(inb(m,x,y)) g[y*m.w+x]|=(d.block?1:0)|(d.opaque?2:0); }
  for(const d of m.doors) if(!d.open&&inb(m,d.x,d.y)) g[d.y*m.w+d.x]|=(d.secret?7:6)|(d.locked?8:0);
  return g; }

E.path=(fx,fy,tx,ty,opts)=>{ opts=opts||{}; const m=M(); if(!m||!inb(m,tx,ty)||!inb(m,fx,fy)) return [];
  const adj=opts.adjacent, W=m.w, n=W*m.h, g=grid(), goal=ty*W+tx, st=fy*W+fx;
  const done=i=>adj?Math.max(Math.abs(i%W-tx),Math.abs((i/W|0)-ty))<=1:i===goal;
  if(done(st)) return [];
  if(!adj&&(g[goal]&1)) return [];
  const pen=new Uint8Array(n);
  if(!opts.ignoreActors) for(const a of m.actors) if(!a.dead){ const s=a.size||1; for(let oy=0;oy<s;oy++) for(let ox=0;ox<s;ox++) if(inb(m,a.x+ox,a.y-oy)){ const i=(a.y-oy)*W+a.x+ox; if(i!==st) pen[i]=a.faction==='ally'&&opts.player?3:255; } }
  if(!opts.ignoreActors) for(const h of PT.heroes()){ const i=h.y*W+h.x; if(inb(m,h.x,h.y)&&i!==st) pen[i]=opts.player?3:255; }
  if(opts.player){ for(const e of m.exits) for(let y=e.y;y<e.y+(e.h||1);y++) for(let x=e.x;x<e.x+(e.w||1);x++) if(inb(m,x,y)) pen[y*W+x]=Math.max(pen[y*W+x],40);
    for(const t of m.traps) if(!t.hidden&&!t.done&&inb(m,t.x,t.y)) pen[t.y*W+t.x]=Math.max(pen[t.y*W+t.x],30); }
  const cost=new Float32Array(n).fill(1e9), from=new Int32Array(n).fill(-1), closed=new Uint8Array(n);
  const hp=[], hf=[]; // binary heap
  const push=(i,f)=>{ let k=hp.length; hp.push(i); hf.push(f); while(k){ const q=(k-1)>>1; if(hf[q]<=f) break; hp[k]=hp[q]; hf[k]=hf[q]; k=q; } hp[k]=i; hf[k]=f; };
  const pop=()=>{ const r=hp[0], i=hp.pop(), f=hf.pop(), L=hp.length; if(L){ let k=0; for(;;){ let c=2*k+1; if(c>=L) break; if(c+1<L&&hf[c+1]<hf[c]) c++; if(hf[c]>=f) break; hp[k]=hp[c]; hf[k]=hf[c]; k=c; } hp[k]=i; hf[k]=f; } return r; };
  const h=i=>{ const a=Math.abs(i%W-tx), b=Math.abs((i/W|0)-ty); return Math.max(a,b)+Math.min(a,b)*0.01; };
  cost[st]=0; push(st,h(st)); let cnt=0, max=opts.max||6000;
  while(hp.length&&cnt++<max){ const c=pop(); if(closed[c]) continue; closed[c]=1;
    if(done(c)){ const out=[]; let k=c; while(k!==st&&k>=0){ out.push([k%W,k/W|0]); k=from[k]; } return out.reverse(); }
    const cx=c%W, cy=c/W|0;
    for(const [dx,dy] of D8){ const x=cx+dx, y=cy+dy; if(!inb(m,x,y)) continue; const i=y*W+x; if(closed[i]||(g[i]&1)) continue;
      if((g[i]&4)&&(opts.doors===false||((g[i]&8)&&!opts.player))) continue;
      if(pen[i]===255&&i!==goal) continue;
      if(dx&&dy&&((g[cy*W+x]&1)||(g[y*W+cx]&1))) continue;
      if(dx&&dy&&((g[i]&4)||(g[c]&4))) continue;
      const nc=cost[c]+(dx&&dy?1.01:1)+(pen[i]===255?0:pen[i])+((g[i]&8)?25:(g[i]&4)?1:0);
      if(nc<cost[i]){ cost[i]=nc; from[i]=c; push(i,nc+h(i)); } } }
  return []; };

E.los=(ax,ay,bx,by)=>{ let x=ax,y=ay; const dx=Math.abs(bx-ax),dy=Math.abs(by-ay),sx=ax<bx?1:-1,sy=ay<by?1:-1; let e=dx-dy;
  while(x!==bx||y!==by){ if(!(x===ax&&y===ay)&&E.opaque(x,y)) return false; const e2=2*e; if(e2>-dy){e-=dy;x+=sx;} if(e2<dx){e+=dx;y+=sy;} } return true; };

// ---------- FOV ----------
const OCT=[[1,0,0,1],[0,1,1,0],[0,-1,1,0],[-1,0,0,1],[-1,0,0,-1],[0,-1,-1,0],[0,1,-1,0],[1,0,0,-1]];
const FOV_MAX=16;
function darkness(){ const G=SS.G,m=G.map; let d=m.dark||0; if(m.outdoors) d=Math.max(d,.45); return d; } // no sun reaches the Low
E.darkness=darkness;
E.computeFov=()=>{ const G=SS.G; if(!G||!G.map) return; const m=G.map,p=G.player,W=m.w; m.vis.fill(0);
  const g=grid(), d=darkness(); let r=(p.stats&&p.stats.vision)||10; r=Math.max(3,Math.round(r*(1-d*.6)));
  if(d>.3) for(const s in p.equip){ const it=p.equip[s], df=it&&SS.inv.def(it); if(df&&df.light) r=Math.max(r,(df.light.r||df.light)|0); }
  if(p.torch) r=Math.max(r,7);
  if(has(p,'blind')) r=1; r=Math.min(r,FOV_MAX);
  const reach=has(p,'blind')?1:FOV_MAX, L=[];
  if(d>.3){ for(const q of m.props){ const l=(SS.PROPS[q.id]||{}).light; if(l&&!q.removed) L.push([q.x,q.y,l.r||3]); } for(const l of m.lights||[]) L.push([l.x,l.y,l.r||4]); }
  const see=(x,y)=>{ const dx=x-p.x,dy=y-p.y,q=dx*dx+dy*dy; if(q>(reach+.5)*(reach+.5)) return;
    if(q>(r+.5)*(r+.5)){ let lit=false; for(const l of L){ const a=l[0]-x,b=l[1]-y; if(a*a+b*b<=l[2]*l[2]){lit=true;break;} } if(!lit) return; }
    m.vis[y*W+x]=1; m.seen[y*W+x]=1; };
  see(p.x,p.y);
  const cast=(row,s,e,o)=>{ if(s<e) return; let ns=s;
    for(let j=row;j<=reach;j++){ let blocked=false;
      for(let dx=-j,dy=-j;dx<=0;dx++){ const X=p.x+dx*o[0]+dy*o[1], Y=p.y+dx*o[2]+dy*o[3]; const l=(dx-.5)/(dy+.5), rr=(dx+.5)/(dy-.5);
        if(s<rr) continue; if(e>l) break; if(!inb(m,X,Y)) { if(!blocked){ blocked=true; cast(j+1,s,l,o); } ns=rr; continue; }
        see(X,Y); const op=g[Y*W+X]&2;
        if(blocked){ if(op) ns=rr; else { blocked=false; s=ns; } }
        else if(op&&j<reach){ blocked=true; cast(j+1,s,l,o); ns=rr; } }
      if(blocked) break; } };
  for(const o of OCT) cast(1,1,0,o); };
E.visible=(x,y)=>{ const m=M(); return !!(m&&inb(m,x,y)&&m.vis[y*m.w+x]); };
const hostilesSeen=()=>M().actors.filter(a=>!a.dead&&a.faction==='hostile'&&E.visible(a.x,a.y));
E.inCombat=()=>{ const G=SS.G; return !!(G&&G.map&&G.map.actors.some(a=>!a.dead&&a.faction==='hostile'&&a.ai&&a.ai.state==='alert'&&E.visible(a.x,a.y))); };
function spotCheck(){ let hit=false; const p=P(), sp=p._sp||(p._sp=new Set()); for(const a of hostilesSeen()) if(!sp.has(a.uid)&&!(a.spotted&&!SS.G.online)){ a.spotted=true; sp.add(a.uid); hit=true; SS.emit('spotted',{actor:a}); } if(hit){ E.stop(); if(SS.G.resting&&SS.survival) SS.G.resting=false; } return hit; }

// ---------- setup / maps ----------
/* opt: attrs, species, look, skills replace the ready-made hero's own */
E.makeHero=(classId,name,opt)=>{ const raw=opt||{}; if(raw.snap){ const h=SS.heroes.thaw(raw.snap,Object.assign({name},raw)); if(h) return h; } opt=PT.tidyHero(opt||{},classId); const C=[].concat(SS.DATA.classes); const c=C.find(k=>k.id===classId)||C[0]; classId=c.id;
  const p={uid:SS.uid(),kind:'player',id:'player',name:name||c.heroName||c.name||'Hero',sprite:c.sprite||'player',classId,species:opt.species||c.race||'baseline',x:0,y:0,dir:1,faction:'player',level:1,xp:0,
    attrs:Object.assign({str:10,dex:10,con:10,int:10,wis:10,cha:10},opt.attrs||c.attrs),hp:1,maxHp:100,en:1,maxEn:90,stats:{},
    parts:{},statuses:[],cds:{},skills:(opt.skills||c.skills||[]).slice(),equip:{},inv:[],gold:c.gold==null?25:c.gold,ai:{state:'idle'},
    statPts:0,skillPts:c.skillPts||0,hotbar:Array(10).fill(null),hunger:0,thirst:0,pain:0,intox:0,fatigue:0,morale:70,sanity:90};
  for(const k of ['head','torso','larm','rarm','lleg','rleg']) p.parts[k]={hp:100,max:100};
  if(c.portrait) p.portrait=c.portrait; if(c.look) p.look=c.look; if(opt.look) p.look=opt.look; if(opt.species) p.own=true; if(opt.owner) p.owner=opt.owner; if(opt.pid) p.pid=opt.pid;
  const norm=e=>typeof e==='string'?[e,1]:Array.isArray(e)?[e[0],e[1]||1]:[e.id,e.qty||1];
  const eq=c.equip||[]; for(const e of (Array.isArray(eq)?eq:Object.values(eq))){ if(!e) continue; const [id,q]=norm(e); safe(()=>{ const it=SS.inv.make(id,q); if(SS.inv.add(p,it)){ const real=p.inv.find(i=>i.uid===it.uid)||p.inv.find(i=>i.id===id); SS.inv.equip(p,real); } }); }
  for(const e of c.items||c.inv||[]){ const [id,q]=norm(e); safe(()=>SS.inv.addId(p,id,q)); }
  let n=0; if(c.hotbar&&!opt.skills){ c.hotbar.slice(0,10).forEach((h,i)=>p.hotbar[i]=h&&typeof h==='object'?Object.assign({},h):h||null); n=10; } else for(const s of p.skills){ const d=SS.DATA.skills&&SS.DATA.skills[s]; if(d&&!d.passive&&n<10) p.hotbar[n++]=s; }
  if(n<9&&SS.inv.count(p,'stim')) p.hotbar[8]={item:'stim'}; if(n<10&&SS.inv.count(p,'bandage')) p.hotbar[9]={item:'bandage'};
  safe(()=>SS.combat.calcStats(p)); p.hp=p.maxHp; p.en=p.maxEn; return SS.heroes?SS.heroes.mark(p,raw):p; };
const fresh=(party,more)=>PT.wrap(Object.assign({party,mapStates:{},minutes:22*60,flags:{},quests:{},over:false},more));
E.newGame=(classId,name,opt,more)=>{ E.stop(); const p=E.makeHero(classId,name,opt); p.log=[]; SS.G=fresh([p],more); PT.local=p;
  E.loadMap('relay','start');
  safe(()=>{ SS.quest.start('relay9'); }); return SS.G; };

function prep(m){ const n=m.w*m.h; PT.eyes(m); if(!(m.seen instanceof Uint8Array)||m.seen.length!==n) m.seen=new Uint8Array(n);
  for(const k of ['props','doors','actors','items','traps','triggers','exits','lights','roofs','blood']) m[k]=m[k]||[]; m.spawns=m.spawns||{};
  ['props','triggers'].forEach(k=>m[k].forEach((o,i)=>{ if(o.bi==null) o.bi=i; }));
  m.items=m.items.map(i=>i.it?i:{x:i.x,y:i.y,it:SS.inv.make(i.id,i.qty||1)}); return m; }
function freeNear(x,y){ if(E.walkable(x,y)) return [x,y]; for(let r=1;r<8;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++) if(Math.max(Math.abs(dx),Math.abs(dy))===r&&E.walkable(x+dx,y+dy)) return [x+dx,y+dy]; return [x,y]; }
E.freeNear=freeNear;
E.loadMap=(id,spawn)=>{ const G=SS.G; if(!G) return false; E.stop(); PT.leave(G.player); G.player._cont=G.player._shop=G.player._give=null; let m=G.mapStates[id]; if(!m) m=safe(()=>prep(SS.buildMap(id)),null);
  if(!m){ if(SS.ui&&SS.ui.toast) SS.ui.toast('The way is blocked.'); return false; }
  let allies=[]; const old=G.map;
  if(old&&old!==m){ allies=old.actors.filter(a=>!a.dead&&a.faction==='ally'&&(!G.online||!a.lead||a.lead===G.player.uid||!PT.find(a.lead))); old.actors=old.actors.filter(a=>!allies.includes(a)); allies=allies.filter(a=>!m.actors.some(b=>!b.dead&&b.id===a.id&&b.kind==='npc')); if(id==='lowmarket') for(const a of allies) if(a.kind==='npc'||a.id==='tally'||a.id==='sable'){ a.faction='neutral'; a.ai={state:'idle'}; } G.mapStates[old.id||G.mapId]=old; }
  G.map=m; G.mapId=id; m.id=id; G.mapStates[id]=m; G.targeting=null; G.resting=false;
  let s=m.spawns[spawn]||m.spawns.start; const [sx,sy]=s?(Array.isArray(s)?s:[s.x,s.y]):[m.w>>1,m.h>>1];
  const p=G.player; p.x=-99; p.y=-99; const [x,y]=freeNear(sx,sy); p.x=x; p.y=y;
  for(const a of allies){ const q=freeNear(x,y); a.x=q[0]; a.y=q[1]; m.actors.push(a); }
  if(old&&old!==m) PT.empty(old);
  const first=!G.flags['visited_'+id]; G.flags['visited_'+id]=true;
  E.computeFov(); SS.emit('mapchange',{id,first}); if(SS.ui&&SS.ui.locationTitle) safe(()=>SS.ui.locationTitle(m.name));
  spotCheck(); checkTriggers(); PT.refresh(); E.save('auto'); return true; };
E.spotCheck=spotCheck;

// ---------- turn loop ----------
function ready(){ const G=SS.G; if(!G||!G.map||G.over||inTurn) return false; const p=G.player; if(p.dead||p.hp<=0) return false;
  if(G.online){ if(!PT.mine(p)){ if(!SS.replica) E.stop(); const t=Date.now(); if(!(t-(p._nag||0)<1500)){ p._nag=t; if(SS.ui&&SS.ui.toast) SS.ui.toast('Wait for your turn.'); } return false; } if(SS.replica) return canAct(p); if(!canAct(p)){ PT.auto(p); return false; } return true; }
  if(!canAct(p)){ if(!p._stun) E.endTurn(); return false; } return true; }
E.endTurn=()=>{ const G=SS.G; if(!G||G.over||inTurn||SS.replica) return; inTurn=true; if(G.online){ try{ PT.endTurn(); } finally{ inTurn=false; } return; }
  try{ const p=G.player, m=G.map; G.turn++; G.minutes+=.5;
    for(const a of m.actors.slice()){ if(a.dead||p.dead) continue; if(SS.dist(a,p)>40) continue; if(canAct(a)&&SS.ai) safe(()=>SS.ai.act(a)); }
    for(const a of [p].concat(m.actors)) if(!a.dead&&SS.combat) safe(()=>SS.combat.tickActor(a));
    if(!p.dead&&SS.survival) safe(()=>SS.survival.tick());
    if(SS.combat&&!p.dead) safe(()=>SS.combat.calcStats(p));
    E.computeFov(); spotCheck(); detect(1);
    SS.emit('turn',{turn:G.turn});
    if((p.dead||p.hp<=0)&&!G.over){ G.over=true; p.dead=true; E.stop(); SS.emit('gameover',{}); }
  } finally { inTurn=false; }
  const p=G.player; if(!G.over&&!canAct(p)&&!p._stun) p._stun=SS.later(()=>{ p._stun=null; if(SS.G===G&&!G.over&&!canAct(p)) E.endTurn(); },300); };
E.playerWait=()=>{ if(ready()) E.endTurn(); };

// ---------- movement ----------
E.stop=()=>{ const p=P(); if(p){ p._walk=(p._walk||0)+1; p._busy=false; } };
E.moveActor=(a,x,y)=>{ const d=doorAt(x,y); if(d&&!d.open){ if(d.locked||d.secret) return false; d.open=true; SS.emit('door',{door:d}); return true; }
  if(!E.walkable(x,y)) return false; const fx=a.x,fy=a.y; if(x!==fx) a.dir=x>fx?1:-1; a.x=x; a.y=y; SS.emit('move',{actor:a,fx,fy}); return true; };
function step(dx,dy){ // returns 'moved' | 'acted' | false ; consumes the turn on success
  const G=SS.G,p=G.player,x=p.x+dx,y=p.y+dy; if(dx) p.dir=dx>0?1:-1;
  if(has(p,'immobilize')||has(p,'net')){ SS.log('You struggle to break free.'); if(SS.chance(25+(p.attrs.str-10)*3)){ SS.combat.removeStatus(p,'immobilize'); SS.combat.removeStatus(p,'net'); SS.log('You tear yourself loose!'); } E.endTurn(); return 'acted'; }
  if(dx&&dy&&!(E.walkable(p.x+dx,p.y,true)&&E.walkable(p.x,p.y+dy,true))) return false;
  const a=E.actorAt(x,y); if(a&&a!==p&&a.faction!=='ally'&&a.kind!=='player') return false;
  if(!E.walkable(x,y,true)) return false;
  const fx=p.x,fy=p.y, threat=has(p,'disengage')||has(p,'disengaged')?[]:G.map.actors.filter(m=>!m.dead&&m.faction==='hostile'&&m.ai&&m.ai.state==='alert'&&SS.dist(m,p)<=1&&SS.dist(m,{x,y})>1&&canAct(m));
  for(const m of threat) if(SS.chance(50)){ SS.log('<b>'+m.name+'</b> strikes as you step away!'); safe(()=>SS.combat.attack(m,p,{noCounter:true})); if(p.dead||p.hp<=0){ if(!p.down) E.endTurn(); return 'acted'; } }
  if(a&&a!==p){ a.x=fx; a.y=fy; SS.emit('move',{actor:a,fx:x,fy:y}); }
  p.x=x; p.y=y; if(a&&a.kind==='player') as(a,E.computeFov); SS.emit('move',{actor:p,fx,fy}); SS.emit('step',{terr:E.terrain(x,y)});
  const map=G.map; E.computeFov(); springTrap(x,y); if(p.dead||p.hp<=0){ if(!p.down) E.endTurn(); return 'acted'; }
  if(checkExit(x,y)) return 'acted'; checkTriggers(); if(G.map!==map) return 'acted';
  E.endTurn(); return 'moved'; }
E.playerMove=(dx,dy)=>{ E.stop(); if(!ready()) return false; const p=P(),x=p.x+dx,y=p.y+dy; if(!dx&&!dy){ E.endTurn(); return true; }
  const a=E.actorAt(x,y); if(a&&a.faction==='hostile'){ strike(a); return true; } if(a&&a.down){ PT.help(a); return true; } if(a&&a.faction==='neutral'){ talk(a); return true; }
  const d=doorAt(x,y); if(d&&!d.open&&!d.secret){ E.interact(d); return true; }
  if(step(dx,dy)) return true; const pr=propAt(x,y); if(pr&&usable(pr)){ E.interact(pr); return true; } return false; };
function walk(path,arrive){ E.stop(); if(!path.length){ if(arrive) arrive(); return; } const G=SS.G, who=G.player, tok=who._walk, map=G.map; E.busy=true; let first=true;
  const go=()=>{ if(tok!==who._walk) return; if(SS.G!==G||G.map!==map||G.over||(modal()&&!first)) return E.stop();
    const fighting=!first&&E.inCombat(); if(fighting) return E.stop(); first=false;
    if(!path.length){ E.stop(); if(arrive) arrive(); return; }
    if(!ready()) return E.stop(); const p=G.player,[x,y]=path[0], d=doorAt(x,y);
    if(SS.dist(p,{x,y})!==1) return E.stop();
    if(d&&!d.open){ if(d.locked){ E.stop(); E.interact(d); return; } E.openDoor(d); E.endTurn(); }
    else { const r=step(x-p.x,y-p.y); if(!r) return E.stop(); if(r==='moved') path.shift(); else if(G.map!==map) return E.stop(); }
    if(tok!==who._walk) return; if(!path.length){ E.stop(); if(arrive) arrive(); return; }
    SS.later(()=>{ if(SS.G===G) as(who,go); },110); }; go(); }
E.playerGoTo=(x,y)=>{ if(!ready()) return false; const p=P(), path=E.path(p.x,p.y,x,y,{player:true}); if(!path.length) return false; walk(path,()=>{ if(itemsAt(x,y).length) E.pickup(); }); return true; };
function approach(x,y,arrive){ const p=P(), path=E.path(p.x,p.y,x,y,{player:true,adjacent:true}); if(!path.length&&SS.dist(p,{x,y})>1) return false; walk(path,arrive); return true; }
function approachProp(pr,arrive){ const p=P(); if(propDist(pr,p)<=1){ arrive(); return true; } let best=null;
  for(let y=pr.y-ph(pr)+1;y<=pr.y;y++) for(let x=pr.x;x<pr.x+pw(pr);x++){ const q=E.path(p.x,p.y,x,y,{player:true,adjacent:true}); if(q.length&&(!best||q.length<best.length)) best=q; }
  if(!best) return false; walk(best,arrive); return true; }

// ---------- combat ----------
const weapon=()=>{ const w=P().equip.main; return w?SS.inv.def(w):null; };
const range=()=>{ const w=weapon(); return w&&w.ranged?(+w.ranged||(P().stats||{}).range||7):(P().stats&&P().stats.range>1?P().stats.range:1); };
E.weaponRange=range;
const adist=(p,a)=>{ const s=a.size||1; return Math.max(Math.abs(p.x-SS.clamp(p.x,a.x,a.x+s-1)),Math.abs(p.y-SS.clamp(p.y,a.y-s+1,a.y))); };
function strike(a){ if(!ready()) return false; const amb=a.faction==='hostile'&&a.ai&&(a.ai.state==='idle'||a.ai.state==='patrol')?{acc:20,crit:35}:{}, p=P(), w=weapon(), rng=w&&w.ranged, d=adist(p,a); if(a.x!==p.x) p.dir=a.x>p.x?1:-1;
  if(rng){ if(d>range()||!E.los(p.x,p.y,a.x,a.y)) return false;
    if(w.ammo){ let ok=false; const q=p.equip.ammo||p.equip.off; if(q&&q.id===w.ammo&&q.qty>0){ q.qty--; if(!q.qty) delete p.equip[p.equip.ammo===q?'ammo':'off']; ok=true; } else ok=SS.inv.takeId(p,w.ammo,1);
      if(!ok){ SS.log('You have no '+w.ammo+' left.'); if(SS.ui&&SS.ui.toast) SS.ui.toast('Out of '+w.ammo+'!'); if(d>1) return false; safe(()=>SS.combat.attack(p,a,{mul:.4})); provoke(a); E.endTurn(); return true; } }
    SS.emit('projectile',{fx:p.x,fy:p.y,tx:a.x,ty:a.y,kind:((SS.inv.def(p.equip.main)||{}).wclass)==='shotgun'?'pellets':(p.equip.main||{}).id==='daybreaker'?'beam':'tracer'}); const r=safe(()=>SS.combat.attack(p,a,{ranged:true,acc:(d<=1?-20:0)+(amb.acc||0),crit:amb.crit||0}));
    if(w.ammo&&(!r||!r.hit)&&SS.chance(50)&&E.walkable(a.x,a.y,true)) drop(SS.inv.make(w.ammo,1),a.x,a.y);
  } else { if(d>range()) return false; if(amb.crit) SS.log('You strike <b>'+a.name+'</b> unawares!'); safe(()=>SS.combat.attack(p,a,amb)); }
  provoke(a); E.endTurn(); return true; }
function provoke(a){ if(!a.dead&&SS.ai&&SS.ai.alert&&a.kind!=='npc') safe(()=>SS.ai.alert(a)); }
E.attack=strike;

function talk(a){ const p=P(); if(a.x!==p.x){ p.dir=a.x>p.x?1:-1; a.dir=-p.dir; } E.stop(); if(SS.ui&&SS.ui.dialogue) SS.ui.dialogue.open(a); }

// doors that a roof covers when seen from outside (the south wall is always in view)
E.roofDoors=(m,r)=>(m.doors||[]).filter(d=>!d.secret&&d.y<r.y+r.h-1&&d.y>=r.y&&d.x>=r.x&&d.x<r.x+r.w&&(d.y===r.y||d.x===r.x||d.x===r.x+r.w-1));
const under=(r,q)=>q.x>=r.x&&q.x<r.x+r.w&&q.y>=r.y&&q.y<r.y+r.h;
// a click on a building from outside walks to its nearest door
function toBuilding(x,y){ const p=P(), m=M(), at={x,y}, r=(m.roofs||[]).find(r=>under(r,at)&&!under(r,p)); if(!r) return false;
  if(E.visible(x,y)&&(E.actorAt(x,y)||doorAt(x,y)||itemsAt(x,y).length||(propAt(x,y)&&usable(propAt(x,y))))) return false;
  let best=null; for(const d of m.doors) if(!d.secret&&under(r,d)&&(d.y===r.y||d.y===r.y+r.h-1||d.x===r.x||d.x===r.x+r.w-1)){ const q=E.path(p.x,p.y,d.x,d.y,{player:true,adjacent:true}); if(!q.length&&SS.dist(p,d)>1) continue; const n=q.length+(d.locked?1e3:0); if(!best||n<best.n) best={n,d,q}; }
  if(!best) return false; const {d,q}=best;
  if(E.inCombat()&&q.length){ walk(q.slice(0,1)); return true; }
  walk(q,()=>{ if(d.locked) SS.log('This door is locked.'); else if(!d.open) E.interact(d); else E.playerGoTo(d.x,d.y); }); return true; }
E.playerClick=(x,y)=>{ const G=SS.G; if(!G||G.over) return; if(E.busy){ E.stop(); return; }
  if(G.targeting){ const t=G.targeting; E.useSkill(t,x,y); return; }
  if(!ready()) return; const p=G.player,m=G.map; if(!inb(m,x,y)||toBuilding(x,y)||!m.seen[y*m.w+x]) return;
  const vis=E.visible(x,y), a=vis?E.actorAt(x,y):null;
  if(a===p){ if(itemsAt(x,y).length) E.pickup(); else { const e=m.exits.find(e=>over(e,x,y)); if(e) checkExit(x,y); else { const q=propAt(x,y); if(q&&usable(q)) E.interact(q); else E.endTurn(); } } return; }
  if(a&&a.faction==='hostile'){ if(adist(p,a)<=range()&&(range()<=1||E.los(p.x,p.y,a.x,a.y))){ strike(a); return; }
    const path=E.path(p.x,p.y,a.x,a.y,{player:true,adjacent:true}); if(path.length) walk(E.inCombat()?path.slice(0,1):path,E.inCombat()?null:()=>{ if(!a.dead&&adist(p,a)<=range()) strike(a); }); return; }
  if(a&&a.kind==='player'&&a.down){ if(SS.dist(p,a)<=1) PT.help(a); else approach(a.x,a.y,()=>{ if(a.down) PT.help(a); }); return; }
  if(a&&a.faction!=='hostile'&&(a.dialogue||a.kind==='npc')){ if(SS.dist(p,a)<=2&&E.los(p.x,p.y,a.x,a.y)) talk(a); else approach(a.x,a.y,()=>{ if(SS.dist(p,a)<=3) talk(a); else approach(a.x,a.y,()=>talk(a)); }); return; }
  const d=doorAt(x,y); if(d&&!d.secret&&!d.open){ approach(x,y,()=>E.interact(d)); return; }
  if(itemsAt(x,y).length&&E.playerGoTo(x,y)) return;
  const pr=propAt(x,y); if(pr&&usable(pr)&&!(m.exits.some(e=>over(e,x,y)))){ approachProp(pr,()=>E.interact(pr)); return; }
  if(E.inCombat()){ const q=E.path(p.x,p.y,x,y,{player:true}); if(q.length) walk(q.slice(0,1)); return; }
  E.playerGoTo(x,y); };

// what a click on your own tile would do, in a word; '' for nothing but waiting
E.underfoot=()=>{ const G=SS.G,p=G&&G.player,m=G&&G.map; if(!p||!m||p.dead||p.down) return ''; if(itemsAt(p.x,p.y).length) return 'Pick up'; if(m.exits.some(e=>over(e,p.x,p.y))) return 'Leave'; const q=propAt(p.x,p.y); return q&&usable(q)?'Use':''; };

// ---------- interaction ----------
E.openDoor=d=>{ d.open=true; SS.emit('door',{door:d}); E.computeFov(); spotCheck(); };
function noise(r){ const p=P(); for(const a of M().actors) if(!a.dead&&a.faction==='hostile'&&SS.dist(a,p)<=r&&SS.ai) safe(()=>SS.ai.alert(a)); }
// one attempt on a lock; true when opened
function tryLock(o,what){ const p=P(); if(!o.locked) return true; const dc=typeof o.locked==='number'?o.locked:12;
  if(o.key&&(SS.inv.count(p,o.key)||SS.G.online&&SS.G.party.some(h=>SS.inv.count(h,o.key)))){ o.locked=0; SS.log('You unlock the '+what+' with the <b>'+((SS.inv.def({id:o.key})||SS.DATA.items[o.key]||{}).name||'key')+'</b>.'); return true; }
  if(SS.inv.count(p,'bypass_chip')){ if(SS.chance(SS.clamp(50+(p.attrs.dex-10)*4-(dc-12)*4,8,92))){ o.locked=0; SS.log('The lock on the '+what+' clicks open.'); SS.audio&&safe(()=>SS.audio.sfx('door')); return true; }
    if(SS.chance(35)){ SS.inv.takeId(p,'bypass_chip',1); SS.log('The bypass chip burns out.'); } else SS.log('The lock resists your attempt.'); return false; }
  noise(9); SS.render&&SS.render.shake&&SS.render.shake(3);
  if(SS.chance(SS.clamp(28+(p.attrs.str-10)*5-(dc-12)*3+(o.strain=(o.strain||0)+1)*7-7,10,90))){ o.locked=0; SS.log('You smash the '+what+' open!'); return true; }
  SS.log('The '+what+' is locked. You throw your weight against it, but it holds.'); return false; }
const normItems=o=>{ o.items=(o.items||[]).map(i=>i.uid?i:SS.inv.make(typeof i==='string'?i:i.id,i.qty||1)).filter(Boolean); };
E.interact=o=>{ if(!o||!ready()) return false; const G=SS.G,p=G.player;
  if(o.kind==='player') return PT.help(o); if(o.kind==='npc'||o.kind==='mob'){ if(o.faction==='hostile') return strike(o); talk(o); return true; }
  if(o.id===undefined){ // door
    if(SS.dist(p,o)>1) return false; if(o.open){ if(E.actorAt(o.x,o.y)||itemsAt(o.x,o.y).length) return false; o.open=false; SS.emit('door',{door:o}); E.endTurn(); return true; }
    if(tryLock(o,'door')) E.openDoor(o); E.endTurn(); return true; }
  const def=SS.PROPS[o.id]||{}, nm=o.name||cap(o.id); if(propDist(o,p)>1) return false; if(o.x!==p.x) p.dir=o.x>p.x?1:-1;
  if(o.locked&&!tryLock(o,nm)){ E.endTurn(); return true; }
  if(o.flag) G.flags[o.flag]=true;
  const map=G.map; let did=false;
  if(def.container||(o.items&&o.items.length)||o.loot||o.gold){ normItems(o); if(o.loot){ o.items=o.items.concat(safe(()=>SS.inv.rollLoot(o.loot,(map.def&&map.def.level)||map.level||p.level),[])||[]); o.loot=null; }
    const fresh=!o.opened; o.opened=true; SS.emit('open',{prop:o}); if(o.text&&fresh) SS.log(o.text); if(o.gold){ p.gold+=o.gold; SS.log('You find <span class=gold>'+o.gold+' creds</span>.'); SS.emit('gold',{n:o.gold}); o.gold=0; }
    if(o.onUse) safe(()=>o.onUse(G,o)); if(G.map===map){ if(SS.ops) SS.ops.openCont(o); if(SS.ui&&SS.ui.container) SS.ui.container(o); E.endTurn(); } SS.quest&&SS.quest.sync&&SS.quest.sync(); return true; }
  if(o.onUse){ if(o.text&&SS.ui) SS.ui.narrator(nm,o.text); safe(()=>o.onUse(G,o)); did=true; }
  else if(o.id==='heater'||o.id==='fire_barrel'){ const n=SS.inv.count(p,'raw_protein'); if(n){ SS.inv.takeId(p,'raw_protein',n); SS.inv.addId(p,'dumplings',n); SS.log('You cook what you were carrying. It smells almost like food.'); } if(o.id==='heater') rest(); else if(!n&&o.text) SS.ui.narrator(nm,o.text); did=o.id!=='heater'; }
  else if(o.id==='bed'||o.id==='bedroll'||o.id==='med_bed'||o.id==='couch') rest();
  else if(o.id==='tap'){ p.thirst=0; let f=0; for(const it of p.inv) if(it.id==='canteen'){ it.charges=(SS.inv.def(it)||{}).charges||3; f=1; } SS.log('You drink deep'+(f?' and refill your canteen':'')+'.'); did=true; }
  else if(o.id==='charger'){ if(o.text) SS.ui.narrator(nm,o.text); if(!o.opened){ o.opened=true; SS.combat.heal(p,Math.round(p.maxHp*.3)); SS.combat.addStatus(p,'overclocked',60,1); p.morale=Math.min(100,p.morale+15); SS.log('The old charger wakes up and gives you everything it has.'); } did=true; }
  else if(o.text){ if(SS.ui) SS.ui.narrator(nm,o.text); did=true; }
  else if(o.id==='switchbox'){ o.opened=!o.opened; SS.log('Breakers clack over, one after another.'); did=true; }
  if(did&&G.map===map) E.endTurn(); if(SS.quest&&SS.quest.sync) SS.quest.sync(); return true; };
function rest(){ if(hostilesSeen().length){ SS.log('You cannot rest with enemies in sight.'); return; } safe(()=>SS.survival.rest(60)); }

function drop(it,x,y){ const m=M(), ex=m.items.find(i=>i.x===x&&i.y===y&&i.it.id===it.id&&(SS.inv.def(it)||{}).stack>1); if(ex) ex.it.qty+=it.qty; else m.items.push({x,y,it}); }
E.dropAt=drop;
E.pickup=gi=>{ if(!ready()) return false; const p=P(),m=M(); const list=gi?[gi]:itemsAt(p.x,p.y); let n=0;
  for(const g of list){ if(SS.dist(p,g)>1) continue; const it=g.it; if(SS.inv.add(p,it)){ m.items.splice(m.items.indexOf(g),1); n++; SS.log('Picked up <b>'+itemName(it)+'</b>.'); SS.emit('pickup',{it}); } else { SS.log('No room for <b>'+itemName(it)+'</b>.'); if(SS.ui&&SS.ui.toast) SS.ui.toast('Inventory full'); } }
  if(n) E.endTurn(); return n>0; };
E.dropItem=it=>{ if(!ready()) return false; const p=P(); for(const s in p.equip) if(p.equip[s]===it){ if(!SS.inv.unequip(p,s)) return false; }
  if((SS.inv.def(it)||{}).type==='quest'){ SS.log('You had better hold on to that.'); return false; }
  SS.inv.remove(p,it,it.qty||1); drop(it,p.x,p.y); SS.log('Dropped <b>'+itemName(it)+'</b>.'); SS.combat.calcStats(p); E.endTurn(); return true; };
E.useItem=it=>{ if(!it||!ready()) return false; if(it.item) it=it.item; if(typeof it==='string') it=P().inv.find(i=>i.id===it); if(!it) return false;
  const p=P(), d=SS.inv.def(it)||{}; let ok; if(d.slot&&!d.use){ const s=Object.keys(p.equip).find(k=>p.equip[k]===it); ok=s?SS.inv.unequip(p,s):SS.inv.equip(p,it); } else ok=SS.inv.use(p,it);
  if(ok){ SS.combat.calcStats(p); if(!SS.G.targeting) E.endTurn(); } return !!ok; };

E.beginTarget=id=>{ const G=SS.G; if(!ready()) return false; const s=SS.DATA.skills[id]; if(!s||s.passive) return false; if(G.targeting===id){ G.targeting=null; return false; }
  if(s.target==='self'||(!s.range&&s.target!=='dir'&&s.target!=='enemy'&&s.target!=='tile')){ return E.useSkill(id,G.player.x,G.player.y); }
  const c=G.player.cds[id]; if(c>0||G.player.en<(s.energy||0)){ const why=c>0?'Not ready yet ('+c+')':'Not enough energy'; if(SS.ui&&SS.ui.toast) SS.ui.toast(why); return false; }
  E.stop(); G.targeting=id; return true; };
E.cancelTarget=()=>{ if(SS.G) SS.G.targeting=null; };
E.useSkill=(id,x,y)=>{ const G=SS.G; if(!ready()) return false; const s=SS.DATA.skills[id]; if(!s) return false; const p=G.player; if(x===undefined){ x=p.x; y=p.y; }
  const a=E.actorAt(x,y), c=SS.skills.canUse(p,id,s.target==='self'?p:(a||{x,y})); if(!c.ok){ if(SS.ui&&SS.ui.toast) SS.ui.toast(c.why||'Cannot do that'); if(p.cds[id]>0||p.en<(s.energy||0)) G.targeting=null; return false; }
  if(x!==p.x) p.dir=x>p.x?1:-1; const map=G.map; G.targeting=null; const ok=safe(()=>SS.skills.use(p,id,x,y),false); if(ok&&G.map===map){ if(a&&a.faction==='hostile') provoke(a); E.endTurn(); } return !!ok; };

// ---------- traps, secrets, triggers, exits ----------
E.detect=mode=>detect(mode);
function detect(mode){ const p=P(),m=M(),r=mode>1?4:2, per=(mode>1?Math.max(p.attrs.wis,p.attrs.int):p.attrs.wis)+(p.skills.includes('keen_eye')?6:0), bonus=mode>1?45:0; let n=0;
  for(const t of m.traps) if(t.hidden&&!t.done&&SS.dist(p,t)<=r&&E.visible(t.x,t.y)&&SS.chance(SS.clamp(20+bonus+(per-(t.dc||12))*5,4,95))){ t.hidden=false; n++; SS.log('You notice a <b>'+(t.kind||'')+' trap</b>!'); E.stop(); }
  for(const d of m.doors) if(d.secret&&SS.dist(p,d)<=(mode>1?4:2)&&(E.visible(d.x,d.y)||SS.dist(p,d)<=1)&&SS.chance(SS.clamp((mode>1?65:12)+(per-10)*4,8,95))){ d.secret=false; n++; SS.log('You discover a <b>hidden door</b>!'); if(SS.ui&&SS.ui.toast) SS.ui.toast('Hidden door discovered'); E.stop(); }
  return n; }
E.search=()=>{ if(!ready()) return false; const n=detect(2); if(!n) SS.log('You search the area and find nothing.'); E.endTurn(); return n>0; };
function springTrap(x,y){ const m=M(),p=P(); if(propsAt(x,y).some(q=>q.id==='spikes')) SS.combat.damage(p,{pierce:SS.ri(4,8)},{part:SS.pick(['lleg','rleg'])});
  const t=m.traps.find(t=>t.x===x&&t.y===y&&!t.done); if(!t) return; const known=!t.hidden; t.hidden=false; t.done=true; E.stop();
  if(SS.chance((known?55:15)+(p.attrs.dex-10)*4)){ SS.log('You slip past the <b>'+t.kind+' trap</b>.'); return; }
  const dv=t.dmg, dmg=Array.isArray(dv)?SS.ri(dv[0],dv[1]):(dv||10); SS.emit('trap',{x,y,kind:t.kind}); SS.log('You trigger a <b>'+t.kind+' trap</b>!');
  const leg=SS.pick(['lleg','rleg']), C=SS.combat;
  if(t.kind==='snare'){ C.damage(p,{blunt:Math.ceil(dmg/2)},{part:leg}); C.addStatus(p,'immobilize',3,1); }
  else if(t.kind==='poison'){ C.damage(p,{pierce:Math.ceil(dmg/2)},{part:'torso'}); C.addStatus(p,'poison',6,3); }
  else if(t.kind==='rubble'){ C.damage(p,{blunt:dmg},{part:'head'}); C.addStatus(p,'daze',3,1); }
  else { C.damage(p,{blunt:dmg},{part:leg}); C.addStatus(p,'immobilize',2,1); }
  noise(6); }
function checkTriggers(){ const G=SS.G,m=G.map,p=G.player; const ins=p._in||(p._in=new Set()); for(const t of m.triggers.slice()){ if(t.done||!over(t,p.x,p.y)){ ins.delete(t); continue; } if(ins.has(t)) continue; ins.add(t); if(t.once!==false) t.done=true;
    E.stop(); if(t.id) G.flags['trig_'+t.id]=true; if(t.text&&SS.ui){ safe(()=>SS.ui.narrator(t.title||t.name||m.name,t.text)); if(G.online) for(const h of PT.heroes()) if(h!==p) as(h,()=>SS.log('<span class=dimtxt>'+p.name+' finds:</span> '+[].concat(t.text).join(' '))); } if(t.fn) safe(()=>t.fn(G)); if(G.map!==m) return; }
  if(SS.quest&&SS.quest.sync) SS.quest.sync(); }
function checkExit(x,y){ const G=SS.G,p=G.player,e=G.map.exits.find(e=>over(e,x,y)); if(!e) return false; E.stop();
  if(p.down) return false; if(e.if&&!e.if(G)){ SS.log('That way is shut, for now.'); return false; }
  if(e.to==='world'){ if(E.inCombat()){ SS.log('You cannot travel while enemies are upon you.'); return false; } E.save('auto'); if(SS.ui&&SS.ui.worldMap) SS.ui.worldMap(); return true; }
  return E.loadMap(e.to,e.at||'start'); }

// ---------- save / load ----------
const store=()=>{ try{ return window.localStorage||null; }catch(e){ return null; } };
const DROP={def:1,src:1,target:1,killer:1,leader:1};
const enc=a=>{ let s=''; for(let i=0;i<a.length;i++) s+=a[i]?'1':'0'; return s; };
const rle=t=>{ const o=[]; for(let i=0;i<t.length;){ let j=i; while(j<t.length&&t[j]===t[i]) j++; o.push(t[i]+'*'+(j-i)); i=j; } return o.join(','); };
const unrle=s=>{ const o=[]; for(const c of s.split(',')){ const [t,n]=c.split('*'); for(let i=0;i<+n;i++) o.push(t); } return o; };
const unprop=a=>Array.isArray(a)?{uid:SS.uid(),id:a[0],x:a[1],y:a[2],flip:!!a[3],bi:a[4],scattered:true,opened:false,items:[],w:(SS.PROPS[a[0]]||{}).w||1,h:(SS.PROPS[a[0]]||{}).h||1}:a;
const packProp=p=>p.bi!=null&&!p.name&&!p.turns&&!p.expires&&!p.opened&&!p.removed&&!usable(p)?[p.id,p.x,p.y,p.flip?1:0,p.bi]:p;
Object.assign(E,{packProp,unpackProp:unprop,rle,unrle,prep});
E.serialize=()=>JSON.stringify(SS.G,function(k,v){ if(k==='log'&&Array.isArray(v)) return v.slice(-60);
  if(k==='vis') return undefined; if(v instanceof Uint8Array) return enc(v);
  if(k==='t'&&Array.isArray(v)) return rle(v); if(k==='props'&&Array.isArray(v)) return v.map(packProp); if(k[0]==='_') return undefined; if(DROP[k]&&v&&typeof v==='object'&&(k==='def'||v.uid)) return undefined; return v; });
E.save=slot=>{ const G=SS.G,s=store(); if(!G||G.over||!s||SS.replica) return false; safe(()=>SS.heroes.sync()); if(G.online) slot='party'; try{ s.setItem(SAVE+(slot||'auto'),E.serialize()); if(!G.online) s.setItem('daylight_last_slot',slot||'auto'); return true; }catch(e){ if(slot&&slot!=='auto') try{ s.removeItem(SAVE+'auto'); s.setItem(SAVE+slot,E.serialize()); return true; }catch(e2){} return false; } };
E.hasSave=slot=>{ const s=store(); if(!s) return false; try{ if(slot) return !!s.getItem(SAVE+slot); for(let i=0;i<s.length;i++) { const k=s.key(i)||''; if(k.startsWith(SAVE)&&k!==SAVE+'party') return true; } }catch(e){} return false; };
E.load=slot=>{ const s=store(); if(!s) return false; try{ let raw=s.getItem(SAVE+(slot||s.getItem('daylight_last_slot')||'auto')); if(!raw&&!slot) for(let i=0;i<s.length&&!raw;i++){ const k=s.key(i); if(k.startsWith(SAVE)&&k!==SAVE+'party') raw=s.getItem(k); } if(!raw) return false;
    const G=JSON.parse(raw); E.stop();
    if(!G.party){ const p=G.player; p.at=G.mapId; p.log=G.log||[]; p.turn=G.turn||0; G.party=[p]; for(const k of ['player','mapId','log','turn','targeting','resting','restTurns']) delete G[k]; } // saves from before parties
    PT.wrap(G);
    for(const id in G.mapStates){ const m=G.mapStates[id], f=prep(SS.buildMap(id)); if(typeof m.t==='string') m.t=unrle(m.t); m.props=m.props.map(unprop); for(const k of ['seen']) m[k]=typeof m[k]==='string'?Uint8Array.from(m[k],c=>+c):new Uint8Array(m.w*m.h); m.def=f.def;
      for(const k of ['props','triggers']) for(const o of m[k]){ const b=f[k][o.bi]; if(b) for(const q in b) if(typeof b[q]==='function') o[q]=b[q]; }
      m.exits=f.exits; prep(m); }
    if(!G.map) return false; G.over=false;
    for(const p of G.party){ PT.modern(p); p.tgt=null; p.resting=false; p.wait=false; for(const k in p.equip){ const it=p.equip[k]; if(it){ const same=p.inv.find(i=>i.uid===it.uid); if(same) p.equip[k]=same; } } }
    for(const id in G.mapStates) for(const a of G.mapStates[id].actors) if(a.sr===null) delete a.sr;
    SS.G=G; PT.local=G.party[0]; const anew=safe(()=>SS.heroes.settle(G),false); for(const p of G.party) as(p,()=>{ SS.combat.calcStats(p); E.computeFov(); }); SS.emit('mapchange',{id:G.mapId,loaded:true}); if(SS.ui&&SS.ui.locationTitle) safe(()=>SS.ui.locationTitle(G.map.name)); if(anew) E.save(slot||s.getItem('daylight_last_slot')||'auto'); return true;
  }catch(e){ console.error(e); return false; } };
})();
