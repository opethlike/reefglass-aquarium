'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {Reef,species,invertebrates}=require('../Aquarium/tank.js');
const {encodeReef}=require('../Aquarium/share.js');
const normalizeAnimalSearch=require('../Aquarium/search.js');

const app=readFileSync(join(__dirname,'../Aquarium/app.js'),'utf8');
const animals={...species,...invertebrates};

function openPreview(packText,protocol='https:'){
  const elements=new Map(),clipboardWrites=[],prompts=[];
  const document={
    body:{classList:{toggle(){},remove(){}}},
    getElementById(id){
      if(!elements.has(id))elements.set(id,{
        value:id==='search-animals'?'no matching fixture':'',
        setAttribute(){},addEventListener(){},replaceChildren(){}
      });
      return elements.get(id);
    },
    querySelectorAll:()=>[],
    createDocumentFragment:()=>({append(){}}),
    addEventListener(){}
  };
  vm.runInNewContext(app,{
    window:{addEventListener(){}},document,localStorage:{getItem:()=>null},
    Reef,species,animals,normalizeAnimalSearch,performance,
    location:{protocol,origin:protocol==='file:'?'null':'https://example.test',pathname:'/Aquarium/',hash:''},
    waterPlayer:()=>({setVolume(){}}),createScene:()=>new Promise(()=>{}),
    setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:callback=>callback(),
    packText,encodeReef,
    navigator:{clipboard:{async writeText(link){clipboardWrites.push(link);}}},
    prompt:(...args)=>prompts.push(args)
  });
  return {
    share:document.getElementById('share-reef'),
    toast:document.getElementById('toast'),
    clipboardWrites,prompts
  };
}

test('Share my Reef shows a notice when compression fails',async()=>{
  const {share,toast,clipboardWrites,prompts}=openPreview(async()=>{
    throw new Error('Compression failed');
  });
  await share.onclick();
  assert.equal(toast.textContent,'Could not create a reef link. Please try again.');
  assert.equal(toast.hidden,false);
  assert.deepEqual(clipboardWrites,[]);
  assert.deepEqual(prompts,[]);
});

test('Share my Reef explains local files instead of copying a link',async()=>{
  const {share,toast,clipboardWrites,prompts}=openPreview(async()=>'packed-reef','file:');
  await share.onclick();
  assert.match(toast.textContent,/Export JSON/);
  assert.equal(toast.hidden,false);
  assert.deepEqual(clipboardWrites,[]);
  assert.deepEqual(prompts,[]);
});

test('Share my Reef copies the link and shows a confirmation',async()=>{
  const {share,toast,clipboardWrites,prompts}=openPreview(async()=>'packed-reef');
  await share.onclick();
  assert.deepEqual(clipboardWrites,['https://example.test/Aquarium/#reef=packed-reef']);
  assert.equal(toast.textContent,'Reef link is copied');
  assert.equal(toast.hidden,false);
  assert.deepEqual(prompts,[]);
});
