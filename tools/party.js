/* Headless party run over the real host/guest protocol: node tools/party.js [heroes=4] [diff=normal] [maps,comma,separated]
   Every player gets their own copy of the game in its own sandbox; bots play through it exactly as a person's clicks would.
   Prints, per map: turns, how often somebody went down or died, the biggest fight, and whether guests' screens matched the host. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const NUM=+(process.argv[2]||4),DIFF=process.argv[3]||'normal',MAPS=(process.argv[4]||'relay,drains,foundry,archive,yards,glasshouse,spire').split(',');
const LV={relay:1,drains:2,lowmarket:3,foundry:4,archive:5,yards:6,glasshouse:7,spire:8};
const list=/const files='([^']+)'/.exec(fs.readFileSync(path.join(__dirname,'check.js'),'utf8'))[1].split(' '),SPEED=25;
const errs={},note=(w,e)=>{const k=w+': '+(e&&e.stack||String(e)).split('\n').slice(0,4).join(' | ');errs[k]=(errs[k]||0)+1;};
const src=list.map(f=>{const p=path.join(__dirname,'..','js',f+'.js');return new vm.Script(fs.readFileSync(p,'utf8'),{filename:p});});
const t0=Date.now(),now=()=>t0+(Date.now()-t0)*SPEED;
function world(name){const store={},w={console:{log(){},warn(){},error:(...a)=>note(name,a.find(x=>x&&x.stack)||a.join(' '))},localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>delete store[k],key:i=>Object.keys(store)[i],get length(){return Object.keys(store).length;}},performance,crypto:globalThis.crypto};
  w.setTimeout=(f,ms)=>setTimeout(()=>{try{f();}catch(e){note(name+' timer',e);}},(ms||0)/SPEED);w.clearTimeout=clearTimeout;w.setInterval=(f,ms)=>{const t=setInterval(f,ms/SPEED);t.unref();return t;};w.clearInterval=clearInterval;w.window=w;w.globalThis=w;vm.createContext(w);
  vm.runInContext('(n=>{const D=Date;Date=class extends D{static now(){return n();}};})',w)(now);for(const s of src)s.runInContext(w);
  const SS=w.SS;SS.ui={narrator(){},toast(t){SS.said=t;},locationTitle(){},worldMap(){},container(){SS.opened=1;},trade(){},roadEvent(){},sleepFade(){},closeSide(){},death(){},ending(){},openPanel(){},modalOpen:()=>false,hud:{update(){}},tooltip:{show(){},hide(){}},dialogue:{open:(n,k)=>SS.talk.start(n,k),show(){},close(){}},netStatus:(t,d)=>{SS.net.last=[t,d];if(t==='pick')SS.net.sendHero(name.split(' ')[0],name,w.opt||{});}};SS.who=name;return SS;}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let bytes=0;
function pair(){const a={load:()=>0},b={load:()=>0};const link=(x,y)=>{x.send=t=>{bytes+=t.length;setImmediate(()=>{if(!y.dead&&y.onmsg)y.onmsg(t);});};x.close=()=>{if(x.dead)return;x.dead=y.dead=true;if(x.onclose)x.onclose();if(y.onclose)y.onclose();};};link(a,b);link(b,a);return [a,b];}
const CLS=['vanguard','mender','weaver','marksman'].slice(0,NUM);
const MAIN={vanguard:['str','con'],mender:['wis','str','con'],weaver:['int','con'],marksman:['dex','con']},TREE={vanguard:['blades','shields','plating','assault'],mender:['hammers','nanites','shields','plating'],weaver:['thermal','intrusion','voltage'],marksman:['rifles','fieldcraft','mobility']};
const KIT={vanguard:[['duty_blade','visor_helm','street_boots'],['ballistic_vest','ballistic_shield','grip_gloves'],['trooper_plate']],mender:[['impact_hammer','visor_helm','street_boots'],['ballistic_vest','ballistic_shield','grip_gloves'],['trooper_plate']],weaver:[['street_boots'],['hood','grip_gloves'],['sun_pendant']],marksman:[['street_boots','soft_cap'],['courier_rig','grip_gloves'],[]]};
const avg=d=>Object.values(d||{}).reduce((s,r)=>s+(r[0]+r[1])/2,0);
/* one action for one player, decided and carried out on that player's own copy. H, the host, only says where monsters are. */
function act(SS,H){const say=n=>(...a)=>{const me=SS.G.player,k=[me.turn,me.x,me.y,me.inv.length,me.statPts,me.skillPts].join();SS.idle=k===SS.idk?(SS.idle||0)+1:0;SS.idk=k;if(SS.idle>12&&SS.idle%4===0)n='playerWait',a=[];SS.did=n+' '+JSON.stringify(a);return n==='op'?SS.ops.run(...a):SS.engine[n](...a);};const G=SS.G;if(!G||!G.map)return;const E=SS.engine,D=SS.DATA,p=G.player;if(p._cont){SS.ops.run('closeSide');return;}if(!p.stats||p.down||p.dead||p.wait||!SS.party.mine(p)||p.resting||SS.engine.busy||p._cont)return;
  const hs=SS.party.heroes(),foes=G.map.actors.filter(a=>a.faction==='hostile'&&!a.dead&&E.visible(a.x,a.y)).sort((a,b)=>SS.dist(a,p)-SS.dist(b,p)),t=foes[0],hot=foes.some(a=>a.ai&&a.ai.state==='alert');
  if(p.statPts>0)return say('op')('attr',MAIN[p.classId][SS.ri(0,MAIN[p.classId].length-1)]);
  if(p.skillPts>0){const o=[];for(const tr of D.trees)if(TREE[p.classId].includes(tr.id))for(const s of tr.skills)if(!p.skills.includes(s)&&SS.skills.canLearn(s))o.push(s);if(o.length)return say('op')('learn',o[0]);}
  const pot=p.inv.find(q=>/^stim|trauma_kit/.test(q.id));if(p.hp<p.maxHp*.4&&pot)return say('op')('use',{t:'inv'},pot.uid);
  const down=hs.find(h=>h.down&&SS.dist(h,p)<=(hot?6:40));if(down&&(SS.dist(down,p)<=1||!t||SS.dist(t,p)>1)){if(SS.dist(down,p)<=1)return say('playerClick')(down.x,down.y);const q=E.path(p.x,p.y,down.x,down.y,{player:true,adjacent:true});if(q[0])return say('playerMove')(q[0][0]-p.x,q[0][1]-p.y);}
  if(p.skills.includes('mend')){const w=hs.filter(h=>h.hp<h.maxHp*.5&&SS.skills.canUse(p,'mend',h).ok&&!h.down)[0];if(w)return say('useSkill')('mend',w.x,w.y);}
  const bl=p.inv.find(q=>q.id==='bandage');if(bl&&(SS.combat.hasStatus(p,'bleed')||!hot&&SS.combat.BODY_PARTS.some(b=>SS.combat.injury(p,b)&&!p.parts[b].stab)))return say('op')('use',{t:'inv'},bl.uid);
  if(!hot&&!SS.party.fight()){if(p.hp<p.maxHp*.7)return say('playerWait')();const f=p.hunger>40&&p.inv.find(q=>/noodles|algae_bar|orange|jerky|dumplings/.test(q.id))||p.thirst>40&&p.inv.find(q=>/canteen/.test(q.id)&&q.charges!==0);if(f)return say('op')('use',{t:'inv'},f.uid);}
  if(t){const c=p.skills.filter(s=>{const d=D.skills[s];return d&&!d.passive&&!/make_camp|disengage|dash|blink|mend|first_aid|emp_burst/.test(s)&&!(d.target==='self'&&SS.dist(t,p)>2)&&SS.skills.canUse(p,s,t).ok;});
    if(c.length&&SS.chance(65)){const s=SS.pick(c),self=D.skills[s].target==='self';return say('useSkill')(s,self?p.x:t.x,self?p.y:t.y);}return say('playerClick')(t.x,t.y);}
  const gold=G.map.items.find(i=>SS.dist(i,p)<=6);if(gold&&!hot&&p.inv.length<18){if(i0(gold,p))return say('playerClick')(p.x,p.y);const q=E.path(p.x,p.y,gold.x,gold.y,{player:true});if(q[0]&&SS.chance(80))return say('playerMove')(q[0][0]-p.x,q[0][1]-p.y);}
  const all=H.G.mapStates[p.at].actors.filter(a=>a.faction==='hostile'&&!a.dead&&!H.skip.has(a.uid)).sort((a,b)=>SS.dist(a,p)-SS.dist(b,p)),lead=hs.find(h=>SS.party.up(h)),goal=p.uid===lead.uid||SS.dist(p,lead)<4?all[0]:lead;if(!goal)return say('playerWait')();
  const q=E.path(p.x,p.y,goal.x,goal.y,{player:true,adjacent:true,ignoreActors:goal===lead});if(!q[0]){if(goal===all[0]&&p.uid===lead.uid&&(H.stuck=(H.stuck||0)+1)>30){H.skip.add(goal.uid);H.stuck=0;}return say('playerWait')();}
  if(goal===all[0]&&hs.some(h=>SS.party.up(h)&&SS.dist(h,p)>7&&SS.party.fight()==null)&&SS.chance(85))return say('playerWait')();say('playerMove')(q[0][0]-p.x,q[0][1]-p.y);}
const i0=(g,p)=>g.x===p.x&&g.y===p.y;
function prepare(H,p,lv){const C=H.combat;H.party.as(p,()=>{if(p.down)H.party.rise(p,9);const old=p.level;while(p.level<lv){p.level++;p.statPts+=2;p.skillPts++;}
    let k=0;while(p.statPts>0){const a=MAIN[p.classId];p.attrs[a[k++%a.length]]++;p.statPts--;}for(let i=0;i<20&&p.skillPts>0;i++){const o=[];for(const t of H.DATA.trees)if(TREE[p.classId].includes(t.id))for(const s of t.skills)if(!p.skills.includes(s)&&H.skills.canLearn(s))o.push(s);if(!o.length)break;H.skills.learn(o[0]);}
    KIT[p.classId].forEach((l,i)=>{if(lv>=[2,4,7][i])for(const id of l){if([...Object.values(p.equip),...p.inv].some(x=>x&&x.id===id))continue;H.inv.addId(p,id,1);const it=p.inv.find(x=>x.id===id);if(it)H.inv.equip(p,it);}});
    for(const [id,n] of [['bandage',4],['stim',Math.min(5,2+(lv>>1))],['noodles',2],[p.classId==='marksman'?'rounds':'charge_cell',p.classId==='marksman'?120:1]])while(H.inv.count(p,id)<n&&H.inv.addId(p,id,id==='rounds'?20:1));
    p.hunger=p.thirst=p.pain=0;p.statuses=[];for(const k in p.equip)if(p.equip[k]&&p.equip[k].dur!==undefined)p.equip[k].dur=H.DATA.items[p.equip[k].id].dur;C.calcStats(p);for(const b of C.BODY_PARTS)p.parts[b].hp=p.parts[b].last=p.parts[b].max;C.calcStats(p);p.hp=p.maxHp;p.en=p.maxEn;});}
(async()=>{
  const H=world('host');H.skip=new Set();const ok=H.net.host({classId:CLS[0],name:'vanguard host',opt:{},diff:DIFF,offline:true});if(!ok){console.log('HOST FAILED');}
  const W=[H];for(const c of CLS.slice(1)){const g=world(c+' guest'),[a,b]=pair();H.net.accept(a);g.net.use(b);g.link=b;W.push(g);await wait(60);}
  for(let i=0;i<100&&W.some(g=>!g.G||!g.G.map);i++)await wait(20);
  const G=H.G,cnt={down:0,dead:0},boss=[];H.on('down',()=>cnt.down++);H.on('death',e=>{if((H.DATA.monsters[e.actor.id]||{}).ai==='boss'||/mother_corvid|josephine|ives|walker|rook|meridian|halo_zero|orison/.test(e.actor.id))boss.push(e.actor.id);});const tell=H.party.tell;H.party.tell=h=>{if(/has fallen/.test(h))cnt.dead++;tell(h);};
  console.log('party',G.party.map(h=>h.name+' L'+h.level).join(', '),'on',W.filter(g=>g.G&&g.G.map).length,'screens');
  for(const spec of MAPS){const [id,bid]=spec.split('@'),lv=LV[id];for(const p of G.party){p.xp=0;prepare(H,p,lv);H.party.as(p,()=>{H.party.leave(p);H.engine.loadMap(id,'start');});}
    if(bid){const M=G.mapStates[id],b=M.actors.find(a=>a.id===bid&&!a.dead);if(b)b.faction='hostile';if(!b){console.log(spec,'no such boss');continue;}for(const p of G.party)H.party.as(p,()=>{let c=null;for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++){const d=H.dist({x,y},b);if(d>=4&&d<=9&&H.engine.walkable(x,y)&&H.engine.path(x,y,b.x,b.y,{adjacent:true}).length&&(!c||Math.abs(d-6)<c[2]))c=[x,y,Math.abs(d-6)];}if(c){p.x=c[0];p.y=c[1];H.engine.computeFov();H.ai.alert(b,true);}});}
    H.party.as(G.party[0],()=>H.party.refresh());Object.assign(cnt,{down:0,dead:0});boss.length=0;H.skip.clear();const xs=new Set();let max=0,extra=0,stall=0,last='',t=Date.now(),start=G.party.reduce((s,p)=>s+(p.turn||0),0),b0=bytes,bad=0,chk=0,fell=0;const m=G.mapStates[id],n0=m.actors.filter(a=>a.faction==='hostile').length;
    const LIMIT=+(process.env.LIMIT||50000);while(Date.now()-t<LIMIT){
      for(const g of W)try{const h=g.G&&g.G.player;if(h&&h.at===id)act(g,H);}catch(e){note(g.who+' bot',e);}
      await wait(3);
      for(const a of m.actors)if(a.extra)xs.add(a.uid);for(const f of G._fights||[])max=Math.max(max,m.actors.filter(a=>a._ft===f.id&&!a.dead&&a.faction==='hostile').length);
      for(const p of G.party)if(p.at!==id&&id!=='lowmarket'){fell++;prepare(H,p,lv);H.party.as(p,()=>H.engine.loadMap(id,'start'));}
      const left=m.actors.filter(a=>a.faction==='hostile'&&!a.dead&&!H.skip.has(a.uid));if(!left.length||bid&&(!left.some(a=>a.id===bid)||fell>=NUM))break;
      const s=G.party.map(p=>p.turn+','+p.hp).join('|');if(s===last){if(++stall===700){console.log('  DID',W.map(g=>g.who+': '+g.did+' toast '+(g.said||'')).join(' ; '));console.log('  STALL',id,JSON.stringify(G.party.map(p=>({n:p.name,down:p.down,wait:p.wait,mine:H.party.mine(p),busy:p._busy,auto:!!p._auto,rest:p.resting,st:p.statuses.map(s=>s.id)}))),JSON.stringify((G._fights||[]).map(f=>H.party.as(G.party[0],()=>H.party.order(f)))));console.log('  SEEN',JSON.stringify(W.map(g=>{const q=g.G.player;return [g.who,'wait',!!q.wait,'rest',!!q.resting,!!g.G.resting,'busy',g.engine.busy,'cont',!!q._cont,'down',!!q.down,'idle',g.idle,q.at,(g.party.fight()||{}).round];})),'dirty',H.party.dirty,'heard',W.slice(1).map(g=>!!g.link));break;}}else{stall=0;last=s;}
    }
    await wait(80);H.net.flush();await wait(40); // do the guests see what the host knows?
    for(const g of W.slice(1)){const p=g.G.player,q=G.party.find(h=>h.uid===p.uid);chk++;for(const k of ['x','y','hp','level','gold','at','en'])if(JSON.stringify(p[k])!==JSON.stringify(q[k])){bad++;note('sync',g.who+' '+k+' '+p[k]+' vs '+q[k]);}
      const M=g.G.map,N=G.mapStates[q.at];if(M.t.join()!==N.t.join()||M.props.length!==N.props.length||M.props.some((o,i)=>o.id!==N.props[i].id||!!o.opened!==!!N.props[i].opened||o.x!==N.props[i].x)||JSON.stringify(M.doors.map(d=>[d.x,d.open]))!==JSON.stringify(N.doors.map(d=>[d.x,d.open]))){bad++;note('sync',g.who+' map '+id);}
      const see=N.actors.filter(a=>!a.dead&&H.party.as(q,()=>N.vis[a.y*N.w+a.x])).map(a=>a.uid+a.x+','+a.y).sort().join(),got=M.actors.filter(a=>!a.dead).map(a=>a.uid+a.x+','+a.y).sort().join();if(see!==got){bad++;note('sync',g.who+' actors');}}
    extra=xs.size;const left=m.actors.filter(a=>a.faction==='hostile'&&!a.dead).length,turns=G.party.reduce((s,p)=>s+(p.turn||0),0)-start;
    console.log(spec.padEnd(bid?24:12),'L'+G.party.map(p=>p.level).join('/'),'monsters',n0+'+'+extra,'left',left,'biggest fight',max,'| turns',turns,'downs',cnt.down,'deaths',cnt.dead,bid?(fell>=NUM?'PARTY LOST':'boss down'):'','| bosses',boss.join(',')||'-','| screens',bad?'MISMATCH':'ok','| KB/turn',((bytes-b0)/1024/Math.max(1,turns)).toFixed(1),'| s',((Date.now()-t)/1000).toFixed(0));
  }
    const names=Object.entries(errs);console.log(names.length?'ERRORS':'no errors');for(const [k,n] of names.slice(0,14))console.log('  x'+n,k);process.exit(0);
})();
