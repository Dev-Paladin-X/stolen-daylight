/* The Glasshouse and Helion Spire. */
(function(){ 'use strict'; const SS=window.SS, M=SS.DATA.maps=SS.DATA.maps||{}, {say,cut,put,turn,send}=SS.mapkit;

// ==========================================================================
//  THE GLASSHOUSE: a garden, and what grows in it
// ==========================================================================
M.glasshouse={name:'The Glasshouse',w:70,h:64,ambient:'garden',dark:.1,level:7,base:'w_glass',
 build(b){
  // platform
  cut(b,24,55,22,7,'tiles'); b.spawn('start',35,59); b.exit(24,61,22,1,{to:'world',label:'Back down the line'}); put(b,'bench',[[27,57],[42,57]]); b.prop('sign_green',34,55,{name:'Platform Sign',text:'GLASSHOUSE. PLEASE WIPE YOUR FEET. PLEASE DO NOT TOUCH THE STAFF.'}); b.prop('train_car',26,61,{name:'The Night Train'}); b.prop('charger',45,57,{name:'Platform Charger',text:'Solar. The first you have ever seen.'});
  b.trigger(24,55,22,7,{id:'arrive',text:'The doors open and the light comes in.\n\nIt is not a lamp. It is on everything at once. There are trees, and a bird, and grass moving under a roof of glass with blue, actual blue, behind it. Nobody says anything for quite a long time.'});
  // the garden
  cut(b,6,30,58,24,'grass'); b.fill(33,53,4,2,'paving'); b.path([[35,54],[35,30]],'paving',3); b.path([[10,42],[60,42]],'paving',2); b.noise(6,30,58,24,'dirt',.24,5); b.fill(15,34,9,5,'water'); b.fill(46,46,10,5,'water'); b.path([[35,54],[35,30]],'paving',3); b.path([[10,42],[60,42]],'paving',2);
  for(const [x,y,s] of [[7,31,3],[7,44,5],[40,31,7],[40,44,9],[25,31,2],[22,46,4]]) b.scatter(['tree_oak','tree_birch','bush','flowers','grass_tall','bush','planter'],x,y,12,9,15,s); put(b,'bench',[[31,36],[39,36],[31,46],[39,46]]); put(b,'statue',[[31,41],[39,41]],{name:'Statue',text:'A smiling founder with a trowel. Something has been pruning him.'}); b.light(35,42,14,'#fff0c0'); b.light(14,42,10,'#fff0c0'); b.light(55,42,10,'#fff0c0');
  b.prop('case',8,52,{name:'Gardener\'s Case',loot:'chest_mid'}); b.prop('locker',62,31,{loot:'chest_mid'});
  // the laboratories, north
  b.fill(6,5,58,25,'w_white'); cut(b,33,20,5,10,'tiles'); b.door(35,29,{kind:'slide'}); b.fill(33,29,2,1,'w_white'); b.fill(36,29,2,1,'w_white');
  cut(b,8,20,24,8,'tiles'); b.door(32,24); cut(b,39,20,24,8,'tiles'); b.door(38,24);
  // west lab: the vats
  put(b,'vat',[[10,22],[13,22],[16,22],[19,22],[22,22],[25,22],[28,22]],{name:'Growth Vat',text:'Somebody is asleep in there, with your face, or nearly.'}); put(b,'console',[[11,27],[19,27]]); put(b,'strip_light',[[14,20],[26,20]]); b.prop('locker',8,27,{loot:'lab'}); b.prop('drawing',30,26,{name:'Label',text:'HALO 9, BATCH 41. Memory set: BEACH (Vale). Estimated service life: 14 months. Previous batches: 40.'});
  b.trigger(8,20,24,8,{id:'vats',text:'Seven tall tanks, green and quiet. There is a person in every one. You know the hands. You know the scar, because you remember getting it.\n\nThe label on the glass says BATCH 41. You are not the first Halo Nine. You are not the tenth.'});
  // east lab: spare parts
  put(b,'med_bed',[[42,23],[46,23],[50,23],[54,23]]); put(b,'robot_arm',[[44,23],[52,23]]); b.prop('console',57,27); put(b,'case',[[61,21]],{loot:'chest_high',locked:14}); put(b,'strip_light',[[46,20],[56,20]]); b.prop('locker',62,27,{loot:'lab'});
  // the memory room
  cut(b,22,7,28,11,'tiles'); b.fill(35,18,1,2,'tiles'); b.door(35,18,{kind:'iron'}); b.fill(30,9,11,7,'carpet'); b.prop('mirror',33,12,{name:'Memory Projector',text:'A beach, turning slowly in the air. The light on the water is perfect. In one corner, very small, is a signature: I. Vale.'}); put(b,'server',[[23,8],[25,8],[27,8],[43,8],[45,8],[47,8]]); put(b,'coffin_pod',[[24,14],[27,14],[44,14],[47,14]]);
  // Vale's rooms
  cut(b,53,7,10,11,'wood'); b.door(52,12); b.fill(50,12,2,1,'tiles'); b.door(50,12,{kind:'iron',locked:16,key:'vale_letter'}); b.fill(51,12,1,1,'tiles'); b.prop('bed',61,9); b.prop('lamp_warm',55,8,{name:'Lamp',text:'It has been left on.'}); b.prop('table',55,14); b.prop('shelf',60,7,{loot:'data',name:'Bookshelf'}); b.prop('planter',62,17); b.npc('vale',57,11,{});
  cut(b,9,7,10,11,'plate'); b.door(19,12,{kind:'iron',locked:15}); b.fill(20,12,2,1,'plate'); put(b,'weapon_rack',[[10,8],[12,8]],{loot:'chest_high'}); b.prop('safe',17,8,{name:'Director\'s Safe',locked:16,gold:180,loot:'chest_high'}); b.prop('generator',10,16);
  // residents
  b.mob('thornling',28,50,{}); b.mob('thornling',43,49,{}); b.mob('thornling',12,41,{}); b.mob('thornling',50,38,{}); b.mob('gardener',22,42,{group:'gw',patrol:[[12,42],[30,42]]}); b.mob('gardener',52,42,{group:'ge',patrol:[[42,42],[60,42]]}); b.mob('gardener',35,34,{group:'gn'}); b.mob('thornling',33,32,{group:'gn'}); b.mob('hunter_drone',58,34,{}); b.mob('hunter_drone',10,49,{});
  b.mob('blank',16,25,{group:'vat'}); b.mob('blank',24,25,{group:'vat'}); b.mob('trooper_elite',48,25,{group:'lab'}); b.mob('shield_trooper',44,26,{group:'lab'}); b.mob('blank',57,25,{group:'lab'}); b.mob('turret',36,22,{}); b.mob('blank',14,12,{group:'vault'}); b.mob('blank',12,14,{group:'vault'});
  b.mob('halo_zero',36,14,{tag:'halo_zero',group:'zero',items:['vale_letter']}); b.mob('blank',28,16,{group:'zero'}); b.mob('blank',43,16,{group:'zero'});
  b.trigger(30,14,12,4,{id:'zero',text:'Someone is standing in the projector\'s light, letting the beach fall across her face. Old armour, no number. She turns round. It is like looking at a photograph of your mother, if you had one.\n\n"There was a beach," she says.'});
  b.trap(35,48,{kind:'snare',dc:15,dmg:14}); b.trap(35,26,{kind:'poison',dc:15,dmg:14}); b.trap(18,42,{kind:'pit',dc:15,dmg:16});
  b.item('orange',11,32,3); b.item('orange',58,52,2); b.item('trauma_kit',62,53,1); b.item('charge_cell',34,56,1);
 }};

// ==========================================================================
//  HELION SPIRE: up
// ==========================================================================
/* the choice at the top, made from the mirror's own console */
SS.mirrorChoice=(G,key)=>{ if(G.flags.ending_shown) return; G.flags[key]=true; G.flags.ending_shown=true; SS.quest.complete('daybreak'); SS.emit('ending',{}); };
M.spire={name:'Helion Spire',w:58,h:92,ambient:'spire',dark:.2,level:8,base:'w_metal',
 build(b){
  // service level
  cut(b,20,80,18,10,'grate'); b.spawn('start',29,87); b.exit(26,89,6,1,{to:'world',label:'Back down the service shaft'}); put(b,'pipes',[[21,80],[24,80],[33,80]]); b.prop('charger',21,86,{name:'Crew Charger',text:'KEEP MOVING, says a sticker. THE LIGHT IS NOT FOR YOU.'}); put(b,'emergency_light',[[28,80],[36,80]]); b.prop('crate',36,87,{loot:'crate'}); b.prop('generator',21,83);
  b.trigger(20,80,18,10,{id:'enter',text:'The Spire hums. It goes up for two kilometres, through the Canopy and out of the other side. Somewhere above you a clock is counting down to dawn, and Lantern Row is on the list.'});
  // guard floor
  cut(b,8,62,42,16,'plate'); b.fill(28,78,2,2,'plate'); b.door(28,79,{kind:'iron',locked:14,key:'key_spire'}); b.fill(29,79,1,1,'w_metal'); put(b,'pillar',[[16,66],[16,73],[41,66],[41,73],[24,70],[33,70]]); put(b,'strip_light',[[14,62],[29,62],[44,62]]); put(b,'barricade',[[22,74],[34,74],[28,67]]); put(b,'terminal',[[9,63],[48,63]]); put(b,'locker',[[9,77],[10,77],[48,77]],{loot:'chest_mid'}); put(b,'case',[[49,70]],{loot:'chest_high',locked:15}); b.prop('weapon_rack',8,70,{loot:'chest_mid'});
  // the gallery, where the rich come to be warm
  cut(b,10,42,38,18,'carpet'); b.fill(28,60,2,2,'carpet'); b.door(28,61,{kind:'slide'}); b.fill(29,61,1,1,'w_metal'); b.fill(20,48,18,6,'tiles'); b.fill(24,50,10,2,'shallow'); put(b,'tree_birch',[[13,46],[44,46],[13,56],[44,56]]); put(b,'planter',[[18,44],[39,44],[18,58],[39,58]]); put(b,'couch',[[14,51],[42,51],[22,56],[34,56]]); put(b,'statue',[[20,48],[37,48]],{name:'Bust',text:'A Concord founder. Real marble, and a very real tan.'}); b.prop('billboard',22,43,{name:'Departures of the Sun',text:'TODAY: Upper Terraces 06:00 to 18:00. Harbour 40 min. Low districts: SEE SPECIAL SCHEDULE.'}); b.light(29,50,12,'#ffe9b0'); b.light(15,50,7,'#ffe9b0'); b.light(43,50,7,'#ffe9b0'); put(b,'safe',[[47,43]],{name:'Wall Safe',locked:16,gold:240,loot:'chest_high'}); b.prop('shelf',10,43,{loot:'food',name:'Drinks Cabinet'});
  // Rook's hall
  cut(b,16,26,26,14,'plate'); b.fill(28,40,2,2,'plate'); b.door(28,41,{kind:'iron'}); b.fill(29,41,1,1,'w_metal'); b.fill(26,27,6,12,'carpet'); b.prop('desk',28,29,{name:'Rook\'s Desk',text:'Forty red pins in a map of the Low. Beside it, forty small paper stars, folded, like the ones on the wall at Relay Nine.',items:[{id:'firing_schedule',qty:1}]}); b.prop('data_rack',17,27,{loot:'data'}); put(b,'pillar',[[21,30],[36,30],[21,36],[36,36]]); put(b,'lamp_warm',[[24,27],[33,27]]); b.prop('weapon_rack',41,28,{loot:'chest_high'}); b.prop('case',40,38,{loot:'chest_mid'});
  b.mob('rook',29,31,{faction:'neutral',dialogue:'rook',tag:'rook',group:'rook',items:['daybreaker','key_rook']}); b.mob('spire_guard',24,33,{faction:'neutral',dialogue:'aureate',group:'rook'}); b.mob('spire_lance',34,33,{faction:'neutral',dialogue:'aureate',group:'rook'});
  b.trigger(22,34,14,6,{id:'rook',fn:G=>{ const r=G.map.actors.find(a=>a.tag==='rook'&&a.faction==='neutral'); if(r) SS.talk.start(r); }});
  // the last stair
  b.path([[29,25],[29,21]],'grate',3); b.door(29,25,{kind:'iron',locked:60,key:'key_rook'}); b.fill(28,25,1,1,'w_metal'); b.fill(30,25,1,1,'w_metal');
  // the mirror room, above the weather
  cut(b,8,3,42,18,'plate'); b.fill(8,3,42,1,'w_glass'); b.fill(8,3,1,18,'w_glass'); b.fill(49,3,1,18,'w_glass'); b.fill(9,12,6,8,'void'); b.fill(43,12,6,8,'void'); b.fill(20,6,18,10,'neon'); b.prop('mirror',27,7,{name:'DAYBREAK',text:'You can see the whole city in it, very small, and the sun, very small, on the other side.'}); put(b,'server',[[12,5],[15,5],[18,5],[39,5],[42,5],[45,5]]); put(b,'pillar',[[18,12],[39,12]]);
  b.prop('console',28,12,{name:'Mirror Console',onUse:G=>{ if(!G.flags.meridian_dead){ SS.log('The console is locked. MERIDIAN is watching you touch it.'); return; } const n=G.map.actors.find(a=>a.id==='mirror_voice'); if(n) SS.talk.start(n); }}); b.npc('mirror_voice',30,12,{name:'Mirror Console',dialogue:'mirror_voice'});
  b.mob('meridian',29,10,{tag:'meridian',group:'top'}); b.mob('mirror_eye',22,9,{group:'top'}); b.mob('mirror_eye',36,9,{group:'top'});
  b.trigger(24,16,10,5,{id:'top',text:'You step out above the clouds.\n\nThere are stars. Nobody ever said how many. In the middle of the floor a mirror is turning, and a voice that comes from everywhere says, quite gently: "GOOD MORNING, NINE. I HAVE BEEN LOOKING FORWARD TO THIS. IT IS THE ONLY DIRECTION I AM ALLOWED."'});
  // those who guard the light
  b.mob('spire_guard',24,83,{group:'svc'}); b.mob('spire_lance',34,82,{group:'svc'}); b.mob('spire_guard',14,70,{group:'g1'}); b.mob('spire_lance',12,65,{group:'g1'}); b.mob('spire_guard',44,70,{group:'g2'}); b.mob('spire_lance',46,65,{group:'g2'}); b.mob('turret',28,64,{group:'g2'}); b.mob('strider_hound',30,72,{patrol:[[12,75],[46,75]]}); b.mob('trooper_elite',20,68,{group:'g1'}); b.mob('hunter_drone',38,68,{group:'g2'});
  b.mob('blank',17,53,{group:'gal'}); b.mob('blank',41,53,{group:'gal'}); b.mob('spire_guard',25,46,{group:'gal2'}); b.mob('spire_lance',33,45,{group:'gal2'}); b.mob('mirror_eye',29,55,{group:'gal'});
  b.trap(28,76,{kind:'snare',dc:16,dmg:16}); b.trap(29,58,{kind:'poison',dc:16,dmg:16}); b.trap(29,23,{kind:'pit',dc:16,dmg:18});
  b.item('trauma_kit',49,75,1); b.item('second_heart',11,59,1); b.item('charge_cell',37,83,2); b.item('rounds',46,59,18); b.item('trauma_kit',18,38,1); b.item('stim',31,23,2);
 }};
})();
