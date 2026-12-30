(function(){ 'use strict'; const SS=window.SS; SS.DATA=SS.DATA||{};
const S={}, trees=[];
let cur=null;
function tree(id,name,desc,icon){ cur={id,name,desc,icon,skills:[]}; trees.push(cur); }
// active skill. shape: single|arc|line|cone|ring|blast|self|tile
function A(id,name,tier,energy,cd,range,target,shape,fx,desc,o){
  S[id]=Object.assign({id,name,tree:cur.id,tier,passive:false,energy,cd,range,target,aoe:0,desc,req:[],weapon:null,icon:id,stats:{},fx,shape},o||{}); cur.skills.push(id); }
function P(id,name,tier,desc,stats,req){
  S[id]={id,name,tree:cur.id,tier,passive:true,energy:0,cd:0,range:0,target:'self',aoe:0,desc,req:req||[],weapon:null,icon:id,stats,fx:'buff',shape:'self'}; cur.skills.push(id); }

tree('blades','Blades','Wide cuts, flurries and punishing counters.','arc_cut');
A('arc_cut','Arc Cut',1,14,5,1,'enemy','arc','slash','Sweep three adjacent tiles in front of you for 90% weapon damage, with +25% Bleed chance on a hit.',{weapon:['blade','greatblade'],aoe:1});
A('flurry','Flurry',2,20,8,1,'enemy','single','slash','Three rapid cuts at one target, each for 60% weapon damage and +5% Accuracy.',{weapon:['blade','greatblade'],req:['arc_cut']});
A('riposte','Riposte',2,14,9,0,'self','self','buff','Take a guarded stance for 4 turns, gaining +60% Counter Chance.',{weapon:['blade','greatblade'],req:['arc_cut']});
P('edge_training','Edge Training',1,'+5% Accuracy, +4% Crit Chance.',{accuracy:5,crit:4});
P('duelist','Duelist',3,'+10% Counter Chance, +15% Crit Damage.',{counter:10,critMul:15},['riposte']);

tree('sidearms','Sidearms','Pistols and SMGs: fast, loud and close.','double_tap');
A('double_tap','Double Tap',1,14,5,6,'enemy','single','pierce','Two quick shots at one target, each for 75% weapon damage.',{weapon:['pistol','smg']});
A('spray','Spray',2,22,8,4,'enemy','cone','pierce','Empty the magazine across a 4-tile cone: up to 4 enemies are each hit for 80% weapon damage, and 30% are Staggered for 2 turns.',{weapon:['pistol','smg'],aoe:4,req:['double_tap']});
P('gunplay','Gunplay',1,'+4% Accuracy, +5% Dodge.',{accuracy:4,dodge:5});
P('quick_hands','Quick Hands',2,'+8% Crit Chance, +10% Crit Damage.',{crit:8,critMul:10},['double_tap']);

tree('rifles','Rifles','Rifles and scatterguns: patience, distance, and one good shot.','aimed_shot');
A('aimed_shot','Aimed Shot',1,14,5,9,'enemy','single','pierce','Take careful aim: 135% weapon damage and +20% Accuracy.',{weapon:['rifle']});
A('pinning_shot','Pinning Shot',1,14,8,8,'enemy','single','pierce','Shoot at the legs for 85% weapon damage. On a hit, the target is Immobilized for 3 turns.',{weapon:['rifle','pistol']});
A('suppress','Suppressing Fire',2,24,10,8,'tile','blast','pierce','Rake a 3x3 area: up to 4 enemies there are each shot for 75% weapon damage.',{weapon:['rifle','smg'],aoe:1,req:['aimed_shot']});
A('breach_blast','Breach Blast',1,16,6,3,'enemy','cone','pierce','A scattergun blast fills a 3-tile cone for 95% weapon damage and knocks enemies back 1 tile.',{weapon:['shotgun'],aoe:3});
P('steady_aim','Steady Aim',1,'+6% Accuracy, +4% Crit Chance.',{accuracy:6,crit:4});
P('hollow_points','Tungsten Core',2,'+12% Armor Penetration.',{armorPen:12},['steady_aim']);

tree('hammers','Hammers','Crush plate, ring skulls and shake the ground.','skull_ringer');
A('skull_ringer','Skull Ringer',1,16,8,1,'enemy','single','blunt','Strike at the head for 115% weapon damage. On a hit: 60% chance to Stun for 2 turns, otherwise Daze for 3.',{weapon:['hammer','maul']});
A('shockwave','Shockwave',2,22,10,3,'enemy','cone','blunt','Slam the ground: a 3-tile cone suffers 10-16 Blunt damage; 50% chance to Stagger for 3 turns.',{weapon:['hammer','maul'],aoe:3,req:['skull_ringer']});
P('heavy_hand','Heavy Hand',1,'+8% Armor Penetration, +5% Stun Chance.',{armorPen:8,stunChance:5});
P('breaker','Breaker',3,'+10% Weapon Damage, +8% Daze Chance.',{dmgMul:10,dazeChance:8},['shockwave']);

tree('knives','Knives','Quick, quiet and thoroughly unfair.','backstab');
A('backstab','Backstab',1,14,6,1,'enemy','single','pierce','A precise stab for 120% weapon damage and +10% Accuracy. Against offline, unaware, stunned or flanked foes: 220% damage.',{weapon:['knife']});
A('toxin_edge','Toxin Edge',2,12,12,0,'self','self','poison','Coat your weapon for 8 turns, so every damaging hit Poisons for 5 turns (3 damage per turn). Machines do not care.',{weapon:['knife','blade','pike'],req:['backstab']});
P('light_fingers','Light Fingers',1,'+6% Dodge, +5 Stealth.',{dodge:6,stealth:5});
P('vital_points','Vital Points',2,'+8% Crit Chance, +10% Crit Damage.',{crit:8,critMul:10},['backstab']);

tree('pikes','Pikes','Keep the enemy at the far end of the shaft.','lunge');
A('lunge','Lunge',1,14,5,2,'enemy','line','pierce','Thrust through 2 tiles in a line for 110% weapon damage.',{weapon:['pike'],aoe:2});
A('impale','Impale',2,18,9,1,'enemy','single','pierce','Drive the point home for 135% weapon damage. On a hit: Immobilize for 3 turns and Bleed for 4.',{weapon:['pike'],req:['lunge']});
P('measured_distance','Measured Distance',1,'+5% Accuracy, +5% Block Chance.',{accuracy:5,block:5});

tree('shields','Shields','Stand fast behind plastic, ceramic or light.','shield_bash');
A('shield_bash','Shield Bash',1,12,6,1,'enemy','single','blunt','Slam with your shield for 6-10 Blunt damage, knocking the target back 1 tile. 40% chance to Stun for 1 turn, otherwise Stagger for 2.',{shield:true});
A('raise_shield','Raise Shield',1,10,7,0,'self','self','buff','Brace behind your shield for 4 turns, gaining +35% Block Chance and +10 Block Power.',{shield:true});
P('shield_wall','Shield Wall',2,'+8% Block Chance, +4 Block Power.',{block:8,blockPower:4},['raise_shield']);

tree('heavy','Heavy Weapons','Big weapons and bigger swings.','whirl');
A('servo_kick','Servo Kick',1,12,6,1,'enemy','single','blunt','Kick for 4-8 Blunt damage and knock the target back 2 tiles. Hitting an obstacle deals 8 more and Stuns for 1 turn.');
A('whirl','Whirl',2,24,10,0,'self','ring','slash','Spin and strike every adjacent enemy for 100% weapon damage.',{twoHand:true,aoe:1,req:['servo_kick']});
P('follow_through','Follow Through',2,'+10% Weapon Damage, +5% Knockback Chance.',{dmgMul:10,knockChance:5},['servo_kick']);

tree('assault','Assault','The habits of those who go through the door first.','rally_cry');
A('rally_cry','Breach Call',1,14,14,0,'self','ring','buff','Shout for 8 turns of +15% Weapon Damage, +5% Accuracy and +5% Crit Chance. Enemies within 3 tiles have a 35% chance to be Dazed for 2 turns. Wakes sleepers.',{aoe:3});
A('seize_initiative','Seize the Initiative',2,12,12,0,'self','self','buff','Gain +10% Accuracy, +12% Crit Chance and +10% Counter Chance for 5 turns, and shorten your other active cooldowns by 2 turns.',{req:['rally_cry']});
P('veteran','Veteran',1,'+5% Weapon Damage, +5% Accuracy.',{dmgMul:5,accuracy:5});
P('unbreakable','Unbreakable',3,'+15% Stun Resistance, +15% Pain Resistance.',{stunRes:15,painRes:15},['seize_initiative']);

tree('mobility','Mobility','Footwork, stamina and a healthy instinct for exits.','dash');
A('dash','Dash',1,12,7,4,'tile','tile','buff','Rush up to 4 tiles to a clear spot. Targeting an enemy stops beside them and strikes for 80% weapon damage.');
A('disengage','Disengage',1,10,8,0,'self','self','buff','Leap up to 2 tiles away from the nearest enemy and shake off Immobilize and nets.');
A('adrenaline','Adrenaline',2,0,25,0,'self','self','buff','Restore 25 Energy at once, clear Daze and Stagger, and gain +15% Weapon Damage, +10% Dodge and +40% Energy Regeneration for 6 turns.',{req:['dash']});
P('nimble','Nimble',1,'+7% Dodge.',{dodge:7});
P('endurance','Endurance',2,'+6% Energy Regeneration, +15% Movement Resistance.',{enRegen:6,moveRes:15},['dash']);

tree('fieldcraft','Fieldcraft','First aid, a warm corner and sharp senses.','first_aid');
A('first_aid','First Aid',1,14,15,0,'self','self','buff','Stop Bleeding, restore 12 Health and mend 8 condition on each body part.');
A('make_camp','Make Camp',1,10,30,0,'self','self','buff','Set up a small heater to rest at. Impossible while enemies are in sight.');
P('keen_eye','Keen Eye',1,'+2 Vision, +4% Accuracy. Hidden things are easier to notice.',{vision:2,accuracy:4});
P('hardy','Hardy',2,'+15% Poison Resistance, +10% Bleed Resistance.',{resist_poison:15,bleedRes:10},['first_aid']);

tree('plating','Plating','Wear the weight; make it work for you.','hard_shell');
P('hard_shell','Hard Shell',1,'+3 Protection, +5% Slashing, Piercing and Blunt Resistance.',{prot:3,resist_slash:5,resist_pierce:5,resist_blunt:5});
P('fitted_plates','Fitted Plates',2,'+4% Dodge, +5% Block Chance.',{dodge:4,block:5},['hard_shell']);
P('juggernaut','Juggernaut',3,'+4 Protection, +20% Movement Resistance.',{prot:4,moveRes:20},['fitted_plates']);

tree('thermal','Thermal','Every wire in the city runs hot if you ask it to.','heat_spike');
A('heat_spike','Heat Spike',1,12,2,8,'enemy','single','fire','Overload whatever they are carrying for 12-18 Fire damage; 35% chance to Burn for 3 turns. Scales with Signal.');
A('firestorm','Meltdown',2,26,9,7,'tile','blast','fire','Everything electrical in a 3x3 area fails at once for 16-24 Fire damage; 40% chance to Burn for 3 turns. Allies are spared.',{aoe:1,req:['heat_spike']});
A('heat_bloom','Heat Bloom',3,30,12,0,'self','ring','fire','You vent it all: enemies within 2 tiles take 18-26 Fire damage and Burn for 4 turns.',{aoe:2,req:['firestorm']});
P('heat_sink','Heat Sink',2,'+10% Signal, +15% Fire Resistance.',{magicPower:10,resist_fire:15},['heat_spike']);

tree('intrusion','Intrusion','Packets, walls and hard light.','packet_storm');
A('packet_storm','Packet Storm',1,16,4,8,'enemy','single','arcane','Three guided bursts of 5-8 Pulse damage each. Cannot miss; spare bursts seek another enemy in range. Scales with Signal.');
A('shutdown','Shutdown',1,20,12,7,'tile','blast','arcane','Enemies in a 3x3 area may go Offline for 6 turns: 85% chance, less 5% per enemy level. Works on nerves and on circuits.',{aoe:1});
A('firewall','Firewall',1,18,14,0,'self','self','arcane','A shell of hard light absorbs the next 25 damage for 10 turns. Scales with Signal.');
A('blink','Blink',2,16,10,6,'tile','tile','arcane','Break into light and reappear on a visible free tile up to 6 tiles away. Breaks Immobilize and nets.',{req:['packet_storm']});
P('focused_mind','Focused Mind',1,'+8% Signal, +6% Energy Regeneration.',{magicPower:8,enRegen:6});

tree('voltage','Voltage','Storms small enough to throw. Machines hate them.','arc_jolt');
A('arc_jolt','Arc Jolt',1,12,3,7,'enemy','single','shock','A spark deals 10-17 Shock damage; 30% chance to Daze for 2 turns. Scales with Signal.');
A('chain_arc','Chain Arc',2,26,9,7,'enemy','single','shock','Lightning deals 18-26 Shock damage, then leaps to up to 3 more enemies within 3 tiles, losing 20% per jump.',{req:['arc_jolt']});
P('static_charge','Static Charge',2,'+8% Signal, +15% Shock Resistance.',{magicPower:8,resist_shock:15},['arc_jolt']);

tree('nanites','Nanites','A cloud of tiny surgeons that also know how to hurt.','mend');
A('mend','Mend',1,18,7,0,'self','self','holy','Restore 38 Health to yourself, half that to allies within 2 tiles, stop your Bleeding and mend 10 condition per body part. Scales with Signal.');
A('emp_lance','EMP Lance',1,14,3,7,'enemy','single','holy','A needle of current for 11-17 EMP damage. Machines take 70% more, and half the time it stuns them. Scales with Signal.');
A('overclock','Overclock',1,16,16,0,'self','ring','holy','You and allies within 3 tiles gain +10% Accuracy, +10% Weapon Damage, +5% Crit Chance and +20% Malware Resistance for 10 turns.',{aoe:3});
A('emp_burst','EMP Burst',2,24,14,0,'self','ring','holy','Machines within 5 tiles take 12-20 EMP damage; 70% chance to back away in Fear for 5 turns.',{aoe:5,req:['emp_lance']});
P('swarm_bond','Swarm Bond',2,'+8% Signal, +15% Malware Resistance.',{magicPower:8,resist_unholy:15},['mend']);

SS.DATA.skills=S; SS.DATA.trees=trees;
const kit=(...x)=>[{id:'noodles',qty:2},{id:'jerky',qty:2},{id:'canteen',qty:1},{id:'bandage',qty:2},{id:'stim',qty:1}].concat(x);
const hb=(...x)=>{ const h=x.concat([{item:'stim'},{item:'bandage'}]); while(h.length<10)h.push(null); return h; };
SS.DATA.classes=[
{id:'vanguard',name:'Vanguard',heroName:'Jun Okoro',sprite:'vanguard',race:'baseline',
 desc:'First through every door Halo Nine ever opened. Blade, shield and a pistol for the ones who run: the sturdiest way to start.',
 attrs:{str:16,dex:14,con:15,int:9,wis:13,cha:11},skills:['arc_cut','shield_bash','raise_shield'],hotbar:hb('arc_cut','shield_bash','raise_shield',{item:'duty_blade'},{item:'holdout'}),
 equip:{main:'duty_blade',off:'riot_shield',chest:'work_vest',head:'soft_cap',feet:'worn_boots'},items:kit({id:'holdout',qty:1},{id:'rounds',qty:16}),gold:25,trees:['blades','shields','assault','plating','sidearms','mobility','fieldcraft']},
{id:'mender',name:'Mender',heroName:'Rosa Tane',sprite:'mender',race:'deepborn',
 desc:'The squad\'s medic, with a cloud of nanites and a stun baton. Closes wounds, cracks heads and switches machines off.',
 attrs:{str:15,dex:11,con:16,int:8,wis:15,cha:12},skills:['skull_ringer','mend','emp_lance'],hotbar:hb('skull_ringer','emp_lance','mend'),
 equip:{main:'stun_baton',off:'riot_shield',chest:'work_vest',feet:'worn_boots'},items:kit({id:'burn_gel',qty:1}),gold:20,trees:['nanites','hammers','shields','plating','assault','fieldcraft']},
{id:'weaver',name:'Weaver',heroName:'Ansel Vey',sprite:'weaver',race:'tuned',
 desc:'The one who talks to the city. Burns wires, throws code and folds light. Frail, but few things get close.',
 attrs:{str:8,dex:16,con:13,int:16,wis:12,cha:10},skills:['heat_spike','packet_storm','firewall'],hotbar:hb('heat_spike','packet_storm','firewall',{item:'charge_cell'}),
 equip:{main:'signal_rod',chest:'weave_coat',feet:'worn_boots'},items:kit({id:'charge_cell',qty:2},{id:'chip_shutdown',qty:1}),gold:30,trees:['thermal','intrusion','voltage','mobility','sidearms','fieldcraft']},
{id:'ghost',name:'Ghost',heroName:'Pim Lark',sprite:'ghost',race:'roofkin',
 desc:'Grew up on the rooftops, never learned to use a front door. Strikes from behind, sprays from cover and opens what others lock.',
 attrs:{str:8,dex:17,con:14,int:10,wis:13,cha:13},skills:['backstab','dash','double_tap'],hotbar:hb('backstab','dash','double_tap',{item:'knife'},{item:'scrap_smg'}),
 equip:{main:'knife',chest:'street_jacket',head:'hood',feet:'worn_boots'},items:kit({id:'scrap_smg',qty:1},{id:'rounds',qty:30},{id:'bypass_chip',qty:4}),gold:35,trees:['knives','sidearms','mobility','blades','fieldcraft']},
{id:'marksman',name:'Marksman',heroName:'Ilse Marrow',sprite:'marksman',race:'synth',
 desc:'Halo Nine\'s long eye. Counts wind, distance and exits, thins them out with a carbine and finishes with a knife.',
 attrs:{str:13,dex:16,con:14,int:9,wis:15,cha:11},skills:['aimed_shot','pinning_shot','first_aid'],hotbar:hb('aimed_shot','pinning_shot','first_aid',{item:'carbine'},{item:'knife'}),
 equip:{main:'carbine',chest:'street_jacket',feet:'worn_boots',back:'poncho'},items:kit({id:'knife',qty:1},{id:'rounds',qty:40}),gold:20,trees:['rifles','sidearms','knives','fieldcraft','mobility']}
];
// also reachable by id: SS.DATA.classes.vanguard
for(const c of SS.DATA.classes)Object.defineProperty(SS.DATA.classes,c.id,{value:c});
})();
