'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const {Reef}=require('../Aquarium/tank.js');
const waterCode=readFileSync(join(__dirname,'../Aquarium/water.js'),'utf8');

function audioFixture(resume=()=>Promise.resolve()){
  const ramps=[],contexts=[];
  const encoded=Buffer.from([255,255,255,255]).toString('base64');
  const context={
    currentTime:12,destination:{},state:'running',resume,suspend:()=>Promise.resolve(),
    createGain:()=>({gain:{value:0,setTargetAtTime:(...args)=>ramps.push(args)},connect(){}}),
    createBuffer:(channels,length)=>({getChannelData:()=>new Float32Array(length)}),
    createBufferSource:()=>({connect(){},start(){}})
  };
  const sandbox={
    module:{exports:{}},require:()=>encoded,reefWaterRecording:encoded,atob,
    AudioContext:function(){contexts.push(context);return context;},
    setTimeout:()=>0,clearTimeout(){}
  };
  vm.runInNewContext(waterCode,sandbox);
  return {...sandbox.module.exports,ramps,contexts};
}

test('volume curve is bounded, monotonic, and quieter at intermediate levels',()=>{
  const {volumeToGain}=audioFixture();
  assert.equal(typeof volumeToGain,'function');
  assert.equal(volumeToGain(0),0);
  assert.equal(volumeToGain(1),1);
  assert.ok(volumeToGain(.5)>0&&volumeToGain(.5)<.5);
  for(let i=1;i<=100;i++)assert.ok(volumeToGain(i/100)>=volumeToGain((i-1)/100));
  assert.equal(volumeToGain(-1),0);
  assert.equal(volumeToGain(2),1);
  for(const value of [NaN,Infinity,-Infinity,undefined,null,'0.5'])assert.ok(Number.isFinite(volumeToGain(value)));
});

test('volume preference restores, clamps, and upgrades legacy saves',()=>{
  const saved=Reef.fresh();
  assert.equal(saved.waterVolume,1);
  delete saved.waterVolume;
  assert.equal(Reef.restore(saved).waterVolume,1);
  for(const [input,expected] of [[0,0],[.25,.25],[1,1],[-1,0],[2,1],[NaN,1],[Infinity,1],[null,1],['0.25',1]]){
    const restored=Reef.restore({...saved,waterVolume:input});
    assert.equal(restored.waterVolume,expected,String(input));
    assert.deepEqual(Reef.restore(JSON.parse(JSON.stringify(restored))),restored);
  }
});

test('volume changes preserve mute and unmute resumes at the selected level',async()=>{
  const {waterPlayer,volumeToGain,ramps,contexts}=audioFixture();
  const player=waterPlayer();
  assert.equal(typeof player.setVolume,'function');
  player.setVolume(.25);
  assert.equal(contexts.length,0,'moving the slider does not start audio');
  await player.set(true);
  assert.equal(ramps.at(-1)[0],volumeToGain(.25));
  player.setVolume(.4);
  assert.deepEqual(ramps.at(-1),[volumeToGain(.4),12,.08]);
  await player.set(false);
  player.setVolume(.2);
  assert.equal(ramps.at(-1)[0],0,'moving the slider while muted stays silent');
  await player.set(true);
  assert.equal(ramps.at(-1)[0],volumeToGain(.2));
  player.setVolume(NaN);
  assert.ok(Number.isFinite(ramps.at(-1)[0]));
});

test('volume selected during lazy startup is used when audio becomes ready',async()=>{
  let resume;
  const fixture=audioFixture(()=>new Promise(resolve=>{resume=resolve;}));
  const player=fixture.waterPlayer();
  assert.equal(typeof player.setVolume,'function');
  const starting=player.set(true);
  player.setVolume(.15);
  resume();
  await starting;
  assert.equal(fixture.ramps.at(-1)[0],fixture.volumeToGain(.15));
});
