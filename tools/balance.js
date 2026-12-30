/* Headless campaign balance run. node tools/balance.js [runs=6] [class] ; without a class runs all five in parallel.
   A death is recorded, then the hero is revived so that later maps still get samples; survival is per map. */
const {spawn}=require('child_process');const RUNS=+(process.argv[2]||6),CLS=process.argv[3];
const MAPS=['relay','drains','foundry','archive','yards','glasshouse','spire'];
const QUEST={relay:['forty_two'],drains:['clinic'],foundry:['saints','sable'],archive:['orison','music'],yards:['nighttrain','colossus'],glasshouse:['maker']};
if(!CLS){
  const all={};let n=0;const C=['vanguard','mender','weaver','ghost','marksman'];
  for(const c of C){let o='';const k=spawn(process.execPath,[__filename,RUNS,c]);k.stdout.on('data',d=>o+=d);k.stderr.on('data',d=>o+=d);k.on('close',()=>{try{all[c]=JSON.parse(o.split('\n').find(l=>l[0]==='{'));}catch(e){console.log(c,o.slice(0,800));}
    if(++n===5){console.log('map'.padEnd(12)+C.map(c=>c.padEnd(17)).join('')+'ALL   (survival% Lend hp% )');
      for(const m of MAPS){let S=0,N=0,L=0;console.log(m.padEnd(12)+C.map(c=>{const r=all[c]&&all[c].maps[m];if(!r)return '-'.padEnd(17);S+=r.s;N+=r.n;L+=r.l;return (Math.round(100*r.s/r.n)+'% L'+(r.l/r.n).toFixed(1)+' '+Math.round(100*r.h/r.n)+'%'+(r.stuck?' s'+r.stuck:'')).padEnd(17);}).join('')+Math.round(100*S/N)+'% L'+(L/N).toFixed(1));}
      for(const c of C)if(all[c]){if(all[c].tr)console.log(c,'damage taken',JSON.stringify(all[c].tr));console.log(c,'killers',JSON.stringify(all[c].killers),'gear',all[c].gear);for(const e in all[c].errs)console.log(' ERR x'+all[c].errs[e],e);}}});}
}else{
  const errs={},note=e=>{const k=(e&&e.stack||String(e)).split('\n').slice(0,3).join(' | ');errs[k]=(errs[k]||0)+1;};
  globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}};const log=console.log;console.log=()=>{};console.error=(...a)=>note(a.find(x=>x instanceof Error)||a.join(' '));
  const SS=require('./check.js');globalThis.setTimeout=()=>0;
  SS.ui=Object.assign({narrator(){},toast(){},locationTitle(){},worldMap(){},container(){},trade(){},death(){},ending(){},openPanel(){},modalOpen:()=>false,dialogue:{open(){}},hud:{update(){}},tooltip:{show(){},hide(){}}});
  const E=SS.engine,D=SS.DATA,safe=f=>{try{return f();}catch(e){note(e);}};E.save=()=>true;
  const MAINATTR={vanguard:['str','con'],mender:['wis','str','con'],weaver:['int','con'],ghost:['dex','con'],marksman:['dex','con']};
  const WC={vanguard:/^blade/,mender:/hammer|maul/,weaver:/rod/,ghost:/knife|blade$/,marksman:/rifle/};
  const TREE={vanguard:['blades','shields','plating','assault'],mender:['hammers','nanites','shields','plating'],weaver:['thermal','intrusion','voltage'],ghost:['knives','mobility','sidearms'],marksman:['rifles','fieldcraft','mobility']};
  const avg=d=>Object.values(d||{}).reduce((s,r)=>s+(r[0]+r[1])/2,0);
  function levelup(p){let g=0;while(p.statPts>0){const a=MAINATTR[CLS];p.attrs[a[(p.level+g++)%a.length]]++;p.statPts--;}
    for(let k=0;k<20&&p.skillPts>0;k++){const o=[];for(const t of D.trees)if(TREE[CLS].includes(t.id))for(const s of t.skills)if(!p.skills.includes(s)&&safe(()=>SS.skills.canLearn(s)))o.push([TREE[CLS].indexOf(t.id),s]);if(!o.length)break;o.sort((a,b)=>a[0]-b[0]);safe(()=>SS.skills.learn(o[0][1]));}
    SS.combat.calcStats(p);}
  function gear(p){for(const it of p.inv.slice()){const d=D.items[it.id];if(!d||!d.slot||!p.inv.includes(it))continue;const cur=p.equip[d.slot],c=cur&&D.items[cur.id];let ok=false;
      if(d.type==='weapon')ok=WC[CLS].test(d.wclass)&&!(d.twoHand&&p.equip.off)&&(!c||avg(d.dmg)>avg(c.dmg));
      else if(d.slot==='off')ok=!!c&&d.stats&&c.stats&&d.stats.block>c.stats.block;
      else ok=!c||(d.prot||0)>(c.prot||0);
      if(ok)safe(()=>SS.inv.equip(p,it));}}
  function take(p,it){if(it&&it.id&&it.qty!==0)safe(()=>SS.inv.add(p,it));}
  function loot(p,m,far){m.items=m.items.filter(g=>{if(far||SS.dist(g,p)<=8){take(p,g.it);return false;}return true;});}
  function boxes(p,m,safeOnly){for(const q of m.props){if(!(SS.PROPS[q.id]||{}).container||q.bot||q.locked||SS.dist(q,p)>(safeOnly?6:99))continue;q.bot=1;
      if(q.loot&&SS.inv.rollLoot)for(const it of safe(()=>SS.inv.rollLoot(q.loot,p.level))||[])take(p,it);for(const i of q.items||[])if(i&&i.id)safe(()=>SS.inv.addId(p,i.id,i.qty||1));}}
  function town(p){ // sell spare gear, stock up
    for(const it of p.inv.slice()){const d=D.items[it.id];if(d&&/weapon|armor|shield|misc/.test(d.type)&&!(CLS==='marksman'&&d.ranged)){p.gold+=(safe(()=>SS.inv.price(it,false))||0)*(it.qty||1);SS.inv.remove(p,it,it.qty||1);}}
    for(const [id,q] of [['bandage',4],['stim',p.level>5?8:4],[CLS==='marksman'?'rounds':'charge_cell',CLS==='marksman'?40:1]]){let k=0;while(SS.inv.count(p,id)<q&&k++<8){const n=id==='rounds'?10:1,c=((D.items[id]||{}).price||1)*n*1.2;if(p.gold<c||!SS.inv.addId(p,id,n))break;p.gold-=c;}}
    // buy one step up from the shops when it leaves money for potions
    const W={vanguard:['mono_blade'],mender:['impact_hammer'],weaver:['mirror_rod'],ghost:['ghost_knife'],marksman:['longshot']}[CLS],A=CLS==='weaver'?['soft_cap','street_boots']:CLS==='vanguard'||CLS==='mender'?['trooper_plate','ballistic_vest','visor_helm','ballistic_shield','street_boots','grip_gloves']:['courier_rig','soft_cap','street_boots','grip_gloves'];
    for(const id of W.concat(A)){const d=D.items[id];if(!d)continue;const c=p.equip[d.slot],cd=c&&D.items[c.id],better=!c||(d.type==='weapon'?avg(d.dmg)>avg(cd.dmg):d.slot==='off'?d.stats.block>cd.stats.block:(d.prot||0)>(cd.prot||0));
      if(better&&p.gold>d.price*1.2&&SS.inv.addId(p,id,1)){p.gold-=d.price*1.2;const it=p.inv.find(i=>i.id===id);if(it)safe(()=>SS.inv.equip(p,it));}}
    for(const k in p.equip)if(p.equip[k]&&p.equip[k].dur!==undefined)p.equip[k].dur=(D.items[p.equip[k].id]||{}).dur;
    p.hunger=p.thirst=0;SS.survival.sleep(8);}
  const R={maps:{},killers:{},errs,gear:''};
  for(let run=0;run<RUNS;run++){
    safe(()=>E.newGame(CLS,'T'));let G=SS.G,p=G.player,killer=null;
    SS.on('damage',e=>{if(e.actor===p&&G.mapId===process.env.TRACE){const k=(e.src&&(e.src.id||e.src))+':'+(e.type||'?');R.tr=R.tr||{};R.tr[k]=(R.tr[k]||0)+Math.round(e.amount);}if(e.actor===p){p.hitT=G.turn;}if(e.actor===p)killer=G.map.actors.filter(a=>a.faction==='hostile').sort((a,b)=>SS.dist(a,p)-SS.dist(b,p))[0];});
    for(const id of MAPS){
      if(id!=='relay')safe(()=>E.loadMap(id,'start'));
      const m=G.map;m.actors=m.actors.filter(a=>!/orison/.test(a.id));for(const d of m.doors)d.locked=0; // keys and codes come from the story
      const skip=new Set();let died=false,i=0,stuck=0;
      for(;i<2600;i++){
        if(G.over||p.dead||p.hp<=0){died=true;break;}
        if(p.statPts>0||p.skillPts>0)levelup(p);
        safe(()=>{
          const foes=G.map.actors.filter(a=>a.faction==='hostile'&&!a.dead),by=(a,b)=>SS.dist(a,p)-SS.dist(b,p);
          const vis=foes.filter(a=>E.visible(a.x,a.y)&&!skip.has(a.uid)).sort(by),t=vis[0],awake=G.turn-(p.hitT||-9)<5||vis.some(a=>a.ai.state==='alert'||SS.dist(a,p)<3);
          const T=G.turn;
          if(p.hp<p.maxHp*.42){const pot=p.inv.find(q=>/^stim|trauma_kit/.test(q.id));if(pot){E.useItem(pot);if(G.turn>T)return;}
            if(p.skills.includes('mend')&&SS.skills.canUse(p,'mend',p).ok){E.useSkill('mend',p.x,p.y);if(G.turn>T)return;}}
          if(SS.combat.hasStatus(p,'bleed')&&(p.hp<p.maxHp*.6||!awake)){const b=p.inv.find(q=>q.id==='bandage');if(b){E.useItem(b);if(G.turn>T)return;}}
          if(!awake){loot(p,G.map);boxes(p,G.map,true);gear(p);
            if(p.hunger>40){const f=p.inv.find(q=>/noodles|algae_bar|orange|jerky|dumplings/.test(q.id));if(f){E.useItem(f);if(G.turn>T)return;}}
            if(p.thirst>40){const f=p.inv.find(q=>/canteen|beer|sake/.test(q.id)&&q.charges!==0);if(f){E.useItem(f);if(G.turn>T)return;}}
            const inj=SS.combat.BODY_PARTS.some(b=>SS.combat.injury(p,b)&&!p.parts[b].stab);if(inj){const b=p.inv.find(q=>/bandage|splint|burn_gel/.test(q.id));if(b){E.useItem(b);if(G.turn>T)return;}}
            if((p.hp<p.maxHp*.6||p.rst)&&!vis.length){p.rst=p.hp<p.maxHp*.9&&(p.rn=(p.rn||0)+1)<250;G.resting=true;E.endTurn();G.resting=false;if(!p.rst)p.rn=0;return;}}
          if(t){
            const cand=p.skills.filter(s=>{const d=D.skills[s];return d&&!d.passive&&!/make_camp|disengage|dash|blink|mend|first_aid|emp_burst/.test(s)&&!(d.target==='self'&&SS.dist(t,p)>2)&&SS.skills.canUse(p,s,t).ok;});
            if(cand.length&&SS.chance(65)){const s=SS.pick(cand),self=D.skills[s].target==='self';E.useSkill(s,self?p.x:t.x,self?p.y:t.y);if(G.turn>T)return;}
            E.playerClick(t.x,t.y);E.stop();if(G.turn>T)return;
          }
          const next=foes.filter(a=>!skip.has(a.uid)).sort(by)[0];if(!next){i=1e9;return;}
          const pth=E.path(p.x,p.y,next.x,next.y,{adjacent:true});let s=pth&&(pth[0]&&pth[0][0]===p.x&&pth[0][1]===p.y?pth[1]:pth[0]);
          if(!s){skip.add(next.uid);stuck++;return;}
          E.playerMove(s[0]-p.x,s[1]-p.y);if(G.turn===T&&++p.blk>4){skip.add(next.uid);p.blk=0;E.playerWait();}
          p.blk=p.blk||0;if(G.turn===T)E.endTurn();
        });
      }
      const r=R.maps[id]=R.maps[id]||{s:0,n:0,l:0,h:0,stuck:0};r.n++;r.l+=p.level;r.stuck+=stuck;
      if(died){const k=killer?killer.id:'?';R.killers[k]=(R.killers[k]||0)+1;G.over=false;p.dead=false;p.statuses=[];SS.combat.calcStats(p);p.hp=p.maxHp;
        // count what the lost remainder of the map would have given
        for(const a of G.map.actors)if(a.faction==='hostile'&&!skip.has(a.uid))SS.combat.addXp(a.xp||0);
      }else{r.s++;r.h+=p.hp/p.maxHp;loot(p,G.map,true);boxes(p,G.map);gear(p);}
      for(const q of QUEST[id]||[]){const d=D.quests[q]||{};safe(()=>SS.combat.addXp((d.reward&&d.reward.xp)||d.xp||0));p.gold+=(d.reward&&d.reward.gold)||0;}
      levelup(p);town(p);p.pain=0;for(const b of SS.combat.BODY_PARTS)p.parts[b].hp=p.parts[b].last=p.parts[b].max;SS.combat.calcStats(p);p.hp=p.maxHp;
    }
    R.gear=Object.values(p.equip).filter(Boolean).map(i=>i.id).join(',')+' hp'+p.maxHp+' dmg'+Math.round(avg(p.stats.weaponDmg)*p.stats.dmgMul/100)+' prot'+p.stats.prot+' creds'+p.gold;
  }
  log(JSON.stringify(R));process.exit(0);
}
