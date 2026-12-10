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

test('every invertebrate has a decodable standalone WebP portrait on disk',()=>{
  // Mirrors the catalog picker's lookup: the entry's portrait override or
  // the species ID, e.g. porcelain-crab -> neopetrolisthes-ohshimai.webp.
  const missing=[];
  for(const [type,entry] of Object.entries(invertebrates)){
    const filename=(entry.portrait||type)+'.webp';
    const webp=path.join(artDir,filename);
    if(!fs.existsSync(webp)||!isWebp(fs.readFileSync(webp)))missing.push(type+' ('+filename+')');
  }
  assert.deepEqual(missing,[],'missing or invalid invertebrate WebP portraits: '+missing.join(', '));
});
