(function(){ 'use strict'; const SS=window.SS;
const D=id=>SS.DATA.skills[id];
const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const GUNS=/^(pistol|smg|rifle|shotgun)$/, gunSkill=d=>!!d.weapon&&d.weapon.some(w=>GUNS.test(w));
const C=()=>SS.combat, E=()=>SS.engine;
const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function side(a){ return a.faction==='player'||a.faction==='ally'?1:a.faction==='hostile'?2:0; }
const isFoe=(a,b)=>!!a&&!!b&&a!==b&&!a.dead&&!b.dead&&side(a)>0&&side(b)>0&&side(a)!==side(b);
const isFriend=(a,b)=>!a.dead&&!b.dead&&side(a)>0&&side(a)===side(b);
function everyone(){ const G=SS.G; if(!G||!G.map)return []; return SS.party.heroes().concat(G.map.actors||[]).filter(a=>a&&!a.dead); }
function at(x,y){ return everyone().find(a=>a.x===x&&a.y===y)||null; }
const machine=a=>C().isMachine(a);
const los=(x,y,a,b)=>(x===a&&y===b)||E().los(x,y,a,b);
function mp(a){ const v=(a.stats&&a.stats.magicPower)||0; return v>=60?v/100:1+v/100; }
function wdef(a,slot){ const it=a.equip&&a.equip[slot]; return it?(SS.inv&&SS.inv.def?SS.inv.def(it):SS.DATA.items[it.id]):null; }
const has=(a,s)=>!!(C().hasStatus&&C().hasStatus(a,s));
const status=(t,id,n,p,src)=>{ if(t&&!t.dead)C().addStatus(t,id,n,p,src); };
const drop=(a,...ids)=>ids.forEach(i=>{ if(has(a,i))C().removeStatus(a,i); });
const wake=(t,src)=>{ if(t&&!t.dead&&t.faction==='hostile'&&SS.ai&&SS.ai.alert&&side(src)===1&&!has(t,'sleep'))SS.ai.alert(t); };
const proj=(a,t,kind)=>SS.emit('projectile',{fx:a.x,fy:a.y,tx:t.x,ty:t.y,kind});
function norm(t){ return !t?null:Array.isArray(t)?{x:t[0],y:t[1]}:{x:t.x,y:t.y}; }
function dirIdx(a,tx,ty){ if(tx===a.x&&ty===a.y)return a.dir<0?4:0; return ((Math.round(Math.atan2(ty-a.y,tx-a.x)/(Math.PI/4))%8)+8)%8; }
const free=a=>a.en==null||!a.maxEn;

function tiles(a,id,tx,ty){
  const d=D(id), out=[]; if(!d||!a)return out;
  const add=(x,y,ox,oy)=>{ const m=SS.G&&SS.G.map; if(!m||x<0||y<0||x>=m.w||y>=m.h||E().opaque(x,y))return; if(los(ox,oy,x,y))out.push([x,y]); };
  const i=dirIdx(a,tx,ty), v=DIRS[i], n=d.aoe||1;
  switch(d.shape){
    case 'arc': [i+7,i,i+1].forEach(k=>add(a.x+DIRS[k%8][0],a.y+DIRS[k%8][1],a.x,a.y)); break;
    case 'line': for(let k=1;k<=n;k++){ const x=a.x+v[0]*k,y=a.y+v[1]*k; if(E().opaque(x,y))break; add(x,y,a.x,a.y); } break;
    case 'cone': for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++){ if(!x&&!y)continue; const c=(x*v[0]+y*v[1])/(Math.hypot(x,y)*Math.hypot(v[0],v[1])); if(c>=.7)add(a.x+x,a.y+y,a.x,a.y); } break;
    case 'ring': for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)if(x||y)add(a.x+x,a.y+y,a.x,a.y); break;
    case 'blast': for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)add(tx+x,ty+y,tx,ty); break;
    case 'self': out.push([a.x,a.y]); break;
    default: out.push([tx,ty]);
  }
  return out;
}
const foesIn=(a,ts)=>everyone().filter(b=>isFoe(a,b)&&ts.some(t=>t[0]===b.x&&t[1]===b.y)).sort((p,q)=>dist(a,p)-dist(a,q));
function skillRange(a,d){ if(gunSkill(d)&&d.shape!=='cone'){ const w=wdef(a,'main'); return Math.max(3,(w&&+w.ranged)||d.range); } return d.range; }

const AMMO_SLOTS=['ammo','off'];
function ammoCount(a,id){ let n=SS.inv.count(a,id); for(const k of AMMO_SLOTS){ const q=a.equip[k]; if(q&&q.id===id&&!(a.inv||[]).includes(q))n+=q.qty||0; } return n; }
function takeAmmo(a,id){ for(const k of AMMO_SLOTS){ const q=a.equip[k]; if(q&&q.id===id&&q.qty>0){ if(!--q.qty)delete a.equip[k]; return true; } } return SS.inv.takeId(a,id,1); }
function canUse(a,id,target){
  const no=why=>({ok:false,why}), d=D(id);
  if(!d||!a||a.dead)return no('Unavailable');
  if(d.passive)return no('Passive skill');
  if(a.cds&&a.cds[id]>0)return no('On cooldown: '+a.cds[id]+' turns');
  if(!free(a)&&a.en<d.energy)return no('Not enough energy');
  const w=wdef(a,'main'), pl=a.faction==='player';
  if(pl){
    if(d.weapon&&!(w&&d.weapon.includes(w.wclass)))return no('Requires: '+d.weapon.join(' or '));
    if(d.twoHand&&!(w&&w.twoHand&&!w.ranged))return no('Requires a two-handed melee weapon');
    if(d.shield){ const o=wdef(a,'off'); if(!o||o.type!=='shield')return no('Requires a shield'); }
    if(gunSkill(d)&&w.ammo&&ammoCount(a,w.ammo)<1)return no('Out of '+w.ammo);
    if(id==='make_camp'&&E().inCombat&&E().inCombat())return no('Enemies are near');
  }
  if(id==='dash'&&(has(a,'immobilize')||has(a,'net')))return no('You cannot move');
  const t=norm(target);
  if(t&&d.target!=='self'){
    if(Math.max(Math.abs(t.x-a.x),Math.abs(t.y-a.y))>skillRange(a,d))return no('Out of range');
    if(!los(a.x,a.y,t.x,t.y))return no('No line of sight');
    const v=at(t.x,t.y);
    if(d.target==='enemy'){ if(!v||!isFoe(a,v))return no('No enemy there');
      if(d.shape==='line'&&!tiles(a,id,t.x,t.y).some(q=>q[0]===t.x&&q[1]===t.y))return no('Not in a straight line'); }
    if(id==='blink'&&(v||!E().walkable(t.x,t.y)))return no('That tile is blocked');
    if(id==='dash'&&!isFoe(a,v||a)&&(v||!E().walkable(t.x,t.y)))return no('That tile is blocked');
    if(id==='dash'&&!dashPath(a,t).length&&!(v&&dist(a,v)<=1))return no('No clear path');
  }
  return {ok:true,why:''};
}

function moveTo(a,x,y){
  const fx=a.x,fy=a.y; if(x!==fx)a.dir=x>fx?1:-1; a.x=x;a.y=y;
  SS.emit('move',{actor:a,fx,fy});
  if(SS.G&&a.kind==='player'&&E().computeFov)SS.party.as(a,E().computeFov);
}
function dashPath(a,t){ // greedy walk of up to 4 tiles, stopping next to an occupied target
  const occ=!!at(t.x,t.y), out=[]; let x=a.x,y=a.y;
  for(let k=0;k<4;k++){
    const dx=Math.sign(t.x-x),dy=Math.sign(t.y-y); if(!dx&&!dy)break;
    if(occ&&Math.max(Math.abs(t.x-x),Math.abs(t.y-y))<=1)break;
    const o=[[dx,dy],[dx,0],[0,dy]].find(s=>(s[0]||s[1])&&E().walkable(x+s[0],y+s[1])); if(!o)return [];
    x+=o[0];y+=o[1];out.push([x,y]);
  }
  const r=Math.max(Math.abs(t.x-x),Math.abs(t.y-y));
  return r<=(occ?1:0)?out:[];
}
function knock(src,t,n,crash){
  if(!t||t.dead)return;
  const dx=Math.sign(t.x-src.x),dy=Math.sign(t.y-src.y), mr=(t.stats&&t.stats.moveRes)||0;
  if(SS.chance(Math.min(90,mr)))return;
  const fx=t.x,fy=t.y; let hit=false,k=0;
  for(;k<n;k++){ if(!E().walkable(t.x+dx,t.y+dy)){hit=true;break;} t.x+=dx;t.y+=dy; }
  if(t.x!==fx||t.y!==fy){ SS.emit('move',{actor:t,fx,fy}); if(SS.G&&t.kind==='player')SS.party.as(t,E().computeFov); }
  if(hit&&crash){ C().damage(t,{blunt:crash},{src}); status(t,'stun',1,1,src); }
}
function strike(a,t,o){
  if(!t||t.dead||a.dead)return {hit:false};
  return C().attack(a,t,Object.assign({noCounter:true},o))||{hit:false};
}
function shoot(a,t,o){ // engine.js pays for ordinary shots itself, so skills pay for theirs here
  const w=wdef(a,'main'), am=w&&w.ammo;
  if(!t||t.dead)return {hit:false};
  if(a.faction==='player'&&am&&!takeAmmo(a,am))return {hit:false,none:true};
  proj(a,t,w&&w.wclass==='shotgun'?'pellets':w&&w.id==='daybreaker'?'beam':'tracer');
  return strike(a,t,Object.assign({ranged:true},o));
}
function bolt(a,t,type,lo,hi,o){ // spell damage; returns true on hit
  o=o||{}; if(!t||t.dead)return false;
  if(!o.sure&&SS.chance(Math.min(40,((t.stats&&t.stats.dodge)||0)/2))){ SS.emit('miss',{actor:t}); wake(t,a); return false; }
  C().damage(t,{[type]:Math.max(1,Math.round(SS.ri(lo,hi)*mp(a)*(o.mul||1)))},{src:a});
  wake(t,a); return true;
}
function healParts(a,n){ for(const k in a.parts||{}){ const p=a.parts[k]; p.hp=Math.min(p.max,p.hp+n); } }

const FX={
  arc_cut(a,t,ts){ foesIn(a,ts).forEach(f=>{ const r=strike(a,f,{mul:.9}); if(r.hit&&SS.chance(25))status(f,'bleed',4,2,a); }); },
  flurry(a,t){ for(let i=0;i<3&&!t.dead;i++)strike(a,t,{mul:.6,acc:5}); },
  riposte(a){ status(a,'riposte',4,1,a); },
  double_tap(a,t){ for(let i=0;i<2&&!t.dead;i++)shoot(a,t,{mul:.75}); },
  spray(a,t,ts){ foesIn(a,ts).slice(0,4).forEach(f=>{ if(shoot(a,f,{mul:.8}).hit&&SS.chance(30))status(f,'stagger',2,1,a); }); },
  breach_blast(a,t,ts){ if(SS.render&&SS.render.shake)SS.render.shake(5); const w=wdef(a,'main'); if(a.faction==='player'&&w&&w.ammo&&!takeAmmo(a,w.ammo))return; proj(a,t,'pellets');
    foesIn(a,ts).forEach(f=>{ if(strike(a,f,{mul:.95,ranged:true}).hit)knock(a,f,1); }); },
  skull_ringer(a,t){ if(strike(a,t,{mul:1.15,part:'head'}).hit){ if(SS.chance(60))status(t,'stun',2,1,a); else status(t,'daze',3,1,a); } },
  shockwave(a,t,ts){ if(SS.render&&SS.render.shake)SS.render.shake(6); foesIn(a,ts).forEach(f=>{ C().damage(f,{blunt:SS.ri(10,16)},{src:a}); wake(f,a); if(SS.chance(50))status(f,'stagger',3,1,a); }); },
  backstab(a,t){
    const st=t.ai&&t.ai.state, flank=everyone().some(b=>b!==a&&isFriend(a,b)&&dist(b,t)<=1);
    const good=['sleep','stun','blind'].some(s=>has(t,s))||(t.faction==='hostile'&&(st==='sleep'||st==='idle'||st==='patrol'))||flank;
    if(good)SS.log('<span class=sk>Backstab</span> finds an opening!'); strike(a,t,{mul:good?2.2:1.2,acc:10});
  },
  toxin_edge(a){ status(a,'toxin_edge',8,3,a); },
  lunge(a,t,ts){ foesIn(a,ts).forEach(f=>strike(a,f,{mul:1.1})); },
  impale(a,t){ if(strike(a,t,{mul:1.35}).hit){ status(t,'immobilize',3,1,a); status(t,'bleed',4,3,a); } },
  aimed_shot(a,t){ shoot(a,t,{mul:1.35,acc:20}); },
  pinning_shot(a,t){ if(shoot(a,t,{mul:.85,part:SS.pick(['lleg','rleg'])}).hit)status(t,'immobilize',3,1,a); },
  suppress(a,t,ts){ foesIn(a,ts).slice(0,4).forEach(f=>shoot(a,f,{mul:.75})); },
  shield_bash(a,t){ C().damage(t,{blunt:SS.ri(6,10)},{src:a}); wake(t,a); if(SS.chance(40))status(t,'stun',1,1,a); else status(t,'stagger',2,1,a); knock(a,t,1); },
  raise_shield(a){ status(a,'raised_shield',4,1,a); },
  servo_kick(a,t){ C().damage(t,{blunt:SS.ri(4,8)},{src:a}); wake(t,a); knock(a,t,2,8); },
  whirl(a,t,ts){ foesIn(a,ts).forEach(f=>strike(a,f,{mul:1})); },
  rally_cry(a,t,ts){ SS.emit('shout',{actor:a,text:'BREACH! BREACH!'}); status(a,'warcry',8,1,a); foesIn(a,ts).forEach(f=>{ drop(f,'sleep'); wake(f,a); if(SS.chance(35))status(f,'daze',2,1,a); }); },
  seize_initiative(a){ status(a,'initiative',5,1,a); for(const k in a.cds)if(k!=='seize_initiative')a.cds[k]=Math.max(0,a.cds[k]-2); },
  dash(a,t,ts,x,y){ const p=dashPath(a,{x,y}); if(p.length){ const e=p[p.length-1]; moveTo(a,e[0],e[1]); } if(isFoe(a,t)&&dist(a,t)<=1)strike(a,t,{mul:.8,ranged:false}); },
  disengage(a){
    drop(a,'immobilize','net'); const fs=everyone().filter(b=>isFoe(a,b)).sort((p,q)=>dist(a,p)-dist(a,q)); const f=fs[0]; if(!f)return;
    let best=null,bs=dist(a,f);
    for(const v of DIRS){ let x=a.x,y=a.y; for(let k=0;k<2;k++){ if(!E().walkable(x+v[0],y+v[1]))break; x+=v[0];y+=v[1];
      const s=Math.min(...fs.slice(0,6).map(q=>dist({x,y},q))); if(s>bs){bs=s;best=[x,y];} } }
    if(best)moveTo(a,best[0],best[1]); },
  adrenaline(a){ if(!free(a))a.en=Math.min(a.maxEn,a.en+25); drop(a,'daze','stagger'); status(a,'adrenaline',6,1,a); },
  first_aid(a){ drop(a,'bleed'); healParts(a,8); C().heal(a,12); },
  make_camp(){ if(SS.survival&&SS.survival.makeCamp)SS.survival.makeCamp(); },
  heat_spike(a,t){ proj(a,t,'fire'); if(bolt(a,t,'fire',12,18)&&SS.chance(35))status(t,'burn',3,3,a); },
  firestorm(a,t,ts,x,y){ proj(a,{x,y},'fire'); if(SS.render&&SS.render.shake)SS.render.shake(5); foesIn(a,ts).forEach(f=>{ bolt(a,f,'fire',16,24,{sure:true}); if(SS.chance(40))status(f,'burn',3,3,a); }); },
  heat_bloom(a,t,ts){ foesIn(a,ts).forEach(f=>{ bolt(a,f,'fire',18,26,{sure:true}); status(f,'burn',4,3,a); }); },
  packet_storm(a,t){ for(let i=0;i<3;i++){ let v=t; if(v.dead)v=everyone().filter(b=>isFoe(a,b)&&dist(a,b)<=8&&los(a.x,a.y,b.x,b.y)).sort((p,q)=>dist(a,p)-dist(a,q))[0]; if(!v)break; proj(a,v,'arcane'); bolt(a,v,'arcane',5,8,{sure:true}); } },
  shutdown(a,t,ts,x,y){ proj(a,{x,y},'arcane'); foesIn(a,ts).forEach(f=>{ if(SS.chance(Math.max(5,85-5*(f.level||1))))status(f,'sleep',6,1,a); else { SS.emit('miss',{actor:f}); wake(f,a); } }); },
  firewall(a){ status(a,'shielded',10,Math.round(25*mp(a)),a); },
  blink(a,t,ts,x,y){ drop(a,'immobilize','net'); moveTo(a,x,y); },
  arc_jolt(a,t){ proj(a,t,'shock'); if(bolt(a,t,'shock',10,17)&&SS.chance(30))status(t,'daze',2,1,a); },
  chain_arc(a,t){ const done=[]; let from=a,v=t,m=1; for(let i=0;i<4&&v;i++){ proj(from,v,'shock'); done.push(v); const p={x:v.x,y:v.y}; bolt(a,v,'shock',18,26,{sure:true,mul:m}); m*=.8; from=p;
      v=everyone().filter(b=>isFoe(a,b)&&!done.includes(b)&&dist(p,b)<=3&&los(p.x,p.y,b.x,b.y)).sort((q,r)=>dist(p,q)-dist(p,r))[0]; } },
  mend(a){ const n=Math.round(38*mp(a)); drop(a,'bleed'); healParts(a,10); C().heal(a,n); everyone().forEach(b=>{ if(b!==a&&isFriend(a,b)&&dist(a,b)<=2)C().heal(b,Math.round(n/2)); }); },
  emp_lance(a,t){ const m=machine(t); if(bolt(a,t,'sacred',11,17,{mul:m?1.7:1})&&m&&!t.dead&&SS.chance(50)) SS.combat.addStatus(t,'stun',2,1,a); },
  overclock(a){ everyone().forEach(b=>{ if(b===a||(isFriend(a,b)&&dist(a,b)<=3))status(b,'overclocked',10,1,a); }); },
  emp_burst(a,t,ts){ let n=0; foesIn(a,ts).filter(machine).forEach(f=>{ n++; bolt(a,f,'sacred',12,20,{sure:true}); if(SS.chance(70))status(f,'fear',5,1,a); }); if(!n)SS.log('Nothing here runs on current.'); }
};

function use(a,id,tx,ty,opts){
  opts=opts||{}; const d=D(id); if(!d||!a)return false;
  if(d.target==='self'||tx==null||ty==null){ tx=a.x;ty=a.y; }
  let r=canUse(a,id,{x:tx,y:ty});
  if(!r.ok&&opts.free&&/energy|cooldown/.test(r.why)){ // scrolls: skip cost and cooldown, keep every other check
    const cd=a.cds,en=a.en; a.cds={}; if(a.en!=null)a.en=1e6; r=canUse(a,id,{x:tx,y:ty}); a.cds=cd; a.en=en; }
  if(!r.ok){ if(SS.G&&a===SS.G.player)SS.log('<span class=sk>'+d.name+'</span>: '+r.why+'.'); return false; }
  if(!opts.free){ if(!free(a))a.en=Math.max(0,a.en-d.energy); if(d.cd){ a.cds=a.cds||{}; a.cds[id]=d.cd; } }
  if(tx!==a.x)a.dir=tx>a.x?1:-1;
  const ts=tiles(a,id,tx,ty), t=d.target==='self'?a:at(tx,ty);
  SS.near('<b>'+a.name+'</b> uses <span class=sk>'+d.name+'</span>.');
  SS.emit('skill',{actor:a,id,tx,ty,tiles:ts,fx:d.fx});
  FX[id](a,t,ts,tx,ty);
  return true;
}
function learnInfo(id){
  const p=SS.G&&SS.G.player,d=D(id); if(!p||!d)return {ok:false,why:'Unavailable'};
  if(p.skills.includes(id))return {ok:false,why:'Already known'};
  const lv=[0,1,2,4][d.tier]||1; if((p.level||1)<lv)return {ok:false,why:'Requires level '+lv};
  const m=(d.req||[]).filter(r=>!p.skills.includes(r)); if(m.length)return {ok:false,why:'Requires '+m.map(r=>D(r).name).join(', ')};
  if(!(p.skillPts>0))return {ok:false,why:'No skill points'};
  return {ok:true,why:''};
}
const canLearn=id=>learnInfo(id).ok;
function learn(id){
  if(!canLearn(id))return false; const p=SS.G.player,d=D(id);
  p.skillPts--; p.skills.push(id);
  if(!d.passive&&p.hotbar){ const i=p.hotbar.findIndex(h=>!h); if(i>=0)p.hotbar[i]=id; }
  C().calcStats(p); SS.log('You learn <span class=sk>'+d.name+'</span>.'); return true;
}
SS.skills={canUse,use,tiles,learn,canLearn,learnInfo,effects:FX};
})();
