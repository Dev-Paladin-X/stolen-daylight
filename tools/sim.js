/* Headless autoplay: node tools/sim.js [classId] [mapId] [steps]. Reports exceptions and survival. */
const errs={};const note=(e)=>{const k=(e&&e.stack||String(e)).split('\n').slice(0,3).join(' | ');errs[k]=(errs[k]||0)+1;};
const store={};globalThis.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]};
const ce=console.error;console.error=(...a)=>note(a.find(x=>x instanceof Error)||a.join(' '));
const SS=require('./check.js');
SS.ui=Object.assign({narrator(){},toast(){},locationTitle(){},worldMap(){},container(){},trade(){},death(){},ending(){},openPanel(){},modalOpen:()=>false,dialogue:{open(){}},hud:{update(){}},tooltip:{show(){},hide(){}}});
const cls=process.argv[2]||'vanguard',mapId=process.argv[3],N=+(process.argv[4]||600);
const orig=setTimeout;globalThis.setTimeout=(f,ms)=>orig(()=>{try{f();}catch(e){note(e);}},0);
(async()=>{
 try{SS.engine.newGame(cls,'Test');if(mapId)SS.engine.loadMap(mapId,'start');}catch(e){note(e);}
 const G=SS.G,p=G.player;let kills=0;SS.on('death',d=>{if(d.actor!==p)kills++;});
 let i=0;for(;i<N&&!G.over;i++){try{
  const hs=G.map.actors.filter(a=>a.faction==='hostile'&&!a.dead&&SS.engine.visible(a.x,a.y)).sort((a,b)=>SS.dist(a,p)-SS.dist(b,p));
  const t=hs[0];
  if(p.hp<p.maxHp*.4){const pot=p.inv.find(q=>/^(stim|trauma_kit)$/.test(q.id));if(pot){SS.engine.useItem(pot);continue;}}
  if(t){const sk=p.skills.find(s=>SS.DATA.skills[s]&&!SS.DATA.skills[s].passive&&SS.skills.canUse(p,s,t).ok);
   if(sk&&SS.chance(50))SS.engine.useSkill(sk,SS.DATA.skills[sk].target==='self'?p.x:t.x,SS.DATA.skills[sk].target==='self'?p.y:t.y);else SS.engine.playerClick(t.x,t.y);}
  else{const all=G.map.actors.filter(a=>a.faction==='hostile').sort((a,b)=>SS.dist(a,p)-SS.dist(b,p));if(!all[0])break;if(p.hp<p.maxHp*.7&&i%4){SS.engine.playerWait();}else{const d=SS.engine.path(p.x,p.y,all[0].x,all[0].y,{adjacent:true});if(d&&d.length){const s=d[0][0]===p.x&&d[0][1]===p.y?d[1]:d[0];if(s)SS.engine.playerMove(s[0]-p.x,s[1]-p.y);}else{SS.engine.playerMove(SS.ri(-1,1),SS.ri(-1,1));}}}
  }catch(e){note(e);} await new Promise(r=>orig(r,0)); while(SS.engine.busy)await new Promise(r=>orig(r,0));}
 console.log(cls,G.mapId,'steps',i,'turn',G.turn,'kills',kills,'hp',Math.round(p.hp)+'/'+p.maxHp,'lvl',p.level,'xp',p.xp,'over',G.over,'hung',Math.round(p.hunger),'pain',Math.round(p.pain));
 try{SS.engine.save('t');SS.engine.load('t');console.log('save/load ok',SS.G.mapId,SS.G.map.actors.length);}catch(e){note(e);}
 console.log(G.log.slice(-6).join('\n').replace(/<[^>]+>/g,''));
 for(const k in errs)console.log('ERR x'+errs[k],k);process.exit(0);
})();
