(function(){ 'use strict'; const SS=window.SS;
/* ---- helpers (runtime only) ---- */
const P=G=>G.player, F=(G,k)=>!!G.flags[k], set=(G,k)=>{G.flags[k]=true;};
const st=id=>SS.quest.stage(id), done=id=>st(id)===99;
const start=id=>{if(st(id)===-1)SS.quest.start(id);};
const adv=(id,n)=>{start(id);if(st(id)<n)SS.quest.advance(id,n);};
const fin=id=>{start(id);if(!done(id))SS.quest.complete(id);};   // quests.js pays the reward
// a companion may be carrying the thing that was asked for
const holder=(G,id,n)=>[P(G)].concat(G.party||[]).find(p=>SS.inv.count(p,id)>=(n||1));
const has=(G,id,n)=>!!holder(G,id,n);
const take=(G,id,n)=>{const p=holder(G,id,n);return !!p&&SS.inv.takeId(p,id,n||1);};
const give=(G,id,n)=>{if(!SS.inv.addId(P(G),id,n||1))G.map.items.push({x:P(G).x,y:P(G).y,it:SS.inv.make(id,n||1)});SS.log('You receive <b>'+SS.DATA.items[id].name+'</b>.');};
const rich=(G,n)=>(P(G).gold||0)>=n;
const gold=(G,n)=>{if(n>0&&G.online&&G.party.length>1){SS.party.all(()=>pay(G,SS.party.share(n)));return;}pay(G,n);};
const pay=(G,n)=>{P(G).gold=Math.max(0,(P(G).gold||0)+n);SS.emit('gold',{n});
  SS.log(n>0?'You receive <span class=gold>'+n+' creds</span>.':'You pay <span class=gold>'+(-n)+' creds</span>.');};
const know=(G,k,name)=>{if(!G.flags[k]){set(G,k);SS.log('Marked on your map: <b>'+name+'</b>.');}};
const roll=(G,a,dc)=>SS.ri(1,20)+Math.floor(((P(G).attrs[a]||10)-10)/2)>=dc;
const match=(a,k)=>a.tag===k||a.id===k||a.dialogue===k;
const find=(G,k)=>G.map.actors.filter(a=>!a.dead&&match(a,k));
/* npcs that have a fighting form are swapped for the real thing when it comes to blows */
const FORM={orison_npc:{id:'orison',tag:'orison',items:['oracle_drive']}};
const arm=(G,k)=>{G.map.actors=G.map.actors.map(a=>{const f=FORM[a.id];if(a.dead||a.kind!=='npc'||!f||!match(a,k))return a;
  return SS.makeMob(f.id,a.x,a.y,{tag:f.tag,name:a.name,faction:'hostile',group:a.group,items:f.items});});};
const hostile=k=>G=>{arm(G,k);const t=find(G,k).concat(FORM[k]?find(G,FORM[k].tag):[]),gr=t.map(a=>a.group).filter(Boolean);
  G.map.actors.forEach(a=>{if(!a.dead&&(t.includes(a)||(a.group&&gr.includes(a.group)&&a.faction==='neutral'))){a.faction='hostile';a.ai=a.ai||{};a.ai.state='alert';a.ai.last=[P(G).x,P(G).y];}});
  if(SS.party&&SS.party.refresh)SS.party.refresh();};
const leave=(G,k)=>{G.map.actors=G.map.actors.filter(a=>a.dead||!match(a,k));};
const calm=(G,re)=>G.map.actors.forEach(a=>{if(!a.dead&&re.test(a.id)&&a.faction==='hostile'){a.faction='neutral';a.dialogue='saint_gate';a.ai.state='idle';a.ai.target=null;}});
// a friend in need gets up and follows whoever helped
const join=(G,npc,id)=>{const a=find(G,npc)[0];const at=a?[a.x,a.y]:[P(G).x,P(G).y];if(a)leave(G,npc);const p=SS.engine.freeNear(at[0],at[1]),m=SS.makeMob(id,p[0],p[1],{faction:'ally',dialogue:id});m.lead=P(G).uid;m.ai.state='idle';G.map.actors.push(m);};
const follow=k=>G=>find(G,k).forEach(a=>{a.faction='ally';a.lead=P(G).uid;a.ai=a.ai||{};a.ai.state='idle';a.ai.stay=false;});
const heal=G=>{const p=P(G);SS.combat.heal(p,p.maxHp);['bleed','poison','burn'].forEach(s=>SS.combat.removeStatus(p,s));
  Object.values(p.parts||{}).forEach(b=>{b.hp=b.max;});p.pain=0;};
const bye=t=>({t:t||'[Leave]',to:null});
const back=t=>({t:t||'Something else.',to:'hub'});
const N=(text,...opts)=>({text,opts:opts.length?opts:[bye()]});
const D=SS.DATA.dialogues={};
const talk=(id,name,startAt,nodes,shop)=>{D[id]={name,portrait:id,start:startAt,nodes};if(shop)D[id].shop=shop;};
const one=(id,name,text)=>talk(id,name,'hub',{hub:N(text,bye())});

/* ==================== RELAY NINE ==================== */
talk('dace','Sergeant Dace','hub',{
hub:N('Rain runs off the brim of his helmet. "Forty-two, Nine. Machines on the door, machines inside, and a core that belongs to the Concord. You go in, you bring it out."',
 {t:'Any hostages?',to:'host'},{t:'What about the insurgents?',to:'ins'},bye('We\'re on it.')),
host:N('He takes slightly too long. "Nobody in there the Concord would call a person."',{t:'What does that mean?',to:'mean'},bye('Moving in.')),
mean:N('"It means get your number on straight and go through the door. Please."',bye('Moving in.')),
ins:N('"Synths. Armed, says the brief. I only read what they send me." He checks his rifle for the third time.',{t:'Any hostages?',to:'host'},bye('We\'re on it.'))});
one('trooper','Concord Trooper',()=>SS.pick(['"We hold the pad. You do the clever part."','"Halo Nine. My sister has your poster."','"They say it\'s haunted. They say you can hear music."']));
talk('miss_amber','Miss Amber',G=>G.mapId==='relay'?(F(G,'truth')?'go':'first'):'row',{
first:N('A tall synth in a cardigan stands between you and a small boy. Her hands are open, and shaking. "Please keep your voices down. Eight of them are under the floor, and they are very frightened of you."',
 {t:'We were told there were insurgents here.',to:'ins'},{t:'[Lower your weapon]',to:'low'}),
ins:N('"There are nine children, a cook who is a kettle, and me. We teach fractions." She looks at your shoulder. "You are Halo Nine. They have a game about you. In it, you are the good ones."',{t:'[Lower your weapon]',to:'low'}),
low:N('Something goes out of her shoulders. "The core is a radio memory, that is all. But Wick is half of a key, and your Commander knows it. She has been listening the whole time. Is she listening now?"',
 {t:'Where can you go?',to:'where'}),
where:N('"There is a hatch in the plant room, down to the drains. The little ones went first." She presses something warm into your hand. "Take the core. If anyone asks what was in this building, make them look at it."',
 {t:'Take him and run. We\'ll hold the door.',to:null,do(G){give(G,'relay_core');give(G,'halo_tag');SS.relayTruth(G);}}),
go:N('"Go!"',bye()),
row:N(G=>F(G,'kids_freed')?'"Thirty-six in one room. We are doing long division. It is bliss."':'"Eight of nine asleep. That is a very good evening."',
 {t:'How are they?',to:'how'},{t:'Were you always a teacher?',to:'teach'},bye()),
how:N('"They ask if you are coming to the school play. You are in it. Somebody has made you a hat."',bye('I\'ll be there.')),
teach:N('"I was built to answer telephones. Then somebody left a child at the station, and the telephone stopped ringing." She smiles. "One is what one does, I find. You might write that down."',bye())});
talk('wick','Wick',G=>G.mapId==='relay'?'relay':done('maker')?'after':F(G,'vale_told')?'news':'hub',{
relay:N('A small synth boy, nine or so if boys like him have ages, looks out from behind the cardigan. He is holding a brass music box shut with both hands. "You\'re taller in the game," he says.',bye('Stay behind her.')),
hub:N(G=>done('nighttrain')?'"You\'re going to see her. Tell her I kept the blanket."':'Wick has built a small tower of noodle cups. "Kestrel says I mustn\'t go out. I\'m half a key. I didn\'t know I was half of anything."',
 {t:'What is the key for?',to:'key'},{t:'Tell me about the person who made you.',to:'maker'},{t:'Do you ever dream?',to:'dream'},bye()),
key:N('"DAYBREAK. The big mirror. She put the start of the password in me and kept the end. She said nobody would ever look for it in somebody\'s laugh." He thinks. "I haven\'t got a very good laugh."',back()),
maker:N('"Dr. Imre Vale. She had cold hands and she hummed. One day she put me on a train and said she would leave the light on." He looks at the lamp. "I think about whether it\'s still on. It must cost a lot."',back()),
dream:N('"I dream I\'m a real boy and nobody\'s cross about it." He looks up at you with interest. "What do you dream?"',{t:'A beach.',to:'beach'},{t:'I don\'t.',to:'no'}),
beach:N('"What\'s a beach?" You start to tell him. The odd thing is that you can only tell it one way, in the same words, every time.',back()),
no:N('"You can borrow one of mine," says Wick, quite seriously.',back()),
news:N('He knows from your face. "You found her." He puts the noodle cup down very carefully. "Was the light on?"',
 {t:'It was on.',to:'on'}),
on:N(G=>F(G,'vale_freed')?'He nods for a long time. Then he hears somebody humming in the doorway, off key, and the tower of cups goes everywhere.':'He nods for a long time. "Good," he says. "Then she wasn\'t lying about that part."',
 {t:'She gave us the rest of the key.',to:'half',do(G){fin('maker');start('daybreak');know(G,'spire_known','Helion Spire');}}),
half:N('Wick says the end of the password under his breath, and laughs, and every screen on Lantern Row flickers once. "Oh," he says. "It IS a good laugh." Then, quietly: "Kestrel says they\'re going to use the mirror on us. In the morning. Can you stop it?"',bye('Yes.')),
after:N('"I\'m going to stay up to see it," says Wick. "The morning. Whatever kind you bring."',bye('Keep the kettle on.'))});

/* ==================== THE DRAINS ==================== */
talk('tally_npc','Caged Warden','hub',{
hub:N('The warden\'s one good eye clicks through several colours and settles on tired blue. "Unit T-4117. I was sent to arrest the Magpies. As you see, it is going well. You are fugitives. I have your faces. Do you want to be arrested now, or shall we discuss the cage?"',
 {t:'[Bend the bars] (Strength)',to:G=>roll(G,'str',12)?'free':'stuck'},{t:'[Use a bypass chip]',to:'free',if:G=>has(G,'bypass_chip'),do:G=>take(G,'bypass_chip')},{t:'Why should we help a warden?',to:'why'},bye('Not now.')),
stuck:N('The bars groan. So do you. "Encouraging," says the warden. "Again, but with results."',{t:'[Try again]',to:G=>roll(G,'str',9)?'free':'stuck'},{t:'[Use a bypass chip]',to:'free',if:G=>has(G,'bypass_chip'),do:G=>take(G,'bypass_chip')},bye('Later.')),
why:N('"You should not. The probability that I am useful is seventy-one per cent. The probability that I am grateful is under review."',back('Fine. Hold still.')),
free:N('It unfolds, and unfolds, and keeps unfolding. "Thank you. I have deleted your faces. I have also begun a list of what you owe me, for company. My friends call me Tally." It considers. "That was an estimate. I have no friends."',
 {t:'Come with us, Tally.',to:null,do(G){set(G,'tally_freed');join(G,'tally_npc','tally');}},{t:'You\'re free to go.',to:null,do(G){set(G,'tally_freed');join(G,'tally_npc','tally');SS.log('<b>Tally</b> comes with you anyway.');}})});
talk('tally','Tally',G=>{const a=find(G,'tally')[0];return a&&a.faction==='ally'?'with':'home';},{
with:N(()=>SS.pick(['"Our odds are fourteen per cent. That is up from nine. I put it down to me."','"I have counted the exits. There is one, and it is behind them."','"If I fall, do not be sentimental. Do be prompt."']),
 {t:'What do you think of all this?',to:'think'},{t:'Tell me about the list.',to:'list'},{t:'Wait here.',to:null,do(G){find(G,'tally').forEach(a=>{a.ai.stay=true;});}},{t:'Come along, then.',to:null,if:G=>find(G,'tally').some(a=>a.ai.stay),do(G){find(G,'tally').forEach(a=>{a.ai.stay=false;});}},bye()),
think:N('"I enforced the law for eleven years. Then I read it." The eye dims slightly. "I would like some of those years back. They are on the list."',bye()),
list:N(()=>'"You owe me one cage, two doors, a new left eye and '+SS.ri(300,900)+' creds. You are also owed: one cage. I am still working out the exchange rate."',bye('Put it on the tab.')),
home:N('Tally is sitting outside the Dead Letter Office on a chair built for a much smaller object. "I have been repaired. The bill is on the list. Are we going somewhere unwise?"',
 {t:'Come with us.',to:null,do:follow('tally')},{t:'Tell me about the list.',to:'list'},bye('Not yet.'))});
talk('jackdaw','Tin Jackdaw',G=>F(G,'jackdaw_paid')?'paid':F(G,'corvid_dead')?'heir':'hub',{
hub:N('A thin man in a coat of bottle caps holds up one finger. "Gate\'s got a toll. One thing each, and we pick the thing. Or forty creds, if you\'re the sort that\'s attached to its things."',
 {t:'Forty creds. (Pay)',to:'paid',if:G=>rich(G,40),do(G){gold(G,-40);set(G,'jackdaw_paid');give(G,'magpie_token');}},
 {t:'Do you know who we are? (Persuade)',to:G=>{if(roll(G,'cha',13)){set(G,'jackdaw_paid');give(G,'magpie_token');return 'know';}return 'no';}},
 {t:'Here is our thing. [Attack]',to:null,do:hostile('jackdaw')},bye('We\'ll think about it.')),
know:N('He squints at your shoulder. His finger goes down. "Halo Nine is dead. It was on the screens. I don\'t take tolls off the dead, it\'s bad luck." He flips you a bottle cap.',bye()),
no:N('"Course I do. You\'re the ones about to pay forty creds."',{t:'Forty creds. (Pay)',to:'paid',if:G=>rich(G,40),do(G){gold(G,-40);set(G,'jackdaw_paid');give(G,'magpie_token');}},{t:'[Attack]',to:null,do:hostile('jackdaw')},bye()),
paid:N('"Pleasure. Mind the step."',bye()),
heir:N('He is holding his hat. "Word is Mother\'s gone. Then I suppose I\'m Mother." He looks ill. "Take the token. Take the gate. Tell the Row we\'re open to talks."',{t:'[Take the token]',to:null,do(G){if(!F(G,'jackdaw_paid')){set(G,'jackdaw_paid');give(G,'magpie_token');}}})});
one('jackdaw_mate','Magpie',()=>SS.pick(['"Talk to Jackdaw. He does the talking. I do the other part."','"Nice boots."','"Mother likes shiny things. You\'re a bit shiny."']));

/* ==================== LANTERN ROW: THE CREW ==================== */
talk('kestrel','Kestrel',G=>!done('relay9')?'arrive':done('daybreak')?'end':'hub',{
arrive:N('A broad woman with a courier\'s knees and a soldier\'s eyes looks up from a stack of undeliverable mail. "Halo Nine. You are taller than your wanted posters, and deader. Wick said you would come. I said people like you don\'t."',
 {t:'We didn\'t know what was in there.',to:'arr2'},{t:'Rook ordered it burned.',to:'arr2'}),
arr2:N('"No. They never do tell you, do they?" She pushes a chair out with her foot. "I\'m Kestrel. I used to fly gunships for them. Now I deliver letters to people who don\'t exist. There are forty districts down here like this one, and I think that core of yours says what is going to happen to them."',
 {t:'Then let\'s read it.',to:'arr3',do(G){set(G,'truth');fin('relay9');}}),
arr3:N('"Can\'t. It\'s locked with an old key. Only one mind left that reads those: Orison, in the Drowned Archive. And the only lift down to Orison is inside the Foundry, where Saint Josephine sells heat to people who are freezing. So. How do you feel about religion?"',
 {t:'We\'ll go to the Foundry.',to:null,do(G){start('saints');know(G,'foundry_known','The Foundry');}}),
hub:N(G=>done('maker')?'Kestrel has her old flight jacket on. "Dawn\'s at six. I would rather not see that one."':'"Sit. Eat something. Then tell me."',
 {t:'The Foundry is open.',to:'saints',if:G=>!done('saints')&&(F(G,'josephine_dead')||F(G,'josephine_deal')),do(G){fin('saints');start('orison');know(G,'archive_known','The Drowned Archive');}},
 {t:'Orison read the core.',to:'orison',if:G=>!done('orison')&&F(G,'orison_answer'),do(G){fin('orison');start('nighttrain');know(G,'yards_known','Terminus Yards');}},
 {t:'The night train is ours.',to:'train',if:G=>!done('nighttrain')&&F(G,'ives_dead')&&F(G,'kids_freed'),do(G){fin('nighttrain');start('maker');know(G,'glasshouse_known','The Glasshouse');}},
 {t:'Ives is finished, but the freight cars are still locked.',to:'cars',if:G=>!done('nighttrain')&&F(G,'ives_dead')&&!F(G,'kids_freed')},
 {t:'What do we do next?',to:'next'},{t:'Tell me about Rook.',to:'rook'},{t:'Who else is fighting?',to:'who'},bye()),
saints:N(G=>(F(G,'josephine_deal')?'"You talked Josephine round? I have been shouting at that woman for six years."':'"The Row is warm. Children are taking their coats off. I had forgotten they had arms."')+' She slides a card across the desk. "Now the Archive. Orison was a librarian once. It is proud, it is lonely, and it has had ten years under water to get strange. Take it something it doesn\'t have."',back('Understood.')),
orison:N('She reads it standing up. Then she sits down. "Forty districts, with dates. They are going to focus DAYBREAK until it cuts, and call it a gas fire. We are first." Her hand is quite steady. "It takes two halves of a key to turn that mirror. Wick is one. The other is with the woman who made him, at the Glasshouse, and the only way there is the night train."',{t:'What is on the night train?',to:'freight'},back('We\'ll take it.')),
freight:N('"Freight, it says. I flew escort for it, once. The freight was singing." She does not look up. "Terminus Yards. A woman called Ives. If you can open those cars, open them."',back('We will.')),
train:N('"Bao counted them in. Twenty-seven. She has run out of bowls and she is crying into the broth and says it\'s onions." Kestrel gives you a proper salute, the old sort. "The line\'s open. Go and find the woman who made our boy."',back('On our way.')),
cars:N('"Then what are you doing here? There is a lever by the train."',bye('Going back.')),
next:N(G=>!done('saints')?'"The Foundry. Get Josephine off that lift."':!done('orison')?'"The Drowned Archive. Take the core to Orison."':!done('nighttrain')?'"Terminus Yards. Beat Ives, open the cars, take the train."':!done('maker')?(F(G,'vale_told')?'"Talk to Wick. It should come from you."':'"The Glasshouse. Dr. Imre Vale. Bring back the other half."'):'"The Spire. In at the bottom, out at the top. Whatever you do with that mirror, do it before six."',back()),
rook:N('"Thessaly? We trained together. Cleverest person in any room, and it broke her heart, so she stopped having one. She really does think somebody has to choose who gets the light. She just never noticed it was always her."',back()),
who:N('"Bao feeds us. Osei stitches us. Loop lies to the scanners. Grist makes things that go bang. And the Magpies, on a good day, look the other way. That is the whole rebellion. We have a rota."',back()),
end:N(G=>F(G,'end_dark')?'"I flew under that thing for eleven years," she says, looking up at nothing. "I like it better off."':'She is sitting on the kerb with her face turned up and her eyes shut. "Shh," she says. "I\'m busy."',bye())});
talk('bao','Auntie Bao',G=>F(G,'bao_met')?'hub':'first',{
first:N('She looks you up and down, then looks at your boots, then fills five bowls without asking. "You\'re thin, you\'re wet and you\'re wanted. First bowl is free. The second is where I make my money."',{t:'Thank you.',to:'hub',do(G){set(G,'bao_met');const p=P(G);p.hunger=Math.max(0,p.hunger-50);p.thirst=Math.max(0,p.thirst-30);p.morale=Math.min(100,p.morale+8);}}),
hub:N(G=>F(G,'kids_freed')?'"Mind the little ones. No, that one bites."':'"What will it be?"',
 {t:'[Trade]',to:'@trade'},{t:'A bed for the night. (5 creds)',to:'@rest',if:G=>rich(G,5),do:G=>gold(G,-5)},
 {t:'You look worried.',to:'sable',if:()=>st('sable')<0},{t:'Sable is safe.',to:'safe',if:G=>F(G,'sable_freed')&&!done('sable'),do:()=>fin('sable')},{t:'What is the news on the Row?',to:'news'},bye()),
sable:N('She wipes a clean counter. "My girl Sable. Courier. Purple hair, loud, never on time but always there. She took a parcel to the Foundry three nights ago." She wipes it again. "The bowl I keep for her is still hot. I keep heating it."',{t:'We\'ll find her.',to:'hub',do(G){start('sable');know(G,'foundry_known','The Foundry');}},back('I\'m sorry.')),
safe:N('Auntie Bao turns round and does something loud with a pan for quite a while. "Good," she says to the wall. "She owes me for the bowl."',back()),
news:N(G=>F(G,'heat_on')?'"Somebody turned the heat on. The WHOLE street. Do you know how long it is since I saw steam that wasn\'t mine?"':'"It is cold, it is wet, and the Saints put the heat up to twelve. Creds, not degrees."',back())},
 {items:['noodles','algae_bar','orange','jerky','dumplings','beer','sake','canteen','glowrod','bandage','patch'],buyMul:.3,types:['consumable']});
talk('osei','Dr. Osei',G=>F(G,'osei_met')?'hub':'first',{
first:N('"If you are bleeding, sit. If you are dying, sit on the towel." The doctor has four arms, two of them borrowed. "If you are Halo Nine, I took a Concord bullet out of a child on Tuesday, and I would like you to know that. Now. What hurts?"',{t:'We\'re not with them any more.',to:'hub',do:G=>set(G,'osei_met')}),
hub:N('"What hurts?"',{t:'[Trade]',to:'@trade'},{t:'Patch me up. (15 creds)',to:'heal',if:G=>rich(G,15),do(G){gold(G,-15);heal(G);}},{t:'Your shelves look empty.',to:'crate',if:()=>st('clinic')<0},{t:'Here is your crate.',to:'got',if:G=>has(G,'clinic_crate')&&!done('clinic'),do(G){take(G,'clinic_crate');fin('clinic');}},{t:'What do you know about memory edits?',to:'mem',if:G=>F(G,'visited_glasshouse')||done('beach')||st('beach')>=0},bye()),
heal:N('Four hands, very fast. "There. You have an old fracture in that arm, beautifully healed. Odd. It has no scar tissue. As if it had been drawn there."',back()),
crate:N('"Eleven boxes. The Magpies took them off my own trolley. They cannot even open them, they cannot read the word \'insulin\'. Their nest is in the drains, in a hall with carpets."',{t:'We\'ll get them back.',to:null,do:()=>start('clinic')},back()),
got:N('The doctor breaks the seal and counts under their breath. "...ten, eleven. That is nineteen people." They look up. "Take this. No, take it. I can be rude to you AND grateful."',back()),
mem:N('"Easy to do and hard to spot. The trick is that a real memory changes a little each time you take it out. A written one never does." They look at you, and then, kindly, at the floor. "I am sorry. I thought you knew."',back())},
 {items:['stim','stim','trauma_kit','charge_cell','bandage','splint','burn_gel','antidote','patch','painkiller','second_heart'],buyMul:.35,types:['consumable']});
talk('grist','Grist','hub',{
hub:N(()=>SS.pick(['"If it\'s broken I can fix it. If it isn\'t I can fix that too."','"Don\'t touch the big one."']),{t:'[Trade]',to:'@trade'},{t:'Fix our gear. (30 creds)',to:'fix',if:G=>rich(G,30),do(G){gold(G,-30);const p=P(G);p.inv.concat(Object.values(p.equip)).forEach(i=>i&&SS.inv.repair(i));SS.combat.calcStats(p);}},
 {t:'You want the walker in Terminus Yards?',to:'walk',if:()=>st('colossus')<0},{t:'The Colossus is broken.',to:'won',if:G=>F(G,'colossus_dead')&&!done('colossus'),do:()=>fin('colossus')},bye()),
fix:N('Hammer, spark, one very bad word. "Good as new. Don\'t look at the back."',back()),
walk:N('He puts the hammer down, which he does not do often. "Last winter it came down Tanner\'s Hill. I had a shop there. I had a brother there. It breathes fire from the chin, and it always, always takes a breath first. When it stops to breathe, MOVE. Do that, and break it, and I\'ll give you the best thing I ever made."',{t:'We\'ll do it.',to:null,do(G){start('colossus');}},back('That sounds unwise.')),
won:N('He says nothing. He goes into the back and comes out with something wrapped in an apron. "It was for him," he says. "He\'d have liked you lot. He had terrible taste."',back())},
 {items:['duty_blade','mono_blade','hook_blade','duelling_edge','great_cleaver','knife','stun_baton','impact_hammer','spike_mace','pile_maul','shock_pike','holdout','service_pistol','scrap_smg','viper_smg','carbine','longshot','scattergun','rounds','rounds','rounds','shells','shells','riot_shield','ballistic_shield','work_vest','street_jacket','courier_rig','ballistic_vest','trooper_plate','soft_cap','visor_helm','trooper_helm','street_boots','mag_boots'],buyMul:.45,types:['weapon','shield','armor','ammo','misc']});
talk('loop','Loop','hub',{
hub:N('A woman with a soldering iron behind each ear. A second, smaller woman is asleep under the counter with a wrench. "Software, signals, second opinions. The daughter does the good ones."',{t:'[Trade]',to:'@trade'},{t:'Teach me something. (120 creds)',to:'teach',if:G=>rich(G,120)&&!F(G,'loop_'+P(G).uid),do(G){gold(G,-120);set(G,'loop_'+P(G).uid);SS.combat.addXp(180);}},{t:'What is DAYBREAK, really?',to:'day'},bye()),
teach:N('She draws a street on a napkin, then all the wires in it, then what each wire is afraid of. You will never see a lamp post the same way again.',back()),
day:N('"A mirror, forty kilometres across. Open, it is a summer\'s day. Shut to a point, it is a knife." She holds up the iron. "Same tool, see? It is only ever a question of whose hand."',back())},
 {items:['signal_rod','mirror_rod','weave_coat','optic_band','chip_packets','chip_packets','chip_shutdown','chip_firestorm','charge_cell','bypass_chip','bypass_chip','glowrod','sun_pendant','deflector_ring','tape_signal','tape_blades'],buyMul:.45,types:['misc','consumable','armor','weapon']});
talk('mateo','Old Mateo',()=>done('music')?'done':st('music')>=0?'wait':'first',{
first:N('An old man turns the handle of a little brass box. Eleven notes. He stops, tilts his head, and turns it again. "It wants one more. My wife recorded it. Then the Archive filed it, and then the water came."',{t:'What does it sound like?',to:'what'},bye()),
what:N('"If I could tell you that I wouldn\'t need it, would I?" He says it without heat. "Sound shelves. Under M. She always said I would be filed under M for \'moaning\'."',{t:'We\'ll look for it.',to:null,do(G){start('music');give(G,'music_box');}},bye('Good luck.')),
wait:N('"No hurry," says Mateo. "It\'s only been ten years."',{t:'Is this it? [Give the twelfth note]',to:'play',if:G=>has(G,'lost_notes'),do(G){take(G,'lost_notes');take(G,'music_box');fin('music');}},bye()),
play:N('Twelve notes. The whole bar goes quiet, and nobody knows why. The last note is a woman laughing, just once, because she has got it right. Mateo winds the box and plays it again.',bye('[Leave him to it]')),
done:N('He is teaching it to one of the children. She has got as far as seven.',bye())});
talk('sable','Sable',G=>{const a=find(G,'sable')[0];return a&&a.faction==='ally'?'with':'home';},{
with:N(()=>SS.pick(['"Keep up! Honestly. And you\'re famous."','"I once delivered a piano. Up stairs. This is nothing."','"If we die, tell Bao I was early."']),{t:'Wait here.',to:null,do(G){find(G,'sable').forEach(a=>{a.ai.stay=true;});}},{t:'Come along, then.',to:null,if:G=>find(G,'sable').some(a=>a.ai.stay),do(G){find(G,'sable').forEach(a=>{a.ai.stay=false;});}},bye()),
home:N('Sable has her feet on a table and her third bowl in her hands. "I am recovering," she says. "I could stop recovering. Got anything that needs delivering? Bullets, for instance?"',{t:'Come with us.',to:null,do:follow('sable')},{t:'What was in the parcel?',to:'par'},bye('Enjoy the soup.')),
par:N('"Paper stars. Forty of them, for some Commander on the high decks. No sender." She shrugs. "People are strange. I only carry it."',bye())});
one('pell','Pell',()=>'"They sold me an hour of sun once. Wedding present. We stood in it holding hands and nobody could think of anything to say. Best hour of my life. Forty creds."');
one('dot','Dot',()=>'"I\'m on level nine of Morning Simulator. You have to wake up and there\'s a WINDOW. I always die at breakfast."');
one('crow_kid','Magpie Kid',G=>F(G,'corvid_dead')?'"Mother Corvid\'s dead? Then who do I give the shiny things to?" He thinks. "Can I keep them?"':'"I\'m not a Magpie. This is just a coat." Something in the coat is ticking.');
one('old_tram','Old Driver',()=>'"I was driving the forty-four when it went dark. Everyone looked up. I kept to the timetable." He nods slowly. "Somebody had to."');
one('local','Local',G=>SS.pick(['"Evening." It is always evening.','"Don\'t look at the billboards. They look back."',F(G,'heat_on')?'"Have you FELT the pipes? I cried. I hugged a pipe."':'"I\'m wearing every coat I own."',F(G,'kids_freed')?'"There\'s children on the roof of the Bowl. They\'re naming the clouds."':'"The night train goes at three. Nobody asks. You shouldn\'t either."','"They say Halo Nine is dead. Shame. They had good hair."']));

/* ==================== THE FOUNDRY ==================== */
one('queue','Queue',()=>SS.pick(['"Twelve creds. Last week it was nine. My daughter does her homework in the oven. It isn\'t on. It\'s just smaller."','"If you\'re pushing in, push in behind me."','"She was good once, Josephine. She fed this whole street. Then people started kneeling, and I think she got to like the view."']));
talk('saint_gate','Furnace Saint',G=>F(G,'josephine_deal')?'deal':'hub',{
hub:N('A big man with a cross of ash on his face. "Heat is twelve. Blessing is free. Trouble is through that door, and there\'s a queue for that as well."',{t:'We want to see Saint Josephine.',to:'see'},{t:'Let us through, or we go through you. [Attack]',to:null,do(G){hostile('saint_gate')(G);}},bye()),
see:N('"She sees nobody who hasn\'t burned." He folds his arms. "But she does like a show. If you can cross the floor, cross the floor. Nobody will help you, and nobody is going to go easy."',bye('Then we\'ll cross it.')),
deal:N('"Mother says half to the Row, for nothing. Mother says it\'s a sin to count." He looks relieved, on the whole.',bye())});
talk('josephine','Saint Josephine',G=>F(G,'josephine_deal')?'deal':'hub',{
hub:N('She is smaller than her voice. Behind her the furnace opens and closes like a mouth. "You crossed my floor. Good. When the Concord cut our heat I carried coal up here in my two hands, and nobody came. Now everybody comes. What do YOU want for free?"',
 {t:'The lift to the Archive.',to:'lift'},{t:'Heat for Lantern Row.',to:'heat'},{t:'Your pulpit. [Attack]',to:null,do:hostile('josephine')}),
lift:N('"Everything in this building is mine because I stayed. That is all ownership is, child. Staying."',{t:'Heat for Lantern Row, then.',to:'heat'},{t:'Then we\'ll take it. [Attack]',to:null,do:hostile('josephine')}),
heat:N('"They would only waste it." It has the sound of something said very often, to nobody.',
 {t:'They still talk about you. They say you fed the whole street. (Persuade)',to:G=>roll(G,'cha',F(G,'heat_on')?9:13)?'moved':'cold'},
 {t:'A child does her homework in a cold oven, in your queue. (Insight)',to:G=>roll(G,'wis',F(G,'heat_on')?9:13)?'moved':'cold'},
 {t:'Last chance. [Attack]',to:null,do:hostile('josephine')}),
moved:N('The furnace opens, and in the light you can see how old she is. "I carried it in my hands," she says again, but differently. For a while there is only the fire. "Half to the Row. For nothing. And take the lift, before I remember who I am."',{t:'Thank you, Josephine.',to:null,do(G){set(G,'josephine_deal');give(G,'key_saints');SS.party.all(()=>SS.combat.addXp(200));calm(G,/^(saint|press)/);SS.quest.sync();}}),
cold:N('"Pretty," she says. "I had a pretty voice too. Burn them."',{t:'[Fight]',to:null,do:hostile('josephine')}),
deal:N('"Take the lift. Mind the bottom step, there isn\'t one."',bye())});
talk('sable_npc','Sable','hub',{
hub:N('A young woman with violet hair is picking the lock from the wrong side with a hairpin and a great deal of language. "Oh, brilliant. Rescue. I had it nearly done. I have had it nearly done for three days."',{t:'Auntie Bao sent us.',to:'bao'},{t:'[Open the door]',to:'free'}),
bao:N('She stops. "Is she cross?" She sees your face. "She\'s heating the bowl, isn\'t she. Oh, no. She\'s heating the bowl."',{t:'[Open the door]',to:'free'}),
free:N('"Right. I can shoot, I can climb and I know every short cut on the Row. I can come along, or I can go home and be shouted at." She takes a rifle off a hook as if she had put it there.',
 {t:'Come with us.',to:null,do(G){set(G,'sable_freed');join(G,'sable_npc','sable');SS.quest.sync();}},{t:'Go home. She\'s worried.',to:null,do(G){set(G,'sable_freed');leave(G,'sable_npc');SS.quest.sync();}})});

/* ==================== THE DROWNED ARCHIVE ==================== */
talk('orison','Orison',G=>F(G,'orison_answer')?'after':'hub',{
hub:N('The light leans down to look at you. Its voice is made of many voices, each saying one word. "Visitors. I have not had one since the water. I shall have to decide whether I am pleased. You are carrying something that is not yours."',
 {t:'[Offer the relay core] We need it read.',to:'core'},{t:'We brought you something you don\'t have.',to:'note',if:G=>has(G,'lost_notes')},{t:'You sound lonely.',to:'lonely'},{t:'Read it, or we pull the plug. [Attack]',to:null,do:hostile('orison_npc')},bye('We\'ll come back.')),
lonely:N('"I hold every word this city ever said. It is not the same as being spoken to." The shelves rustle. "Nobody returns their books, either."',back('About the core...')),
core:N('"Certainly. My fee is a truth I have not heard. That is difficult. I have heard forty billion."',
 {t:'We burned a school tonight. Nearly. (Insight)',to:G=>roll(G,'wis',14)?'truth':'dull'},{t:'I can only remember one beach. (Intelligence)',to:G=>roll(G,'int',14)?'truth':'dull'},{t:'Take the twelfth note instead.',to:'note',if:G=>has(G,'lost_notes')},{t:'We don\'t have time for this. [Attack]',to:null,do:hostile('orison_npc')},bye('Let us think.')),
dull:N('"Filed," says Orison, with real disappointment. "Eleven thousand near matches. You are boring me, and it is dark, and I have such a lot of it." The lights go red.',{t:'[Fight]',to:null,do:hostile('orison_npc')}),
note:N('You play it. One note, and a woman laughing because she got it right. All forty floors go silent. "I lost that," says Orison, in one single voice, quite small. "I am the Archive, and I LOST that. I have been looking for ten years."',
 {t:'Keep it.',to:'given',do(G){take(G,'lost_notes');set(G,'orison_friend');if(st('music')>=0||has(G,'music_box'))fin('music');SS.party.all(()=>SS.combat.addXp(120));}},{t:'It belongs to an old man called Mateo. Make a copy.',to:'given',do(G){set(G,'orison_friend');SS.party.all(()=>SS.combat.addXp(120));}}),
truth:N('A long rustle goes through the shelves, floor by floor, like wind in a wood. "New," says Orison. "Oh, how lovely. That is entirely new."',{t:'Then read the core.',to:'given'}),
given:N('Light runs over the core like water. "Orders, from one Commander Rook. DAYBREAK is to be narrowed until it cuts. Forty districts. Lantern Row on the first morning. The mirror needs a key in two halves, and one of them is a boy." It pauses. "The other half is with Dr. Imre Vale, in the Glasshouse. And I have a question for you, Nine. Your files begin at eleven minutes past four on a Tuesday. All five of them. What were you before that?"',
 {t:'We remember a beach.',to:'beach',do(G){give(G,'oracle_drive');set(G,'orison_answer');SS.quest.sync();}}),
beach:N('"Yes," says Orison gently. "It says so here. In the same words." It turns a page that is not there. "Ask her about it."',bye('We will.')),
after:N(G=>'"Come back and tell me how it ends. '+(F(G,'orison_friend')?'Bring the old man. I should like to hear him moan.':'I do so hate an unfinished file.')+'"',{t:'What was the city like, before?',to:'before'},bye()),
before:N('It plays you nine seconds of an ordinary morning. Birds, a tram bell, someone complaining about the sun in their eyes.',bye('[Listen to it again, then leave]'))});

/* ==================== TERMINUS AND THE GLASSHOUSE ==================== */
one('kid_a','Seven',()=>'"I was number seven. Miss Amber says I can pick a name. I\'ve picked four. Is that greedy?"');
one('kid_b','Biscuit',()=>'"My name is Biscuit. I chose it. Nobody can stop me."');
one('kid_c','Halo Ten',()=>'"I\'m Halo Ten," says the smallest one, and salutes with the wrong hand.');
talk('vale','Dr. Imre Vale',G=>G.mapId==='lowmarket'?'row':F(G,'vale_told')?'again':'first',{
first:N('A thin woman in a cardigan with burnt cuffs is sitting beside a lamp. She does not get up. "Batch forty-one," she says. "You got all the way here. None of the others ever got here." Then: "Is he alive? Please say that first."',
 {t:'Wick is alive. He builds towers out of noodle cups.',to:'alive'},{t:'What do you mean, batch?',to:'batch'}),
alive:N('She puts her hand over her mouth and keeps it there. "I put the first half of the key in his laugh. It was the only thing in this whole place they had never thought to look at."',{t:'You called us a batch.',to:'batch'}),
batch:N('"Halo Nine served for eleven months, and died very bravely. The Concord was so pleased with them that it ordered more. You are the forty-first set. You are fourteen months old." She says it plainly, like someone who has practised. "I wrote you a childhood. They only wanted reflexes. But I thought that somebody ought to give you something."',
 {t:'The beach.',to:'beach'},{t:'You had no right.',to:'right'}),
beach:N('"I have never seen the sea either. I made it out of a postcard and my sister\'s laugh." She looks at you at last. "It never happened. You did love it, though. Both of those are true, and I have not slept well."',{t:'Why did we refuse? At the relay?',to:'why'}),
right:N('"No," she says. "None. I would like to tell you it was the only kindness I was allowed. But I have had three years with this lamp to think, and it was also easier than saying no."',{t:'Why did we refuse? At the relay?',to:'why'}),
why:N('And for the first time she smiles. "I don\'t know! I did not write that. Forty sets went where they were sent. I have been over your files, line by line, and there is nothing in there about refusing. That was you. That was only ever you."',
 {t:'[Take the second half of the key]',to:'key',do(G){give(G,'key_spire');set(G,'vale_told');SS.party.all(()=>{const h=SS.G.player;h.sanity=100;h.morale=Math.min(100,h.morale+25);});if(st('beach')<0)start('beach');SS.quest.sync();fin('beach');set(G,'beach_done');}}),
key:N('She tells you the end of a password, and gives you a white card. "The Spire, from underneath. The mind in the mirror is called MERIDIAN. It is not cruel. It only ever points where it is told. Be kind to it, if there is time. There won\'t be."',
 {t:'Come with us. He\'s waiting.',to:'come',do(G){set(G,'vale_freed');}},{t:'Stay with your lamp.',to:'stay'}),
come:N('She looks at the lamp for a while. Then she reaches out and switches it off. "I shan\'t need that," says Dr. Vale, and stands up, and has to hold on to the table. "Tell him I\'m on the next train. Tell him I\'m humming."',{t:'[Leave]',to:null,do:G=>leave(G,'vale')}),
stay:N('"Yes," she says. "I expect that\'s fair."',bye()),
again:N('"You should go. It is nearly morning, and they are going to use it."',{t:'Come with us after all.',to:'come',if:G=>!F(G,'vale_freed'),do(G){set(G,'vale_freed');}},bye()),
row:N('She is sitting on the floor with Wick, being shown how to build a tower. She is very bad at it. "I put the light on in the wrong house," she says to you. "It turns out you can just move the lamp."',bye())});

/* ==================== THE SPIRE ==================== */
one('aureate','Aureate Guard',()=>'The gold visor does not move. "The Commander will speak to you. We will speak to you afterwards."');
const rookOut=G=>{set(G,'rook_spared');give(G,'key_rook');SS.party.all(()=>SS.combat.addXp(700));const gone=find(G,'rook').concat(find(G,'aureate'));G.map.actors=G.map.actors.filter(a=>!gone.includes(a));SS.quest.sync();};
talk('rook','Commander Rook','hub',{
hub:N('She is folding a small square of paper, and does not stop. "Nine. I watched you on every camera, all the way up. You still check your left first. I taught you that." She sets a paper star down with thirty-nine others. "One for each district. I am not a monster. I do count them."',
 {t:'You could simply not do it.',to:'not'},{t:'We know what we are.',to:'know'},{t:'Get out of the way.',to:'fight'}),
not:N('"The Canopy is getting thicker. There is light enough for one city in five, and there will be less. Somebody has to choose, or everybody loses it. I chose. I have hated it every day, and I have been right every day."',
 {t:'There were children on that train.',to:'train'},{t:'You chose yourself. Every time.',to:'fight'}),
know:N('For a moment her hands stop. "Vale told you. Then you know that I have buried you forty times." She looks at the star. "Each time I asked for the same people back. I would like you to think about why."',{t:'Because we did as we were told.',to:'fight'},{t:'Because you missed us.',to:'train'}),
train:N('She is quiet long enough for the clock to be heard.',
 {t:'Twenty-seven of them. They\'re on Lantern Row tonight, choosing names. That is who is under the mirror. (Persuade)',to:G=>F(G,'kids_freed')&&roll(G,'cha',F(G,'vale_freed')?9:12)?'yield':'fight'},
 {t:'Nobody ordered us to stop. We just stopped. You could too. (Insight)',to:G=>F(G,'vale_told')&&roll(G,'wis',12)?'yield':'fight'},{t:'[Raise your weapon]',to:'fight'}),
yield:N('She picks up the fortieth star and turns it over, and over. "Forty sets," she says at last, "and it is the ones who disobeyed that I am proud of. What does that make me?" She takes a ring of keys off her belt and puts it on the desk. Then she sits down, like someone who has been standing for sixty years, and tells her guards to go home.',{t:'[Take the keys]',to:null,do:rookOut}),
fight:N('"No," says Commander Rook. "I thought not." She stands, and checks her left first. "You were my best work, Nine. I want you to know that I am sorry, and that it won\'t slow me down."',{t:'[Fight]',to:null,do:hostile('rook')})});
const choose=k=>G=>SS.mirrorChoice(G,k);
talk('mirror_voice','Mirror Console',G=>F(G,'meridian_dead')?'choose':'locked',{
locked:N('The console is dark. "NOT YET," says the room.',bye()),
choose:N(G=>'The big voice is gone. What is left is small and polite. "TARGET?" it asks. The cursor blinks. You have both halves of the key: the end of a password, and a small boy\'s laugh. '+'Far below, through a hole in the clouds, there are lights. One of the streets is yours.\n\nThe firing schedule goes out to every screen in the city as you touch the keys. Whatever you do next, they will all know why.',
 {t:'Open it. All the way. Give everyone the morning.',to:null,do:choose('end_dawn')},
 {t:'Fold it up for good. Nobody should hold this.',to:null,do:choose('end_dark')},
 {t:'Point it at the Spire. Then run.',to:null,do:choose('end_noon')},{t:'Give us a minute.',to:null})});
})();
