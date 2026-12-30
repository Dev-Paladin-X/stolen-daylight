(function(){ 'use strict'; const SS=window.SS;
const s=(...a)=>a.map(text=>({text}));
SS.DATA.quests={
relay9:{name:'Incursion Forty-Two',giver:'rook',main:true,stages:s(
 'Relay Nine is held by synth insurgents. Go in by the door on the right side of the deck, clear the building and recover the core. Leave nobody.',
 'There are no insurgents. Relay Nine is a school, and Rook wants it burned. Get out by the drain hatch in the plant room.',
 'Halo Nine is officially dead. Cross the drains and reach Lantern Row, where Wick said to meet.'),xp:170,gold:40,items:[{id:'stim',qty:1}]},
saints:{name:'The Price of Heat',giver:'kestrel',main:true,stages:s(
 'The only lift to the Drowned Archive is in the Foundry, and the Furnace Saints hold it. They also charge the Row for its heat. Go and see Saint Josephine.',
 'Saint Josephine sits at the great furnace. End her rule, or make her share the fire.',
 'The Foundry is open. Tell Kestrel on Lantern Row.'),xp:270,gold:100,items:[{id:'stim',qty:2}]},
orison:{name:'The Mind in the Water',giver:'kestrel',main:true,stages:s(
 'Relay Nine\'s core is locked with an old key. Orison, the mind of the Drowned Archive, can read it. Find Orison. Be polite, or be ready.',
 'Orison has read the core. Bring its answer to Kestrel.'),xp:360,gold:80,items:[{id:'trauma_kit',qty:1}]},
nighttrain:{name:'The Night Train',giver:'kestrel',main:true,stages:s(
 'Wick\'s maker is at the Glasshouse, and only the night train goes there. Get into Terminus Yards and take it from Yardmaster Ives.',
 'Ives is beaten and the line is yours. There are children locked in the freight cars. Open them, then tell Kestrel.',
 'The children are out. Tell Kestrel the line is open.'),xp:520,gold:150,items:[{id:'trauma_kit',qty:1}]},
maker:{name:'The Light She Left On',giver:'wick',main:true,stages:s(
 'Ride the night train to the Glasshouse and find Dr. Imre Vale, who made Wick.',
 'Dr. Vale has told you what you are, and given you the second half of the key. Go back to Wick.'),xp:700,gold:0,items:[{id:'second_heart',qty:1}]},
daybreak:{name:'Stolen Daylight',giver:'kestrel',main:true,stages:s(
 'DAYBREAK fires on Lantern Row at dawn. Get into the Helion Spire from below and climb.',
 'Commander Rook is out of the way. Reach the mirror room at the top of the Spire.',
 'MERIDIAN is silent. The mirror is yours. Decide what it looks at.'),xp:1300,gold:500,items:[]},
clinic:{name:'Eleven Boxes',giver:'osei',stages:s(
 'The Magpies took a crate of medicine meant for the Lantern Clinic. It is somewhere in their nest in the drains.',
 'You have the clinic crate. Bring it to Dr. Osei on Lantern Row.'),xp:120,gold:40,items:[{id:'trauma_kit',qty:1}]},
sable:{name:'Late Delivery',giver:'bao',stages:s(
 'Auntie Bao\'s courier, Sable, went up to the Foundry three nights ago and has not come back. Find her.',
 'Sable is free. Tell Auntie Bao.'),xp:190,gold:60,items:[{id:'dumplings',qty:3}]},
music:{name:'The Twelfth Note',giver:'mateo',stages:s(
 'Old Mateo\'s music box plays eleven notes. The twelfth was filed in the Drowned Archive before the flood. Look among the sound shelves.',
 'You have the twelfth note. Bring it to Mateo, or to someone who has waited longer.'),xp:200,gold:0,items:[{id:'sun_glass',qty:1}]},
colossus:{name:'The Colossus',giver:'grist',stages:s(
 'A siege walker guards Terminus Yards. It flattened two streets last winter. Grist will pay well for its plates, or for its absence.',
 'The Colossus is broken. Tell Grist on Lantern Row.'),xp:560,gold:200,items:[{id:'hand_cannon',qty:1}]},
beach:{name:'The Beach',giver:'self',stages:s(
 'You found a photograph of Halo Nine laughing on a beach. You remember the day. The sea dried up a hundred years ago. Someone must know who took it.',
 'The beach was written by Dr. Vale, and so was the rest of you. There is nothing to do about it except decide.'),xp:260,gold:0,items:[{id:'halo_suit',qty:1}]}
};
})();
