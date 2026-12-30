(function(){ 'use strict';
const SS=window.SS;
const I=SS.DATA.items=SS.DATA.items||{};
const D=(id,name,type,w,h,price,rarity,desc,o)=>{ I[id]=Object.assign({id,name,type,w,h,price,rarity,desc,stack:1},o||{}); };
const C='common',U='uncommon',R='rare',Q='unique';

/* ---------- weapons ---------- */
const W=(id,name,wclass,w,h,price,rar,dmg,dur,stats,desc,o)=>D(id,name,'weapon',w,h,price,rar,desc,Object.assign({slot:'main',wclass,dmg,dur,stats:stats||{}},o||{}));
const TH={twoHand:true};
const gun=(r,ammo,two)=>({twoHand:!!two,ranged:r,ammo});
// blades
W('scrap_blade','Scrap Blade','blade',1,3,12,C,{slash:[8,12]},45,{accuracy:-3},'A strip of tram rail with tape for a grip. It has opinions about tetanus.');
W('duty_blade','Duty Blade','blade',1,3,40,C,{slash:[9,14]},80,{accuracy:4,counter:3},'Concord standard issue. The serial number has been filed off, badly.');
W('mono_blade','Mono Blade','blade',1,3,95,C,{slash:[12,18]},100,{accuracy:2,counter:4},'An edge one molecule wide on a spine as thick as your thumb. Mind the scabbard.');
W('hook_blade','Hook Blade','blade',1,3,55,C,{slash:[10,16]},75,{crit:4,bleedChance:12},'A roofer\'s cutter with a curved tip. Good on cable, better on people.');
W('duelling_edge','Duelling Edge','blade',1,3,110,U,{pierce:[11,16]},75,{accuracy:6,crit:6,counter:8},'A needle of white ceramic from the upper decks, where they fight over manners.');
W('heat_blade','Heat Blade','blade',1,3,210,R,{slash:[11,16],fire:[3,5]},95,{accuracy:3,crit:3},'The edge glows when you squeeze. So does everything it touches.',{light:3});
W('great_cleaver','Hull Cleaver','greatblade',1,4,180,U,{slash:[18,27]},110,{accuracy:-4,bleedChance:12,dodge:-4},'Made for cutting barges apart. It takes two hands and a clear conscience.',TH);
W('knife','Combat Knife','knife',1,2,18,C,{pierce:[7,11]},60,{crit:10,critMul:20,accuracy:4,armorPen:10},'Small, honest and personal.');
W('ghost_knife','Ghost Knife','knife',1,2,140,R,{pierce:[10,15]},80,{crit:14,critMul:30,accuracy:6,armorPen:15,stealth:4},'Printed in clear polymer. No scanner sees it, and most people only do once.');
// blunt
W('pipe','Lead Pipe','hammer',1,3,10,C,{blunt:[8,12]},90,{dazeChance:6},'It used to carry water. Now it carries a point.');
W('stun_baton','Stun Baton','hammer',1,3,45,C,{blunt:[8,12],shock:[2,3]},110,{dazeChance:10,armorPen:10},'Crowd control, says the manual. It does not say how big a crowd.');
W('impact_hammer','Impact Hammer','hammer',2,3,90,C,{blunt:[13,19]},120,{dazeChance:12,armorPen:15,accuracy:-2},'A piston in the head fires on contact. The union banned it.');
W('spike_mace','Rebar Mace','hammer',1,3,80,U,{blunt:[9,13],pierce:[3,5]},95,{dazeChance:8,bleedChance:10},'A fist of concrete on a stick of rebar. Somebody made this with love.');
W('pile_maul','Pile Driver','maul',2,4,150,U,{blunt:[19,28]},130,{stunChance:10,knockChance:14,accuracy:-7,dodge:-4},'Foundations go in with this. Doors come out.',TH);
// pikes and rods
W('shock_pike','Shock Pike','pike',1,4,30,C,{pierce:[10,15],shock:[2,3]},75,{accuracy:5,armorPen:8,counter:6},'The oldest good idea in warfare, now with a battery: stay over there.',TH);
W('signal_rod','Signal Rod','rod',1,4,15,C,{blunt:[8,13]},80,{block:8,blockPower:6,magicPower:8},'An antenna mast cut down to walking size. Weavers lean on it and the city listens.',TH);
W('mirror_rod','Mirror Rod','rod',1,4,260,R,{blunt:[9,14],arcane:[2,4]},110,{magicPower:16,block:10,blockPower:8},'A shard of orbital mirror on a carbon staff. It is never quite dark near it.',Object.assign({light:3},TH));
// guns
W('holdout','Holdout Pistol','pistol',1,2,40,C,{pierce:[7,11]},70,{accuracy:4,crit:2},'Six rounds, no safety, fits in a boot.',gun(6,'rounds'));
W('service_pistol','Service Pistol','pistol',2,2,95,C,{pierce:[9,14]},90,{accuracy:5,crit:3},'The Concord hands these out by the crate and counts them back in by the coffin.',gun(7,'rounds'));
W('hand_cannon','Hand Cannon','pistol',2,2,240,R,{pierce:[14,21]},90,{armorPen:15,crit:5,accuracy:-3},'One big barrel and a grip wrapped in somebody\'s old belt.',gun(6,'rounds'));
W('scrap_smg','Scrap SMG','smg',2,2,70,C,{pierce:[8,13]},60,{accuracy:-2,crit:4,bleedChance:6},'Welded in a kitchen. It rattles like a drawer of spoons.',gun(6,'rounds'));
W('viper_smg','Viper SMG','smg',2,2,190,U,{pierce:[12,17]},85,{crit:6,bleedChance:8},'Short, black and in a hurry.',gun(7,'rounds'));
W('carbine','Patrol Carbine','rifle',1,4,60,C,{pierce:[9,14]},80,{accuracy:3},'A light rifle, easy to carry through a long, wet shift.',gun(8,'rounds',1));
W('longshot','Longshot Rifle','rifle',1,4,160,U,{pierce:[13,19]},85,{crit:4,armorPen:10},'Taller than most people who use it. The scope still has a Concord price tag.',gun(10,'rounds',1));
W('rail_rifle','Rail Rifle','rifle',1,4,420,R,{pierce:[16,24]},100,{crit:6,armorPen:20},'It hums, then it does not, then there is a hole in the far wall.',gun(10,'rounds',1));
W('scattergun','Scattergun','shotgun',2,3,110,U,{pierce:[14,21]},90,{knockChance:10,armorPen:5,accuracy:3},'For conversations in corridors.',gun(4,'shells',1));
W('breacher','Breacher','shotgun',2,3,300,R,{pierce:[17,26]},110,{knockChance:18,stunChance:5},'Rook\'s squads open doors with it. Then rooms.',gun(5,'shells',1));
// one of a kind
W('last_word','Last Word','pistol',2,2,650,Q,{pierce:[13,19],shock:[3,5]},180,{accuracy:8,crit:8},'Mother Corvid\'s silver revolver. She said it always got one, and it did.',gun(7,'rounds'));
W('sunbeam','Sunbeam','hammer',1,3,700,Q,{blunt:[12,17],sacred:[4,7]},180,{accuracy:6,dazeChance:12},'A relay hammer with a coil of captured daylight in its head. Machines flinch from it.',{light:6});
W('orison_rod','Orison\'s Tuning Fork','rod',1,4,800,Q,{blunt:[9,14],arcane:[2,4]},140,{magicPower:26,prot:3,block:12,blockPower:10,enRegen:1},'Two metres of black glass that hums one note for ever. The archive used it to stay in tune.',TH);
W('ember_edge','Saint\'s Edge','blade',1,3,620,Q,{slash:[14,20],fire:[4,6]},180,{accuracy:6,crit:5,counter:6},'Poured in the Foundry the day it stopped making trams. It has never cooled.',{light:4});
W('daybreaker','Daybreaker','rifle',1,4,900,Q,{pierce:[14,20],sacred:[6,9]},180,{accuracy:8,crit:6,armorPen:15},'Thessaly Rook\'s own rifle. It fires a sliver of noon.',Object.assign({light:4},gun(10,'rounds',1)));

/* ---------- shields & ammo ---------- */
D('riot_shield','Riot Shield','shield',2,2,25,C,'Scratched clear plastic. The word POLICE has been painted over with a flower.',{slot:'off',dur:60,prot:0,stats:{block:14,blockPower:8}});
D('ballistic_shield','Ballistic Shield','shield',2,3,110,U,'Ceramic and spite, with a slit to look through.',{slot:'off',dur:120,prot:1,stats:{block:20,blockPower:14,dodge:-3}});
D('hardlight_shield','Hard-Light Shield','shield',2,2,420,R,'A bracelet that unfolds a pane of blue light. It weighs nothing and stops nearly everything.',{slot:'off',dur:160,prot:1,light:3,stats:{block:24,blockPower:16}});
D('rounds','Rounds','ammo',1,2,1,C,'Caseless slugs for pistols, SMGs and rifles. Count them before the fight, not during.',{stack:40,ammo:'rounds'});
D('shells','Shells','ammo',1,2,2,C,'Short, fat and red. Scatterguns only.',{stack:30,ammo:'shells'});

/* ---------- armour ---------- */
const A=(id,name,slot,w,h,price,rar,prot,dur,stats,desc,o)=>D(id,name,'armor',w,h,price,rar,desc,Object.assign({slot,prot,dur,stats:stats||{}},o||{}));
A('thermal_wrap','Thermal Wrap','chest',2,3,8,C,1,30,{magicPower:4,stealth:3},'A foil blanket with arm holes. Smells of someone else\'s bad year.');
A('work_vest','Padded Work Vest','chest',2,3,22,C,2,50,{resist_blunt:8},'Dock issue. Warm, at least.');
A('street_jacket','Armoured Jacket','chest',2,3,55,C,3,70,{resist_slash:6,dodge:2},'Synthetic leather over a layer of something that catches knives.');
A('courier_rig','Courier Rig','chest',2,3,110,U,4,85,{resist_slash:10,resist_pierce:5,dodge:2},'Light plates, many pockets, a hundred stickers from places that no longer exist.');
A('ballistic_vest','Ballistic Vest','chest',2,3,160,U,5,100,{resist_slash:8,resist_pierce:16,stealth:-5},'Every dent in it is a day somebody went home.');
A('trooper_plate','Trooper Plate','chest',2,3,230,U,7,115,{resist_slash:14,resist_pierce:16,dodge:-5,stealth:-10},'Helion white, repainted in whatever was in the shed.');
A('exo_plate','Exo Plate','chest',2,3,600,R,10,150,{resist_slash:22,resist_pierce:23,resist_blunt:8,dodge:-10,stealth:-20},'Powered plates that walk with you. Try not to think who wore it first.');
A('weave_coat','Weaver\'s Coat','chest',2,3,140,U,2,55,{magicPower:15,enRegen:1,resist_arcane:12},'Long, dark and sewn through with live antenna thread. Street lights lean toward it.');
A('halo_suit','Halo Nine Suit','chest',2,3,900,Q,8,190,{resist_slash:16,resist_pierce:18,resist_fire:25,resist_arcane:15},'Your own armour, from the day before Relay Nine. The number on the shoulder is still yours.');
A('hood','Rain Hood','head',2,2,8,C,1,30,{stealth:5},'Keeps off rain and recognition.');
A('soft_cap','Padded Cap','head',2,2,18,C,1,50,{resist_blunt:3},'A tram driver\'s cap that has already saved one skull.');
A('visor_helm','Visor Helmet','head',2,2,60,C,3,90,{stunRes:10},'A courier\'s crash helmet with a cracked display that still works on good days.');
A('trooper_helm','Trooper Helmet','head',2,2,150,U,5,120,{stunRes:20,vision:-1,accuracy:-2},'The world becomes a narrow slot full of targets.');
A('optic_band','Optic Band','head',2,2,260,R,2,80,{accuracy:6,vision:1,crit:3},'A strip of blue glass over both eyes. It outlines whatever is warm.');
A('grip_gloves','Grip Gloves','hands',2,2,15,C,1,45,{accuracy:2},'Worn thin at the fingertips.');
A('servo_gloves','Servo Gauntlets','hands',2,2,550,Q,3,150,{dmgMul:15,blockPower:4,knockChance:6},'Foundry gauntlets with their own opinion of your strength. Door bars start to look like suggestions.');
A('worn_boots','Worn Boots','feet',2,2,6,C,0,30,{moveRes:2},'One sole flaps. The other is thinking about it.');
A('street_boots','Street Boots','feet',2,2,25,C,1,60,{dodge:2,moveRes:5},'Good boots. Half of staying alive is good boots.');
A('mag_boots','Mag Boots','feet',2,2,90,U,3,110,{moveRes:15,dodge:-2},'Rail crew boots. Nobody will be surprised to see you.');
A('spring_boots','Springheels','feet',2,2,480,Q,2,120,{dodge:8,moveRes:40,enRegen:1},'Every step lands a little further along than you meant it to.');
A('poncho','Rain Poncho','back',2,2,15,C,1,45,{stealth:4},'City-coloured, by design or by accident.');
A('magpie_coat','Magpie Coat','back',2,2,30,U,1,50,{dodge:2,crit:1},'Black and white rags with a hundred shiny things sewn on. Wear it and see who looks away.');
A('belt','Utility Belt','waist',2,1,12,C,0,50,{enRegen:1},'Loops, pouches, one mystery key.');
D('sun_pendant','Sun Pendant','armor',1,1,120,U,'A glass drop with a second of real sunlight inside. It never runs out. Nobody knows why.',{slot:'amulet',prot:0,light:2,stats:{resist_unholy:15,magicPower:5}});
D('deflector_ring','Deflector Ring','armor',1,1,420,R,'A plain band that tightens a heartbeat before danger arrives.',{slot:'ring',prot:2,stats:{dodge:4,resist_arcane:8}});
D('ring_plain','Plain Ring','armor',1,1,25,C,'A brass ring with a name worn almost smooth inside.',{slot:'ring',prot:0,stats:{painRes:4}});

/* ---------- food & drink ---------- */
const K=(id,name,w,h,price,rar,stack,use,desc,o)=>D(id,name,'consumable',w,h,price,rar,desc,Object.assign({stack,use},o||{}));
K('noodles','Cup Noodles',1,1,3,C,5,{hunger:-20},'Flavour: "Original". Of what, it does not say.');
K('algae_bar','Algae Bar',1,1,5,C,5,{hunger:-18,morale:2},'Green, chewy, surprisingly all right.');
K('orange','Real Orange',1,1,12,U,5,{hunger:-9,thirst:-9,morale:6},'Grown under stolen light. You can smell it from across the room.');
K('jerky','Vat Jerky',1,1,6,C,5,{hunger:-25,thirst:6},'It was never an animal, and it is not sorry.');
K('dumplings','Hot Dumplings',1,1,9,C,5,{hunger:-40,morale:5,status:{id:'well_fed',turns:120,power:1}},'From Auntie Bao\'s own steamer. Worth the trip down.');
K('raw_protein','Raw Protein',1,1,4,C,5,{hunger:-15,morale:-6,status:{id:'poison',turns:6,power:2,chance:45}},'Heat it first. Please.');
K('beer','Rust Lager',1,1,4,C,5,{thirst:-20,intox:15,pain:-6,morale:7},'Cloudy, cold and forgiving.');
K('sake','Lantern Sake',1,2,14,C,1,{thirst:-22,intox:24,pain:-12,morale:12},'Notes of rice, rain and poor judgement.');
K('canteen','Canteen',1,2,12,C,1,{thirst:-35},'Four long drinks. Refill it at any clean tap.',{charges:4});

/* ---------- medicine & software ---------- */
K('stim','Stim',1,1,50,U,5,{hp:45,heal_parts:25,pain:-10},'Red ampoule, spring needle. Press, count to three, swear.');
K('trauma_kit','Trauma Kit',1,1,130,R,5,{hp:95,heal_parts:60,pain:-25,cure:['bleed']},'Foam, thread and a small calm voice that tells you what it is doing.');
K('charge_cell','Charge Cell',1,1,40,U,5,{en:55,thirst:-5},'Blue, bitter and very awake. For you, not the gun.');
K('bandage','Bandage',1,1,8,C,5,{hp:6,heal_parts:14,pain:-4,cure:['bleed']},'Clean, tightly rolled. Rarer than it ought to be.');
K('splint','Brace',1,2,14,C,3,{heal_parts:45,pain:-10,cure:['immobilize']},'A folding frame that locks around a bad leg. Bite on something first.');
K('burn_gel','Burn Gel',1,1,20,C,5,{hp:18,heal_parts:20,pain:-12,cure:['burn']},'Cold, blue and smelling of mint.');
K('antidote','Purge Shot',1,1,22,C,5,{cure:['poison']},'Tastes worse than the poison, and that is how you know it works.');
K('patch','Skin Patch',1,1,6,C,10,{hp:9,pain:-7},'Peel, press, hold.');
K('painkiller','Numb',1,1,25,U,5,{pain:-45,intox:12},'The hurt is still there. You simply stop being introduced to it.');
D('glowrod','Glow Rod','consumable',1,2,3,C,'Snap it and the dark steps back, a little.',{slot:'off',light:7,dur:200,stats:{}});
D('bypass_chip','Bypass Chip','misc',1,1,6,C,'Fits any lock for exactly as long as your nerve holds.',{stack:10});
K('chip_firestorm','Meltdown Chip',1,1,90,R,5,{cast:'firestorm'},'One use. The casing is already warm.');
K('chip_shutdown','Shutdown Chip',1,1,50,U,5,{cast:'shutdown'},'You yawn before it finishes loading.');
K('chip_packets','Packet Storm Chip',1,1,45,U,5,{cast:'packet_storm'},'Three sharp little programs, straining at the case.');
K('second_heart','Second Heart',1,1,260,R,3,{hp:150,heal_parts:120,pain:-60,sanity:10,cure:['bleed','poison','burn','daze','blind']},'It clamps to your chest, argues with death, and usually gets a hearing.');
K('tape_blades','Fight Tape: Blades',2,2,150,R,1,{xp:120},'Someone else\'s reflexes, recorded. Your wrists ache for a day.');
K('tape_signal','Fight Tape: Signals',2,2,150,R,1,{xp:120,en:30},'A dead weaver\'s best hour, played straight into the back of your head.');

/* ---------- valuables, trophies, quest ---------- */
const V=(id,name,w,h,price,rar,stack,desc,o)=>D(id,name,'misc',w,h,price,rar,desc,Object.assign({stack},o||{}));
V('gold','Creds',1,1,1,C,99999,'Hard credit chits. The Concord cannot see them, which is the point.');
V('chip_gold','Gold Contacts',1,1,40,U,10,'Scraped off old boards, a pinch at a time.');
V('tin_robot','Tin Robot',1,1,80,U,1,'A wind-up toy from before the Canopy. It walks four steps and looks pleased.');
V('copper_coil','Copper Coil',1,1,55,U,10,'Pure copper, still warm from the wall it was stolen from.');
V('sun_glass','Sun Glass',1,1,180,R,5,'A splinter of the orbital mirror. It holds the light a moment too long.');
V('light_bond','Light Bond',1,1,30,R,50,'One hour of sunshine, payable to bearer. The date has passed.');
V('drone_parts','Drone Parts',2,2,18,C,3,'Rotors, a lens, a very confused circuit.');
V('toxin_sac','Coolant Sac',1,1,15,C,10,'A bag of something green. Do not sit on it.');
V('dog_tag','Dog Tag',1,1,4,C,20,'Proof of work, by the standards of the Row.');
const N=(id,name,w,h,desc,rar)=>D(id,name,'quest',w,h,0,rar||U,desc);
N('halo_tag','Halo Nine Tag',1,1,'Your squad\'s tag. The Concord\'s record says it was destroyed with you.');
N('relay_core','Relay Core',1,1,'The memory of Relay Nine, still warm. It holds every order given there that night.',R);
N('clinic_crate','Clinic Crate',2,2,'Medical stock marked for the Lantern Clinic. The Magpies had not even opened it.');
N('music_box','Music Box',1,1,'A small brass box that plays eleven notes. The twelfth is missing.');
N('magpie_token','Magpie Token',1,1,'A bottle cap with a feather scratched into it. It opens the gate to Lantern Row.');
N('lost_notes','The Twelfth Note',1,1,'A single recorded note, found in the flooded stacks. Someone has been waiting for it.');
N('key_saints','Saints\' Pass',1,1,'A stamped iron disc that opens doors in the Foundry.');
N('key_yard','Yardmaster Key',1,1,'A long brass key with a tram number on it. Older than the Concord.');
N('key_spire','Spire Clearance',1,1,'A white card with no name. It opens the Helion Spire from below.',R);
N('key_rook','Rook\'s Keys',1,1,'Old brass keys on a ring. The last one is cut from mirror.',R);
N('oracle_drive','Orison\'s Answer',1,1,'A crystal drive. It holds the way to the Glasshouse, and one question for you.',R);
N('firing_schedule','Firing Schedule',2,1,'DAYBREAK\'s target list: forty districts, with dates. Lantern Row is next.',R);
N('squad_photo','Squad Photograph',1,1,'Halo Nine, laughing on a beach. None of you has ever seen the sea.');
N('truck_manifest','Night Train Manifest',1,1,'A list of synth children by serial number, and the train that was to carry them.');
N('vale_letter','Letter from Dr. Vale',1,1,'"If he finds you, tell him I left the light on." The date is three years old.');

/* ---------- loot ----------
 table: {rolls:[min,max], gold:[chance,min,max], always:[[id,min,max]], none:weight, items:[[id,weight,min,max,minLevel]]} */
SS.DATA.loot={
 scav:{rolls:[0,2],gold:[55,2,8],none:5,items:[['dog_tag',6],['rounds',4,4,10],['jerky',3],['duty_blade',1],['knife',2],['bandage',2],['riot_shield',1],['hood',1],['bypass_chip',1]]},
 gang:{rolls:[1,2],gold:[80,5,18],none:3,items:[['beer',4],['bandage',4],['bypass_chip',3,1,2],['magpie_coat',2],['duty_blade',2],['knife',2],['soft_cap',1],['grip_gloves',1],['stim',2],['noodles',3],['painkiller',1],['rounds',4,6,12],['shells',2,4,8]]},
 trooper:{rolls:[1,2],gold:[70,5,20],none:3,items:[['rounds',6,6,14],['shells',3,4,8],['service_pistol',2],['stun_baton',2],['carbine',2,1,1,2],['viper_smg',1,1,1,4],['stim',3],['visor_helm',1],['trooper_plate',1,1,1,5],['bandage',3],['dog_tag',3]]},
 machine:{rolls:[0,2],gold:[25,3,14],none:4,items:[['drone_parts',5],['copper_coil',2,1,1,3],['chip_gold',2],['charge_cell',2],['bypass_chip',2],['glowrod',2]]},
 beast:{rolls:[1,1],none:2,always:[['raw_protein',1,2]],items:[['toxin_sac',4]]},
 crawler:{rolls:[1,1],gold:[10,2,10],none:3,items:[['toxin_sac',7,1,2],['antidote',1],['copper_coil',1]]},
 boss:{rolls:[2,4],gold:[100,35,90],always:[['stim',1,1]],items:[['trauma_kit',3],['chip_gold',4,1,3],['sun_glass',1,1,1,3],['ballistic_vest',2],['mono_blade',2],['spike_mace',2],['ballistic_shield',2],['chip_firestorm',2],['second_heart',1,1,1,3],['deflector_ring',1,1,1,3],['charge_cell',3],['viper_smg',2],['longshot',2]]},
 barrel:{rolls:[0,2],gold:[10,1,5],none:3,items:[['algae_bar',4,1,3],['beer',4,1,2],['jerky',3,1,2],['noodles',2],['rounds',3,4,10],['glowrod',3]]},
 crate:{rolls:[1,2],gold:[12,2,8],none:3,items:[['noodles',3,1,2],['algae_bar',2],['bandage',4,1,2],['glowrod',3],['rounds',5,6,14],['shells',3,4,10],['bypass_chip',2,1,2],['canteen',1],['splint',2],['grip_gloves',1]]},
 bags:{rolls:[1,2],gold:[10,1,6],none:3,items:[['noodles',5,1,2],['algae_bar',4,1,3],['orange',1],['patch',4,1,3],['jerky',3]]},
 chest_low:{rolls:[2,3],gold:[90,8,25],items:[['stim',5],['bandage',4,1,3],['charge_cell',2],['bypass_chip',3,1,3],['chip_gold',2],['duty_blade',2],['stun_baton',2],['service_pistol',2],['scrap_smg',2],['rounds',4,10,18],['work_vest',2],['street_jacket',2],['street_boots',2],['visor_helm',1],['riot_shield',2],['belt',2],['poncho',2],['chip_packets',2],['burn_gel',3]]},
 chest_mid:{rolls:[2,4],gold:[95,25,60],items:[['stim',5,1,2],['trauma_kit',1],['charge_cell',3],['chip_gold',4,1,2],['mono_blade',2],['duelling_edge',2],['hook_blade',2],['impact_hammer',2],['longshot',2],['scattergun',2],['viper_smg',2],['shells',2,8,15],['rounds',3,12,24],['courier_rig',2],['ballistic_vest',2],['weave_coat',2],['mag_boots',1],['ballistic_shield',2],['sun_pendant',2],['chip_shutdown',2],['chip_firestorm',2],['tin_robot',1],['antidote',2]]},
 chest_high:{rolls:[3,5],gold:[100,60,150],items:[['trauma_kit',5,1,2],['charge_cell',3,1,2],['sun_glass',3],['chip_gold',3,2,4],['copper_coil',3,1,3],['great_cleaver',2],['heat_blade',2],['pile_maul',2],['hand_cannon',2],['rail_rifle',1,1,1,5],['breacher',2],['trooper_plate',2],['exo_plate',1,1,1,4],['trooper_helm',2],['optic_band',2],['deflector_ring',2],['hardlight_shield',1],['mirror_rod',2],['ghost_knife',2],['second_heart',2],['chip_firestorm',3,1,2],['tape_blades',1],['tape_signal',1]]},
 locker:{rolls:[1,2],gold:[20,2,12],none:3,items:[['poncho',4],['hood',3],['street_boots',2],['worn_boots',3],['grip_gloves',3],['belt',3],['thermal_wrap',3],['work_vest',2],['ring_plain',1],['weave_coat',1,1,1,3],['optic_band',1,1,1,5]]},
 corpse:{rolls:[1,2],gold:[50,2,14],none:3,items:[['bandage',3],['scrap_blade',3],['worn_boots',2],['glowrod',2],['canteen',1],['ring_plain',2],['bypass_chip',2],['stim',2],['soft_cap',1],['rounds',3,3,8]]},
 food:{rolls:[2,3],items:[['noodles',5,1,2],['algae_bar',4],['orange',2,1,2],['jerky',4,1,2],['beer',3],['sake',1],['dumplings',1]]},
 lab:{rolls:[1,3],gold:[30,5,20],items:[['charge_cell',5],['stim',4],['chip_packets',4],['chip_shutdown',3],['chip_firestorm',2],['antidote',2],['patch',3,1,3],['weave_coat',1],['sun_pendant',1]]},
 data:{rolls:[0,1],none:8,items:[['chip_packets',3],['chip_shutdown',3],['chip_firestorm',1],['tape_blades',1],['tape_signal',1]]}
};
})();
