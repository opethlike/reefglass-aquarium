'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {invertebrates}=require('../Aquarium/tank.js');

const artDir=path.join(__dirname,'..','Aquarium','Art');

// A valid WebP starts with the RIFF container and a WEBP form type.
function isWebp(bytes){
  return bytes.length>12
    && bytes.toString('ascii',0,4)==='RIFF'
    && bytes.toString('ascii',8,12)==='WEBP';
}

// Mirrors the catalog picker lookup: the entry's portrait override or the
// species ID, resolved under Aquarium/Art/ with a .webp extension.
test('every invertebrate has a decodable standalone WebP on disk',()=>{
  const missing=[];
  for(const [type,entry] of Object.entries(invertebrates)){
    const name=(entry.portrait||type)+'.webp';
    const file=path.join(artDir,name);
    let ok=false;
    try{ok=isWebp(fs.readFileSync(file));}catch{}
    if(!ok)missing.push(type+' ('+name+')');
  }
  assert.deepEqual(missing,[],'missing or invalid WebP portraits: '+missing.join(', '));
});
