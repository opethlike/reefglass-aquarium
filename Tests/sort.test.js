'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {species,invertebrates}=require('../Aquarium/tank.js');
const {sortByName,sortSmallestFirst,sortLargestFirst}=require('../Aquarium/sort.js');

const animals={...species,...invertebrates};
const sample=[
  {type:'b',name:'Banana',cm:8},
  {type:'a',name:'Apple',cm:20},
  {type:'c',name:'Cherry',cm:8},
  {type:'d',name:'Date',cm:3}
];
const names=list=>list.map(entry=>entry.name);
const types=list=>list.map(entry=>entry.type);

test('A to Z sorts by name',()=>{
  assert.deepEqual(names(sortByName(sample)),['Apple','Banana','Cherry','Date']);
});

test('smallest first sorts by size',()=>{
  assert.deepEqual(types(sortSmallestFirst(sample)),['d','b','c','a']);
});

test('largest first reverses size and keeps name order on ties',()=>{
  assert.deepEqual(types(sortLargestFirst(sample)),['a','b','c','d']);
});

test('sorting does not change the input',()=>{
  const copy=[...sample];
  sortByName(sample);
  sortSmallestFirst(sample);
  sortLargestFirst(sample);
  assert.deepEqual(sample,copy);
});

test('real catalog: every entry is in order',()=>{
  const all=Object.keys(animals).map(type=>({type,name:animals[type].name,cm:animals[type].cm}));
  assert.ok(all.length>0);

  const small=sortSmallestFirst(all);
  assert.equal(small.length,all.length);
  for(let i=1;i<small.length;i++) assert.ok(small[i-1].cm<=small[i].cm,`${small[i-1].type} before ${small[i].type}`);

  const large=sortLargestFirst(all);
  assert.equal(large.length,all.length);
  for(let i=1;i<large.length;i++) assert.ok(large[i-1].cm>=large[i].cm,`${large[i-1].type} before ${large[i].type}`);

  const alpha=sortByName(all);
  for(let i=1;i<alpha.length;i++) assert.ok(alpha[i-1].name.localeCompare(alpha[i].name)<=0,`${alpha[i-1].name} before ${alpha[i].name}`);
});