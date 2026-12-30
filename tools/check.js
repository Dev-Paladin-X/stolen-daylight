/* node tools/check.js [mapId] : loads every data/logic file and validates maps. With an id, prints ASCII dump. */
globalThis.window=globalThis; const fs=require('fs'),path=require('path'),vm=require('vm');const R=path.join(__dirname,'..','js');
const files='core party mapbuilder data/srd data/items data/monsters data/skills data/quests data/dialogues data/world data/maps1 data/maps2 data/maps3 inventory combat skills survival ai engine quests ops talk heroes net'.split(' ');
for(const f of files){const p=path.join(R,f+'.js');if(!fs.existsSync(p)){console.log('missing',f);continue;}try{vm.runInThisContext(fs.readFileSync(p,'utf8'),{filename:p});}catch(e){console.log('LOAD FAIL',f,e.message);}}
if(!SS.makeMob)SS.makeMob=(id,x,y,o)=>({id,x,y,kind:'mob',tag:o&&o.tag});
if(!Object.keys(SS.DATA.monsters).length)SS.DATA.monsters=new Proxy({}, {get:()=>({})});
const one=require.main===module&&process.argv[2];if(require.main!==module){}else if(one){console.log(SS.dumpMap(one));console.log(SS.checkMap(one));}
else for(const id in SS.DATA.maps){try{console.log(id,JSON.stringify(SS.checkMap(id)));}catch(e){console.log(id,'ERROR',e.stack.split('\n').slice(0,3).join('|'));}}
module.exports=SS;
