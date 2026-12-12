'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {species}=require('../Aquarium/tank.js');
const documentedPrey=require('../Aquarium/diets.js');

test('every diet record matches a fish in the species catalog',()=>{
  const scientificNames=new Set(Object.values(species).map(fish=>fish.latin));
  const unmatchedNames=Object.keys(documentedPrey).filter(name=>!scientificNames.has(name));

  assert.deepEqual(unmatchedNames,[],`diet records for unknown fish: ${unmatchedNames.join(', ')}`);
});
