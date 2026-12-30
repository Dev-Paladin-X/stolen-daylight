(function(){ 'use strict';
const SS=window.SS, DONE=99; let syncing=false;
const Q=id=>(SS.DATA.quests||{})[id]||{id,name:id,stages:[]};
const text=(q,n)=>{ const s=(q.stages||[])[n]; return s==null?'':typeof s==='string'?s:typeof s==='function'?s(SS.G):(s.text||s.desc||''); };
const S=SS.quest={
  stage(id){ const G=SS.G, v=G&&G.quests[id]; return v==null?-1:v; },
  start(id){ if(!SS.G||S.stage(id)>=0) return false; SS.G.quests[id]=0; tell('New quest',id,0); SS.emit('quest',{id,stage:0,done:false}); S.sync(); return true; },
  advance(id,stage){ if(!SS.G) return false; const c=S.stage(id); if(c===DONE) return false; if(stage==null) stage=c+1; if(stage>=DONE) return S.complete(id); if(stage<=c) return false;
    SS.G.quests[id]=stage; tell(c<0?'New quest':'Quest updated',id,stage); SS.emit('quest',{id,stage,done:false}); S.sync(); return true; },
  complete(id){ if(!SS.G||S.stage(id)===DONE) return false; SS.G.quests[id]=DONE; const q=Q(id), p=SS.G.player, r=q.reward||q.rewards||q;
    tell('Quest completed',id,-1);
    if(r.gold) SS.party.all(()=>{ const n=SS.party.share(r.gold); SS.G.player.gold+=n; SS.log('Reward: <span class=gold>'+n+' creds</span>.'); SS.emit('gold',{n}); });
    for(const e of r.items||[]){ const i=typeof e==='string'?e:e.id, n=e.qty||1; if(!SS.inv.addId(p,i,n)){ SS.G.map.items.push({x:p.x,y:p.y,it:SS.inv.make(i,n)}); } SS.log('Received <b>'+((SS.DATA.items[i]||{}).name||i)+'</b>.'); }
    SS.party.all(()=>{ const h=SS.G.player; h.morale=Math.min(100,(h.morale||0)+10); if(r.xp) SS.combat.addXp(r.xp); });
    SS.emit('quest',{id,stage:DONE,done:true}); S.sync(); return true; },
  active(){ const G=SS.G; if(!G) return []; return Object.keys(G.quests).filter(id=>G.quests[id]!==DONE).map(id=>({id,name:Q(id).name||id,text:text(Q(id),G.quests[id])})); },
  sync(){ const G=SS.G; if(!G||!G.map||syncing) return; syncing=true; try{ let n=0, a; do{ a=JSON.stringify(G.quests); rules(G); }while(a!==JSON.stringify(G.quests)&&++n<6); } finally { syncing=false; } }
};
function tell(h,id,n){ SS.party.all(()=>say(h,id,n)); }
function say(h,id,n){ const q=Q(id); SS.log(h+': <b>'+(q.name||id)+'</b>'+(h==='Quest updated'&&text(q,n)?': '+text(q,n).split(/(?<=[.!?])\s/)[0]:'')); if(SS.ui&&SS.ui.toast) SS.ui.toast(h+': '+(q.name||id)); }
function rules(G){ const f=G.flags, st=S.stage, has=i=>G.party.some(p=>SS.inv.count(p,i)>0), v=m=>f['visited_'+m], at=(id,n)=>{ const c=st(id); return c>=0&&c<n; };
  if(f.truth&&st('relay9')<1) S.advance('relay9',1);
  if(v('drains')){ f.drains_known=true; if(st('relay9')<2) S.advance('relay9',2); }
  if(v('lowmarket')) f.lowmarket_known=true;
  if(v('foundry')&&at('saints',1)) S.advance('saints',1);
  if((f.josephine_dead||f.josephine_deal)&&st('saints')<2) S.advance('saints',2);
  if(f.josephine_dead||f.josephine_deal) f.archive_known=true;
  if(f.sable_freed&&st('sable')<1) S.advance('sable',1);
  if(has('clinic_crate')&&st('clinic')<1) S.advance('clinic',1);
  if(has('lost_notes')&&st('music')<1) S.advance('music',1);
  if(has('squad_photo')&&st('beach')<0) S.start('beach');
  if(f.orison_dead&&!f.orison_answer){ f.orison_answer=true; }
  if(f.orison_answer&&st('orison')<1) S.advance('orison',1);
  if(f.ives_dead&&at('nighttrain',1)) S.advance('nighttrain',1);
  if(f.kids_freed&&f.ives_dead&&st('nighttrain')<2) S.advance('nighttrain',2);
  if(f.ives_dead) f.glasshouse_known=true;
  if(f.colossus_dead&&st('colossus')<1) S.advance('colossus',1);
  if(f.vale_told&&st('maker')<1) S.advance('maker',1);
  if((f.rook_dead||f.rook_spared)&&st('daybreak')<1) S.advance('daybreak',1);
  if(f.meridian_dead&&st('daybreak')<2) S.advance('daybreak',2);
}
SS.on('death',e=>{ const G=SS.G, a=e&&e.actor; if(!G||!a||a.kind==='player') return; if(a.tag) G.flags[a.tag+'_dead']=true; S.sync(); });
// people who move between maps: those you helped turn up on Lantern Row
function settle(G){ const f=G.flags, m=G.map; if(!f||!m) return; const drop=(...ids)=>{ m.actors=m.actors.filter(a=>a.faction==='ally'||!ids.includes(a.id)); };
  if(G.mapId==='relay'&&f.truth) drop('wick','miss_amber');
  if(G.mapId==='foundry'&&f.sable_freed) drop('sable_npc');
  if(G.mapId==='yards'&&f.kids_freed) drop('kid_a','kid_b','kid_c');
  if(G.mapId!=='lowmarket') return;
  const near=(x,y)=>SS.engine.freeNear?SS.engine.freeNear(x,y):[x,y];
  const home=(id,x,y,o)=>{ if(m.actors.some(a=>a.id===id)) return; const p=near(x,y); m.actors.push(SS.makeNpc(id,p[0],p[1],o||{})); };
  // a companion lives here between trips; one that was broken has been mended
  const pal=(id,x,y)=>{ const maps=Object.values(G.mapStates).concat(m); if(maps.some(q=>q.actors.some(a=>!a.dead&&a.id===id))) return; const p=near(x,y), a=SS.makeMob(id,p[0],p[1],{faction:'neutral',dialogue:id}); a.home={x:p[0],y:p[1]}; m.actors.push(a); };
  if(f.truth){ home('wick',16,18); home('miss_amber',19,18); }
  if(f.tally_freed) pal('tally',20,24);
  if(f.sable_freed) pal('sable',41,18);
  if(f.kids_freed){ home('kid_a',38,17,{wander:3}); home('kid_b',42,16,{wander:3}); home('kid_c',37,20,{wander:3}); }
  if(f.vale_freed) home('vale',18,16); }
SS.on('mapchange',()=>{ if(SS.G) settle(SS.G); });
for(const ev of ['mapchange','pickup','turn']) SS.on(ev,()=>S.sync());
})();
