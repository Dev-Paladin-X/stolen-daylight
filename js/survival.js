(function(){ 'use strict';
const SS=window.SS;
const P=()=>SS.G&&SS.G.player;
const cl=v=>SS.clamp(v,0,100);
const lv=v=>v>=75?3:v>=50?2:v>=25?1:0;
const STATUS={
 bleed:['Bleeding','Losing blood every turn. Bandage it.'],stun:['Stunned','Unable to act.'],daze:['Dazed','Accuracy and dodge reduced.'],immobilize:['Immobilized','Unable to move.'],
 stagger:['Staggered','Easier to hit and more likely to fumble.'],poison:['Poisoned','Taking poison damage. A purge shot will help.'],burn:['Burning','Taking fire damage.'],sleep:['Offline','Helpless until something jolts them awake.'],
 confusion:['Confused','Accuracy reduced, fumbles likely.'],fear:['Afraid','Accuracy and damage reduced.'],blind:['Blinded','Accuracy and vision greatly reduced.'],net:['Netted','Tangled in cable.'],
 overclocked:['Overclocked','Accuracy, damage and crit increased.',1],shielded:['Firewall','A shell of light absorbs incoming damage.',1],warcry:['Fired Up','Damage and crit increased.',1],initiative:['Initiative','Accuracy, crit and counter chance increased.',1],
 riposte:['Riposte','Very likely to counterattack.',1],raised_shield:['Raised Shield','Block chance and power increased.',1],adrenaline:['Adrenaline','Damage, dodge and energy recovery increased.',1],
 drunk:['Drunk','Clumsy, but pain is dulled.'],resting:['Resting','Recovery is greatly increased.',1],well_fed:['Well Fed','Recovery increased.',1],toxin_edge:['Toxin Edge','Attacks poison the target.',1]};
const LEVELS={
 hunger:[['Peckish','Health recovery and damage slightly reduced.'],['Hungry','Recovery, damage and max health reduced.'],['Starving','Severe penalties. Eat something soon.']],
 thirst:[['Thirsty','Energy recovery slightly reduced.'],['Parched','Energy recovery and accuracy reduced.'],['Dehydrated','Severe penalties. Drink something soon.']],
 fatigue:[['Tired','Max energy reduced by 10%.'],['Weary','Max energy reduced by 20%.'],['Exhausted','Max energy reduced by 30%.']],
 pain:[['Mild Pain','Fumble chance +4%, damage taken +5%.'],['Strong Pain','Fumble chance +8%, damage taken +10%.'],['Agony','Fumble chance +12%, damage taken +15%.']],
 intox:[['Tipsy','Slightly clumsy, pain dulled.'],['Drunk','Clumsy, pain dulled.'],['Wasted','Very clumsy, pain dulled.']]};
const WARN={hunger:['You could use a meal.','Your stomach growls. You are hungry.','You are starving!'],thirst:['Your mouth is dry.','You are parched.','You are dying of thirst!'],fatigue:['You are getting tired.','Your limbs feel heavy.','You can barely stay awake.']};

function threats(){
  const G=SS.G;if(!G||!G.map)return false;
  return (G.map.actors||[]).some(a=>a.faction==='hostile'&&!a.dead&&!(a.ai&&a.ai.state==='sleep')&&SS.engine&&SS.engine.visible(a.x,a.y));
}
function gain(p,k,n){
  const o=lv(p[k]);p[k]=cl((p[k]||0)+n);const v=lv(p[k]);
  if(v>o&&WARN[k])SS.log(WARN[k][v-1]);
}
function lit(p){
  const m=SS.G.map,near=(x,y,r)=>Math.max(Math.abs(x-p.x),Math.abs(y-p.y))<=r;
  for(const s in p.equip||{}){const it=p.equip[s],d=it&&(SS.DATA.items||{})[it.id];if(d&&d.light)return true;}
  if((m.lights||[]).some(l=>near(l.x,l.y,l.r||4)))return true;
  return (m.props||[]).some(q=>{const d=(SS.PROPS||{})[q.id];return d&&d.light&&near(q.x,q.y,d.light.r||4);});
}
function tick(){
  const G=SS.G,p=P();if(!p||p.dead||G.over)return;
  SS.combat.calcStats(p);
  const r=G.resting?.6:1;
  gain(p,'hunger',.03*r);gain(p,'thirst',.045*r);
  if(G.resting)p.fatigue=cl(p.fatigue-.08);else gain(p,'fatigue',.02);
  p.intox=cl(p.intox-.12);
  // pain drifts towards the level that untreated injuries sustain
  let base=0;for(const b of SS.combat.BODY_PARTS)if(!p.parts[b].stab)base+=SS.combat.injury(p,b)*9;
  base=Math.min(90,base*(1-SS.clamp(p.stats.painRes||0,0,80)/100));
  if(p.pain>base)p.pain=Math.max(base,p.pain-(G.resting?1:.4));else p.pain=Math.min(base,p.pain+.3);
  // mind
  let sn=0,mo=0;const m=G.map;
  if(m){
    if((m.dark||0)>.5)sn+=lit(p)?-.01:-.05;else sn+=.01;

  }
  if(p.pain>=50)mo-=.04;if(p.hunger>=50||p.thirst>=50)mo-=.03;if(p.fatigue>=75)mo-=.03;
  if(G.resting){sn+=.06;mo+=.05;}
  if(mo===0)mo=p.morale>50?-.005:.01;
  const os=p.sanity;p.sanity=cl(p.sanity+sn);p.morale=cl(p.morale+mo);
  if(os>=25&&p.sanity<25)SS.log('You hear the sea. You have never seen the sea.');else if(os>=50&&p.sanity<50)SS.log('For a moment you cannot remember your own voice.');
  if((p.hunger>=100||p.thirst>=100)&&(G.turn||0)%10===0){SS.combat.damage(p,{rend:2},{ignoreArmor:true,dot:p.thirst>=100?'dehydration':'starvation'});if(p.dead)return;}
  SS.combat.calcStats(p);
  if(G.resting){
    if(threats())stopRest('You spot an enemy and stop resting.');
    else{ G.restTurns--; if(G.restTurns<=0||(p.hp>=p.maxHp&&p.en>=p.maxEn&&p.pain<=base+1))stopRest('You feel rested.'); }
  }
}
function stopRest(msg){
  const G=SS.G;if(!G||!G.resting)return;G.resting=false;G.restTurns=0;
  const p=P();if(p&&p.statuses)p.statuses=p.statuses.filter(s=>s.id!=='resting');
  if(msg)SS.log(msg);SS.emit('rest',{on:false});
}
// Advances turns while resting, unless something else (the main loop) is already doing so.
function drive(last,g){
  const who=g.player;SS.later(()=>SS.party.as(who,function(){
    const G=SS.G;if(!G||G!==g||!G.resting||G.over)return;
    if(G.turn===last&&SS.engine&&SS.engine.endTurn&&!(SS.ui&&SS.ui.modalOpen&&SS.ui.modalOpen()))SS.engine.endTurn();
    drive(G.turn,g);
  }),90);
}
function rest(turns){
  const G=SS.G,p=P();if(!p||p.dead||G.over)return false;
  if(G.resting){stopRest('You stop resting.');return false;}
  if(threats()){SS.log('You cannot rest while enemies are in sight.');return false;}
  G.resting=true;G.restTurns=turns>0?turns:150;SS.log('You sit down to rest.');SS.emit('rest',{on:true});drive(G.turn,G);return true;
}
function pass(hours){const G=SS.G;G.minutes=(G.minutes||0)+Math.round(hours*60/(G.online?SS.party.active().length:1));} // each hero's day is a share of the party's
function sleep(hours){
  const G=SS.G,p=P();hours=hours||8;if(!p||p.dead)return false;
  if(threats()){SS.log('You cannot sleep with enemies nearby.');return false;}
  stopRest();pass(hours);
  p.fatigue=cl(p.fatigue-hours*13);p.hunger=cl(p.hunger+hours*1.5);p.thirst=cl(p.thirst+hours*2);p.intox=cl(p.intox-hours*20);p.pain=cl(p.pain-hours*8);
  p.sanity=cl(p.sanity+hours*2.5);p.morale=cl(p.morale+hours*1.5);p.cds={};
  p.statuses=(p.statuses||[]).filter(s=>s.id==='well_fed');SS.combat.calcStats(p);
  for(const b of SS.combat.BODY_PARTS){const q=p.parts[b];q.hp=Math.min(q.max,q.hp+q.max*(q.stab?.08:.05)*hours);q.last=q.hp;}
  SS.combat.calcStats(p);SS.combat.heal(p,p.maxHp*.1*hours);p.en=p.maxEn;p.bp=p.stats.blockPower;
  SS.log('You sleep for '+hours+' hours.');return true;
}
function travel(hours){
  const p=P();hours=hours||1;if(!p||p.dead||p.down)return;
  stopRest();pass(hours);
  gain(p,'hunger',hours*2);gain(p,'thirst',hours*2.5);gain(p,'fatigue',hours*2);p.intox=cl(p.intox-hours*20);p.pain=cl(p.pain-hours*4);
  p.statuses=(p.statuses||[]).filter(s=>s.turns==null);SS.combat.calcStats(p);
  SS.combat.heal(p,p.maxHp*.03*hours,true);p.en=Math.min(p.maxEn,p.en+p.maxEn*.15*hours);
  SS.log('You travel for '+hours+(hours===1?' hour.':' hours.'));
}
function makeCamp(){
  if(!P())return false;
  if(threats()){SS.log('You cannot make camp with enemies nearby.');return false;}
  SS.log('You unfold the heater and bed down beside it.');const ok=sleep(6);if(ok)P().morale=cl(P().morale+5);return ok;
}
function effects(){
  const G=SS.G,p=P(),out=[];if(!p)return out;
  if(G.resting)out.push({id:'resting',name:'Resting',desc:STATUS.resting[1],kind:'good',turns:G.restTurns});
  for(const s of p.statuses||[]){ if(s.id==='resting')continue;const d=STATUS[s.id]||[s.id.replace(/_/g,' '),''];
    out.push({id:s.id,name:d[0],desc:d[1]+(s.id==='shielded'&&s.power?' ('+Math.round(s.power)+' left)':''),kind:d[2]?'good':'bad',turns:s.turns==null?null:Math.max(1,s.turns)}); }
  if(p.parts)for(const b of SS.combat.BODY_PARTS){const l=SS.combat.injury(p,b);if(l)out.push({id:'injury_'+b,name:['','Injured ','Badly Injured ','Crippled '][l]+SS.combat.PART_NAME[b],
    desc:({head:'Accuracy, energy recovery and stun resistance reduced.',torso:'Bleed resistance and health recovery reduced.'}[b]||(b.slice(1)==='arm'?'Accuracy and damage reduced.':'Dodge reduced, may become immobilized.'))+(p.parts[b].stab?' Stabilised.':' Causes pain until treated.'),kind:'bad',turns:null});}
  for(const k in LEVELS){const l=lv(p[k]||0);if(l)out.push({id:k,name:LEVELS[k][l-1][0],desc:LEVELS[k][l-1][1],kind:'bad',turns:null});}
  if(p.morale>=75)out.push({id:'morale',name:'High Spirits',desc:'Accuracy, crit and energy recovery increased.',kind:'good',turns:null});
  else if(p.morale<50)out.push({id:'morale',name:p.morale<25?'Despair':'Low Morale',desc:'Accuracy and damage reduced.',kind:'bad',turns:null});
  if(p.sanity<50)out.push({id:'sanity',name:p.sanity<25?'Coming Apart':'Unease',desc:'Fumbles more likely, Signal and malware resistance reduced.',kind:'bad',turns:null});
  return out;
}
SS.survival={tick,rest,stopRest,effects,sleep,travel,makeCamp,threats};
})();
