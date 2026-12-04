'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {species,invertebrates}=require('../Aquarium/tank.js');
const normalize=require('../Aquarium/search.js');

test('collection queries match species despite spaces, punctuation and accents',()=>{
  for(const [query,animal] of [
    ['  blue  tang ',species['blue-tang']],
    ['blue - green',species['chromis']],
    ['blúe táng',species['blue-tang']],
    ['blue—green',species['chromis']],
    ['blue‑green',species['chromis']],
    ['Haddons  Carpet',invertebrates['haddons-carpet']]
  ]){
    assert.ok(animal,query);
    assert.ok(normalize(animal.name+' '+animal.latin).includes(normalize(query)),query);
  }
  assert.equal(normalize('Angelfísh'),'angelfish');
  assert.equal(normalize('cafe\u0301'),'cafe');
  assert.equal(normalize('blue—green'),'blue green');
  assert.equal(normalize('blue‑green'),'blue green');
});
