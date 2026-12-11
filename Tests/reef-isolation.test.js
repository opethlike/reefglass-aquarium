'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Reef}=require('../Aquarium/tank.js');

test('two fresh reefs do not share tank state',()=>{
  const a=Reef.fresh(),b=Reef.fresh();

  // The containers and resident objects must be independent.
  assert.notEqual(a.fish,b.fish);
  assert.notEqual(a.inverts,b.inverts);
  assert.notEqual(a.fish[0],b.fish[0]);
  assert.notEqual(a.inverts[0],b.inverts[0]);

  // Remember the second tank's values before touching the first.
  const fishB=b.fish.map(f=>({...f}));
  const invertsB=b.inverts.map(f=>({...f}));

  // Mutate the first tank: resident data, a fish removal, an invert add.
  a.fish[0].born=99999;
  assert.equal(Reef.remove(a,'blue-tang'),true);
  assert.equal(Reef.add(a,'tuxedo-urchin'),true);
  assert.equal(a.fish.length,5);
  assert.equal(a.inverts.length,4);

  // The second tank keeps its own arrays and resident values.
  assert.equal(b.fish.length,6);
  assert.equal(b.inverts.length,3);
  assert.deepEqual(b.fish,fishB);
  assert.deepEqual(b.inverts,invertsB);
});
