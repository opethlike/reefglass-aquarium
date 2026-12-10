'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {species,invertebrates}=require('../Aquarium/tank.js');
const {filterByRating}=require('../Aquarium/search.js');
const animals={...species,...invertebrates},allTypes=Object.keys(animals);
test('Unrated selection returns unrated fish and excludes compatible and caution-rated fish',()=>{
  const visible=filterByRating(allTypes,animals,'Unrated');
  assert.ok(visible.includes('green-mandarin')); assert.ok(!visible.includes('blue-tang')); assert.ok(!visible.includes('flame'));
});
test('Unrated selection also filters invertebrates',()=>{
  const visible=filterByRating(allTypes,animals,'Unrated');
  assert.ok(visible.includes('condy')); assert.ok(!visible.includes('porcelain-crab')); assert.ok(!visible.includes('maxima-clam'));
});
test('All, Reef compatible, and Reef with caution preserve their existing results',()=>{
  const all=filterByRating(allTypes,animals,''),compatible=filterByRating(allTypes,animals,'Yes'),caution=filterByRating(allTypes,animals,'With Caution');
  assert.deepEqual(all,allTypes); assert.ok(compatible.includes('blue-tang')); assert.ok(!compatible.includes('flame'));
  assert.ok(caution.includes('flame')); assert.ok(!caution.includes('blue-tang'));
});
test('Unrated is a child of the compatibility dropdown and app.js uses the tested filter',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','Aquarium','index.html'),'utf8');
  const select=html.match(/<select\b[^>]*id=["']reef-rating["'][^>]*>([\s\S]*?)<\/select>/);
  assert.ok(select,'#reef-rating select must exist');
  assert.match(select[1],/<option value="Unrated">Unrated<\/option>/);
  const app=fs.readFileSync(path.join(__dirname,'..','Aquarium','app.js'),'utf8');
  assert.match(app,/matches=filterByRating\(matches,animals,\$\('reef-rating'\)\.value\)/);
  assert.match(html,/src="search\.js\?v=reefglass-20261210"/);
  assert.match(html,/src="app\.js\?v=reefglass-20261210"/);
  const readme=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
  assert.doesNotMatch(readme,/#107/);
});
