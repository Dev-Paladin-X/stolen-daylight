/* Rules data from the System Reference Document. See the attribution in README.md. */
(function(){ 'use strict'; const SS=window.SS;
// XP budget per character: [low, moderate, high] for levels 1 to 10
const BUDGET=[[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100]];
const S=SS.srd={
  ARRAY:[15,14,13,12,10,8],
  ATTRS:['str','dex','con','int','wis','cha'],
  NAMES:{str:['Strength','Damage with most melee weapons, blocking and breaking things open.'],dex:['Dexterity','Guns and knives, dodging, critical hits, stealth, locks and traps.'],con:['Constitution','Health, recovery, and shrugging off pain, bleeding and stuns.'],int:['Intelligence','The strength of a weaver\'s Signal, and thorough searching.'],wis:['Wisdom','The strength of a mender\'s nanites, sharp eyes, and a mind that is hard to bend.'],cha:['Charisma','Persuading and scaring people, and better prices.']},
  // the level a lone hero usually has on arrival (measured with tools/balance.js)
  EXPECT:{relay:1,drains:3,lowmarket:4,foundry:4,archive:6,yards:7,glasshouse:8,spire:9},
  LEVELS:['easy','normal','hard'],
  budget(level,diff){ const r=BUDGET[SS.clamp(Math.floor(level||1),1,BUDGET.length)-1]; const i=S.LEVELS.indexOf(diff); return r[i<0?1:i]; },
  mod:v=>Math.floor((v-10)/2),
  d20:()=>SS.ri(1,20),
  rollScore(){ const d=[1,2,3,4].map(()=>SS.ri(1,6)).sort((a,b)=>b-a); return d[0]+d[1]+d[2]; },
  rollSet:()=>S.ATTRS.map(S.rollScore).sort((a,b)=>b-a)
};
/* Where a body comes from. Bonuses follow the usual +2/+1 shape. sk, hr: colours for a random look */
const SKIN=['#f0cba8','#d8a983','#c49a76','#a87b58','#8a6044','#5f3f2c'], NEON=['#ff4fa8','#3fe0ff','#b46aff','#5dff9a','#ffb040'];
SS.DATA.species=[
 {id:'baseline',name:'Baseline',attrs:{str:1,dex:1,con:1,int:1,wis:1,cha:1},desc:'No edits, no upgrades, no warranty. +1 to every attribute.',hr:['#1f1a18','#4a3322','#7a5030','#a5542c','#c9a35c','#b9b4a6'].concat(NEON.slice(0,2))},
 {id:'tuned',name:'Tuned',attrs:{dex:2,int:1},skill:{vision:1},desc:'Edited before birth by parents with a payment plan. +2 Dexterity, +1 Intelligence, sees farther.',hr:['#d8d2c0','#e8e4f0','#8a9aa8'].concat(NEON),beards:0},
 {id:'deepborn',name:'Deepborn',attrs:{con:2,str:1},skill:{resist_poison:25,maxHp:4},desc:'Born below the pumps, four generations down. Broad, pale-eyed and hard to kill. +2 Constitution, +1 Strength, extra health, resists poison.',hr:['#1f1a18','#4a3322','#7a5030','#a5542c','#b9b4a6'],beards:9},
 {id:'roofkin',name:'Roofkin',attrs:{dex:2,cha:1},skill:{fumble:-3,stealth:8},desc:'Small, quick people who live on the rooftops and come down for noodles. +2 Dexterity, +1 Charisma, fewer fumbles, stealthier.',hr:['#4a3322','#7a5030','#a5542c','#c9a35c'].concat(NEON.slice(0,3)),beards:1},
 {id:'synth',name:'Synth',attrs:{int:2,wis:1},skill:{magicPower:6},desc:'Built, not born, and tired of being asked about it. +2 Intelligence, +1 Wisdom, stronger Signal.',sk:['#e8ecf4','#c8d4e4','#b8a8d0','#9ab8c0','#d8c0b0','#7a8498'],hr:['#e8e4f0','#2a2c3a'].concat(NEON),beards:0}
];
for(const s of SS.DATA.species){ s.sk=s.sk||SKIN; Object.defineProperty(SS.DATA.species,s.id,{value:s}); }

/* Names put together from sounds of our own: a beginning, an end and a second name for each kind of people. */
const w=s=>s.split(' ');
const NAMES={
 baseline:[w('An Bea Cas Dal Em Fen Jo Kai Lu Mar Ni Or Ros Sam Tam Vi Yus'),w('a an do el ia in ka la len mi na ra ri ro sa vi'),w('Ash Canal Cole Dock Garr Holt Lamp Mill Moss Rain Tram Ward'),w('an by er field ley low man row son wick worth')],
 tuned:[w('Ae Cel Dio Eli Fae Isa Liri Mira Ori Sera Thea Vael Xan Zeph'),w('dne lis na nor ra rin ris sel th va vyn'),w('Aur Bell Cryst Fair Glass Lux Prism Silver Vale'),w('ane crest ese ington line more stone ton')],
 deepborn:[w('Bor Brek Dag Dru Gar Gun Hol Kor Mag Orn Rud Tor Ul Vek'),w('a da dan din ga ik ka na ra rek un'),w('Anchor Bolt Deep Drain Iron Pump Rivet Rust Sump Weld'),w('back born hand head jaw knock side well')],
 roofkin:[w('Bim Cob Dip Fip Jin Kit Lil Mop Nib Pip Rik Tik Wren Zig'),w('a by et ie ka la lo ly na o ro ster'),w('Aerial Chimney Clip Gutter High Quick Sky Slate Tin Wire'),w('dash drop foot hop jump line perch step')],
 synth:[w('Ada Cinder Echo Halo Iris Juno Lumen Nine Nova Onyx Pilot Quill Seven Sol Vesper'),w('- -A -El -O -Rae -Vi'),w('Copper Cobalt Glass Mercury Paper Quiet Second Static Unit'),w('bird dawn field light mark sea song')]};
S.name=people=>{ const n=NAMES[people]||NAMES.baseline, one=()=>{ let a=SS.pick(n[0]),b=SS.pick(n[1]); if(b[0]==='-') return b==='-'?a:a+b; if(a.slice(-1)===b[0]) b=b.slice(1); return a+b; }; let r; do r=one()+' '+SS.pick(n[2])+SS.pick(n[3]); while(r.length>22); return r; };
// a look that suits a people; see tidyHero for the fields
S.look=people=>{ const s=SS.DATA.species[people]||SS.DATA.species[0], b=s.beards; return {skin:SS.pick(s.sk),hair:SS.pick(s.hr),shirt:SS.pick(['#2b2f45','#46304f','#24443f','#5a2c38','#6a5a34','#2f4a6a','#3a3a42','#d8d8e4']),style:SS.chance(b===0?4:10)?3:SS.ri(0,2),beard:b===0||SS.chance(b===9?25:65)?0:b===9?SS.ri(2,3):SS.ri(1,b===1?1:3),visor:SS.chance(35)?SS.pick(NEON):0,arm:SS.chance(25)?1:0}; };
})();
