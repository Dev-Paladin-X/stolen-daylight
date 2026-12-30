(function(){ 'use strict'; const SS=window.SS;
SS.DATA.world={nodes:[
{id:'relay',name:'Relay Nine',x:150,y:150,map:'relay',flag:null,hours:3,icon:'relay',desc:'A dead broadcast station on the high decks. The Concord says insurgents held it. You know who really did.'},
{id:'drains',name:'The Drains',x:290,y:330,map:'drains',flag:'drains_known',hours:1,icon:'drain',desc:'Storm tunnels under the old city. The Magpies live here, and so does whatever the Magpies are afraid of.'},
{id:'lowmarket',name:'Lantern Row',x:470,y:430,map:'lowmarket',flag:'lowmarket_known',hours:0,icon:'town',desc:'Six streets of noodle steam and neon at the bottom of the Low. Nobody asks for your number here.'},
{id:'foundry',name:'The Foundry',x:240,y:540,map:'foundry',flag:'foundry_known',hours:2,icon:'foundry',desc:'The last hot building in the district. The Furnace Saints sell its warmth by the hour.'},
{id:'archive',name:'The Drowned Archive',x:640,y:590,map:'archive',flag:'archive_known',hours:3,icon:'archive',desc:'The city\'s memory, forty floors of it, and the lowest ten are under water. Its mind never logged off.'},
{id:'yards',name:'Terminus Yards',x:790,y:440,map:'yards',flag:'yards_known',hours:3,icon:'yards',desc:'Every night train leaves from here. None of the timetables say where they go.'},
{id:'glasshouse',name:'The Glasshouse',x:850,y:240,map:'glasshouse',flag:'glasshouse_known',hours:4,icon:'garden',desc:'A garden under glass at the end of the line, with real trees. The Concord grows other things there too.'},
{id:'spire',name:'Helion Spire',x:560,y:130,map:'spire',flag:'spire_known',hours:4,icon:'spire',desc:'The only building that goes through the Canopy. At the top there is weather, and a mirror.'}
],roads:[['relay','drains'],['drains','lowmarket'],['lowmarket','foundry'],['foundry','archive'],['lowmarket','archive'],['lowmarket','yards'],['archive','yards'],['yards','glasshouse'],['glasshouse','spire'],['lowmarket','spire']]};

SS.DATA.intro=[
'It has been night in Veyra Low for sixty-one years. The smoke rose, joined hands and never came down, and people call it the Canopy. Above it the Helion Concord has a mirror as wide as a town. They sell the sun by the hour. Most streets have never bought one.',
'You are Halo Nine, the Concord\'s best. Doors open for you, or they come off. You have done forty-one incursions together and you remember every one of them, and a beach before that, all of you laughing. It is the best thing you own.',
'Tonight is forty-two. Synth insurgents have taken Relay Nine, says Commander Rook, and with it something that belongs to DAYBREAK. Go in. Recover the core. Leave nobody. She has never said that last part before.',
'The shuttle door drops. Rain comes in sideways, and somewhere in the dark building a music box is playing.'];
// told by the choice made at the top of the Spire
SS.DATA.epilogue=G=>{ const f=(G&&G.flags)||{}, e=f.end_dawn?'dawn':f.end_dark?'dark':'noon', out=[
 {dawn:'The mirror turns, slowly, like something waking. It does not narrow to a point. It opens. At 04:12 a pale line finds the edge of the Canopy, then a crack in it, and then the whole of Lantern Row is standing in the street with its hands over its eyes.',
  dark:'The mirror folds. It takes an hour, and the city watches it go: forty kilometres of silver closing like a hand. There will be no more sunshine by the hour. There will be no more noon at midnight either. In the dark, one by one, the paper lanterns come on.',
  noon:'The mirror turns, and for the first time it looks at its own house. The top of the Helion Spire goes white, then red, then is not there. On the Row they say it was the warmest night anyone could remember. They do not say it loudly.'}[e],
 'Forty districts read their own names on every screen in the city, with dates. Nobody at the Concord could say it was a forgery. It had Thessaly Rook\'s signature on it'+(f.rook_spared?', and her voice, reading it aloud.':'.'),
 f.kids_freed?'The children from the night train sleep nine to a room above the Twelfth Bowl. Auntie Bao says it is temporary. She has painted their names on the bowls.':'The night train was never found. Wick keeps the manifest and reads the numbers out some evenings, so that somebody has.',
 'Wick asks what you will do now that nobody is writing you. You say you do not know. It turns out to be a wonderful thing to be able to say.',
 f.beach_done?'In the spring, such as it is, somebody finds an old map with a coastline on it. It is a long way. You all remember it perfectly, and none of you has ever been.':'You still dream about the beach. You have decided to keep it.'];
 return out; };

const P=G=>G.player;
const gold=(G,n)=>{P(G).gold=Math.max(0,(P(G).gold||0)+n);SS.emit('gold',{n});};
const give=(G,id,n)=>{SS.inv.addId(P(G),id,n||1);};
const hurt=(G,n)=>{const p=P(G);p.hp=Math.max(1,p.hp-n);};
const vital=(G,k,n)=>{const p=P(G);p[k]=SS.clamp((p[k]||0)+n,0,100);};
const roll=(G,a,dc)=>SS.ri(1,20)+Math.floor(((P(G).attrs[a]||10)-10)/2)>=dc;
/* choice.do(G) returns the result text to show. choice.if(G) optional. */
SS.DATA.travelEvents=[
{id:'toll',title:'Private Pavement',text:'Three men have painted a line across the walkway and put a chair behind it. One has a gun. "This bit is a subscription," he says.',choices:[
 {t:'Pay them 15 creds.',if:G=>(P(G).gold||0)>=15,do(G){gold(G,-15);return 'He gives you a receipt. It is handwritten and says "thank you for walking".';}},
 {t:'Stare them down.',do(G){if(roll(G,'cha',11)){vital(G,'morale',6);return 'He looks at your shoulder, where the number used to be, and moves the chair.';}hurt(G,14);return 'The gun turns out to work. You leave them the chair, in pieces.';}},
 {t:'Go round by the pipes.',do(G){vital(G,'fatigue',12);return 'An hour of ladders and steam. Your purse is heavier than your legs are.';}}]},
{id:'dogs',title:'Red Eyes',text:'Junk hounds have been pacing you along the gantry since the last lamp. Now they have stopped hiding it.',choices:[
 {t:'Throw them a charge cell.',if:G=>SS.inv.count(P(G),'charge_cell')>0,do(G){SS.inv.takeId(P(G),'charge_cell',1);return 'They fight over it in a shower of sparks. You are gone before it is settled.';}},
 {t:'Stand and fight.',do(G){give(G,'drone_parts',1);if(roll(G,'str',12))return 'The leader comes apart on your first blow and the rest lose their nerve. You keep the good bits.';hurt(G,18);vital(G,'pain',12);return 'You break one. Another opens your leg before they scatter.';}},
 {t:'Climb a signal mast and wait.',do(G){vital(G,'fatigue',18);return 'Four cold hours, forty metres up. The view is all lights. By then they have lost interest.';}}]},
{id:'cart',title:'The Stalled Cart',text:'A noodle cart has died on the ramp. Its owner has run out of curses and is starting again from the first.',choices:[
 {t:'Put your shoulder to it.',do(G){vital(G,'fatigue',10);give(G,'stim',1);return 'The motor coughs and catches. The owner presses a red ampoule on you. "For the road. Not for the soup."';}},
 {t:'Buy a hot bowl. (5 creds)',if:G=>(P(G).gold||0)>=5,do(G){gold(G,-5);vital(G,'hunger',-30);vital(G,'thirst',-20);return 'Onion, ginger, something that swam. It is the best thing you have eaten in days.';}},
 {t:'Walk on.',do(){return 'The curses follow you round the bend.';}}]},
{id:'locker',title:'Locker 118',text:'A public locker hangs open in an empty station. Inside there is a coat, folded, and a phone that is ringing.',choices:[
 {t:'Answer it.',do(G){vital(G,'sanity',-10);const n=SS.ri(12,30);gold(G,n);return 'A voice reads you a list of numbers. The last one is yours. In the coat there are '+n+' creds, and a train ticket for a line that closed before you were born.';}},
 {t:'Close the door gently.',do(G){vital(G,'morale',8);vital(G,'sanity',5);return 'It rings twice more and then stops, as if somebody were satisfied.';}},
 {t:'Leave it.',do(){return 'Not your call.';}}]},
{id:'rain',title:'Black Rain',text:'The Canopy opens a little and lets go of everything it has been holding. The gutters turn to rivers of oil and light.',choices:[
 {t:'Push through.',do(G){vital(G,'fatigue',15);vital(G,'morale',-6);return 'You arrive soaked to the bone and hating everything.';}},
 {t:'Shelter under the tram bridge.',do(G){if(SS.chance(35)){hurt(G,10);return 'A scuttler had the bridge first. You settle the matter, scratched.';}vital(G,'thirst',-25);vital(G,'fatigue',-8);return 'Somebody has left a kettle, clean water and an hour of quiet. Luck, for once.';}}]},
{id:'busker',title:'The Man Who Sold Mornings',text:'An old man under a lamp has a tray of glass marbles. "Every one has a sunrise in it," he says. "Heads or tails, friend?"',choices:[
 {t:'Dress the cut on his hand.',if:G=>SS.inv.count(P(G),'bandage')>0,do(G){SS.inv.takeId(P(G),'bandage',1);vital(G,'morale',14);vital(G,'sanity',8);return 'He thanks you by name. You never gave it. The marble he hands you is warm for an hour, and then it is only glass.';}},
 {t:'Toss a coin. (10 creds)',if:G=>(P(G).gold||0)>=10,do(G){if(SS.chance(50)){gold(G,15);return 'Heads. He pays up, delighted to lose.';}gold(G,-10);return 'Tails. "Somebody else\'s morning, then," he says.';}},
 {t:'Keep walking.',do(){return 'Behind you a coin rings, and an old voice laughs.';}}]},
{id:'patrol',title:'Searchlight',text:'A Concord gunship slides along the canal with its light down. It is reading faces.',choices:[
 {t:'Walk like you belong here.',do(G){if(roll(G,'cha',12)){vital(G,'morale',5);return 'The light rests on you, thinks about it, and moves on.';}hurt(G,12);return 'It does not like your walk. You spend the next ten minutes being shot at in a fish market.';}},
 {t:'Get into the water.',do(G){vital(G,'fatigue',10);vital(G,'morale',-3);return 'It is cold, and it is not entirely water. The light passes over the place where you were.';}}]}
];
})();
