/* Everything a player can do to their belongings and themselves outside of a turn. Panels only draw; they ask for
   changes with SS.ops.run(name, ...), which acts on the focused hero here or, for a guest, on the host's machine. */
(function(){ 'use strict'; const SS=window.SS;
const O=SS.ops={}, GW=10, GH=6;
const P=()=>SS.G&&SS.G.player, ui=()=>SS.ui||{};
const def=it=>(SS.DATA.items&&SS.DATA.items[it.id])||{id:it.id,name:it.id,type:'misc',w:1,h:1,price:1};
const sfx=n=>{ try{ SS.audio&&SS.audio.sfx(n); }catch(e){} };
const toast=t=>{ if(ui().toast) ui().toast(t); };
const full=()=>{ toast('No room in your pack.'); sfx('error'); return false; };
const maxStack=it=>def(it).stack||1;
const drop1=(l,it)=>{ const i=l.indexOf(it); if(i>=0) l.splice(i,1); return i>=0; };
// see heroes.js: a hero playing below their level cannot part with what their higher self still owns
const lent=it=>{ if(!it.echo) return false; toast('<b>'+def(it).name+'</b> still belongs to your hero at a higher level. You can use it, but not part with it.'); sfx('error'); return true; };
const recalc=()=>{ try{ SS.combat.calcStats(P()); }catch(e){} };
O.slotOf=it=>def(it).slot||(def(it).type==='shield'?'off':def(it).type==='weapon'?'main':null);
O.fits=(list,W,H,it,x,y)=>{ const d=def(it),w=d.w||1,h=d.h||1; if(x<0||y<0||x+w>W||y+h>H) return false;
  return !list.some(o=>{ if(o===it||o.x==null||o.x<0) return false; const e=def(o); return x<o.x+(e.w||1)&&o.x<x+w&&y<o.y+(e.h||1)&&o.y<y+h; }); };
const autoPlace=(list,it)=>{ for(let y=0;y<GH;y++) for(let x=0;x<GW;x++) if(O.fits(list,GW,GH,it,x,y)){ it.x=x; it.y=y; return true; } return false; };
O.ground=()=>{ const G=SS.G,p=P(); return (G.map.items||[]).filter(g=>Math.max(Math.abs(g.x-p.x),Math.abs(g.y-p.y))<=1); };

/* ---------- the other side of the table: an open container or a shop ---------- */
// handing things to a companion within reach; a guest is told the companion's pack by the host
O.near=u=>{ const p=P(),t=SS.party.find(u); return t&&t!==p&&!t.away&&!t.dead&&!t.down&&!p.down&&t.at===p.at&&SS.dist(t,p)<=1?t:null; };
O.openCont=o=>{ const p=P(); p._give=null; o.items=o.items||[]; for(let i=0;i<o.items.length;i++) if(!o.items[i].uid) o.items[i]=SS.inv.make(o.items[i].id,o.items[i].qty||1); p._shop=null; p._cont=o;
  if(o.gold){ const n=o.gold; o.gold=0; p.gold=(p.gold||0)+n; SS.emit('gold',{n}); SS.log('Found <span class=gold>'+n+' creds</span>.'); } };
O.openShop=n=>{ const p=P(); p._cont=p._give=null; p._shop=n; O.stock(n); };
O.side=()=>{ const p=P(); if(!p) return null; if(p._cont) return {t:'cont',o:p._cont,list:p._cont.items||[]}; if(p._shop) return {t:'shop',o:p._shop,list:O.stock(p._shop)};
  if(p._give){ if(SS.replica) return p._give; const t=O.near(p._give); return t?{t:'give',o:{id:t.uid,name:t.name},list:t.inv}:null; } return null; };
O.shopData=n=>(SS.DATA.dialogues[n.dialogue||n.id]||{}).shop||{items:[]};
O.stock=n=>{ const G=SS.G; if(SS.replica) return P()._stock||[]; G.shops=G.shops||{}; const k=n.dialogue||n.id;
  if(!G.shops[k]) G.shops[k]=(O.shopData(n).items||[]).map(e=>{ const id=typeof e==='string'?e:e.id,d=SS.DATA.items[id]; if(!d) return null;
    return SS.inv.make(id,(typeof e==='object'&&e.qty)||((d.stack||1)>1?Math.min(d.stack,d.type==='ammo'?20:5):1)); }).filter(Boolean);
  return G.shops[k]; };
O.unit=(it,buy)=>{ const n=P()._shop, s=n?O.shopData(n):{}, base=def(it).price||1, m=s.buyMul; let v;
  if(!buy&&m!=null&&m<=1) v=base*m; else { try{ v=SS.inv.price(Object.assign({},it,{qty:1}),buy); }catch(e){ v=buy?base:base*.4; } if(buy&&m>1) v=base*m; }
  const c=SS.clamp((((P().attrs||{}).cha||10)-10)*.01,-.1,.1); v*=buy?1-c:1+c; // a pleasant face
  return Math.max(buy?1:0,Math.round(v)); };
O.wants=it=>{ const n=P()._shop; if(!n) return false; const s=O.shopData(n),d=def(it); if(d.type==='quest') return false; return !s.types||!s.types.length||s.types.includes('all')||s.types.includes(d.type)||s.types.includes(d.wclass)||s.types.includes(d.slot); };

/* src is {t:'inv'|'equip'|'cont'|'shop'|'ground', slot} ; items travel by uid and are looked up again here */
function get(src,uid){ const p=P(); if(!src) return null; const f=l=>(l||[]).find(i=>i&&i.uid===uid)||null;
  switch(src.t){ case 'inv': return f(p.inv); case 'equip': return p.equip[src.slot]&&p.equip[src.slot].uid===uid?p.equip[src.slot]:null;
    case 'cont': return p._cont?f(p._cont.items):null; case 'shop': return p._shop?f(O.stock(p._shop)):null; case 'ground': return f(O.ground().map(g=>g.it)); } return null; }
function lift(src,it){ const p=P();
  if(src.t==='inv') drop1(p.inv,it);
  else if(src.t==='equip'){ delete p.equip[src.slot]; recalc(); SS.emit('equip',{it}); }
  else if(src.t==='cont') drop1(p._cont.items,it);
  else if(src.t==='ground'){ const a=SS.G.map.items,i=a.findIndex(g=>g.it===it); if(i>=0) a.splice(i,1); } }
function buy(it,all){ const p=P(),n=all?it.qty||1:1,c=O.unit(it,true)*n; if((p.gold||0)<c){ toast('Not enough creds.'); sfx('error'); return false; }
  const ni=n===(it.qty||1)?it:SS.inv.make(it.id,n), st=O.stock(p._shop);
  if(!SS.inv.add(p,ni)) return full();
  if(ni===it) drop1(st,it); else it.qty-=n;
  p.gold-=c; sfx('coins'); SS.log('Bought <b>'+def(it).name+'</b> for <span class=gold>'+c+' creds</span>.'); return true; }
function sell(src,it){ const p=P(); if(!p._shop||lent(it)) return false; if(!O.wants(it)){ toast('The merchant has no interest in that.'); sfx('error'); return false; }
  const c=O.unit(it,false)*(it.qty||1); lift(src,it); const st=O.stock(p._shop), same=maxStack(it)>1&&st.find(o=>o.id===it.id);
  if(same) same.qty=(same.qty||1)+(it.qty||1); else st.push(it);
  p.gold=(p.gold||0)+c; sfx('coins'); SS.log('Sold <b>'+def(it).name+'</b> for <span class=gold>'+c+' creds</span>.'); return true; }
function toPack(src,it){ if(src.t==='shop') return buy(it,false); if(src.t==='inv') return true;
  const q=it.qty; if(src.t!=='equip'){ const held=Object.assign({},it); if(!SS.inv.add(P(),held)) return full(); lift(src,it); it.qty=q; } else if(!SS.inv.unequip(P(),src.slot)) return full();
  sfx('pickup'); SS.emit('pickup',{it}); return true; }
function equip(src,it){ const p=P(); if(!O.slotOf(it)||src.t==='equip') return false;
  if(src.t!=='inv'){ const had=p.inv.slice(); if(!toPack(src,it)) return false; it=p.inv.find(o=>!had.includes(o)&&o.id===it.id); if(!it) return true; }
  if(!SS.inv.equip(p,it)){ toast('You cannot equip that now.'); sfx('error'); return false; }
  recalc(); sfx('equip'); return true; }
function toCont(src,it){ const p=P(); if(src.t==='cont') return true; if(src.t==='shop'||!p._cont||lent(it)) return false; const list=p._cont.items=p._cont.items||[]; lift(src,it);
  const s=maxStack(it)>1&&list.find(o=>o.id===it.id&&(o.qty||1)+(it.qty||1)<=maxStack(it));
  if(s) s.qty=(s.qty||1)+(it.qty||1); else list.push(it); sfx('pickup'); return true; }

const F={
  buy:(src,it,all)=>buy(it,all), sell, toPack, equip, toCont,
  unequip(src){ if(!SS.inv.unequip(P(),src.slot)) return full(); recalc(); sfx('equip'); return true; },
  toPackAt(src,it,x,y){ const p=P(),d=def(it); if(src.t==='shop') return buy(it,false);
    const over=p.inv.find(o=>o!==it&&o.x!=null&&x<o.x+(def(o).w||1)&&o.x<x+(d.w||1)&&y<o.y+(def(o).h||1)&&o.y<y+(d.h||1));
    if(over&&over.id===it.id&&!over.echo===!it.echo&&maxStack(it)>1){ const m=Math.min(maxStack(it)-(over.qty||1),it.qty||1);
      if(m>0){ over.qty=(over.qty||1)+m; it.qty=(it.qty||1)-m; if(it.qty<=0) lift(src,it); if(src.t!=='inv') SS.emit('pickup',{it:over}); sfx('pickup'); return true; } }
    if(O.fits(p.inv,GW,GH,it,x,y)){ if(src.t!=='inv'){ lift(src,it); p.inv.push(it); if(src.t!=='equip') SS.emit('pickup',{it}); } it.x=x; it.y=y; sfx('pickup'); return true; }
    if(src.t==='inv'&&over){ const ox=it.x,oy=it.y,vx=over.x,vy=over.y,rest=p.inv.filter(o=>o!==it&&o!==over); // swap
      if(O.fits(rest,GW,GH,it,x,y)){ it.x=x; it.y=y; if(O.fits(rest.concat(it),GW,GH,over,ox,oy)){ over.x=ox; over.y=oy; sfx('pickup'); return true; } it.x=ox; it.y=oy; over.x=vx; over.y=vy; }
      sfx('error'); return false; }
    return src.t==='inv'?false:toPack(src,it); },
  toGround(src,it){ if(src.t==='shop'||src.t==='ground'||lent(it)) return false; if(def(it).type==='quest'){ toast('Better hold on to that.'); sfx('error'); return false; }
    const p=P(); if(src.t==='inv'&&SS.engine.dropItem) SS.engine.dropItem(it); else { lift(src,it); SS.G.map.items.push({x:p.x,y:p.y,it}); } sfx('drop'); return true; },
  // all or nothing: it only leaves this pack if there is room in the other. In a fight it costs the turn
  toHero(src,it){ const p=P(),t=O.near(p._give); if(src.t!=='inv'&&src.t!=='equip'||lent(it)) return false; if(!t){ X.closeSide(); if(ui().closeSide) ui().closeSide(); toast('Stand next to each other to hand things over.'); return false; }
    const f=SS.party.fightOf(p); if(f&&!SS.party.mine(p)){ toast('Wait for your turn.'); return false; }
    const q=it.qty; if(!SS.inv.add(t,Object.assign({},it))){ toast('<b>'+t.name+'</b> has no room for that.'); sfx('error'); return false; } lift(src,it); it.qty=q;
    const n='<b>'+def(it).name+'</b>'+(q>1?' x'+q:''); SS.log('You hand '+n+' to <b>'+t.name+'</b>.'); SS.party.as(t,()=>{ SS.log('<b>'+p.name+'</b> hands you '+n+'.'); sfx('pickup'); }); sfx('pickup');
    if(f) SS.engine.endTurn(); return true; },
  use(src,it){ return SS.engine.useItem(it); }
};
/* things that name no single item */
const X={
  useHeld:id=>SS.engine.useItem((P().inv||[]).find(i=>i.id===id)),
  sort(){ const p=P(),old=p.inv.map(i=>[i,i.x,i.y]),l=p.inv.slice().sort((a,b)=>{ const c=def(a),d=def(b); return (d.w||1)*(d.h||1)-(c.w||1)*(c.h||1)||String(c.type).localeCompare(d.type); }); l.forEach(i=>i.x=null); if(!l.every(i=>autoPlace(l,i))) old.forEach(o=>{ o[0].x=o[1]; o[0].y=o[2]; }); },
  tidy(){ const p=P(); for(const it of p.inv) if(it.x==null||it.x<0) autoPlace(p.inv,it); },
  takeAll(){ const p=P(); if(!p._cont) return; let no=false; for(const it of (p._cont.items||[]).slice()){ if(!SS.inv.add(p,it)){ no=true; continue; } drop1(p._cont.items,it); SS.emit('pickup',{it}); } if(no) full(); else if(ui().closeSide) ui().closeSide(); },
  closeSide(){ const p=P(); p._cont=p._shop=p._give=null; },
  give(u){ const p=P(),t=O.near(u); if(!t){ const o=SS.party.find(u); if(o&&!o.away) toast(o.down?'Click <b>'+o.name+'</b> to help them up first.':'Stand next to <b>'+o.name+'</b> to hand things over.'); return; } SS.engine.stop(); p._cont=p._shop=null; p._give=t.uid; if(ui().give) ui().give(); },
  attr(k){ const p=P(); if(!(p.statPts>0)||!SS.srd.ATTRS.includes(k)) return; p.statPts--; p.attrs[k]++; recalc(); },
  learn(id){ const p=P(); if(!SS.skills.learn(id)) return; sfx('learn'); recalc(); const k=SS.DATA.skills[id]; if(!k.passive&&!p.hotbar.includes(id)){ const i=p.hotbar.findIndex(x=>!x); if(i>=0) p.hotbar[i]=id; } },
  hotbar(i,v){ const p=P(); p.hotbar=p.hotbar||Array(10).fill(null); if(!(i>=0&&i<10)) return; if(typeof v==='string'){ const o=p.hotbar.indexOf(v); if(o>=0&&o!==i) p.hotbar[o]=p.hotbar[i]||null; } p.hotbar[i]=v||null; },
  swapHot(i,j){ const h=P().hotbar; if(!(i in h)||!(j in h)) return; const t=h[i]; h[i]=h[j]; h[j]=t; },
  letters(ids){ const G=SS.G,p=P(); G.letters=G.letters||[]; for(const i of p.inv) if(ids.includes(i.id)&&!G.letters.includes(i.id)) G.letters.push(i.id); },
  choose:i=>SS.talk.choose(i), closeTalk:()=>SS.talk.close(),
  sleep(h){ const p=P(); if(!p._bed) return; p._bed=false; SS.survival.sleep(h); },

  /* ---------- the road ---------- */
  setOut(id){ const G=SS.G,p=P(),n=SS.DATA.world.nodes.find(n=>n.id===id); if(!n||p.down||!O.known(n)) return; if(SS.engine.inCombat()||SS.party.fightOf(p)){ toast('You cannot travel with enemies on you.'); return; }
    const here=O.nodeOf(p.at); p._road={to:n,h:O.route(here,n).h}; if(n===here) return X.arrive(); const ev=SS.DATA.travelEvents||[], e=ev.length&&SS.chance(35)?SS.pick(ev):null; p._road.e=e;
    p._road.ch=e?(e.choices||[]).filter(c=>{ try{ return !c.if||c.if(G); }catch(x){ return false; } }):[];
    ui().roadEvent&&ui().roadEvent({to:id,event:e?{title:e.title,text:e.text,choices:p._road.ch.map(c=>c.t)}:null}); },
  roadChoice(i){ const r=P()._road, c=r&&r.ch&&r.ch[i]; if(!c) return; r.ch=null; let s; try{ s=c.do&&c.do(SS.G); }catch(x){ console.error(x); } ui().roadEvent&&ui().roadEvent({result:typeof s==='string'?s:''}); },
  arrive(){ const p=P(),r=p._road; if(!r||p.dead||p.down) return; p._road=null; if(r.to!==O.nodeOf(p.at)){ try{ SS.survival.travel(r.h); }catch(e){ console.error(e); } if(SS.G.over||p.dead||p.down) return; } SS.engine.loadMap(r.to.map,'start'); }
};
O.nodeOf=id=>{ const N=SS.DATA.world.nodes; return N.find(n=>n.map===id||n.id===id)||N[0]; };
O.known=n=>{ const f=SS.G.flags; return !n.flag||!!f[n.flag]||!!f['visited_'+n.map]||n===O.nodeOf(SS.G.mapId); };
/* node.hours is the distance from Lantern Row; other legs follow the drawn roads */
O.route=(a,b)=>{ const W=SS.DATA.world,by={}; W.nodes.forEach(n=>by[n.id]=n); const D={[a.id]:0},prev={},Q=new Set(W.nodes.map(n=>n.id));
  while(Q.size){ let u=null; Q.forEach(k=>{ if(D[k]!=null&&(u==null||D[k]<D[u])) u=k; }); if(u==null) break; Q.delete(u); for(const r of W.roads||[]){ const v=r[0]===u?r[1]:r[1]===u?r[0]:null; if(!v||!by[v]) continue; const d=D[u]+Math.hypot(by[u].x-by[v].x,by[u].y-by[v].y); if(D[v]==null||d<D[v]){ D[v]=d; prev[v]=u; } } }
  const p=[b]; let k=b.id; while(prev[k]){ k=prev[k]; p.unshift(by[k]); } if(p[0]!==a) p.unshift(a);
  const h=a.id==='lowmarket'&&b.hours||b.id==='lowmarket'&&a.hours||Math.max(1,Math.round((D[b.id]||Math.hypot(a.x-b.x,a.y-b.y))/90)); return {pts:p,h}; };

O.names=()=>Object.keys(F).concat(Object.keys(X));
O.run=(name,...a)=>{ if(SS.replica) return SS.net.ask('op',[name].concat(a)); if(!P()||SS.G.over) return false; SS.party.dirty=true;
  if(Object.prototype.hasOwnProperty.call(X,name)) return X[name](...a); if(!Object.prototype.hasOwnProperty.call(F,name)) return false;
  const src=a[0]; if(name==='unequip') return F.unequip(src); const it=get(src,a[1]); return it?F[name](src,it,...a.slice(2)):false; };
})();
