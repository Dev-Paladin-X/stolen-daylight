/* Relay Nine, the Drains and Lantern Row. */
(function(){ 'use strict'; const SS=window.SS, M=SS.DATA.maps=SS.DATA.maps||{};
/* ---- shared by all map files ---- */
const K=SS.mapkit={
  say:t=>{ if(SS.ui&&SS.ui.narrator) SS.ui.narrator('',t); else SS.log(t); },
  // hollow out a room from solid wall
  cut:(b,x,y,W,H,f)=>b.fill(x,y,W,H,f||'concrete'),
  // the same thing at several spots: [[x,y],...]
  put:(b,id,at,o)=>{ for(const [x,y,q] of at) b.prop(id,x,y,Object.assign({},o,q)); return b; },
  // everyone in a group turns on you
  turn:(G,group)=>{ for(const a of G.map.actors) if(!a.dead&&a.group===group&&a.faction==='neutral'){ a.faction='hostile'; a.ai=a.ai||{}; a.ai.state='alert'; a.ai.last=[G.player.x,G.player.y]; } SS.emit('spotted',{actor:G.player}); },
  // new arrivals, on their feet and looking for you
  send:(G,list,group)=>{ for(const [id,x,y,o] of list){ const [X,Y]=SS.engine.freeNear(x,y), a=SS.makeMob(id,X,Y,Object.assign({group},o)); a.home={x:X,y:Y}; a.ai.state='alert'; a.ai.last=[G.player.x,G.player.y]; G.map.actors.push(a); } SS.party&&SS.party.refresh&&SS.party.refresh(); }
};
const {say,cut,put,turn,send}=K;

// ==========================================================================
//  RELAY NINE: the incursion, and what it turned out to be
// ==========================================================================
/* called from Miss Amber's dialogue once the squad knows */
SS.relayTruth=G=>{ if(G.flags.truth) return; G.flags.truth=true;
  G.map.actors=G.map.actors.filter(a=>a.group!=='squad'&&a.id!=='wick'&&a.id!=='miss_amber');
  say('Your earpiece clicks. It is Rook, and she sounds tired. "Nine, I can see your cameras. Burn the building and come home." Nobody answers. You hear her breathe out. "Then you were lost in the fire. I am sorry. Sergeant, go in."\n\nBoots in the lobby. The drain hatch is in the plant room, north, at the end of the hall.');
  send(G,[['dace',29,31,{tag:'dace'}],['trooper',27,28],['trooper',26,33],['breach_trooper',31,30]],'dace');
  SS.quest.sync(); };
M.relay={name:'Relay Nine',w:62,h:46,ambient:'school',dark:.25,outdoors:true,level:1,base:'void',
 build(b){
  // the landing deck, hung over the city
  cut(b,1,26,21,18,'plate'); cut(b,3,30,14,11,'asphalt'); put(b,'fence',[[1,26],[1,28],[1,43],[6,43],[11,43],[16,43],[21,43]]);
  b.fill(8,34,5,3,'neon'); b.prop('shuttle',3,38,{name:'Concord Shuttle',text:'The ramp is down and the engine is ticking as it cools. The pilot will not look at you.'});
  b.spawn('start',10,36); put(b,'barricade',[[17,31],[18,40]]); put(b,'crate',[[4,42],[5,42],[19,42]],{loot:'crate'}); b.prop('streetlight',19,27); b.prop('streetlight',2,31);
  b.prop('billboard',9,28,{name:'Billboard',text:'HELION CONCORD. A BRIGHTER TOMORROW, FROM 40 CREDS AN HOUR.'}); b.scatter(['puddle','trash','cable'],2,29,18,13,12,3);
  b.mob('dace',14,33,{faction:'neutral',dialogue:'dace',tag:'dace_friend',group:'squad'}); b.mob('trooper',13,39,{faction:'neutral',dialogue:'trooper',group:'squad'}); b.mob('trooper',7,32,{faction:'neutral',dialogue:'trooper',group:'squad'});
  b.trigger(8,34,5,5,{id:'land',text:'Relay Nine squats at the end of the deck, half its windows dark. Sergeant Dace waves you toward the front door, on the right side of the deck, where the arrows are.\n\nClick or tap to move. Tap a building to walk to its door. Everything takes a turn, and everyone takes theirs after you.'});
  // the building: solid, then hollowed out
  b.fill(22,3,38,39,'w_conc'); b.map.roofs.push({x:22,y:3,w:38,h:39,roof:'tar',name:'Relay Nine'});
  cut(b,23,27,9,9,'tiles'); b.door(22,31); b.light(20,31,4,'#ff5a5a');                                       // lobby
  cut(b,33,5,3,35,'tiles'); b.door(32,31);                                                                     // hall
  put(b,'strip_light',[[34,8],[34,17],[34,26],[34,36]]); b.prop('emergency_light',27,27);
  put(b,'bench',[[24,28],[25,28],[30,34]]); b.prop('counter',28,30); b.prop('terminal',29,30,{name:'Front Desk',text:'VISITOR LOG. The last forty entries say the same thing: "Parent evening".'}); b.prop('planter',23,35); b.prop('rug',26,33); b.prop('noticeboard',24,27,{name:'Noticeboard',text:'LOST: one mitten, blue. FOUND: one mitten, blue. SCHOOL PLAY FRIDAY.\n\nIt is an odd sort of board for an insurgent stronghold.'});
  b.trigger(23,28,9,8,{id:'lobby',text:'A security frame unfolds from beside the desk. "NO ENTRY," it says. "CLASS IS IN SESSION."'});
  // west side: two classrooms and the guard room
  cut(b,23,19,9,7,'wood'); b.door(32,22); cut(b,23,11,9,7,'wood'); b.door(32,14); cut(b,23,5,9,5,'plate'); b.door(32,7,{locked:11,kind:'iron'});
  for(const [x,y] of [[24,20],[24,12]]){ put(b,'desk',[[x+1,y+2],[x+4,y+2],[x+1,y+4],[x+4,y+4]]); put(b,'stool',[[x+1,y+3],[x+4,y+3],[x+1,y+5],[x+5,y+5]]); put(b,'drawing',[[x,y+1],[x+3,y-1],[x+6,y+1]]); b.prop('strip_light',x+3,y-1); }
  b.prop('drawing',30,24,{name:'Drawing',text:'Crayon. A tall lady, nine small figures, and a big yellow circle in the sky with a face. Underneath, in careful letters: THE SUN (I THINK).'});
  b.prop('toy_box',23,25,{name:'Toy Box',text:'Tin robots, a kite, a blue mitten.',items:[{id:'tin_robot',qty:1}]}); b.prop('shelf',23,17,{name:'Bookshelf',loot:'data',items:[{id:'patch',qty:2}]});
  b.prop('weapon_rack',24,5,{name:'Guard Locker',loot:'chest_low',items:[{id:'rounds',qty:16},{id:'shells',qty:6}]}); b.prop('locker',26,5,{loot:'locker'}); b.prop('console',28,6,{name:'Security Desk',text:'Twelve cameras. In eleven of them, nothing. In the twelfth, a row of small shoes.'}); b.prop('safe',31,9,{name:'Safe',locked:13,gold:35,loot:'chest_low'});
  // east side: canteen, stores, dormitory, relay core
  cut(b,37,29,12,9,'tiles'); b.door(36,33); cut(b,50,29,8,9,'concrete'); b.door(49,33);
  put(b,'table',[[39,32],[43,32],[39,35],[43,35]]); put(b,'stool',[[39,33],[42,33],[44,33],[40,36],[44,36]]); b.prop('counter',47,30); b.prop('tap',46,29,{name:'Water Tap'}); b.prop('bags',48,37,{loot:'food'}); b.prop('strip_light',42,29); b.prop('vendor',37,37,{name:'Vending Machine',text:'Oil, juice, oil-flavoured juice.'});
  put(b,'crate',[[51,30],[52,30],[56,36]],{loot:'crate'}); put(b,'barrel',[[57,30],[57,37]],{loot:'barrel'}); b.prop('case',54,37,{name:'Supply Case',loot:'chest_low'}); b.prop('bedroll',51,36); b.prop('generator',54,31);
  cut(b,37,18,12,10,'carpet'); b.door(36,22); put(b,'cradle',[[38,19],[40,19],[42,19],[44,19],[46,19],[38,26],[40,26],[42,26],[44,26]]); b.prop('string_lights',41,18); b.prop('string_lights',45,18);
  b.prop('cradle',47,25,{name:'Empty Cradle',text:'A charging cradle for something the size of a child. There is a blanket in it, and a name on a paper star: WICK.'});
  cut(b,50,16,8,12,'plate'); b.door(49,22,{kind:'iron'}); b.prop('core',56,20,{name:'Relay Core',text:'The heart of the station, warm and humming. The socket in the middle is empty. Somebody has already taken the core out.'}); put(b,'server',[[51,16],[53,16],[55,16],[57,16],[57,25],[57,27]]); b.prop('console',52,27); b.prop('holo',53,20);
  b.npc('miss_amber',53,23,{}); b.npc('wick',54,22,{});
  b.trigger(37,18,12,10,{id:'dorm',text:'Not cells. Not a bomb factory. Nine little charging cradles with blankets in them, and paper stars on the wall. The music box is playing behind the far door.'});
  // plant room and the way out
  cut(b,37,5,21,10,'grate'); b.door(36,9,{kind:'iron'}); put(b,'pipes',[[38,5],[41,5],[44,5],[47,5]]); b.prop('tank',40,13); b.prop('tank',43,13); b.prop('generator',49,13); b.prop('switchbox',37,13,{name:'Breaker Panel'}); b.prop('emergency_light',47,5); b.prop('emergency_light',55,5); b.prop('crate',56,13,{loot:'crate'});
  b.prop('hatch_open',56,8,{name:'Drain Hatch'}); b.exit(56,8,1,1,{to:'drains',at:'start',label:'Down the drain hatch',if:G=>!!G.flags.truth});
  b.trigger(52,6,6,5,{id:'hatch',text:'The hatch is open. Cold air comes up from it, and the sound of a lot of water.'});
  // who is on duty
  b.mob('watch_drone',19,35,{group:'yard'}); b.mob('scuttler',18,37,{group:'yard'}); b.mob('watch_drone',20,29,{group:'yard2'});
  b.mob('door_warden',28,33,{group:'lobby'}); b.mob('scuttler',26,29,{group:'lobby'}); b.mob('scuttler',34,12,{patrol:[[34,8],[34,24]]}); b.mob('watch_drone',34,20,{patrol:[[34,36],[34,10]]});
  b.mob('scuttler',27,15,{}); b.mob('scuttler',30,13,{}); b.mob('watch_drone',44,31,{group:'canteen'}); b.mob('scuttler',41,34,{group:'canteen'}); b.mob('scuttler',53,34,{sleep:true}); b.mob('door_warden',44,23,{group:'dorm'}); b.mob('scuttler',45,9,{}); b.mob('scuttler',50,11,{});
  b.item('bandage',29,24,1); b.item('noodles',47,34,2); b.item('rounds',24,33,8); b.item('charge_cell',56,18,1);
 }};

// ==========================================================================
//  THE DRAINS: the Magpies, a cage, and a debt
// ==========================================================================
M.drains={name:'The Drains',w:70,h:52,ambient:'drain',dark:.7,level:2,base:'w_brick',
 build(b){
  const C='concrete';
  // the great channel, with a walk on either side
  cut(b,2,19,66,3,C); b.fill(2,22,66,4,'water'); cut(b,2,26,66,3,C); for(const x of [14,15,38,39,60,61]) b.fill(x,22,1,4,'grate');
  b.noise(2,19,66,3,'shallow',.28,5); b.noise(2,26,66,3,'shallow',.3,9);
  // north: where you come down, the siphon roost, the spider's workshop, a sleeper's corner
  cut(b,3,3,11,8,C); b.path([[8,10],[8,19]],C,2); b.spawn('start',6,6); b.prop('ladder',5,3,{name:'Service Ladder',text:'It goes back up to Relay Nine. There is smoke coming down it.'}); b.light(6,6,5,'#9fd8ff'); b.prop('emergency_light',11,3);
  cut(b,19,4,12,10,C); b.path([[25,13],[25,19]],C,2); cut(b,39,3,16,12,'plate'); b.path([[46,14],[46,19]],C,2); cut(b,59,6,8,8,C); b.path([[63,13],[63,19]],C,2);
  put(b,'pipes',[[20,4],[23,4],[41,3],[45,3],[50,3]]); b.prop('generator',26,5); put(b,'server',[[29,6],[29,8]]); put(b,'cable',[[41,6],[44,8],[48,10],[52,6],[50,12],[42,11]]); b.prop('robot_arm',52,8); b.prop('corpse',49,8,{name:'Repair Crew',text:'Three tool belts, no people.',loot:'corpse',items:[{id:'charge_cell',qty:1}]}); b.prop('safe',54,4,{name:'Works Safe',locked:13,loot:'chest_low',gold:40}); b.prop('case',40,13,{loot:'chest_low'});
  b.prop('bedroll',62,8); b.prop('heater',64,8,{name:'Heater'}); b.prop('crate',66,7,{loot:'crate'}); b.prop('drawing',60,7,{name:'Wall Scratches',text:'Somebody kept a tally here: hundreds of small strokes in fives. Under them, in neat capitals: DAYS OWED.'});
  // south: the market of stolen things, the cage, Mother Corvid's hall
  cut(b,5,32,18,14,C); b.path([[13,28],[13,32]],C,3); cut(b,28,33,11,9,C); b.path([[22,38],[28,38]],C,2); cut(b,44,31,22,18,C); b.path([[38,38],[44,38]],C,2); b.path([[54,28],[54,31]],C,3);
  b.door(26,38,{kind:'curtain'}); b.fill(26,39,1,1,'w_brick'); b.fill(26,38,1,1,C);
  put(b,'market_stall',[[7,35],[11,35],[16,35]]); put(b,'crate',[[6,44],[8,44],[20,33]],{loot:'crate'}); put(b,'barrel',[[21,44],[19,44]],{loot:'barrel'}); put(b,'bags',[[5,38],[22,40]],{loot:'bags'}); b.prop('fire_barrel',13,40); b.prop('string_lights',9,32); b.prop('string_lights',17,32); b.prop('trash',10,42); b.prop('couch',15,43); b.prop('sign_pink',13,32,{name:'Sign',text:'EVERYTHING MUST GO (AND DID).'});
  put(b,'cage',[[29,34],[37,34],[37,41]]); b.prop('lamp_warm',32,33); b.prop('toy_box',29,41,{name:'Box of Badges',text:'Hundreds of dog tags. None of them the Magpies\' own.',items:[{id:'dog_tag',qty:4}]}); b.npc('tally_npc',34,36,{sprite:'tally',name:'Caged Warden',dialogue:'tally_npc'});
  b.fill(50,36,9,8,'carpet'); b.prop('pulpit',55,34,{name:'Mother\'s Chair',text:'A barber\'s chair on a heap of flattened badges.'}); put(b,'fire_barrel',[[46,33],[64,33],[46,46],[64,46]]); put(b,'pillar',[[48,35],[61,35],[48,44],[61,44]]);
  b.prop('case',57,33,{name:'Mother\'s Treasures',locked:12,items:[{id:'last_word',qty:1}],loot:'chest_low',gold:60}); b.prop('crate',52,33,{name:'Clinic Crate',text:'LANTERN CLINIC, says the stencil. The seal is unbroken.',items:[{id:'clinic_crate',qty:1}]}); put(b,'crate',[[65,37],[65,38]],{loot:'crate'}); b.prop('billboard',50,31,{name:'Stolen Billboard',text:'It says SUNLIGHT IS A PRIVILEGE. Somebody has added a moustache.'}); put(b,'trash',[[47,40],[60,41],[53,46]]);
  // the way on: a gate the Magpies charge for
  b.fill(63,26,1,3,'w_metal'); b.door(63,27,{locked:17,kind:'iron',key:'magpie_token'}); b.spawn('from_row',66,27); b.exit(67,26,1,3,{to:'lowmarket',at:'drain',label:'Lantern Row'}); b.prop('lantern_red',66,26); b.prop('sign_cyan',62,26,{name:'Gate',text:'LANTERN ROW THIS WAY. ONE THING PER PERSON, says the paint, WE PICK THE THING.'});
  b.exit(2,26,1,3,{to:'world',label:'Up to the streets',if:G=>!!G.flags.visited_lowmarket});
  // trouble
  b.trap(30,20,{kind:'snare',dc:12,dmg:8}); b.trap(52,20,{kind:'pit',dc:13,dmg:12}); b.trap(24,38,{kind:'snare',dc:12,dmg:8}); b.trap(56,30,{kind:'poison',dc:13,dmg:8});
  b.mob('scuttler',9,17,{}); b.mob('scuttler',16,20,{}); b.mob('siphon',22,9,{group:'roost'}); b.mob('siphon',26,8,{group:'roost'}); b.mob('siphon',24,11,{group:'roost'}); b.mob('cable_spider',46,8,{group:'web'}); b.mob('siphon',50,6,{group:'web'});
  b.mob('junk_hound',33,20,{group:'dogs'}); b.mob('junk_hound',35,19,{group:'dogs'}); b.mob('magpie_shot',20,27,{group:'walk'}); b.mob('magpie',17,28,{group:'walk',patrol:[[8,27],[30,27]]});
  b.mob('magpie',9,38,{group:'market'}); b.mob('magpie',17,38,{group:'market'}); b.mob('magpie_shot',20,36,{group:'market'}); b.mob('magpie_shot',8,42,{group:'market'}); b.mob('magpie',15,41,{group:'market',sleep:true}); b.mob('magpie',31,40,{group:'cage'}); b.mob('magpie_shot',35,40,{group:'cage'});
  b.mob('mother_corvid',54,37,{group:'nest',tag:'corvid',items:['magpie_token']}); b.mob('magpie',50,40,{group:'nest'}); b.mob('magpie_shot',60,38,{group:'nest'}); b.mob('junk_hound',57,41,{group:'nest'});
  b.mob('magpie_boss',60,28,{faction:'neutral',dialogue:'jackdaw',group:'gate',tag:'jackdaw',items:['magpie_token']}); b.mob('magpie_shot',61,26,{faction:'neutral',dialogue:'jackdaw_mate',group:'gate'}); b.mob('magpie',59,26,{faction:'neutral',dialogue:'jackdaw_mate',group:'gate'});
  b.trigger(3,3,11,8,{id:'down',text:'You drop the last two metres into the dark. Above you the hatch glows orange, then somebody shuts it.\n\nHalo Nine is dead now. It will be on the news by morning, if there were mornings.'});
  b.trigger(28,33,11,9,{id:'cage',text:'A Concord warden frame sits folded inside a cage far too small for it. One of its eyes comes on. "Visitors," it says. "How novel. I make that eleven people who did not let me out."'});
  b.trigger(56,26,3,3,{id:'gate',text:'Three Magpies lounge by an iron gate. Behind it, very faintly, you can smell soup.'});
  b.item('glowrod',9,8,2); b.item('stim',31,21,1); b.item('rounds',23,12,12); b.item('burn_gel',65,12,1); b.item('bypass_chip',12,28,2);
 }};

// ==========================================================================
//  LANTERN ROW: home
// ==========================================================================
M.lowmarket={name:'Lantern Row',w:74,h:58,ambient:'street',dark:.2,outdoors:true,level:3,
 build(b){
  b.fill(0,0,74,58,'paving'); b.fill(0,26,74,7,'asphalt'); b.fill(32,0,6,58,'asphalt'); b.fill(0,29,74,1,'neon'); for(let i=0;i<9;i++)b.light(4+i*8.5|0,29,6,['#46c8e8','#a07aff','#ff5ab8'][i%3]); for(const [x,y] of [[34,10],[34,18],[34,40],[34,50]])b.light(x,y,6,y&8?'#ff8a5a':'#5ab8ff');
  // the edge of the district is all shutters
  b.fill(0,0,74,2,'w_shop'); b.fill(0,56,74,2,'w_shop'); b.fill(0,0,2,26,'w_conc'); b.fill(0,33,2,25,'w_conc'); b.fill(72,0,2,26,'w_conc'); b.fill(72,33,2,25,'w_conc'); b.fill(72,26,2,7,'w_conc'); b.fill(32,0,6,2,'w_metal');
  b.exit(0,26,1,7,{to:'world',label:'Leave Lantern Row'}); b.exit(32,57,6,1,{to:'world',label:'Down the ramp'}); b.fill(32,56,6,2,'asphalt');
  b.spawn('start',4,29); b.spawn('drain',68,30); b.prop('hatch_open',70,30,{name:'Drain Gate'}); b.exit(70,30,1,1,{to:'drains',at:'from_row',label:'Back to the drains'});
  const shop=(x,y,W,H,dx,dy,name,o)=>b.building(x,y,W,H,Object.assign({door:[dx,dy],name},o));
  // the safe house
  shop(10,12,14,10,16,21,'The Dead Letter Office',{floor:'wood',roof:'tin'}); b.npc('kestrel',14,16,{}); put(b,'table',[[13,17]]); b.prop('holo',13,15,{name:'City Model',text:'A little blue city, turning. Forty districts are marked in red. Yours is the brightest.'}); b.prop('data_rack',11,13,{loot:'data'}); put(b,'bed',[[22,15],[20,15]]); b.prop('couch',20,20); b.prop('string_lights',17,13); b.prop('heater',12,20); b.prop('sign_amber',13,22,{name:'Sign',text:'DEAD LETTER OFFICE. Parcels for people who do not exist.'});
  // the Twelfth Bowl
  shop(40,10,18,12,47,21,'The Twelfth Bowl',{floor:'wood',roof:'neon'}); b.npc('bao',45,14,{}); put(b,'counter',[[43,15],[44,15],[45,15],[46,15],[47,15],[48,15]]); put(b,'stool',[[43,16],[45,16],[47,16]]); put(b,'table_round',[[51,18],[55,18],[43,19]]); put(b,'chair',[[50,18],[52,18],[54,18],[56,18],[42,19]]); put(b,'lantern_red',[[42,11],[46,11],[50,11],[54,11]]); put(b,'bed',[[54,13],[56,13]]); b.prop('noodle_stall',49,13,{name:'Kitchen'}); b.prop('sign_pink',44,22,{name:'Sign',text:'THE TWELFTH BOWL. The first eleven were practice.'}); b.npc('mateo',55,19,{}); b.prop('tap',57,20);
  // clinic
  shop(8,36,14,11,15,36,'Lantern Clinic',{floor:'tiles',roof:'tar',wall:'w_white'}); b.npc('osei',13,41,{}); put(b,'med_bed',[[10,40],[10,44],[20,40],[20,44]]); put(b,'strip_light',[[12,37],[18,37]]); b.prop('counter',14,42); b.prop('locker',17,45,{loot:'lab'}); b.prop('sign_green',12,35,{name:'Sign',text:'CLINIC. Pay what you can. Bleed on the mat.'});
  // Grist's
  shop(42,36,14,11,48,36,'Grist Iron & Ordnance',{floor:'plate',roof:'tin',wall:'w_metal'}); b.npc('grist',47,41,{}); put(b,'weapon_rack',[[44,38],[46,38]],{name:'Display Rack',text:'Chained to the wall, every one.'}); put(b,'counter',[[46,42],[47,42],[48,42],[49,42]]); b.prop('press',53,44); b.prop('anvil',51,44); b.prop('furnace',52,39,{name:'Forge'}); b.prop('sign_cyan',45,35,{name:'Sign',text:'GRIST. IT WORKS OR I DO.'});
  // Loop & Daughter
  shop(60,12,11,10,65,21,'Loop & Daughter',{floor:'tiles',roof:'neon'}); b.npc('loop',65,15,{}); put(b,'counter',[[63,16],[64,16],[65,16],[66,16]]); put(b,'server',[[61,13],[62,13],[69,13]]); b.prop('vendor',69,19); b.prop('holo',67,18); b.prop('sign_green',62,22,{name:'Sign',text:'LOOP & DAUGHTER. SOFTWARE, SIGNALS, SECOND OPINIONS.'});
  // rows of flats, for the look of the place
  shop(3,3,11,7,8,9,'Flat 4',{floor:'wood',roof:'tin'}); b.prop('bed',4,6); b.prop('table_round',9,6); b.prop('locker',12,5,{loot:'locker'}); b.npc('pell',7,7,{wander:2});
  shop(17,3,13,7,23,9,'Laundry',{floor:'tiles',roof:'tar'}); put(b,'tank',[[18,6],[20,6],[22,6]]); b.prop('bags',28,5,{loot:'bags'}); b.prop('bench',25,8);
  shop(24,40,7,9,27,40,'Shrine of the Last Bus',{floor:'carpet',roof:'tin'}); b.prop('charger',27,43,{name:'Public Charger',text:'An old roadside charger with candles round it. People leave bus tickets here for luck.'}); put(b,'candle',[[25,43],[29,43],[25,46],[29,46]]);
  shop(58,38,12,9,63,38,'Arcade',{floor:'neon',roof:'neon'}); put(b,'terminal',[[60,41],[62,41],[64,41],[66,41],[60,44],[64,44]]); b.prop('sign_pink',60,37,{name:'Sign',text:'PLAY MORNING SIMULATOR 4.'}); b.npc('dot',67,44,{wander:2});
  // the street itself
  put(b,'streetlight',[[6,25],[22,25],[30,33],[58,25],[66,33],[10,33]]); put(b,'lamp_warm',[[39,25],[39,34]]); put(b,'string_lights',[[27,25],[42,25],[52,33],[18,33]]); b.prop('noodle_stall',25,25,{name:'Noodle Stall',text:'Steam, ginger, a queue. Nobody jumps it.'}); b.npc('crow_kid',28,27,{wander:4}); put(b,'market_stall',[[52,25],[56,34],[4,35]]); b.prop('vendor',31,24,{name:'Vending Machine',text:'SUNLIGHT, 5 MIN. The slot is taped over. Under the tape: SOLD OUT SINCE BEFORE YOU WERE BORN.'}); b.prop('car',60,28); b.prop('car',12,31); b.prop('bike',49,24); put(b,'dumpster',[[25,34],[70,25]],{loot:'corpse'}); b.prop('billboard',34,6,{name:'Billboard',text:'It used to sell sunshine. Somebody has rewired it to say EVERYBODY LOOK UP.'}); b.prop('statue',35,40,{name:'Statue',text:'A tram driver, arms folded. The plaque says he finished his route on the day the sun went out.'}); b.prop('tap',36,43,{name:'Public Tap'}); put(b,'bench',[[33,43],[33,38]]); put(b,'planter',[[33,36],[37,36],[33,46],[37,46]]);
  b.prop('noticeboard',31,34,{name:'Community Board',text:'WANTED: anyone who can lift. FOR SALE: one coat, used, some holes. GRIST PAYS for what is left of the walker in Terminus Yards. MISSING: courier, purple hair, loud. Ask Bao.'});
  b.npc('old_tram',36,33,{sprite:'old_man',wander:2}); b.npc('walker_a',50,30,{wander:6,dialogue:'local',name:'Dockhand',sprite:'dockhand'}); b.npc('walker_b',20,28,{wander:6,dialogue:'local',name:'Seamstress',sprite:'seamstress'}); b.npc('walker_c',36,50,{wander:5,dialogue:'local',name:'Night Clerk',sprite:'clerk'});
  put(b,'crate',[[41,48],[42,48],[57,48]],{loot:'crate'}); put(b,'bollard',[[31,25],[31,26],[38,25]]); b.scatter(['puddle','trash','vent','manhole','puddle'],3,24,68,11,26,5); b.scatter(['puddle','trash','vent'],32,3,6,50,10,8); b.scatter(['crate','barrel','trash','puddle','bike'],3,48,28,7,9,2); b.scatter(['trash','puddle','barrel'],40,49,30,6,9,6);
  b.trigger(60,26,12,7,{id:'home',text:'Light. After the tunnels it is almost too much of it: pink, blue, gold, paper lanterns on a wire all the way down the street. Somebody is frying onions. Nobody looks twice at you.\n\nThe Dead Letter Office is across the road to the west. Wick said to ask for Kestrel.'});
 }};
})();
