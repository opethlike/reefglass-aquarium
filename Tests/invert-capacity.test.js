'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Reef}=require('../Aquarium/tank.js');

test('a full reef can reuse a freed invertebrate spot',()=>{
  const tank=Reef.fresh();
  const starters=tank.inverts.length;

  // Fill a fresh reef to its invertebrate capacity.
  while(tank.inverts.length<Reef.invertLimit)assert.equal(Reef.add(tank,'trochus'),true);
  assert.equal(tank.inverts.length,Reef.invertLimit);

  // At capacity the next animal is rejected and the tank is untouched.
  const full=JSON.parse(JSON.stringify(tank.inverts));
  assert.equal(Reef.add(tank,'trochus'),false);
  assert.deepEqual(tank.inverts,full);

  // Free one spot, then add a replacement of a different species.
  assert.equal(Reef.remove(tank,'trochus'),true);
  const occupiedAfterRemoval=new Set(tank.inverts.map(f=>f.site));
  const freedSite=full.find(f=>!occupiedAfterRemoval.has(f.site)).site;
  assert.equal(Reef.add(tank,'porcelain-crab'),true);
  assert.equal(tank.inverts.length,Reef.invertLimit);

  // The replacement took the freed site and every site stays distinct.
  const replacement=tank.inverts.find(f=>f.type==='porcelain-crab');
  assert.ok(replacement,'replacement porcelain crab is present');
  assert.equal(replacement.site,freedSite);
  assert.equal(new Set(tank.inverts.map(f=>f.site)).size,Reef.invertLimit);
});
