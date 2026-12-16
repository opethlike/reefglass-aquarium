'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {Reef,species,invertebrates}=require('../Aquarium/tank.js');
const animals={...species,...invertebrates};
const normalizeAnimalSearch=require('../Aquarium/search.js');
const {filterByRating}=require('../Aquarium/search.js');

const app=readFileSync(join(__dirname,'../Aquarium/app.js'),'utf8');
const storageKey='reefglass-display-v2',fish='kole-tang';

function openPreview(localStorage,host){
  const elements=new Map(),events=new Map(),warnings=[];
  let search='no matching fixture',rating='',cards=[];
  const audio={volume:1,playing:false,setVolume(level){this.volume=level;},async set(on){this.playing=on;}};
  const window={
    webkit:host&&{messageHandlers:{tank:host}},
    addEventListener:(name,callback)=>events.set(name,callback)
  };
  const document={
    body:{classList:{toggle(){},remove(){}}},
    getElementById(id){
      if(id==='animal-card')return {content:{firstElementChild:{cloneNode(){
        const fields=new Map();
        return {dataset:{},querySelector(selector){
          if(!fields.has(selector))fields.set(selector,{dataset:{},setAttribute(){}});
          return fields.get(selector);
        }};
      }}}};
      if(!elements.has(id))elements.set(id,{
        get value(){return id==='search-animals'?search:id==='reef-rating'?rating:this.currentValue??'';},
        set value(value){this.currentValue=value;},
        setAttribute(){},addEventListener(){},replaceChildren(fragment){if(id==='cards')cards=fragment.children;},
        set textContent(text){this.text=text;if(id==='save-warning')warnings.push(text);},
        get textContent(){return this.text;}
      });
      return elements.get(id);
    },
    querySelectorAll:()=>[],
    createDocumentFragment:()=>({children:[],append(card){this.children.push(card);}}),
    addEventListener:(name,callback)=>events.set(name,callback)
  };
  vm.runInNewContext(app,{
    window,document,localStorage,Reef,species,animals,normalizeAnimalSearch,filterByRating,performance,location:{hash:''},
    waterPlayer:()=>audio,createScene:()=>new Promise(()=>{}),
    setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:callback=>callback()
  });
  return {window,document,events,warnings,audio,searchCards(query,filter=''){
    search=query;rating=filter;
    document.getElementById('reef-rating').onchange();
    return cards.map(card=>card.querySelector('.rating').textContent);
  },searchTypes(query,filter=''){
    search=query;rating=filter;
    document.getElementById('reef-rating').onchange();
    return cards.map(card=>card.dataset.type);
  }};
}

test('collection cards show the rating source and identify unrated species',()=>{
  const {searchCards,searchTypes}=openPreview({getItem:()=>null});
  assert.deepEqual(searchCards('flame angelfish'),['Reef with caution · LiveAquaria']);
  assert.ok(searchCards('blue tang','Yes').includes('Reef compatible · LiveAquaria'));
  assert.deepEqual(searchCards('green mandarin'),['Unrated']);
  assert.deepEqual(searchCards('green mandarin','Yes'),[]);
  assert.deepEqual(searchTypes('green mandarin','Unrated'),['green-mandarin']);
  assert.deepEqual(searchTypes('blue tang','Unrated'),[]);
  assert.deepEqual(searchTypes('flame angelfish','Unrated'),[]);
  assert.deepEqual(searchCards('flame angelfish','Yes'),[]);
});

test('failed browser saves warn once and keep the reef usable',()=>{
  let blocked=true;
  const values=new Map();
  const storage={
    getItem:key=>values.get(key)??null,
    setItem(key,value){
      if(blocked)throw new DOMException('Storage is full','QuotaExceededError');
      values.set(key,value);
    }
  };
  const preview=openPreview(storage);
  preview.window.reefAddFish(fish);
  assert.match(preview.document.getElementById('toast').textContent,/added$/);
  assert.match(preview.document.getElementById('save-warning').textContent,/this session/);
  assert.equal(JSON.parse(preview.window.reefSnapshot()).fish.at(-1).type,fish);
  preview.events.get('visibilitychange')();
  preview.events.get('pagehide')();
  assert.equal(preview.warnings.length,1);
  assert.equal(values.has(storageKey),false);

  blocked=false;
  preview.events.get('visibilitychange')();
  assert.equal(preview.document.getElementById('save-warning').textContent,'');
  const reopened=openPreview(storage);
  assert.equal(JSON.parse(reopened.window.reefSnapshot()).fish.at(-1).type,fish);
  assert.deepEqual(reopened.warnings,[]);
});

test('native saves still use the bridge without accessing browser storage',()=>{
  const messages=[];
  const preview=openPreview(undefined,{postMessage:message=>messages.push(message)});
  preview.window.reefAddFish(fish);
  const [save]=messages.filter(message=>message.type==='save');
  assert.equal(JSON.parse(save.value).fish.at(-1).type,fish);
  assert.deepEqual(preview.warnings,[]);
});

test('ocean controls save volume, preserve mute, and restore the slider on reopening',()=>{
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  const preview=openPreview(storage);
  preview.document.getElementById('water-volume').oninput({target:{value:'25'}});
  assert.equal(preview.audio.volume,.25);
  assert.equal(preview.audio.playing,false);
  assert.equal(JSON.parse(values.get(storageKey)).waterVolume,.25);
  const press=overrides=>preview.events.get('keydown')({key:'m',target:{tagName:'BODY'},...overrides});
  press();
  assert.equal(preview.audio.playing,true);
  assert.equal(JSON.parse(values.get(storageKey)).waterSound,true);
  assert.equal(preview.document.getElementById('toast').textContent,'Ocean waves on.');
  for(const overrides of [{target:{tagName:'INPUT'}},{target:{tagName:'SELECT'}},{ctrlKey:true},{metaKey:true},{altKey:true},{repeat:true}]){
    press(overrides);
    assert.equal(preview.audio.playing,true,'typing and modified shortcuts do not toggle sound');
  }
  press();
  assert.equal(preview.audio.playing,false);
  assert.equal(JSON.parse(values.get(storageKey)).waterVolume,.25);
  assert.equal(preview.document.getElementById('toast').textContent,'Ocean waves muted.');
  const reopened=openPreview(storage);
  assert.equal(reopened.audio.volume,.25);
  assert.equal(reopened.document.getElementById('water-volume').value,25);
  assert.equal(reopened.document.getElementById('water-volume-value').textContent,'25%');
});
