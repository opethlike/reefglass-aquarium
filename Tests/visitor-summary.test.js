'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Reef,species,invertebrates}=require('../Aquarium/tank.js');

const label=a=>a.name+(a.latin?' ('+a.latin+')':'');
const empty='Who’s visiting? Nobody yet. Visitors are listed here as they arrive.';

test('the visitor list is hidden while My Reef is shown',()=>{
  const reef=Reef.fresh();
  const fishType=Object.keys(species)[0];
  reef.fish.push({type:fishType,born:0});
  assert.equal(Reef.visitorSummary(reef),null);
});

test('a Drifting Reef with no visitors says so',()=>{
  const reef=Reef.fresh();
  Reef.setDrift(reef,true);
  assert.equal(Reef.visitorSummary(reef),empty);
});

test('visitors are named with common and scientific names, counted, and marked when leaving',()=>{
  const reef=Reef.fresh();
  Reef.setDrift(reef,true);
  const [fishType]=Object.keys(species);
  const [invType]=Object.keys(invertebrates);
  const fish=species[fishType],inv=invertebrates[invType];
  assert.ok(fish.latin,'catalog fish has a scientific name');
  reef.drift.fish.push({type:fishType,born:0},{type:fishType,born:0},{type:fishType,born:0,leaveAt:5});
  reef.drift.inverts.push({type:invType,born:0});
  assert.equal(Reef.visitorSummary(reef),
    'Who’s visiting? '+[label(fish)+' ×2',label(fish)+' (leaving)',label(inv)].join(' · '));
});
