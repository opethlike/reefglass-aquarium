'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {Reef,species,invertebrates}=require('../Aquarium/tank.js');
const animals={...species,...invertebrates};
const normalizeAnimalSearch=require('../Aquarium/search.js');

const app=readFileSync(join(__dirname,'../Aquarium/app.js'),'utf8');

function openBrowserApp(initialTank,overrides={}){
  const elements=new Map(),events=new Map(),clicks=[],revoked=[],createdBlobs=[];
  const values=new Map();
  if(initialTank)values.set('reefglass-display-v2',JSON.stringify(initialTank));
  const storage={
    getItem:key=>values.get(key)??null,
    setItem(key,value){values.set(key,value);}
  };
  let sceneDraws=0,loadCalls=0;
  const fakeScene={
    draw(){sceneDraws++;},
    loadResidents(){loadCalls++;return Promise.resolve();},
    youngPortrait:()=>false
  };
  const window={
    addEventListener:(name,cb)=>events.set(name,cb),
    confirm:()=>true
  };
  const document={
    body:{classList:{toggle(){},remove(){}}},
    getElementById(id){
      if(!elements.has(id))elements.set(id,{
        value:id==='search-animals'?'no matching fixture':'',
        hidden:false,
        files:[],
        setAttribute(){},addEventListener(){},replaceChildren(){},focus(){},
        parentElement:{classList:{toggle(){}},addEventListener(){},contains(){return false}},
        click(){clicks.push(id);},
        set textContent(text){this.text=text;},
        get textContent(){return this.text;}
      });
      return elements.get(id);
    },
    createElement(tag){
      const el={tag,click(){clicks.push(el);}};
      return el;
    },
    querySelector:()=>null,
    querySelectorAll:()=>[],
    createDocumentFragment:()=>({append(){}}),
    addEventListener:(name,cb)=>events.set(name,cb)
  };
  class FakeBlob{
    constructor(parts,opts){this.parts=parts;this.type=opts?.type;createdBlobs.push(this);}
  }
  const URL={
    createObjectURL:blob=>'blob:mock-reef-url',
    revokeObjectURL:url=>revoked.push(url)
  };
  vm.runInNewContext(app,{
    window,document,localStorage:storage,Reef,species,animals,normalizeAnimalSearch,performance,location:{hash:''},
    Blob:FakeBlob,URL,requestAnimationFrame:()=>{},
    waterPlayer:()=>({set:async()=>{},setVolume(){}}),
    createScene:()=>Promise.resolve(fakeScene),
    setTimeout:()=>0,clearTimeout(){},
    ...overrides
  });
  return {
    window,document,elements,storage,values,clicks,revoked,createdBlobs,
    getSceneCounts:()=>({sceneDraws,loadCalls})
  };
}

test('parseImport accepts valid v2 save including juvenile growthStart',()=>{
  const save={
    version:2,
    time:3600,
    desktop:false,
    waterSound:true,
    fish:[{type:'ocellaris',seed:.25,born:100,stage:'young',growthStart:1200}],
    inverts:[{type:'trochus',seed:.4,born:0,site:0}]
  };
  const result=Reef.parseImport(JSON.stringify(save));
  assert.equal(result.ok,true);
  assert.equal(result.skipped,0);
  assert.equal(result.tank.time,3600);
  assert.equal(result.tank.waterSound,true);
  assert.deepEqual(result.tank.fish,[{type:'ocellaris',seed:.25,born:100,stage:'young',growthStart:1200}]);
  assert.deepEqual(result.tank.inverts,[{type:'trochus',seed:.4,born:0,site:0}]);
});

test('parseImport accepts Mac tank.json saves with optional drift state',()=>{
  const macSave={
    version:2,
    time:240,
    desktop:true,
    waterSound:false,
    fish:[{type:'blue-tang',seed:.5,born:-120,stage:'mature'}],
    inverts:[{type:'cleaner-shrimp',seed:.3,born:0,site:1}],
    drift:{
      fish:[{type:'gramma',seed:.6,born:10,stage:'mature',leaveAt:90}],
      inverts:[{type:'trochus',site:0,seed:.2,born:5}],
      nextAt:260,
      nextInvertAt:280
    }
  };
  const result=Reef.parseImport(JSON.stringify(macSave));
  assert.equal(result.ok,true);
  assert.equal(result.skipped,0);
  assert.equal(result.tank.drift.fish.length,1);
  assert.equal(result.tank.drift.fish[0].visitor,true);
  assert.equal(result.tank.drift.fish[0].leaveAt,90);
  assert.equal(result.tank.drift.inverts.length,1);
  assert.equal(result.tank.drift.inverts[0].visitor,true);
  assert.equal(result.tank.drift.nextAt,260);
});

test('parseImport reports skipped count for unknown or excess species',()=>{
  const manyFish=Array.from({length:38},(_,i)=>({type:'gramma',seed:(i+1)/40,born:0,stage:'mature'}));
  const payload={
    version:2,
    time:100,
    fish:[{type:'not-a-species',seed:.1,born:0},...manyFish],
    inverts:[{type:'unknown-invert',seed:.2,born:0,site:0},{type:'trochus',seed:.3,born:0,site:0}]
  };
  const result=Reef.parseImport(JSON.stringify(payload));
  assert.equal(result.ok,true);
  assert.equal(result.tank.fish.length,Reef.limit);
  assert.equal(result.tank.inverts.length,1);
  // 1 unknown fish + 2 excess fish + 1 unknown invert = 4 skipped.
  assert.equal(result.skipped,4);
});

test('parseImport rejects empty, corrupt, wrong-version, and incomplete payloads',()=>{
  const badInputs=[
    '',
    '   ',
    '{not json',
    'null',
    '42',
    '[]',
    '{}',
    JSON.stringify({version:1,time:0,fish:[]}),
    JSON.stringify({version:2,time:-5,fish:[]}),
    JSON.stringify({version:2,time:'0',fish:[]}),
    JSON.stringify({version:2,time:10}),
    JSON.stringify({version:2,time:10,fish:{}})
  ];
  for(const raw of badInputs){
    const result=Reef.parseImport(raw);
    assert.equal(result.ok,false);
    assert.equal(typeof result.error,'string');
    assert.ok(result.error.length>0);
  }
});

test('browser export triggers dated JSON download and revokes object URL',()=>{
  const initial={version:2,time:50,desktop:false,waterSound:false,fish:[{type:'ocellaris',seed:.5,born:0,stage:'mature'}],inverts:[]};
  const appEnv=openBrowserApp(initial);
  appEnv.document.getElementById('export-tank').onclick();
  assert.equal(appEnv.createdBlobs.length,1);
  assert.equal(appEnv.createdBlobs[0].type,'application/json');
  const exported=JSON.parse(appEnv.createdBlobs[0].parts[0]);
  assert.equal(exported.version,2);
  assert.equal(exported.fish[0].type,'ocellaris');
  const linkClick=appEnv.clicks.find(c=>c&&c.tag==='a');
  assert.ok(linkClick);
  assert.match(linkClick.download,/^reefglass-tank-\d{4}-\d{2}-\d{2}\.json$/);
  assert.deepEqual(appEnv.revoked,['blob:mock-reef-url']);
});

test('browser import restores valid tank, rejects invalid or oversized files without wiping reef',async()=>{
  const initial={version:2,time:10,desktop:false,waterSound:false,fish:[{type:'ocellaris',seed:.5,born:0,stage:'mature'}],inverts:[]};
  const appEnv=openBrowserApp(initial);
  await Promise.resolve();
  const onchange=appEnv.document.getElementById('import-file').onchange;

  // 1. Oversized file leaves active reef untouched
  await onchange({target:{files:[{size:600*1024,text:async()=>'{}'}]}});
  assert.equal(JSON.parse(appEnv.window.reefSnapshot()).fish[0].type,'ocellaris');
  assert.match(appEnv.document.getElementById('toast').textContent,/too large/);

  // 2. Corrupt JSON leaves active reef untouched
  await onchange({target:{files:[{size:10,text:async()=>'{bad'}]}});
  assert.equal(JSON.parse(appEnv.window.reefSnapshot()).fish[0].type,'ocellaris');
  assert.match(appEnv.document.getElementById('toast').textContent,/not valid JSON/);

  // 3. Valid import updates state, storage, scene, and toast
  const incoming={
    version:2,
    time:200,
    desktop:false,
    waterSound:true,
    fish:[{type:'yellow-tang',seed:.4,born:0,stage:'young',growthStart:50}],
    inverts:[]
  };
  await onchange({target:{files:[{size:200,text:async()=>JSON.stringify(incoming)}]}});
  const after=JSON.parse(appEnv.window.reefSnapshot());
  assert.equal(after.fish.length,1);
  assert.equal(after.fish[0].type,'yellow-tang');
  assert.equal(after.fish[0].growthStart,50);
  assert.equal(after.waterSound,true);
  assert.equal(JSON.parse(appEnv.values.get('reefglass-display-v2')).fish[0].type,'yellow-tang');
  assert.ok(appEnv.getSceneCounts().sceneDraws>=1);
  assert.ok(appEnv.getSceneCounts().loadCalls>=1);
  assert.match(appEnv.document.getElementById('toast').textContent,/Reef imported/);

  // 4. Import with unknown species reports skipped count
  const partial={
    version:2,
    time:210,
    fish:[{type:'ocellaris',seed:.2,born:0,stage:'mature'},{type:'unknown-fish',seed:.3,born:0}]
  };
  await onchange({target:{files:[{size:200,text:async()=>JSON.stringify(partial)}]}});
  assert.equal(JSON.parse(appEnv.window.reefSnapshot()).fish.length,1);
  assert.equal(appEnv.document.getElementById('toast').textContent,'Reef imported (1 skipped).');
});

test('browser export/import panel is hidden in native host mode',()=>{
  const nativeWindow={
    webkit:{messageHandlers:{tank:{postMessage(){}}}},
    addEventListener(){},
    confirm:()=>true
  };
  const appEnv=openBrowserApp(null,{window:nativeWindow,localStorage:undefined});
  assert.equal(appEnv.document.getElementById('tank-transfer').hidden,true);
});
