'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {species,invertebrates}=require('../Aquarium/tank.js');

const sizes=fs.readFileSync(path.join(__dirname,'..','SIZES.md'),'utf8');
for(const [heading,animals] of [['Fish lengths',species],['Invertebrates',invertebrates]]){
  test(`SIZES.md: ${heading} match the model`,()=>{
    const section=sizes.split(/^## /m).find(part=>part.split(/\r?\n/,1)[0]===heading);
    assert.ok(section,`Missing section: ${heading}`);
    const rows=section.split(/\r?\n/).filter(line=>line.trimStart().startsWith('|')).slice(2);
    assert.ok(rows.length,`Missing measurements in ${heading}`);

    for(const row of rows){
      const [,name,measurement]=row.split('|').map(cell=>cell.trim());
      const animal=Object.values(animals).find(entry=>entry.name===name);
      assert.ok(animal,`Unknown animal: ${name}`);
      const cm=/(?:^|\s)(\d+(?:\.\d+)?)\s+cm\b/.exec(measurement);
      assert.ok(cm,`Missing centimeter measurement for ${name}: ${measurement}`);
      assert.equal(Number(cm[1]),animal.cm,`${name}: SIZES.md says ${measurement}, model is ${animal.cm} cm`);
    }
  });
}
