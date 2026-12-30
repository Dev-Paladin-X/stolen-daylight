/* A player's own heroes. Each is kept in this browser with everything it has gained, whichever game it gained it in:
   {pid, classId, name, opt, best, run, at:{level:copy}}
   best  the hero as they are now (none until they have played)
   at    the hero as they last were at earlier levels, for joining a party whose host is lower
   run   the visit to a game that best belongs to. Every time a hero enters a game the visit gets a new number, so a copy
         left behind in an old game is recognised and swapped for the real one when its player comes back.
   Whoever joins with an earlier copy plays that copy; the hero at the higher level is not touched until it is outgrown.
   What an earlier copy brings along carries `echo`: its higher self still has it, so it cannot change hands. */
(function(){ 'use strict'; const SS=window.SS, PT=SS.party, H=SS.heroes={MAX:5}; const KEY='daylight_heroes';
let spare=[]; const copy=v=>JSON.parse(JSON.stringify(v)), num=(v,a,b,d)=>Math.min(b,Math.max(a,typeof v==='number'&&isFinite(v)?v:d));
const abc='abcdefghijklmnopqrstuvwxyz0123456789'; H.id=()=>{ let s=''; while(s.length<16) s+=abc[Math.random()*36|0]; return s; };
H.list=()=>{ let l=spare; try{ if(typeof localStorage!=='undefined') l=JSON.parse(localStorage.getItem(KEY)||'[]'); }catch(e){} return (Array.isArray(l)?l:[]).filter(h=>h&&PT.isPid(h.pid)&&typeof h.name==='string'&&SS.DATA.classes.some(c=>c.id===h.classId)).slice(0,H.MAX); };
H.keep=l=>{ spare=l; try{ if(typeof localStorage!=='undefined') localStorage.setItem(KEY,JSON.stringify(l)); return true; }catch(e){ if(!H.warned&&SS.ui&&SS.ui.toast) SS.ui.toast('This browser has no room to keep your heroes after you close it.'); H.warned=true; return false; } };
H.find=pid=>H.list().find(h=>h.pid===pid)||null;
H.levels=e=>e.best?Object.keys(e.at||{}).map(Number).filter(l=>l<e.best.level).sort((a,b)=>a-b):[];

/* ---------- a hero on paper ---------- */
const ITEM=['id','qty','x','y','dur','charges','echo'], quest=it=>SS.inv.def(it).type==='quest';
const slimItem=it=>{ const o={}; for(const k of ITEM) if(it[k]!=null) o[k]=it[k]; return o; };
// quest things belong to the game they were found in and stay there
H.freeze=p=>{ const o={equip:{},inv:p.inv.filter(i=>!quest(i)).map(slimItem)}; for(const k of ['classId','name','species','own','look','level','xp','attrs','skills','hotbar','statPts','skillPts','gold','morale','run']) if(p[k]!=null) o[k]=p[k]; for(const s in p.equip) if(p.equip[s]&&!quest(p.equip[s])) o.equip[s]=slimItem(p.equip[s]); return copy(o); };
/* back to life in a game, rested. A copy may come from another computer, so nothing in it is taken on trust */
H.thaw=(s,o)=>{ if(!s||typeof s!=='object') return null; const D=SS.DATA, C=D.classes.find(c=>c.id===s.classId); if(!C) return null; const p=SS.engine.makeHero(C.id,PT.cleanName(o.name||s.name),{owner:o.owner,pid:o.pid}), a=s.attrs||{};
  p.level=Math.round(num(s.level,1,o.max||30,1)); p.xp=num(s.xp,0,1e6,0); for(const k of SS.srd.ATTRS) p.attrs[k]=Math.round(num(a[k],3,20+2*p.level,10)); p.statPts=Math.round(num(s.statPts,0,2*p.level,0)); p.skillPts=Math.round(num(s.skillPts,0,p.level+5,0)); p.gold=Math.round(num(s.gold,0,1e6,0)); p.morale=num(s.morale,0,100,70);
  const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k); p.skills=[...new Set([].concat(s.skills||[]))].filter(k=>has(D.skills,k)); if(!p.skills.length) p.skills=C.skills.slice();
  if(D.species.some(k=>k.id===s.species)) p.species=s.species; if(s.own&&s.look){ p.own=true; p.look=PT.tidyLook(s.look,p.species,s.look.beardLen); }
  const real=i=>{ if(!i||!has(D.items,i.id)||D.items[i.id].type==='quest') return null; const d=D.items[i.id], it=SS.inv.make(i.id,Math.round(num(i.qty,1,d.stack||1,1))); if(d.dur) it.dur=num(i.dur,0,d.dur,d.dur); if(d.charges) it.charges=num(i.charges,0,d.charges,d.charges); if(o.echo) it.echo=1; return it; };
  p.inv=[]; p.equip={}; for(const i of [].concat(s.inv||[]).slice(0,60)){ const it=real(i); if(!it) continue; const x=Math.round(num(i.x,-1,9,-1)), y=Math.round(num(i.y,-1,5,-1)); if(SS.inv.canPlace(p,it,x,y)){ it.x=x; it.y=y; p.inv.push(it); } else SS.inv.add(p,it); }
  for(const k in s.equip||{}){ const it=real(s.equip[k]); if(it&&SS.inv.def(it).slot===k) p.equip[k]=it; }
  const hb=Array.isArray(s.hotbar)?s.hotbar:[]; p.hotbar=Array.from({length:10},(_,i)=>{ const v=hb[i]; return typeof v==='string'?(p.skills.includes(v)?v:null):v&&has(D.items,v.item)?{item:v.item}:null; });
  SS.combat.calcStats(p); p.hp=p.maxHp; p.en=p.maxEn; return H.mark(p,o); };
H.mark=(p,o)=>{ if(PT.isPid(o.run)) p.run=o.run; if(o.echo){ p.echo=true; for(const i of p.inv.concat(Object.values(p.equip))) if(i) i.echo=1; } return p; };

/* ---------- which copy goes in ---------- */
// the highest one the host's level allows; snap is null for a hero fresh from the maker
H.fit=(e,max)=>{ if(!e.best) return {snap:null,echo:false,level:1,run:e.run}; if(!max||e.best.level<=max) return {snap:e.best,echo:false,level:e.best.level,run:e.run}; const l=H.levels(e).filter(l=>l<=max).pop(); return l?{snap:e.at[l],echo:true,level:l,run:e.at[l].run}:{snap:null,echo:true,level:1,run:null}; };
const edit=(pid,f)=>{ const l=H.list(), e=l.find(h=>h.pid===pid); if(e){ e.at=e.at||{}; f(e); H.keep(l); } return e; };
// a new visit; what comes back is the opt for makeHero
H.enter=(pid,max)=>{ const e=H.find(pid); if(!e) return null; const f=H.fit(e,max), run=H.id(); if(!f.echo) edit(pid,e=>{ e.run=run; if(e.best) e.best.run=run; }); return {classId:e.classId,name:e.name,opt:Object.assign({},e.opt,{pid,run,echo:f.echo||undefined,snap:f.snap||undefined})}; };
// a copy already in a game that has never been written down before
H.claim=(pid,run)=>edit(pid,e=>{ if(!e.best) e.run=run; });

/* ---------- writing down ---------- */
H.me=()=>{ const G=SS.G; return !G||G.over?null:SS.replica?G.player:G.party&&G.party[0]; };
let last='';
H.sync=()=>{ const p=H.me(); if(!p||p.dead||!PT.isPid(p.pid)||!PT.isPid(p.run)||!p.attrs||!p.inv||!p.equip) return; const s=H.freeze(p), t=p.pid+JSON.stringify(s); if(t===last) return; 
  const l=H.list(); let e=l.find(h=>h.pid===p.pid); if(!e){ if(l.length>=H.MAX){ if(H.full!==p.pid&&SS.ui&&SS.ui.toast) SS.ui.toast('Your five hero places are taken, so <b>'+p.name+'</b> is only kept in this game.'); H.full=p.pid; return; } l.push(e={pid:p.pid,classId:p.classId,name:p.name,opt:null,run:p.run,at:{}}); }
  e.at=e.at||{}; const b=e.best;
  if(p.run===e.run){ if(b&&s.level>b.level) e.at[b.level]=b; if(b&&s.level<b.level) for(const k in e.at) if(+k>=s.level&&e.at[k].run===p.run) delete e.at[k]; e.best=s; } // lower: an older save was loaded
  else if(b&&s.level<=b.level) e.at[s.level]=s; else{ if(b) e.at[b.level]=b; e.best=s; e.run=p.run; }
  if(H.keep(l)) last=t; };

/* ---------- a saved game is opened ---------- */
H.swap=(G,i,p)=>{ const old=G.party[i]; for(const k of ['uid','x','y','at','dir','away','log','_ln','turn','color','owner']) if(old[k]!==undefined) p[k]=old[k]; G.party[i]=p; if(G._f===old) G._f=p; if(PT.local===old) PT.local=p;
  for(const it of old.inv.filter(quest)) if(!SS.inv.add(p,it)){ const m=G.mapStates[p.at]; if(m) m.items.push({x:p.x,y:p.y,it}); } return p; };
// true when the save has to be written again
H.settle=G=>{ const p=G.party[0], e=p.pid&&H.find(p.pid); if(e&&e.best&&p.run!==e.run){ const v=H.enter(p.pid), n=H.thaw(v.opt.snap,Object.assign({owner:p.owner,name:v.name},v.opt)); if(n) H.swap(G,0,n); return !!n; }
  if(p.pid&&p.run) return false; p.pid=p.pid||H.id(); p.run=p.run||H.id(); H.claim(p.pid,p.run); return true; };
if(typeof document!=='undefined'){ const go=()=>{ try{ H.sync(); }catch(e){ console.error(e); } }; setInterval(go,3000); SS.onView('levelup',go); addEventListener('pagehide',go); }
})();
