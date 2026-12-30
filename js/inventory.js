(function(){ 'use strict';
const SS=window.SS;
const GW=10,GH=6;
const inv=SS.inv={GRID_W:GW,GRID_H:GH};
const say=h=>{ if(SS.log&&SS.G) SS.log(h); };
const isPlayer=a=>!!a&&(a.kind==='player'||(SS.G&&SS.G.player===a));
const maxStack=d=>Math.max(1,d.stack||1);
const recalc=a=>{ if(SS.combat&&SS.combat.calcStats&&a.attrs) SS.combat.calcStats(a); };
const UNKNOWN={id:'?',name:'Curious Trinket',type:'misc',w:1,h:1,price:1,rarity:'common',desc:'You cannot say what this is.',stack:1};

inv.def=it=>{ const id=typeof it==='string'?it:it&&it.id; return SS.DATA.items[id]||UNKNOWN; };
function normal(it){
  const d=inv.def(it);
  if(it.uid==null) it.uid=SS.uid();
  if(!(it.qty>0)) it.qty=1;
  if(it.dur==null&&d.dur) it.dur=d.dur;
  if(it.charges==null&&d.charges) it.charges=d.charges;
  return it;
}
inv.make=(id,qty)=>normal({uid:SS.uid(),id,qty:qty==null?1:qty,x:0,y:0});

function bag(a){ return a.inv||(a.inv=[]); }
function fits(list,it,x,y){
  const d=inv.def(it);
  if(!(x>=0&&y>=0)||x+d.w>GW||y+d.h>GH) return false;
  for(const o of list){
    if(o===it||o.uid===it.uid) continue;
    const e=inv.def(o);
    if(x<o.x+e.w&&o.x<x+d.w&&y<o.y+e.h&&o.y<y+d.h) return false;
  }
  return true;
}
function spot(list,it){
  const d=inv.def(it);
  for(let y=0;y+d.h<=GH;y++) for(let x=0;x+d.w<=GW;x++) if(fits(list,it,x,y)) return [x,y];
  return null;
}
inv.canPlace=(a,it,x,y)=>fits(bag(a),it,x,y);
inv.place=(a,it,x,y)=>{
  const list=bag(a), d=inv.def(it);
  const slot=Object.keys(a.equip||{}).find(s=>a.equip[s]===it);
  const detach=()=>{ if(slot){ delete a.equip[slot]; recalc(a); if(SS.emit) SS.emit('equip',{it,slot,actor:a,off:true}); } };
  if(fits(list,it,x,y)){
    it.x=x; it.y=y;
    if(!list.includes(it)) list.push(it);
    detach(); return true;
  }
  if(maxStack(d)>1){ // dropped onto a matching stack: merge
    const o=list.find(o=>o!==it&&o.id===it.id&&!o.echo===!it.echo&&x>=o.x&&x<o.x+d.w&&y>=o.y&&y<o.y+d.h);
    if(o){
      const n=Math.min(it.qty,maxStack(d)-o.qty);
      if(n<=0) return false;
      if(n<it.qty&&!list.includes(it)) return false;
      o.qty+=n; it.qty-=n;
      if(it.qty<=0){ const i=list.indexOf(it); if(i>=0) list.splice(i,1); }
      return true;
    }
  }
  return false;
};

/* All or nothing: on failure neither the actor nor the item is changed. */
inv.add=(a,it)=>{
  if(!a||!it) return false;
  normal(it);
  if(it.id==='gold'){
    a.gold=(a.gold||0)+it.qty;
    if(isPlayer(a)&&SS.emit) SS.emit('gold',{n:it.qty});
    return true;
  }
  const list=bag(a), max=maxStack(inv.def(it));
  if(list.includes(it)) return true;
  let left=it.qty; const merges=[], fresh=[];
  if(max>1) for(const o of list){
    if(!left) break;
    if(o.id!==it.id||o.qty>=max||!o.echo!==!it.echo) continue;
    const n=Math.min(left,max-o.qty); merges.push([o,n]); left-=n;
  }
  const tmp=list.slice();
  while(left>0){
    const n=Math.min(left,max);
    const s=fresh.length?Object.assign({},it,{uid:SS.uid(),qty:n}):Object.assign({},it,{qty:n});
    const p=spot(tmp,s);
    if(!p) return false;
    s.x=p[0]; s.y=p[1]; tmp.push(s); fresh.push(s); left-=n;
  }
  for(const m of merges) m[0].qty+=m[1];
  fresh.forEach((s,i)=>{ if(i===0){ it.qty=s.qty; it.x=s.x; it.y=s.y; list.push(it); } else list.push(s); });
  return true;
};
inv.addId=(a,id,qty)=>inv.add(a,inv.make(id,qty));
inv.remove=(a,it,qty)=>{
  if(!a||!it) return false;
  const list=bag(a), n=qty==null?it.qty:qty;
  const i=list.findIndex(o=>o===it||o.uid===it.uid);
  if(i>=0){
    const o=list[i];
    if(n>=o.qty) list.splice(i,1); else o.qty-=n;
    return true;
  }
  for(const s in a.equip||{}) if(a.equip[s]&&a.equip[s].uid===it.uid){ delete a.equip[s]; recalc(a); return true; }
  return false;
};
inv.count=(a,id)=>id==='gold'?(a.gold||0):bag(a).reduce((s,o)=>s+(o.id===id?o.qty:0),0);
inv.takeId=(a,id,qty)=>{
  let n=qty==null?1:qty;
  if(inv.count(a,id)<n) return false;
  if(id==='gold'){ a.gold-=n; return true; }
  const list=bag(a);
  for(let i=list.length-1;i>=0&&n>0;i--){
    const o=list[i]; if(o.id!==id) continue;
    const t=Math.min(n,o.qty); o.qty-=t; n-=t;
    if(o.qty<=0) list.splice(i,1);
  }
  return true;
};

/* ---------- equipment ---------- */
inv.equip=(a,it)=>{
  const d=inv.def(it), slot=d.slot;
  if(!slot) return false;
  normal(it);
  const eq=a.equip||(a.equip={});
  if(eq[slot]===it) return true;
  const out=[];
  if(eq[slot]) out.push(slot);
  if(slot==='main'&&d.twoHand&&eq.off) out.push('off');
  if(slot==='off'&&eq.main&&inv.def(eq.main).twoHand) out.push('main');
  // Work on a trial copy so a full pack never loses anything.
  const list=bag(a), trial=list.filter(o=>o!==it&&o.uid!==it.uid), moved=[];
  const old=out.map(s=>eq[s]).sort((p,q)=>{ const P=inv.def(p),R=inv.def(q); return R.w*R.h-P.w*P.h; });
  const held=list.includes(it);
  for(const o of old){
    const g={uid:o.uid,id:o.id,x:0,y:0};
    const p=held&&fits(trial,g,it.x,it.y)?[it.x,it.y]:spot(trial,g);
    if(!p){ if(isPlayer(a)) say('No room in your pack to put away <b>'+inv.def(o).name+'</b>.'); return false; }
    g.x=p[0]; g.y=p[1]; trial.push(g); moved.push([o,p]);
  }
  const i=list.findIndex(o=>o===it||o.uid===it.uid);
  if(i>=0) list.splice(i,1);
  for(const s of out) delete eq[s];
  for(const m of moved){ m[0].x=m[1][0]; m[0].y=m[1][1]; list.push(m[0]); }
  eq[slot]=it;
  recalc(a);
  if(SS.emit) SS.emit('equip',{it,slot,actor:a});
  return true;
};
inv.unequip=(a,slot)=>{
  const it=a.equip&&a.equip[slot];
  if(!it) return false;
  const p=spot(bag(a),it);
  if(!p){ if(isPlayer(a)) say('Your pack is full.'); return false; }
  it.x=p[0]; it.y=p[1]; bag(a).push(it); delete a.equip[slot];
  recalc(a);
  if(SS.emit) SS.emit('equip',{it,slot,actor:a,off:true});
  return true;
};
/* Extras: gear wear, ammunition, refilling. */
inv.wear=(a,slot,n)=>{
  const it=a.equip&&a.equip[slot]; if(!it||it.dur==null||it.dur<=0) return false;
  it.dur=Math.max(0,it.dur-(n==null?1:n));
  if(it.dur>0) return false;
  if(isPlayer(a)) say('<b>'+inv.def(it).name+'</b> '+(it.id==='glowrod'?'fades out.':'breaks!'));
  if(it.id==='glowrod') delete a.equip[slot];
  recalc(a); return true;
};
inv.repair=(it)=>{ const d=inv.def(it); if(d.dur) it.dur=d.dur; };
inv.hasAmmo=a=>{ const w=a.equip&&a.equip.main, d=w&&inv.def(w); return !d||!d.ammo||!isPlayer(a)||inv.count(a,d.ammo)>0; };
inv.useAmmo=a=>{ const w=a.equip&&a.equip.main, d=w&&inv.def(w); return !d||!d.ammo||!isPlayer(a)||inv.takeId(a,d.ammo,1); };
inv.refill=a=>{ let n=0; for(const o of bag(a)){ const c=inv.def(o).charges; if(c&&o.charges<c){ o.charges=c; n++; } } return n; };

/* ---------- using ---------- */
function healParts(a,n){
  const ps=Object.values(a.parts||{}).filter(p=>p.hp<p.max).sort((p,q)=>p.hp/p.max-q.hp/q.max);
  for(const p of ps){ if(n<=0) break; const t=Math.min(n,p.max-p.hp); p.hp+=t; n-=t; }
}
function castScroll(a,id,tx,ty){
  const sk=SS.DATA.skills&&SS.DATA.skills[id];
  if(!sk||!SS.skills) return false;
  if(tx==null){
    if(sk.target==='self'){ tx=a.x; ty=a.y; }
    else {
      const G=SS.G, r=sk.range||6; let best=null,bd=99;
      for(const m of (G&&G.map&&G.map.actors)||[]){
        if(m.dead||m.faction!=='hostile') continue;
        const dd=SS.dist(a,m);
        if(dd<=r&&dd<bd&&SS.engine.los(a.x,a.y,m.x,m.y)){ best=m; bd=dd; }
      }
      if(!best){ say('There is no enemy in reach of the scroll.'); return false; }
      tx=best.x; ty=best.y;
    }
  }
  // Scrolls need neither training, energy nor cooldown: lend them, then restore.
  a.skills=a.skills||[]; a.cds=a.cds||{};
  const known=a.skills.includes(id), en=a.en, cd=a.cds[id];
  if(!known) a.skills.push(id);
  a.en=Math.max(a.en||0,999); delete a.cds[id];
  let ok=false;
  try{ ok=!!SS.skills.use(a,id,tx,ty); }
  finally{
    a.en=en; if(cd) a.cds[id]=cd; else delete a.cds[id];
    if(!known){ const i=a.skills.indexOf(id); if(i>=0) a.skills.splice(i,1); }
  }
  return ok;
}
inv.use=(a,it,tx,ty)=>{
  if(!a||!it) return false;
  const d=inv.def(it), u=d.use, C=SS.combat;
  if(!u) return d.slot?inv.equip(a,it):false;
  if(d.charges){
    if(it.charges==null) it.charges=d.charges;
    if(it.charges<=0){ if(isPlayer(a)) say('<b>'+d.name+'</b> is empty. Find a clean tap.'); return false; }
  }
  if(u.cast&&!castScroll(a,u.cast,tx,ty)) return false;
  // consume first, so that effects never leave a free item behind
  if(d.charges) it.charges--; else inv.remove(a,it,1);
  if(isPlayer(a)) say('You use <b>'+d.name+'</b>.');
  if(u.cure) for(const s of u.cure) if(C.hasStatus(a,s)) C.removeStatus(a,s);
  if(u.heal_parts) healParts(a,u.heal_parts);
  if(u.hp) C.heal(a,u.hp);
  if(u.en) a.en=SS.clamp((a.en||0)+u.en,0,a.maxEn||0);
  for(const k of ['hunger','thirst','pain','intox','fatigue','morale','sanity'])
    if(u[k]&&a[k]!=null) a[k]=SS.clamp(a[k]+u[k],0,100);
  if(u.status&&(u.status.chance==null||SS.chance(u.status.chance))) C.addStatus(a,u.status.id,u.status.turns,u.status.power,a);
  if(u.xp&&isPlayer(a)) C.addXp(u.xp);
  recalc(a);
  if(SS.emit) SS.emit('useItem',{it,actor:a});
  return true;
};

/* ---------- loot & trade ---------- */
inv.rollLoot=(id,level)=>{
  const t=SS.DATA.loot[id], out=[]; level=level||1;
  if(!t) return out;
  const push=(iid,n)=>{
    const d=inv.def(iid), m=maxStack(d);
    const o=m>1&&out.find(o=>o.id===iid&&o.qty+n<=m);
    if(o){ o.qty+=n; return; }
    while(n>0){ const q=Math.min(n,m), it=inv.make(iid,q); if(it.dur&&d.type!=='consumable') it.dur=Math.max(1,Math.round(d.dur*(0.45+SS.rnd()*0.55))); out.push(it); n-=q; }
  };
  if(t.gold&&SS.chance(t.gold[0])) push('gold',Math.max(1,Math.round(SS.ri(t.gold[1],t.gold[2])*(1+0.15*(level-1)))));
  for(const e of t.always||[]) push(e[0],SS.ri(e[1]||1,e[2]||e[1]||1));
  const pool=t.items.filter(e=>level>=(e[4]||1));
  const total=(t.none||0)+pool.reduce((s,e)=>s+e[1],0);
  for(let r=SS.ri(t.rolls[0],t.rolls[1]);r>0;r--){
    let k=SS.rnd()*total;
    for(const e of pool){ k-=e[1]; if(k<0){ push(e[0],SS.ri(e[2]||1,e[3]||e[2]||1)); break; } }
  }
  return out;
};
/* Price of the whole stack. buy=true: what the player pays; false: what a trader offers. */
inv.price=(it,buy)=>{
  const d=inv.def(it), q=(typeof it==='object'&&it.qty)||1;
  if(!d.price) return 0;
  if(it.id==='gold') return q;
  let v=d.price*q;
  if(d.dur&&it.dur!=null) v*=0.35+0.65*SS.clamp(it.dur/d.dur,0,1);
  if(!buy) v*=d.type==='misc'?0.8:0.4;
  return Math.max(1,Math.round(v));
};
})();
