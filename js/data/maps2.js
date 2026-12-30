/* The Foundry, the Drowned Archive and Terminus Yards. */
(function(){ 'use strict'; const SS=window.SS, M=SS.DATA.maps=SS.DATA.maps||{}, {say,cut,put,turn,send}=SS.mapkit;

// ==========================================================================
//  THE FOUNDRY: heat has a price
// ==========================================================================
M.foundry={name:'The Foundry',w:66,h:58,ambient:'factory',dark:.35,level:4,base:'w_metal',
 build(b){
  // gate and queue
  cut(b,3,46,18,10,'concrete'); b.spawn('start',6,53); b.exit(3,51,1,4,{to:'world',label:'Back to the streets'}); b.prop('fire_barrel',13,49); put(b,'barricade',[[15,53],[9,47]]); put(b,'bags',[[4,47],[19,55]],{loot:'bags'}); b.prop('sign_amber',10,46,{name:'Sign',text:'HEAT: 12 CREDS AN HOUR. BRING YOUR OWN BUCKET. THE MOTHER FLAME LOVES YOU.'}); b.prop('charger',18,47,{name:'Old Charger',text:'A tram-crew charging post. The Saints have not noticed that it still works.'});
  b.npc('queue_a',8,50,{dialogue:'queue',name:'Shivering Man',sprite:'dockhand'}); b.npc('queue_b',10,51,{dialogue:'queue',name:'Woman with a Bucket',sprite:'seamstress'});
  b.mob('saint',19,50,{faction:'neutral',dialogue:'saint_gate',group:'gate',tag:'gate_saint'}); b.mob('saint',18,52,{faction:'neutral',dialogue:'saint_gate',group:'gate'});
  b.door(21,51,{kind:'iron'}); cut(b,22,49,8,5,'plate'); cut(b,24,40,4,9,'plate');
  // the casting floor
  cut(b,14,18,36,22,'plate'); b.fill(20,24,6,4,'slag'); b.fill(38,24,6,4,'slag'); b.fill(29,30,6,4,'slag'); b.fill(26,25,12,2,'grate'); b.noise(14,18,36,22,'ash',.3,8); b.light(23,26,7,'#ff7a2a'); b.light(41,26,7,'#ff7a2a'); b.light(32,32,7,'#ff7a2a');
  put(b,'ladle',[[17,21],[45,21]]); put(b,'press',[[16,33],[16,36],[47,33],[47,36]]); put(b,'robot_arm',[[28,22],[36,22],[27,36],[37,36]]); put(b,'pillar',[[27,29],[36,29],[19,30],[44,30]]); put(b,'crate',[[15,39],[48,39]],{loot:'crate'}); put(b,'barrel',[[15,29],[48,29],[31,38]],{loot:'barrel'}); b.prop('generator',31,19);
  b.trigger(24,40,4,3,{id:'floor',text:'The heat hits you like a door. The casting floor runs away into orange haze, with rivers of slag moving through it, and men and women with ash on their faces turning to look.'});
  // west wing: bunks, armoury
  cut(b,3,20,10,9,'wood'); b.door(13,24); put(b,'bed',[[4,22],[6,22],[8,22],[10,22]]); b.prop('footlocker',4,28,{loot:'locker'}); b.prop('footlocker',6,28,{loot:'chest_low'}); b.prop('heater',9,26); b.prop('table_round',11,27);
  cut(b,3,32,10,9,'plate'); b.door(13,36,{locked:13,kind:'iron',key:'key_saints'}); put(b,'weapon_rack',[[4,33],[6,33],[8,33]],{loot:'chest_mid'}); b.prop('case',11,40,{name:'Tithe Box',loot:'chest_mid',gold:70}); b.prop('crate',4,40,{loot:'crate',items:[{id:'shells',qty:12}]});
  // east wing: canteen, lockup
  cut(b,51,20,12,9,'tiles'); b.door(50,24); put(b,'table',[[53,23],[57,23],[53,26],[57,26]]); put(b,'stool',[[53,24],[58,24],[54,27],[57,27]]); b.prop('tap',62,20); b.prop('counter',61,22); b.prop('bags',62,28,{loot:'food'}); b.prop('fire_barrel',60,28);
  cut(b,51,32,12,10,'concrete'); b.door(50,36,{locked:12,kind:'iron',key:'key_saints'}); put(b,'cage',[[53,34],[61,34],[61,40]]); b.prop('emergency_light',56,32); b.npc('sable_npc',57,36,{name:'Sable',dialogue:'sable_npc',sprite:'sable'}); b.prop('locker',52,41,{name:'Confiscated Things',loot:'chest_mid'}); b.prop('bones',60,37);
  // the chapel of the great furnace
  b.path([[32,17],[32,13]],'plate',4); b.door(32,15,{kind:'iron'}); b.fill(30,15,2,1,'w_metal'); b.fill(33,15,3,1,'w_metal'); cut(b,18,3,30,11,'plate'); b.fill(28,4,8,9,'carpet'); b.prop('furnace',31,5,{name:'The Mother Flame',text:'Three storeys of iron with a sun shut inside it.'}); b.prop('pulpit',33,7,{name:'Pulpit'}); put(b,'bench',[[27,9],[27,11],[37,9],[37,11]]); put(b,'pillar',[[22,6],[22,11],[42,6],[42,11]]); put(b,'fire_barrel',[[19,4],[46,4]]); b.prop('case',19,12,{name:'Relics',loot:'chest_mid',items:[{id:'ember_edge',qty:1}],locked:14}); b.prop('safe',46,12,{name:'Collection Plate',gold:90,loot:'chest_mid'});
  b.prop('switchbox',44,4,{name:'District Heat Valve',text:'A wheel the size of a car tyre. The label says LANTERN ROW. It is shut.',onUse:G=>{ if(G.flags.heat_on) return; G.flags.heat_on=true; SS.party.all(()=>SS.combat.addXp(80)); say('You put your back into it. Somewhere far below, a thousand pipes knock and tick and begin to sing. On Lantern Row, windows are fogging up.'); }});
  b.trigger(28,10,8,3,{id:'jo',fn:G=>{ const r=G.map.actors.find(a=>a.tag==='josephine'&&a.faction==='neutral'); if(r&&!G.flags.josephine_deal) SS.talk.start(r); }});
  // the lift
  cut(b,51,4,10,9,'grate'); b.door(48,8,{kind:'iron',locked:15,key:'key_saints'}); cut(b,49,7,2,3,'plate'); b.prop('hatch_open',57,6,{name:'Archive Lift'}); b.exit(56,5,3,2,{to:'archive',at:'start',label:'Take the lift down to the Archive',if:G=>!!(G.flags.josephine_dead||G.flags.josephine_deal)}); b.prop('strip_light',55,4); b.prop('terminal',59,11,{name:'Lift Panel',text:'DEPTH: 40 FLOORS. WATER FROM FLOOR 31. HAVE A NICE DAY.'});
  // the faithful
  b.mob('saint',26,47,{group:'hall'}); b.mob('saint_gun',25,42,{group:'hall'});
  b.mob('saint',22,22,{group:'fl_w'}); b.mob('saint_burner',18,27,{group:'fl_w'}); b.mob('saint_gun',24,34,{group:'fl_w'}); b.mob('saint',42,22,{group:'fl_e'}); b.mob('saint_gun',46,27,{group:'fl_e'}); b.mob('saint_burner',40,35,{group:'fl_e'});
  b.mob('press_rig',32,23,{group:'rig',tag:'rig'}); b.mob('scuttler',18,38,{}); b.mob('scuttler',45,38,{});
  b.mob('saint',7,25,{group:'bunk',sleep:true}); b.mob('saint_gun',10,24,{group:'bunk',sleep:true}); b.mob('saint',55,25,{group:'mess'}); b.mob('saint_gun',59,24,{group:'mess'}); b.mob('saint',54,38,{group:'jail',items:['key_saints']});
  b.mob('josephine',32,9,{faction:'neutral',dialogue:'josephine',group:'choir',tag:'josephine',items:['key_saints']}); b.mob('saint',26,7,{faction:'neutral',dialogue:'saint_gate',group:'choir'}); b.mob('saint_burner',38,7,{faction:'neutral',dialogue:'saint_gate',group:'choir'});
  b.trap(26,45,{kind:'snare',dc:13,dmg:10}); b.trap(12,24,{kind:'pit',dc:13,dmg:12}); b.trap(32,21,{kind:'rubble',dc:14,dmg:14}); b.trap(50,8,{kind:'poison',dc:14,dmg:10});
  b.item('trauma_kit',62,40,1); b.item('burn_gel',30,37,1); b.item('shells',29,50,6); b.item('beer',12,21,2);
 }};

// ==========================================================================
//  THE DROWNED ARCHIVE: everything anyone ever said
// ==========================================================================
M.archive={name:'The Drowned Archive',w:68,h:60,ambient:'archive',dark:.65,level:5,base:'w_conc',
 build(b){
  // the lift lobby
  cut(b,28,50,12,8,'tiles'); b.spawn('start',34,55); b.exit(31,57,6,1,{to:'world',label:'Up the lift shaft'}); b.prop('strip_light',30,50); b.prop('counter',37,52,{name:'Returns Desk',text:'A tray of returned recordings. The top one is marked LAST BROADCAST, RELAY NINE.'}); b.prop('charger',29,53,{name:'Wall Charger',text:'Still ticking over on emergency power.'}); b.prop('planter',39,57);
  b.trigger(28,50,12,8,{id:'lobby',text:'The lift stops with its feet in the water. Corridors of shelves go off into the green dark, and all of them are whispering, very quietly, in forty languages.'});
  // the flooded cross of halls
  cut(b,31,33,6,17,'tiles'); cut(b,6,26,56,7,'tiles'); cut(b,31,18,6,9,'tiles'); b.noise(6,26,56,7,'shallow',.62,3); b.noise(31,18,6,32,'shallow',.5,6);
  b.fill(20,28,6,3,'water'); b.fill(43,28,6,3,'water'); put(b,'strip_light',[[33,34],[33,44],[12,26],[56,26]]); put(b,'emergency_light',[[24,26],[45,26]]); put(b,'pillar',[[29,27],[38,27],[29,31],[38,31]]);
  const stacks=(x,y,W,H,step)=>{ for(let j=y;j<y+H;j+=step) for(let i=x;i<x+W;i++) if((i-x)%5!==4) b.prop('shelf',i,j,SS.hash(i,j,4)>.8?{loot:'data',name:'Record Shelf'}:{name:'Record Shelf',text:SS.pick(['Weather reports. All of them say the same thing.','Love letters, sorted by length.','Every call to the emergency line on the day the sun went out.','Tram timetables, for ever.','Bedtime stories read aloud by people who are gone.'])}); };
  // west: the reading rooms
  cut(b,4,36,22,16,'carpet'); b.door(15,33,{kind:'slide'}); b.fill(15,33,1,3,'carpet'); stacks(6,39,18,12,4); b.prop('lamp_warm',5,37); b.prop('table',10,37); b.prop('lamp_warm',24,49); b.prop('case',24,37,{name:'Curator\'s Case',loot:'chest_mid'});
  // west north: the sound rooms, where a note is kept
  cut(b,4,8,20,14,'carpet'); b.fill(14,22,1,4,'tiles'); b.door(14,23,{kind:'slide'}); stacks(6,12,16,9,4); b.prop('holo',12,9); b.prop('shelf',5,9,{name:'Sound Shelf: M',text:'Between MATCH, STRIKING OF and MATHS, SIGHS DURING, there is a small case marked MATEO, 12 OF 12.',items:[{id:'lost_notes',qty:1}]}); b.prop('chair',20,20); b.prop('candle',21,9);
  // east south: the pump room
  cut(b,43,36,21,16,'grate'); b.fill(53,33,1,3,'grate'); b.door(53,34,{kind:'iron'}); put(b,'tank',[[46,40],[50,40],[54,40],[58,40]]); put(b,'pipes',[[44,37],[48,37],[57,37]]); b.prop('generator',45,49); b.prop('switchbox',62,37,{name:'Pump Breaker',text:'A red handle under a cracked glass plate.',onUse:G=>{ if(G.flags.pumps_on) return; G.flags.pumps_on=true; const m=G.map; for(let i=0;i<m.t.length;i++) if(m.t[i]==='water') m.t[i]='shallow'; SS.engine.computeFov(); say('The pumps cough, choke and start to turn. All over the archive the water drops a hand\'s breadth. The deep places can be crossed now.'); }}); b.prop('safe',62,50,{name:'Engineer\'s Safe',locked:14,loot:'chest_mid',gold:60}); put(b,'cable',[[48,44],[55,46],[60,43]]);
  b.fill(44,46,8,3,'shallow');
  // east north: the vault of backed-up people
  cut(b,44,8,20,14,'plate'); b.fill(53,22,1,4,'plate'); b.door(53,23,{kind:'iron',locked:14}); put(b,'coffin_pod',[[46,11],[49,11],[52,11],[55,11],[58,11],[61,11]],{loot:'corpse'}); put(b,'server',[[45,18],[47,18],[49,18],[57,18],[59,18],[61,18]]); b.prop('case',62,20,{name:'Sealed Case',loot:'chest_high'}); b.prop('data_rack',54,20,{name:'Personnel Rack',text:'HALO NINE. Five folders. Each one starts on the same day, at the same minute, with the same beach.',loot:'data'}); b.light(54,14,5,'#7a8cff');
  // the sanctum
  cut(b,24,3,20,14,'carpet'); b.fill(33,17,2,1,'carpet'); b.door(33,17,{kind:'curtain'}); b.fill(34,17,1,1,'w_conc'); b.prop('core',33,7,{name:'Orison\'s Core',text:'A column of cold light with a voice in it.'}); put(b,'server',[[25,4],[27,4],[29,4],[37,4],[39,4],[41,4]]); put(b,'data_rack',[[25,15],[42,15]],{loot:'data'}); put(b,'candle',[[29,9],[37,9],[29,13],[37,13]]); b.prop('case',42,8,{name:'Tuning Case',locked:15,items:[{id:'orison_rod',qty:1}],loot:'chest_mid'});
  b.npc('orison_npc',33,9,{name:'Orison',sprite:'orison',dialogue:'orison'});
  b.trigger(24,3,20,14,{id:'sanctum',text:'The whispering stops all at once. The light in the middle of the room turns round to look at you.'});
  // still on shift
  b.mob('husk',33,42,{group:'n'}); b.mob('husk',35,37,{group:'n'}); b.mob('page',12,30,{group:'w'}); b.mob('page',9,28,{group:'w'}); b.mob('husk',22,27,{}); b.mob('slick',50,31,{}); b.mob('page',57,29,{group:'e'}); b.mob('husk',59,31,{group:'e'});
  b.mob('page',10,44,{group:'read'}); b.mob('page',19,48,{group:'read'}); b.mob('echo',15,46,{group:'read'}); b.mob('echo',12,17,{group:'sound'}); b.mob('page',18,14,{group:'sound'}); b.mob('husk',48,44,{group:'pump'}); b.mob('husk',57,45,{group:'pump'}); b.mob('slick',52,48,{group:'pump'}); b.mob('cable_spider',61,42,{group:'pump'});
  b.mob('echo',50,15,{group:'vault'}); b.mob('echo',58,15,{group:'vault'}); b.mob('page',54,17,{group:'vault'}); b.mob('husk',34,22,{group:'door'}); b.mob('page',32,20,{group:'door'});
  b.trap(34,46,{kind:'poison',dc:13,dmg:10}); b.trap(17,29,{kind:'pit',dc:14,dmg:14}); b.trap(53,38,{kind:'snare',dc:14,dmg:12});
  b.item('charge_cell',35,48,1); b.item('trauma_kit',46,51,1); b.item('chip_packets',22,42,1); b.item('stim',61,27,1);
 }};

// ==========================================================================
//  TERMINUS YARDS: the night train
// ==========================================================================
M.yards={name:'Terminus Yards',w:80,h:58,ambient:'yard',dark:.35,outdoors:true,level:6,
 build(b){
  b.fill(0,0,80,58,'asphalt'); b.noise(0,0,80,58,'concrete',.35,11); b.noise(0,0,80,58,'rubble',.12,17);
  b.fill(0,0,80,2,'w_metal'); b.fill(0,56,80,2,'w_metal'); b.fill(0,0,2,58,'w_metal'); b.fill(78,0,2,58,'w_metal');
  for(const y of [12,13,22,23,34,35,44,45]) b.fill(2,y,76,1,'track');
  // gate
  b.spawn('start',6,52); b.fill(0,50,2,4,'asphalt'); b.exit(0,50,1,4,{to:'world',label:'Leave the yards'}); b.prop('sign_amber',4,49,{name:'Sign',text:'TERMINUS YARDS. TRESPASSERS WILL BE FREIGHT.'}); put(b,'barricade',[[10,53],[10,50]]); b.prop('dumpster',4,55,{loot:'corpse'});
  b.trigger(2,46,14,10,{id:'gate',text:'Cranes, floodlights, rain. Eight lines of track run off into the dark, and at the far one a long black train is standing with steam up. Something enormous walks slowly across the middle of the yard, and the puddles jump with every step.'});
  // rolling stock as cover
  put(b,'train_car',[[12,36],[19,36],[44,36],[58,36],[8,24],[28,24],[35,24],[64,24],[22,46],[29,46],[50,46],[57,46]],{name:'Freight Car',text:'Locked, empty and very recently washed.'});
  put(b,'shipping',[[14,29],[17,29],[52,29],[24,40],[62,41],[66,41],[36,51],[40,51],[70,30],[8,17],[46,18],[50,18]]); put(b,'crane',[[26,31],[56,18],[70,51]]); put(b,'crate',[[20,30],[21,30],[43,41],[67,17],[34,18]],{loot:'crate'}); put(b,'barrel',[[33,41],[12,41],[74,38]],{loot:'barrel'});
  put(b,'streetlight',[[16,49],[34,31],[60,31],[20,19],[44,52],[72,46],[40,19]]); put(b,'bollard',[[10,46],[22,32],[48,32],[66,46]]);
  // signal box: Ives' office
  b.building(60,3,17,8,{floor:'plate',wall:'w_metal',roof:'tin',door:[66,10],doorOpts:{kind:'iron'},name:'Signal Box'}); b.prop('desk',63,6,{name:'Yardmaster\'s Desk',text:'A timetable with no destinations. A cup of cold tea. A framed photograph, face down.',items:[{id:'truck_manifest',qty:1},{id:'squad_photo',qty:1}]}); b.prop('console',69,5,{name:'Signal Board',text:'One line is lit. TERMINUS TO GLASSHOUSE. DEPARTS 03:00. FREIGHT: 27.'}); b.prop('safe',75,5,{name:'Wages Safe',locked:15,gold:160,loot:'chest_mid'}); b.prop('locker',61,9,{loot:'locker'}); b.prop('weapon_rack',74,9,{loot:'chest_mid'}); b.prop('strip_light',68,4);
  // the crew hut
  b.building(4,4,14,7,{floor:'concrete',wall:'w_brick',roof:'tin',door:[11,10],name:'Crew Hut'}); put(b,'bed',[[5,7],[7,7]]); b.prop('heater',9,6); b.prop('table_round',13,7); b.prop('footlocker',16,6,{loot:'chest_mid'}); b.prop('charger',16,9,{name:'Crew Charger',text:'Night shift only, says the sign.'}); b.prop('tap',15,5);
  // the night train, on the top line
  put(b,'train_car',[[24,13],[31,13],[38,13]],{name:'Freight Car',text:'Something inside is humming eleven notes.'}); b.prop('train_head',47,13,{name:'The Night Train',text:'Black, long and polite. The cab door is open.'}); b.prop('sign_cyan',45,9,{name:'Platform Board',text:'03:00  GLASSHOUSE  FREIGHT ONLY'});
  b.fill(22,14,34,2,'neon'); b.exit(47,14,5,1,{to:'glasshouse',at:'start',label:'Ride the night train',if:G=>!!G.flags.ives_dead});
  b.prop('switchbox',30,15,{name:'Car Locks',text:'A lever with a tag: OPEN ALL. DO NOT.',onUse:G=>{ if(G.flags.kids_freed) return; if(!G.flags.ives_dead){ SS.log('The lever is locked out from the signal box. Ives has the key.'); return; } G.flags.kids_freed=true; say('You throw the lever. All down the train the doors slide back, one after another. For a moment there is only steam. Then a small voice says, "Is it a trick?"\n\nTwenty-seven of them climb down. Miss Amber\'s song is good for something after all: they all know the way to Lantern Row.'); SS.quest.sync(); }});
  // the garrison
  b.mob('walker',38,29,{tag:'colossus',patrol:[[26,28],[58,28]]});
  b.mob('trooper_elite',14,33,{group:'s1'}); b.mob('shield_trooper',17,32,{group:'s1'}); b.mob('strider_hound',30,42,{group:'dogs',patrol:[[14,42],[46,42]]}); b.mob('strider_hound',32,42,{group:'dogs',patrol:[[14,42],[46,42]]}); b.mob('hunter_drone',52,50,{patrol:[[24,50],[72,50]]}); b.mob('hunter_drone',68,34,{group:'e1'}); b.mob('trooper_elite',72,36,{group:'e1'});
  b.mob('turret',43,19,{group:'gun'}); b.mob('turret',58,20,{group:'gun'}); b.mob('trooper_elite',24,20,{group:'n1'}); b.mob('shield_trooper',27,19,{group:'n1'}); b.mob('trooper_elite',10,8,{group:'hut',sleep:true}); b.mob('trooper_elite',14,8,{group:'hut',sleep:true});
  b.mob('ives',52,16,{tag:'ives',group:'plat',items:['key_yard']}); b.mob('shield_trooper',49,17,{group:'plat'}); b.mob('trooper_elite',55,17,{group:'plat'}); b.mob('trooper_elite',36,17,{group:'plat'}); b.mob('hunter_drone',70,8,{group:'box'}); b.mob('trooper_elite',65,8,{group:'box'});
  b.trap(38,41,{kind:'snare',dc:14,dmg:14}); b.trap(11,31,{kind:'pit',dc:14,dmg:15}); b.trap(63,12,{kind:'poison',dc:15,dmg:12});
  b.trigger(22,14,34,5,{id:'plat',text:'"You are delaying my train," says the woman on the platform. She has a silver whistle, a very large baton and an expression of deep, sincere annoyance.'});
  b.scatter(['puddle','trash','cable','vent'],3,3,74,52,46,8); b.item('trauma_kit',73,55,1); b.item('rounds',42,55,14); b.item('stim',3,33,1); b.item('charge_cell',76,20,2);
 }};
})();
