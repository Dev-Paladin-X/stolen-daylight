/* node tools/story.js [classId] : plays the whole plot through the real engine, dialogues and quest rules. Teleports between
   scenes and kills by SS.combat.kill, but every flag must come from a click, an option, a prop, a pickup or a death. */
const errs=[];const store={};globalThis.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]};
console.error=(...a)=>errs.push(a.map(x=>x&&x.stack||x).join(' ').slice(0,400));
const SS=require('./check.js');const E=SS.engine,Q=SS.quest;let open=null,box=null,trades=0,ended=0,fails=0;
SS.ui=Object.assign({narrator(){},toast(){},locationTitle(){},worldMap(){},container(p){box=p;},trade(){trades++;},death(){},ending(){},openPanel(){},modalOpen:()=>false,dialogue:{open(n){open=n;}},hud:{update(){}},tooltip:{show(){},hide(){}}});
const real=setTimeout;globalThis.setTimeout=(f)=>real(f,0);const wait=()=>new Promise(r=>real(r,3));
SS.on('ending',()=>ended++);
const ok=(c,m)=>{if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+m);};
E.newGame(process.argv[2]||'vanguard','Story');let G=SS.G,p=G.player;
const val=v=>typeof v==='function'?v(G):v;
const fit=()=>{p.hp=p.maxHp;p.en=p.maxEn;p.statuses=[];for(const k in p.parts)p.parts[k].hp=p.parts[k].max;p.pain=p.hunger=p.thirst=p.fatigue=0;p.dead=G.over=false;};
const go=(m,s)=>{fit();E.loadMap(m,s||'start');ok(G.mapId===m,'enter '+m);};
const travel=id=>{const n=SS.DATA.world.nodes.find(n=>n.id===id);ok(!n.flag||G.flags[n.flag],'world node '+id+' unlocked');go(id);};
const who=k=>G.map.actors.find(a=>!a.dead&&(a.tag===k||a.id===k));
const beside=o=>{for(let r=1;r<3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=o.x+dx,y=o.y+dy;if(E.walkable(x,y)&&E.los(x,y,o.x,o.y)){p.x=x;p.y=y;E.computeFov();return true;}}return false;};
const calm=o=>{G.map.actors=G.map.actors.filter(a=>a===o||a.faction!=='hostile'||a.tag);G.map.actors.forEach(a=>{if(a.faction==='hostile'&&a!==o&&a.ai){a.ai.state='sleep';a.statuses=[{id:'sleep',turns:999,power:1}];}});};
async function talk(k,...picks){fit();const a=who(k);if(!a){ok(false,'actor '+k+' on '+G.mapId);return;}calm(a);beside(a);open=null;E.playerClick(a.x,a.y);for(let i=0;i<40&&!open;i++)await wait();
 if(!open){ok(false,'clicking '+k+' opens dialogue');return;}
 const id=open.dialogue||open.id,D=SS.DATA.dialogues[id];if(!D){ok(false,'dialogue '+id);return;}
 let n=val(D.start);for(const re of picks){const N=D.nodes[n];const o=(N.opts||[]).filter(o=>!o.if||o.if(G)).find(o=>re.test(val(o.t)));
  if(!o){ok(false,k+' @'+n+' lacks '+re);return;}const rnd=SS.rnd;SS.rnd=()=>.999;if(o.do)o.do(G);n=val(o.to);SS.rnd=rnd;if(n==null||n[0]==='@')break;}
 ok(true,'talk '+k);}
async function kill(k){const a=who(k);if(!a){ok(false,'mob '+k+' on '+G.mapId);return;}const x=a.x,y=a.y;SS.combat.kill(a,p);
 for(const i of G.map.items.filter(i=>i.x===x&&i.y===y).slice())if(SS.inv.add(p,i.it))G.map.items.splice(G.map.items.indexOf(i),1);SS.emit('pickup',{});ok(G.flags[k+'_dead'],'killed '+k);}
async function loot(id){const o=G.map.props.find(q=>(q.items||[]).some(i=>i.id===id));if(!o){ok(false,'prop with '+id);return;}
 for(let i=0;i<200&&box!==o;i++){fit();calm(null);SS.inv.addId(p,'bypass_chip',1);if(!beside(o))break;p.x=p.x;E.interact(o);await wait();}
 if(box!==o){ok(false,'open '+(o.name||o.id)+' for '+id);return;}
 for(const it of o.items.slice())if(it.id===id&&SS.inv.add(p,it))o.items.splice(o.items.indexOf(it),1);SS.emit('pickup',{});ok(SS.inv.count(p,id)>0,'looted '+id);}
const st=(q,n)=>ok(Q.stage(q)===n,'quest '+q+' = '+Q.stage(q)+' (want '+n+')');
(async()=>{
 try{
 const fight=process.argv[3]==='fight';   // the other way through: no bargains
 st('relay9',0);await talk('dace_friend',/hostages/,/mean/,/Moving/);
 const hatch=G.map.exits.find(e=>e.to==='drains');ok(!hatch.if(G),'the hatch waits for the truth');
 await talk('miss_amber',/insurgents/,/Lower/,/Where/,/Take him/);st('relay9',1);ok(G.flags.truth&&SS.inv.count(p,'relay_core')===1,'the core is in hand');
 ok(who('dace')&&who('dace').faction==='hostile'&&!who('wick'),'Dace comes in, the children are gone');ok(hatch.if(G),'the hatch is open');await kill('dace');
 go('drains');st('relay9',2);await talk('tally_npc',/Bend/,/Come with us/);ok(who('tally')&&who('tally').faction==='ally','Tally follows');
 if(fight)await kill('corvid');else{p.gold=60;await talk('jackdaw',/Pay/);ok(SS.inv.count(p,'magpie_token')>0,'gate token bought');}
 await loot('clinic_crate');
 go('lowmarket','drain');ok(who('tally')&&who('tally').faction==='neutral','Tally settles on the Row');ok(who('wick')&&who('miss_amber'),'Wick made it');
 await talk('kestrel',/Rook/,/read it/,/Foundry/);st('relay9',99);st('saints',0);
 await talk('bao',/Thank/,/worried/,/find her/);st('sable',0);await talk('osei',/any more/);st('clinic',1);await talk('osei',/your crate/);st('clinic',99);
 await talk('grist',/walker/,/do it/);st('colossus',0);await talk('mateo',/sound like/,/look for/);st('music',0);for(const k of ['bao','osei','grist','loop'])await talk(k,/Trade/);
 await talk('tally',/Come with us/);ok(who('tally').faction==='ally','Tally joins again');
 travel('foundry');st('saints',1);ok(who('tally'),'Tally came along');await talk('sable_npc',/Bao sent/,/Open/,/Come with/);st('sable',1);ok(who('sable').faction==='ally','Sable joins');
 const lift=G.map.exits.find(e=>e.to==='archive');ok(!lift.if(G),'the lift is guarded');
 if(fight)await kill('josephine');else await talk('josephine',/Heat/,/fed the whole/,/Thank/);st('saints',2);ok(lift.if(G),'the lift is open');
 go('lowmarket');await talk('kestrel',/Foundry is open/);st('saints',99);st('orison',0);await talk('bao',/Sable is safe/);st('sable',99);
 travel('archive');if(fight){await talk('orison_npc',/plug/);await kill('orison');ok(G.map.items.some(i=>i.it.id==='oracle_drive')||SS.inv.count(p,'oracle_drive'),'the answer survives Orison');}
 else{await loot('lost_notes');st('music',1);await talk('orison_npc',/don't have/,/copy/,/beach/,/will/);}st('orison',1);
 go('lowmarket');if(!fight){await talk('mateo',/Is this it/);st('music',99);}await talk('kestrel',/read the core/,/night train/);st('orison',99);st('nighttrain',0);
 travel('yards');await loot('squad_photo');st('beach',0);const train=G.map.exits.find(e=>e.to==='glasshouse');ok(!train.if(G),'the train waits');
 await kill('ives');st('nighttrain',1);ok(train.if(G),'the train is ours');const lever=G.map.props.find(q=>q.name==='Car Locks');calm(null);beside(lever);E.interact(lever);await wait();st('nighttrain',2);await kill('colossus');st('colossus',1);
 go('lowmarket');ok(who('kid_a'),'the children are on the Row');await talk('kestrel',/night train is ours/);st('nighttrain',99);st('maker',0);await talk('grist',/broken/);st('colossus',99);
 travel('glasshouse');await kill('halo_zero');await talk('vale',/alive/,/batch/,/beach/,/refuse/,/second half/,fight?/lamp/:/Come with/);st('maker',1);st('beach',99);
 go('lowmarket');ok(!!who('vale')===!fight,'Vale is where she chose to be');await talk('wick',/on\./,/key/,/Yes/);st('maker',99);st('daybreak',0);
 travel('spire');p.inv=p.inv.filter(i=>SS.DATA.items[i.id].type==='quest'); // room for the keys
 if(fight){await talk('rook',/Get out/,/Fight/);await kill('rook');ok(SS.inv.count(p,'key_rook')>0,'Rook\'s keys');}else{await talk('rook',/what we are/,/missed/,/Twenty-seven/,/keys/);ok(G.flags.rook_spared,'Rook stands down');}
 st('daybreak',1);await kill('meridian');st('daybreak',2);await talk('mirror_voice',[/Open it/,/Fold/,/Point/][fight?2:0]);st('daybreak',99);ok(ended===1,'the ending plays once');
 const ep=SS.DATA.epilogue(G);ok(ep.length>=5&&ep.every(x=>typeof x==='string'&&x),'epilogue has '+ep.length+' parts');
 ok(E.save('t')&&E.load('t'),'saved and loaded');
 }catch(e){console.log('CRASH',e.stack);fails++;}
 console.log('errors',errs.length,errs.slice(0,3));console.log(fails?fails+' FAILED':'story complete','level',p.level);process.exit(fails||errs.length?1:0);
})();
