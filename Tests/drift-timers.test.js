'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Reef}=require('../Aquarium/tank.js');

const time=100;
const cases=[
  {name:'missing',drift:{},nextAt:time+3,nextInvertAt:time+10},
  {name:'null (JSON NaN/Infinity)',drift:{nextAt:null,nextInvertAt:null},nextAt:time+3,nextInvertAt:time+10},
  {name:'wrong type',drift:{nextAt:'125',nextInvertAt:'145'},nextAt:time+3,nextInvertAt:time+10},
  {name:'in-memory NaN',drift:{nextAt:NaN,nextInvertAt:NaN},nextAt:time+3,nextInvertAt:time+10},
  {name:'in-memory Infinity',drift:{nextAt:Infinity,nextInvertAt:-Infinity},nextAt:time+3,nextInvertAt:time+10},
  {name:'in the past',drift:{nextAt:50,nextInvertAt:50},nextAt:50,nextInvertAt:50},
  {name:'at cap',drift:{nextAt:time+60,nextInvertAt:time+90},nextAt:time+60,nextInvertAt:time+90},
  {name:'just over cap',drift:{nextAt:time+60.5,nextInvertAt:time+90.5},nextAt:time+60,nextInvertAt:time+90},
  {name:'in range',drift:{nextAt:time+25,nextInvertAt:time+45},nextAt:time+25,nextInvertAt:time+45},
];

for(const c of cases){
  test(`restore drift timers: ${c.name}`,()=>{
    const restored=Reef.restore({version:2,time,fish:[],drift:{fish:[],inverts:[],...c.drift}});
    assert.equal(restored.drift.nextAt,c.nextAt);
    assert.equal(restored.drift.nextInvertAt,c.nextInvertAt);
  });
}

test('restore without drift leaves drift undefined',()=>{
  const restored=Reef.restore({version:2,time,fish:[]});
  assert.equal(restored.drift,undefined);
});
