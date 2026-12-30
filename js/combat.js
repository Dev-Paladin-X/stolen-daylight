(function(){ 'use strict';
const SS=window.SS;
const BODY_PARTS=['head','torso','larm','rarm','lleg','rleg'];
const PART_NAME={head:'head',torso:'torso',larm:'left arm',rarm:'right arm',lleg:'left leg',rleg:'right leg'};
const PART_WEIGHT={head:12,torso:36,larm:13,rarm:13,lleg:13,rleg:13};
const PART_HP={head:.4,torso:.7,larm:.4,rarm:.4,lleg:.45,rleg:.45};
const PART_SLOTS={head:['head'],torso:['chest','back','waist'],larm:['hands'],rarm:['hands'],lleg:['feet'],rleg:['feet']};
const ARMOR_SLOTS=['head','chest','hands','feet','back','waist'];
const PHYS={slash:1,pierce:1,blunt:1,rend:1};
const TYPES=['slash','pierce','blunt','rend','fire','frost','shock','poison','arcane','unholy','sacred'];
const WORD={slash:'slashing',pierce:'piercing',blunt:'crushing',rend:'rending',fire:'fire',frost:'frost',shock:'shock',poison:'poison',arcane:'pulse',unholy:'malware',sacred:'EMP'};
const VERB={bleed:'is bleeding',stun:'is stunned',daze:'is dazed',immobilize:'is immobilized',stagger:'is staggered',poison:'is poisoned',burn:'is burning',sleep:'falls asleep',confusion:'is confused',fear:'is terrified',blind:'is blinded',net:'is caught in a net',overclocked:'is running hot',shielded:'raises a firewall'};
const CLASS_MOD={
  blade:{bleedChance:12,counter:3}, greatblade:{bleedChance:18,armorPen:5}, hammer:{dazeChance:15,stunChance:6}, maul:{dazeChance:20,stunChance:12,knockChance:10}, knife:{crit:12,critMul:15,armorPen:10},
  pike:{armorPen:25,counter:4}, rod:{dazeChance:8,dodge:4,block:5}, pistol:{crit:4,armorPen:5}, smg:{bleedChance:6,crit:3}, rifle:{armorPen:10,crit:3}, shotgun:{armorPen:15,knockChance:8}, gun:{armorPen:5}, unarmed:{dazeChance:5}
};
const STATUS_MOD={
  daze:{accuracy:-20,dodge:-10,enRegen:-10}, stagger:{dodge:-20,fumble:10,block:-15}, stun:{dodge:-100,block:-100,counter:-100}, sleep:{dodge:-100,block:-100,counter:-100},
  immobilize:{dodge:-25}, net:{dodge:-30,accuracy:-10}, blind:{accuracy:-30,vision:-4,dodge:-15}, fear:{accuracy:-15,dmgMul:-15,fumble:10}, confusion:{accuracy:-20,fumble:20},
  burn:{dodge:-5}, poison:{hpRegen:-10,dmgMul:-10}, bleed:{hpRegen:-10},
  overclocked:{accuracy:10,dmgMul:10,crit:5,resist_unholy:20}, warcry:{dmgMul:15,crit:5,accuracy:5}, initiative:{accuracy:10,crit:12,counter:10}, riposte:{counter:60},
  raised_shield:{block:35,blockPower:10}, adrenaline:{dmgMul:15,dodge:10,enRegen:40,painRes:25}, drunk:{accuracy:-12,dodge:-8,painRes:20}, well_fed:{hpRegen:8,enRegen:5}
};
const n0=v=>(typeof v==='number'&&isFinite(v))?v:0;
const items=()=>SS.DATA.items||{};
const itemDef=it=>it?(items()[it.id]||{}):{};
const nm=a=>'<b>'+(a.name||a.id||'Someone')+'</b>';
const mobDef=a=>(a.kind==='player'?{}:(SS.DATA.monsters||{})[a.id])||{};
const log=s=>SS.near(s), mine=s=>SS.log(s); // the first for all who stand near, the second for the hero concerned
const PT=SS.party;
const isMachine=a=>!!(a.machine||mobDef(a).machine);
const roll=r=>Array.isArray(r)?SS.ri(Math.round(r[0]),Math.round(Math.max(r[0],r[1]))):n0(r);
function byUid(u){const G=SS.G;if(!G||!u)return null;if(typeof u==='object')return u;const h=PT.find(u);if(h)return h;return (G.map&&G.map.actors||[]).find(a=>a.uid===u)||null;}

function init(a){
  a.statuses=a.statuses||[];a.cds=a.cds||{};a.equip=a.equip||{};a.inv=a.inv||[];a.skills=a.skills||[];
  if(a.kind==='player'){
    for(const k of ['hunger','thirst','pain','intox','fatigue'])if(typeof a[k]!=='number')a[k]=0;
    for(const k of ['morale','sanity'])if(typeof a[k]!=='number')a[k]=75;
  }else if(!a.baseHp)a.baseHp=a.maxHp||mobDef(a).hp||a.hp||40;
}
function initParts(a,full){
  a.parts=a.parts||{};
  for(const p of BODY_PARTS){
    const max=Math.max(4,Math.round(full*PART_HP[p])),q=a.parts[p];
    if(!q||typeof q.hp!=='number')a.parts[p]={hp:max,max:max,last:max};
    else{ if(q.max!==max){q.hp=q.max?q.hp*max/q.max:max;q.max=max;q.last=q.hp;} if(typeof q.last!=='number')q.last=q.hp; }
  }
}
function injury(a,part){
  const p=a&&a.parts&&a.parts[part]; if(!p||!p.max)return 0;
  const f=p.hp/p.max; return f<=0?3:f<=.25?2:f<=.5?1:0;
}
function add(s,mods,k){ if(!mods)return; for(const i in mods)if(typeof mods[i]==='number')s[i]=n0(s[i])+mods[i]*(k||1); }

// the ability a hero casts with
const castWith=a=>/mender|marksman/.test(a.classId)?'wis':'int';
const GUN=/^(pistol|smg|rifle|shotgun|gun)$/;
function calcStats(a){
  if(!a)return null; init(a);
  const isP=a.kind==='player',d=mobDef(a),at=a.attrs||{},A=k=>typeof at[k]==='number'?at[k]:10;
  const s={dmgMul:100,accuracy:78,crit:4,critMul:150,fumble:4,dodge:8,block:0,blockPower:0,prot:0,armorPen:0,counter:3,vision:9,stealth:0,magicPower:100,hpRegen:0,enRegen:20,
    bleedRes:0,stunRes:0,painRes:0,moveRes:0,bleedChance:0,stunChance:0,dazeChance:0,knockChance:0,partDmg:0,range:1};
  for(const t of TYPES)s['resist_'+t]=0;
  let hp,en,natural=0,partProt={};
  if(isP){
    const S=A('str')-10,D=A('dex')-10,C=A('con')-10,I=A('int')-10,W=A('wis')-10,H=A('cha')-10,L=(a.level||1)-1,M=A(castWith(a))-10,mind=Math.max(I,W,H);
    hp=100+C*5+L*6; en=95+mind*5+L*2;
    s.dmgMul+=L*5;s.accuracy+=L*.7;s.blockPower+=Math.max(0,S*.7);s.dodge+=D*2;s.crit+=D*.8+W*.6;s.stealth+=D*3;s.counter+=D;s.vision+=Math.floor(Math.max(0,W)/4);
    s.fumble=Math.max(1,s.fumble-W*.4);s.hpRegen=10+C;s.enRegen=26+mind*1.5;s.painRes+=C*2;s.bleedRes+=C*2;s.stunRes+=C*2+W;s.magicPower+=M*3.5+L;
  }else{
    hp=n0(a.base&&a.base.hp)||a.baseHp; en=d.en||d.energy||d.maxEn||80;
    const ds=d.stats||{};
    for(const k in ds)if(typeof ds[k]==='number'){ s[k]=k==='dmgMul'&&ds[k]<50?100+ds[k]:ds[k]; }
    for(const k of ['accuracy','dodge','crit','critMul','fumble','block','blockPower','armorPen','counter','vision','range'])if(typeof d[k]==='number'&&!(k in ds))s[k]=d[k];
    if(typeof d.acc==='number'&&!('accuracy' in ds))s.accuracy=d.acc;
    if(s.blockPower>0&&!s.block)s.block=15;
    if(!('stunRes' in ds))s.stunRes=(a.level||1)*4;
    if(typeof d.prot==='number'&&!('prot' in ds))s.prot=d.prot;
    natural=s.prot;s.prot=0;
    const rs=d.resist||d.resists||{};for(const k in rs)s[k.indexOf('resist_')===0?k:'resist_'+k]=n0(rs[k]);
    if(isMachine(a))s.bleedRes=Math.max(s.bleedRes,100);
  }
  if(a.dmgK)s.dmgMul*=a.dmgK; // encounter difficulty, see party.js
  // people: small gifts of birth
  const sp=isP&&SS.DATA.species&&SS.DATA.species[a.species];if(sp&&sp.skill&&a.own)for(const k in sp.skill){if(k==='maxHp')hp+=sp.skill[k];else s[k]=n0(s[k])+sp.skill[k];}
  // equipment
  let dmg=null,wc=null;
  const main=a.equip.main,md=itemDef(main);
  for(const slot in a.equip){
    const it=a.equip[slot]; if(!it)continue; const f=itemDef(it),broken=it.dur===0;
    const st=f.stats||{};
    for(const k in st){ if(typeof st[k]!=='number')continue;
      if(k==='maxHp'||k==='hp')hp+=st[k]; else if(k==='maxEn'||k==='en')en+=st[k]; else if(k==='prot')natural+=st[k]; else s[k]=n0(s[k])+st[k]; }
    const pr=n0(f.prot)*(broken?.3:1); if(pr){ if(ARMOR_SLOTS.includes(slot))partProt[slot]=pr; else natural+=pr; }
  }
  if(main&&md.dmg){
    dmg={};const q=main.dur===0?.65:1;for(const t in md.dmg)dmg[t]=[md.dmg[t][0]*q,md.dmg[t][1]*q];
    wc=md.wclass||'blade'; if(md.ranged)s.range=typeof md.ranged==='number'?md.ranged:7;
    const od=itemDef(a.equip.off);if(od.type==='weapon'&&od.dmg&&od!==md)for(const t in od.dmg){const e=dmg[t]||[0,0];dmg[t]=[e[0]+od.dmg[t][0]*.35,e[1]+od.dmg[t][1]*.35];}
  }else if(!isP){ dmg=d.dmg||d.weaponDmg||(d.stats&&d.stats.weaponDmg)||{slash:[6,10]}; wc=d.wclass||null; if(d.ranged)s.range=typeof d.ranged==='number'?d.ranged:6; }
  else{dmg={blunt:[3,6]};wc='unarmed';}
  // Strength swings most weapons; Dexterity guns and light blades. Casters may aim with the ability they cast with instead
  if(isP){ const light=GUN.test(wc||'')||wc==='knife'||!!main&&main.id==='duelling_edge',k=A(light?'dex':'str')-10; s.dmgMul+=k*(light?4:3.5); s.accuracy+=Math.max(k,/mender|weaver/.test(a.classId)?A(castWith(a))-10:-99)*1.5; }
  s.weaponDmg=dmg;s.wclass=wc;
  if(wc){ if(CLASS_MOD[wc])add(s,CLASS_MOD[wc]); }
  // passives
  for(const id of a.skills){const k=(SS.DATA.skills||{})[id];if(k&&k.passive&&k.stats){for(const i in k.stats){const v=n0(k.stats[i]);if(i==='prot')natural+=v;else if(i==='maxHp')hp+=v;else if(i==='maxEn')en+=v;else s[i]=n0(s[i])+v;}}}
  for(const st of a.statuses)add(s,STATUS_MOD[st.id]);
  if(a.statuses.some(x=>x.id==='raised_shield')&&s.blockPower)s.blockPower*=1.3;
  a.baseMaxHp=Math.round(hp); initParts(a,hp);
  // injuries
  let cut=0;
  for(const p of BODY_PARTS){
    const l=injury(a,p);if(!l)continue;const k=a.parts[p].stab?.5:1,v=l*k;
    cut+=(p==='head'||p==='torso'?7:5)*l;
    if(p==='head'){s.accuracy-=5*v;s.enRegen-=5*v;s.stunRes-=8*v;s.vision-=l>2?2:0;}
    else if(p==='torso'){s.bleedRes-=12*v;s.hpRegen-=2*v;s.block-=3*v;}
    else if(p==='larm'||p==='rarm'){s.accuracy-=4*v;s.dmgMul-=6*v;s.fumble+=2*v;}
    else{s.dodge-=5*v;s.moveRes-=10*v;}
  }
  if(!isP)cut=0;
  if(isP){
    const lv=v=>v>=75?3:v>=50?2:v>=25?1:0;
    const pain=lv(a.pain),hu=lv(a.hunger),th=lv(a.thirst),fa=lv(a.fatigue),dr=lv(a.intox);
    s.fumble+=pain*4;s.dmgTaken=pain*5;s.accuracy-=pain*3;
    s.hpRegen-=hu*4;s.dmgMul-=hu*4;cut+=hu>1?(hu-1)*5:0;
    s.enRegen-=th*5+fa*4;s.accuracy-=th*2;s.magicPower-=th*4;
    en*=1-fa*.1;s.dodge-=fa*2;
    if(dr){s.accuracy-=dr*5;s.dodge-=dr*4;s.painRes+=dr*10;s.fumble+=dr*3;}
    if(a.morale>=75){s.accuracy+=5;s.crit+=3;s.enRegen+=5;}else if(a.morale<25){s.accuracy-=8;s.dmgMul-=10;s.enRegen-=5;}else if(a.morale<50){s.accuracy-=3;s.dmgMul-=4;}
    if(a.sanity<25){s.fumble+=8;s.magicPower-=15;s.enRegen-=6;s.resist_unholy-=20;}else if(a.sanity<50){s.fumble+=3;s.magicPower-=6;s.resist_unholy-=10;}
  }
  let sum=natural;for(const k in partProt)sum+=partProt[k];
  s.prot=Math.round(sum);s.partProt=partProt;s.natProt=natural;
  for(const t of TYPES)s['resist_'+t]=SS.clamp(Math.round(s['resist_'+t]),-100,75);
  for(const k of ['accuracy','crit','critMul','fumble','dodge','block','blockPower','counter','stealth','magicPower','dmgMul','hpRegen','enRegen','vision','armorPen','bleedRes','stunRes','painRes','moveRes','bleedChance','stunChance','dazeChance','knockChance'])s[k]=Math.round(s[k]);
  for(const k of ['crit','fumble','dodge','block','blockPower','counter','hpRegen'])s[k]=Math.max(0,s[k]);
  s.armorPen=SS.clamp(s.armorPen,0,100);s.dmgMul=Math.max(20,s.dmgMul);s.magicPower=Math.max(20,s.magicPower);s.enRegen=Math.max(4,s.enRegen);s.vision=Math.max(2,s.vision);s.block=Math.min(85,s.block);
  a.stats=s;
  a.maxHp=Math.max(1,Math.round(hp*(1-Math.min(cut,60)/100)));a.maxEn=Math.max(10,Math.round(en));
  if(typeof a.hp!=='number')a.hp=a.maxHp; if(typeof a.en!=='number')a.en=a.maxEn;
  a.hp=Math.min(a.hp,a.maxHp);a.en=Math.min(a.en,a.maxEn);
  if(typeof a.bp!=='number')a.bp=s.blockPower; a.bp=Math.min(a.bp,s.blockPower);
  return s;
}
function pickPart(){let r=SS.rnd()*100;for(const p of BODY_PARTS){r-=PART_WEIGHT[p];if(r<0)return p;}return 'torso';}
const hasStatus=(a,id)=>!!(a&&a.statuses&&a.statuses.some(s=>s.id===id));
function removeStatus(a,id){ if(!hasStatus(a,id))return false; a.statuses=a.statuses.filter(s=>s.id!==id);calcStats(a);return true; }
function addStatus(a,id,turns,power,src){
  if(!a||a.dead)return false; init(a);
  const im=mobDef(a).immune; if(Array.isArray(im)&&im.includes(id))return false;
  if(isMachine(a)&&(id==='bleed'||id==='poison'))return false;
  if(turns===undefined)turns=3;
  const u=src&&typeof src==='object'?src.uid:src||null, c=a.statuses.find(s=>s.id===id);
  if(c){ c.turns=c.turns==null||turns==null?null:Math.max(c.turns,turns);c.power=Math.max(n0(c.power),n0(power));c.src=u||c.src; }
  else{ a.statuses.push({id,turns,power:n0(power),src:u}); if(VERB[id])log(nm(a)+' '+VERB[id]+'.'); }
  calcStats(a);SS.emit('status',{actor:a,id});return true;
}
const canAct=a=>!!a&&!a.dead&&!hasStatus(a,'stun')&&!hasStatus(a,'sleep');

function damage(t,amounts,opts){
  opts=opts||{}; if(!t||t.dead)return 0; if(t.down){PT.hurtDown(t,opts.crit);return 0;} if(!t.stats||!t.parts)calcStats(t);
  const s=t.stats,src=opts.src||null,part=opts.part||(opts.dot?null:pickPart());
  if(typeof amounts==='number')amounts={[opts.type||'blunt']:amounts};
  let pen=opts.armorPen!==undefined?opts.armorPen:n0(src&&src.stats&&src.stats.armorPen);
  let prot=0;
  if(!opts.ignoreArmor){
    const pp=s.partProt||{},mine=PART_SLOTS[part]||[];prot=n0(s.natProt);
    for(const k in pp)prot+=pp[k]*(mine.includes(k)?1:.2);
    prot*=1-SS.clamp(pen,0,100)/100;
  }
  const out={};let total=0,raw=0,main='blunt',best=-1;
  for(const k in amounts){
    let v=n0(amounts[k]);if(v<=0)continue;raw+=v;const eff=PHYS[k]?1:.66;
    const cut=Math.min(v,prot*eff);v-=cut;prot-=cut/eff;
    v*=1-n0(s['resist_'+k])/100;v*=1+n0(s.dmgTaken)/100;
    out[k]=v;total+=v;if(v>best){best=v;main=k;}
  }
  if(raw<=0)return 0;
  const floor=opts.ignoreArmor?0:raw*.12; if(total<floor){out[main]=n0(out[main])+floor-total;total=floor;}
  total=Math.max(1,Math.round(total));
  const sh=t.statuses.find(x=>x.id==='shielded');
  if(sh&&sh.power>0){const ab=Math.min(sh.power,total);sh.power-=ab;total-=ab;log(nm(t)+"'s firewall absorbs "+ab+' damage.');if(sh.power<=0)removeStatus(t,'shielded');if(total<=0)return 0;}
  t.hp=Math.max(0,t.hp-total);
  const before=part?injury(t,part):0;
  if(part&&t.parts[part]){const p=t.parts[part];p.hp=Math.max(0,p.hp-total*(1+n0(opts.partDmg)/100)*.8);p.last=p.hp;if(total>=4)p.stab=false;}
  // breakdown rounded so that it adds up to the total
  const ks=Object.keys(out).filter(k=>out[k]>=.5);let left=total;const br=ks.map((k,i)=>{const v=i===ks.length-1?left:Math.min(left,Math.round(out[k]));left-=v;return v>0?v+' '+(WORD[k]||k):null;}).filter(Boolean).join(', ');
  log(nm(t)+' loses <span class=dmg>'+total+' health</span>'+(br?' ('+br+')':'')+(opts.dot?' from '+opts.dot:'')+(opts.crit?' <span class=dmg>Critical hit!</span>':'')+'.');
  if(t.kind==='player'){
    t.pain=SS.clamp(n0(t.pain)+total/Math.max(1,t.maxHp)*(opts.dot?15:50)*(1-SS.clamp(n0(s.painRes),0,80)/100),0,100);
    PT.as(t,()=>{if(SS.G&&SS.G.resting&&SS.survival)SS.survival.stopRest('Your rest is interrupted!');});
  }
  SS.emit('damage',{actor:t,amount:total,type:main,crit:!!opts.crit,part});
  if(!opts.dot){
    if(hasStatus(t,'sleep'))t.statuses=t.statuses.filter(x=>x.id!=='sleep');
    if(SS.G&&SS.G.map&&t.hp>0&&total>=5&&(main==='slash'||main==='pierce'||main==='rend')&&!isMachine(t))blood(t,.4);
  }
  if(t.hp<=0){kill(t,src);return total;}
  const after=part?injury(t,part):0;
  if(after>before){
    if(t.kind==='player'||after===3)log(nm(t)+"'s "+PART_NAME[part]+' is <span class=dmg>'+['','injured','badly injured','crippled'][after]+'</span>.');
    if(part==='head'&&SS.chance(8*after-n0(s.stunRes)))addStatus(t,'stun',1,0,src);
    if(part==='torso'&&SS.chance(15*after-n0(s.bleedRes)))addStatus(t,'bleed',4,2,src);
    if((part==='lleg'||part==='rleg')&&SS.chance(10*after-n0(s.moveRes)))addStatus(t,'immobilize',2,0,src);
  }
  calcStats(t);
  if(t.kind!=='player'&&t.faction==='hostile'&&src&&SS.ai&&SS.ai.alert&&(!t.ai||t.ai.state!=='alert'&&t.ai.state!=='flee'))SS.ai.alert(t);
  return total;
}
function blood(t,s){const m=SS.G&&SS.G.map;if(!m)return;m.blood=m.blood||[];m.blood.push({x:t.x,y:t.y,s:s+SS.rnd()*.4,oil:isMachine(t)?1:undefined});if(m.blood.length>250)m.blood.shift();}

function attack(att,def,opts){
  opts=opts||{};const res={hit:false,crit:false,block:false,dmg:0,part:null};
  if(!att||!def||att.dead||def.dead)return res;
  const s=calcStats(att),ds=calcStats(def),dist=SS.dist(att,def);
  const ranged=opts.ranged!==undefined?!!opts.ranged:dist>1;
  const asleep=(def.ai&&def.ai.state==='sleep')||hasStatus(def,'sleep'),helpless=asleep||!canAct(def);
  if(def.x!==att.x)att.dir=def.x>att.x?1:-1;
  const finish=()=>{
    SS.emit('attack',{att,def,hit:res.hit,crit:res.crit,block:res.block,dmg:res.dmg,part:res.part,ranged});
    if(!opts.noCounter&&!ranged&&dist<=1&&!def.dead&&!att.dead&&!asleep&&canAct(def)&&def.faction!==att.faction&&n0(def.stats.range)<=2&&SS.chance(def.stats.counter)){
      log(nm(def)+' counterattacks!');attack(def,att,{mul:.75,noCounter:true});
    }
    return res;
  };
  const w=att.kind==='player'&&att.equip.main;
  if(w&&typeof w.dur==='number'&&w.dur>0&&SS.chance(7)){w.dur=Math.max(0,w.dur-1);if(!w.dur)mine('Your '+(itemDef(w).name||'weapon')+' is broken!');}
  const chance=SS.clamp(s.accuracy+n0(opts.acc)-(helpless?-20:ds.dodge),5,98);
  if(!SS.chance(chance)){
    log(nm(att)+' attacks, but '+nm(def)+' gets out of the way.');SS.emit('miss',{actor:def});
    if(asleep&&SS.ai&&SS.ai.alert)SS.ai.alert(def);
    return finish();
  }
  res.hit=true;const part=res.part=opts.part&&PART_NAME[opts.part]?opts.part:pickPart();
  const fumble=!helpless&&SS.chance(s.fumble);
  const crit=res.crit=!fumble&&SS.chance(s.crit+n0(opts.crit)+(asleep?50:0));
  const mul=(opts.mul===undefined?1:opts.mul)*(fumble?.5:1)*(crit?s.critMul/100:1);
  const am={};let total=0;
  const put=(k,v)=>{if(v>0){am[k]=n0(am[k])+v;total+=v;}};
  const conv=TYPES.includes(opts.type)?opts.type:null;
  for(const k in s.weaponDmg)put(conv||k,roll(s.weaponDmg[k])*(PHYS[k]?s.dmgMul:s.magicPower)/100*mul);
  for(const k in opts.bonus||{})put(k,roll(opts.bonus[k])*(PHYS[k]?1:s.magicPower/100)*(crit?s.critMul/100:1));
  log(nm(att)+' '+(fumble?'fumbles':ranged?'shoots':'attacks')+", hitting the target's "+PART_NAME[part]+'.');
  if(ds.block>0&&def.bp>=1&&!helpless&&total>0&&SS.chance(ds.block)){
    res.block=true;const ab=Math.min(total,def.bp);def.bp-=ab;
    const k=(total-ab)/total;for(const i in am)am[i]*=k;
    log(nm(def)+' blocks '+Math.round(ab)+' damage.');
    const o=def.equip.off;if(def.kind==='player'&&o&&o.dur>0&&SS.chance(10))o.dur=Math.max(0,o.dur-1);
    total-=ab;
  }
  if(total>=.5)res.dmg=damage(def,am,{src:att,part,crit,partDmg:s.partDmg,armorPen:s.armorPen+n0(opts.armorPen)});
  if(!def.dead&&res.dmg>0){
    const r=def.stats,b=crit?1.5:1,ef=mobDef(att).onHit;
    if(s.bleedChance>0&&SS.chance(s.bleedChance*b+(part==='torso'?5:0)-r.bleedRes))addStatus(def,'bleed',5,Math.max(2,Math.round(res.dmg*.15)),att);
    if(s.stunChance>0&&SS.chance(s.stunChance*b+(part==='head'?8:0)-r.stunRes))addStatus(def,'stun',1,0,att);
    else if(s.dazeChance>0&&SS.chance(s.dazeChance*b+(part==='head'?10:0)-r.stunRes))addStatus(def,'daze',3,0,att);
    if(s.knockChance>0&&SS.chance(s.knockChance-r.moveRes))addStatus(def,'stagger',2,0,att);
    if(hasStatus(att,'toxin_edge')){const v=att.statuses.find(x=>x.id==='toxin_edge');addStatus(def,'poison',5,Math.max(2,n0(v.power)),att);}
    // optional monster on-hit effects: {status,chance,turns,power} or an array of them
    for(const e of ef?(Array.isArray(ef)?ef:[ef]):[])if(e&&(e.status||e.id)&&SS.chance(e.chance===undefined?25:e.chance))addStatus(def,e.status||e.id,e.turns||3,e.power||2,att);
  }
  return finish();
}
function heal(a,n,quiet){
  if(!a||a.dead||!(n>0))return 0;if(a.down){PT.rise(a,n);return n;}if(!a.stats||!a.parts)calcStats(a);
  const v=Math.min(Math.round(n),Math.floor(a.maxHp-a.hp));if(v<=0)return 0;
  a.hp+=v;if(!quiet)log(nm(a)+' recovers <span class=heal>'+v+' health</span>.');
  SS.emit('heal',{actor:a,amount:v});return v;
}
const DOT={bleed:['rend','bleeding',2],poison:['poison','poison',3],burn:['fire','burning',4]};
function tickActor(a){
  if(!a||a.dead||a.down)return;calcStats(a);
  for(const s of a.statuses.slice()){
    if(s.turns!=null&&s.turns<=0){a.statuses=a.statuses.filter(x=>x!==s);continue;}
    // mobs tick right after acting, so their statuses end at 0; the player's last until the next tick
    if(s.turns!=null&&--s.turns<=0&&a.kind!=='player')a.statuses=a.statuses.filter(x=>x!==s);
    const d=DOT[s.id];
    if(d){damage(a,{[d[0]]:n0(s.power)||d[2]},{src:byUid(s.src),ignoreArmor:true,dot:d[1]});if(a.dead||a.down)return;}
  }
  for(const k in a.cds){a.cds[k]--;if(!(a.cds[k]>0))delete a.cds[k];}
  // healing applied from outside (salves, splints) stabilises an injury
  for(const p of BODY_PARTS){const q=a.parts[p];if(q.hp>q.last+2)q.stab=true;q.hp=Math.min(q.hp,q.max);q.last=q.hp;}
  const s=calcStats(a),rest=a.kind==='player'&&!!a.resting;
  // restoration meters: every 100 points restore 5% at a time
  a.mHp=n0(a.mHp)+s.hpRegen*(rest?4:1);a.mEn=n0(a.mEn)+s.enRegen*(rest?4:1);
  while(a.mHp>=100){a.mHp-=100;
    if(!hasStatus(a,'bleed'))heal(a,Math.max(1,a.maxHp*.05),true);
    for(const p of BODY_PARTS){const q=a.parts[p];if(q.hp<q.max&&(q.stab||q.hp>q.max*.5||rest)){q.hp=Math.min(q.max,q.hp+q.max*(q.stab?.03:.015));q.last=q.hp;}}
  }
  while(a.mEn>=100){a.mEn-=100;a.en=Math.min(a.maxEn,a.en+Math.max(1,Math.round(a.maxEn*.05)));}
  if(s.blockPower>0)a.bp=Math.min(s.blockPower,a.bp+Math.max(1,s.blockPower*.2));
  calcStats(a);
}
function xpNext(l){return Math.round(70*Math.pow(Math.max(1,l||1),1.55));}
// nobody in a party outgrows the host; what they learn waits until the host catches up
const held=p=>PT.on()&&p!==SS.G.party[0]&&p.level>=(SS.G.party[0].level||1);
function addXp(n){
  const p=SS.G&&SS.G.player;n=Math.round(n0(n));if(!p||n<=0)return;
  p.level=p.level||1;const was=n0(p.xp);p.xp=was+n;mine('You gain <span class=gold>'+n+' experience</span>.');
  if(held(p)&&was<xpNext(p.level)&&p.xp>=xpNext(p.level))mine('You are ready for level '+(p.level+1)+'. It comes when the host gets there.');
  grow(p);
  if(PT.on()&&p===SS.G.party[0])for(const h of PT.active())if(h!==p)PT.as(h,()=>grow(h));
}
function grow(p){
  while(p.xp>=xpNext(p.level)&&!held(p)){
    p.xp-=xpNext(p.level);p.level++;p.statPts=n0(p.statPts)+2;p.skillPts=n0(p.skillPts)+1;p.morale=SS.clamp(n0(p.morale)+10,0,100);
    calcStats(p);heal(p,p.maxHp*.25,true);p.en=p.maxEn;
    mine('<span class=gold>You have reached level '+p.level+'!</span>');SS.emit('levelup',{level:p.level});
  }
}
function kill(a,killer){
  if(!a||a.dead)return;const G=SS.G;if(a.kind==='player'&&PT.on())return PT.fall(a,killer);a.dead=true;a.hp=0;
  log(nm(a)+(a.kind==='player'?' has fallen.':isMachine(a)?' shuts down for good.':' goes down.'));blood(a,1);
  if(a.kind==='player'){
    if(G){G.over=true;G.resting=false;G.killedBy=killer&&killer.name||null;}
    SS.emit('death',{actor:a,killer});SS.emit('gameover',{killer});return;
  }
  const d=mobDef(a);
  if(G){
    G.flags=G.flags||{};if(a.tag)G.flags[a.tag+'_dead']=true;G.kills=n0(G.kills)+1;
    const m=G.map;
    if(m){
      m.actors=(m.actors||[]).filter(x=>x!==a);m.items=m.items||[];
      let drops=[];
      const lt=a.loot===undefined?d.loot:a.loot;if(lt&&SS.inv&&SS.inv.rollLoot)drops=SS.inv.rollLoot(lt,a.level||d.level||1)||[];
      drops=drops.concat(a.inv||[]);a.inv=[];
      for(let it of drops){
        if(typeof it==='string')it=SS.inv.make(it,1);
        else if(it&&it.id&&!it.uid&&SS.inv)it=SS.inv.make(it.id,it.qty||1);
        if(it&&it.id)m.items.push({x:a.x,y:a.y,it});
      }
    }
    const foe=a.faction==='hostile',crew=PT.sharers(a);
    if(foe)crew.forEach(p=>PT.as(p,()=>{
      const g=Math.ceil((typeof a.gold==='number'?a.gold:d.gold?roll(d.gold):0)/crew.length);
      if(g>0){p.gold=n0(p.gold)+g;mine('You find <span class=gold>'+g+' creds</span>.');SS.emit('gold',{n:g});}
      p.morale=SS.clamp(n0(p.morale)+2,0,100);p.sanity=SS.clamp(n0(p.sanity)+(isMachine(a)?1:.5),0,100);
      addXp(Math.ceil((a.xp||d.xp||10)/crew.length));
    }));else if(a.faction==='ally')crew.forEach(p=>{p.morale=SS.clamp(n0(p.morale)-15,0,100);});
  }
  SS.emit('death',{actor:a,killer});
}
SS.combat={calcStats,attack,damage,heal,addStatus,hasStatus,removeStatus,tickActor,kill,addXp,xpNext,BODY_PARTS,PART_NAME,injury,canAct,isMachine};
})();
