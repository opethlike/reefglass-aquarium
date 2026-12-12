'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {Reef,species,invertebrates}=require('../Aquarium/tank.js');
const animals={...species,...invertebrates};
const normalizeAnimalSearch=require('../Aquarium/search.js');
const {encodeReef,decodeReef,packText,unpackText}=require('../Aquarium/share.js');

const app=readFileSync(join(__dirname,'../Aquarium/app.js'),'utf8');
const storageKey='reefglass-display-v2';

function openBrowserApp(initialTank,overrides={}){
  const elements=new Map(),events=new Map(),clicks=[],revoked=[],createdBlobs=[];
  const values=new Map();
  if(initialTank)values.set('reefglass-display-v2',JSON.stringify(initialTank));
  const storage={
    getItem:key=>values.get(key)??null,
    setItem(key,value){values.set(key,value);}
  };
  let sceneDraws=0,loadCalls=0,loadCompleted=0,holdLoadCall=null,releaseHeldLoad=null;
  const sceneSequence=[],animationFrames=[];
  const fakeScene={
    draw(){sceneDraws++;sceneSequence.push(`draw-after-${loadCompleted}`);},
    loadResidents(){
      const call=++loadCalls;
      sceneSequence.push(`load-start-${call}`);
      if(holdLoadCall===call){
        holdLoadCall=null;
        return new Promise(resolve=>{
          releaseHeldLoad=()=>{
            loadCompleted++;
            sceneSequence.push(`load-complete-${call}`);
            resolve();
          };
        });
      }
      return Promise.resolve().then(()=>{
        loadCompleted++;
        sceneSequence.push(`load-complete-${call}`);
      });
    },
    loadArt(){return Promise.resolve();},
    youngPortrait:()=>false
  };
  function requestAnimationFrame(callback){
    if(callback.name==='frame')animationFrames.push(callback);
    return animationFrames.length;
  }
  function runNextFrame(){
    const callback=animationFrames.shift();
    if(!callback)return false;
    callback(performance.now()+100);
    return true;
  }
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
    Blob:FakeBlob,URL,requestAnimationFrame,
    waterPlayer:()=>({set:async()=>{},setVolume(){}}),
    createScene:()=>Promise.resolve(fakeScene),
    setTimeout:()=>0,clearTimeout(){},
    ...overrides
  });
  return {
    window,document,elements,storage,values,clicks,revoked,createdBlobs,
    getSceneCounts:()=>({sceneDraws,loadCalls,loadCompleted}),
    getSceneSequence:()=>sceneSequence.slice(),
    holdNextResidentLoad:()=>{holdLoadCall=loadCalls+1;},
    releaseHeldResidentLoad:()=>{const release=releaseHeldLoad;releaseHeldLoad=null;if(release)release();},
    runNextFrame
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

async function openSharedPreview(savedTank){
  const sharedLink=`#reef=${await packText(encodeReef(Reef.fresh()))}`;
  let reloads=0;
  const location={hash:sharedLink,pathname:'/aquarium',search:'',origin:'https://reef.example',reload(){reloads++;}};
  const history={replaceState(){location.hash='';}};
  const delayedUnpackText=async packed=>{
    await new Promise(resolve=>setTimeout(resolve,0));
    return unpackText(packed);
  };
  const preview=openBrowserApp(savedTank,{location,history,decodeReef,unpackText:delayedUnpackText});
  for(let attempt=0;attempt<50;attempt++){
    const counts=preview.getSceneCounts(),sequence=preview.getSceneSequence();
    if(preview.elements.get('shared-text')?.textContent?.startsWith('Viewing a shared reef') && counts.loadCalls>=2 && counts.loadCompleted>=2 && sequence.includes('draw-after-2'))break;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  const counts=preview.getSceneCounts(),sequence=preview.getSceneSequence();
  assert.match(preview.elements.get('shared-text')?.textContent??'',/^Viewing a shared reef/);
  assert.ok(counts.loadCalls>=2,'shared preview must request resident artwork');
  assert.ok(counts.loadCompleted>=2,'shared resident artwork must finish loading');
  assert.ok(sequence.includes('draw-after-2'),'shared preview must draw after its resident load');
  return {...preview,location,getReloads:()=>reloads};
}

async function openSharedPreviewWithPendingLoad(savedTank){
  const sharedLink=`#reef=${await packText(encodeReef(Reef.fresh()))}`;
  const location={hash:sharedLink,pathname:'/aquarium',search:'',origin:'https://reef.example',reload(){}};
  const history={replaceState(){location.hash='';}};
  const delayedUnpackText=async packed=>{
    await new Promise(resolve=>setTimeout(resolve,0));
    return unpackText(packed);
  };
  const preview=openBrowserApp(savedTank,{location,history,decodeReef,unpackText:delayedUnpackText});
  for(let attempt=0;attempt<10 && preview.getSceneCounts().loadCompleted<1;attempt++)await Promise.resolve();
  assert.equal(preview.getSceneCounts().loadCompleted,1,'saved reef artwork should finish before the shared load is held');
  preview.holdNextResidentLoad();
  for(let attempt=0;attempt<50;attempt++){
    if(preview.getSceneCounts().loadCalls>=2 && preview.elements.get('shared-text')?.textContent?.startsWith('Viewing a shared reef'))break;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.equal(preview.getSceneCounts().loadCalls,2);
  assert.equal(preview.getSceneCounts().loadCompleted,1,'shared resident load should still be pending');
  return preview;
}

test('shared home preview synchronizes mode UI when the saved reef is already home',async()=>{
  const saved=Reef.fresh();
  const original=JSON.stringify(saved);
  const preview=await openSharedPreview(saved);
  assert.equal(preview.values.get(storageKey),original);
  assert.equal(preview.elements.get('reef-mode').value,'home');
  assert.equal(preview.elements.get('reef-title').textContent,'Coral Lagoon');
  assert.equal(preview.elements.get('picker').hidden,false);
  preview.elements.get('shared-back').onclick();
  assert.equal(preview.getReloads(),1);
  assert.equal(preview.values.get(storageKey),original);
});

test('shared home preview replaces stale Drifting Reef controls without overwriting its saved state',async()=>{
  const saved={...Reef.fresh(),drift:{fish:[],inverts:[],nextAt:0,nextInvertAt:0}};
  const original=JSON.stringify(saved);
  const preview=await openSharedPreview(saved);
  assert.equal(preview.values.get(storageKey),original);
  assert.equal(preview.elements.get('reef-mode').value,'home');
  assert.equal(preview.elements.get('reef-title').textContent,'Coral Lagoon');
  assert.equal(preview.elements.get('picker').hidden,false);
  preview.elements.get('shared-back').onclick();
  assert.equal(preview.getReloads(),1);
  assert.equal(preview.values.get(storageKey),original);
  const restored=openBrowserApp(JSON.parse(original));
  assert.equal(restored.elements.get('reef-mode').value,'drift');
  assert.equal(restored.elements.get('reef-title').textContent,'Drifting Reef');
});

test('shared preview loads its residents before drawing the shared reef',async()=>{
  const saved={...Reef.fresh(),drift:{fish:[],inverts:[],nextAt:0,nextInvertAt:0}};
  const preview=await openSharedPreview(saved);
  const counts=preview.getSceneCounts(),sequence=preview.getSceneSequence();
  assert.ok(counts.loadCalls>=2);
  assert.ok(counts.loadCompleted>=2);
  const sharedLoad=sequence.indexOf('load-start-2');
  const sharedLoadComplete=sequence.indexOf('load-complete-2');
  const sharedDraw=sequence.indexOf('draw-after-2');
  assert.ok(sharedLoad>=0);
  assert.ok(sharedLoadComplete>sharedLoad);
  assert.ok(sharedDraw>sharedLoadComplete);
});

test('shared preview stays read-only until Save to my Reef is selected',async()=>{
  const saved={...Reef.fresh(),drift:{fish:[],inverts:[],nextAt:0,nextInvertAt:0}};
  const preview=await openSharedPreview(saved);
  const before=JSON.parse(preview.window.reefSnapshot());
  assert.equal(preview.elements.get('reef-mode').disabled,true);
  assert.equal(preview.elements.get('import-tank').disabled,true);
  preview.window.reefAddFish('ocellaris');
  preview.window.reefSetDrift(true);
  let importRead=false;
  preview.elements.get('import-file').onchange({target:{files:[{
    size:1,
    async text(){importRead=true;return JSON.stringify(Reef.fresh());}
  }]}});
  const during=JSON.parse(preview.window.reefSnapshot());
  assert.equal(during.fish.length,before.fish.length);
  assert.equal(during.drift,undefined);
  assert.equal(importRead,false);

  preview.elements.get('shared-save').onclick();
  assert.equal(preview.elements.get('reef-mode').disabled,false);
  assert.equal(preview.elements.get('import-tank').disabled,false);
  preview.window.reefAddFish('ocellaris');
  const savedAfterEdit=JSON.parse(preview.values.get(storageKey));
  assert.equal(savedAfterEdit.fish.length,before.fish.length+1);
});


test('an invalid shared link restores the saved reef editing controls',async()=>{
  const saved=Reef.fresh();
  const invalid=openBrowserApp(saved,{
    location:{hash:'#reef=broken',pathname:'/',search:''},
    history:{replaceState(){}},
    unpackText:async()=>{throw new Error('invalid shared link');}
  });
  for(let attempt=0;attempt<50;attempt++){
    if(invalid.elements.get('reef-mode')?.disabled===false)break;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.equal(invalid.elements.get('reef-mode').disabled,false);
  assert.equal(invalid.elements.get('import-tank').disabled,false);
  const before=JSON.parse(invalid.window.reefSnapshot());
  invalid.window.reefAddFish('ocellaris');
  const after=JSON.parse(invalid.values.get(storageKey));
  assert.equal(after.fish.length,before.fish.length+1);
});


test('the animation loop does not draw shared residents while their artwork is loading',async()=>{
  const preview=await openSharedPreviewWithPendingLoad(Reef.fresh());
  const before=preview.getSceneCounts().sceneDraws;
  assert.equal(preview.runNextFrame(),true);
  assert.equal(preview.getSceneCounts().sceneDraws,before);
  preview.releaseHeldResidentLoad();
  for(let attempt=0;attempt<50;attempt++){
    if(preview.getSceneCounts().sceneDraws>before)break;
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  const sequence=preview.getSceneSequence();
  assert.equal(preview.getSceneCounts().loadCompleted,2);
  assert.equal(preview.getSceneCounts().sceneDraws,before+1);
  assert.ok(sequence.indexOf('draw-after-2')>sequence.indexOf('load-complete-2'));
});
