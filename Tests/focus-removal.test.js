'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {handleCardClick}=require('../Aquarium/focus.js');
function fixture({focused=true,keyboard=true,outcome='removed',removeClass=true}={}) {
  const calls=[],changes=[]; let removeCalls=0;
  const button={isConnected:true,disabled:false,classList:{contains:name=>name==='remove'&&removeClass},closest:()=>({dataset:{type:'ocellaris'}})};
  const target={focus:options=>{assert.equal(removeCalls,1,'removal must run before focus is restored');calls.push(options);}};
  const change=(type,add)=>{changes.push([type,add]);removeCalls++;if(outcome==='removed')button.isConnected=false;if(outcome==='disabled')button.disabled=true;};
  const result=handleCardClick(button,focused?button:{},keyboard,target,change);
  return {calls,changes,result,button,removeCalls};
}
test('the actual card-click handler restores focus after keyboard removal',()=>{
  const {calls,changes,result,removeCalls}=fixture();
  assert.equal(removeCalls,1); assert.deepEqual(changes,[['ocellaris',false]]);
  assert.equal(result,true); assert.deepEqual(calls,[{preventScroll:true}]);
});
test('keyboard removal restores focus when the connected Remove button becomes disabled',()=>{
  const {calls,result,button}=fixture({outcome:'disabled'});
  assert.equal(button.disabled,true); assert.equal(result,true); assert.deepEqual(calls,[{preventScroll:true}]);
});
test('focus stays on a connected and usable button when other residents remain',()=>{
  const {calls,result,button,removeCalls}=fixture({outcome:'unchanged'});
  assert.equal(removeCalls,1); assert.equal(result,false); assert.equal(button.isConnected,true); assert.deepEqual(calls,[]);
});
test('pointer activation and an unfocused button do not steal focus',()=>{
  const pointer=fixture({keyboard:false}),unfocused=fixture({focused:false});
  assert.equal(pointer.result,false); assert.equal(unfocused.result,false);
  assert.deepEqual(pointer.calls,[]); assert.deepEqual(unfocused.calls,[]);
});
test('a non-Remove click still adds the selected species',()=>{
  const {changes,calls,result}=fixture({removeClass:false});
  assert.deepEqual(changes,[['ocellaris',true]]); assert.equal(result,false); assert.deepEqual(calls,[]);
});
test('focus restoration runs after a removal callback throws and preserves its error',()=>{
  const calls=[],button={isConnected:true,disabled:false,classList:{contains:()=>true},closest:()=>({dataset:{type:'ocellaris'}})};let removeCalls=0;
  assert.throws(()=>handleCardClick(button,button,true,{focus:options=>{assert.equal(removeCalls,1);calls.push(options);}},()=>{removeCalls++;button.disabled=true;throw new Error('redraw failed');}),/redraw failed/);
  assert.deepEqual(calls,[{preventScroll:true}]);
});
test('the helper script is present outside comments and loads before app.js',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','Aquarium','index.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  const scripts=[...html.matchAll(/<script\s+src="([^"]+)"\s*>/g)].map(match=>match[1]);
  const focusIndex=scripts.indexOf('focus.js?v=reefglass-20261210'),appIndex=scripts.indexOf('app.js?v=reefglass-20261210');
  assert.notEqual(focusIndex,-1,'focus.js script element must exist');
  assert.notEqual(appIndex,-1,'app.js script element must exist');
  assert.ok(focusIndex<appIndex,'focus.js must load before app.js');
  const app=fs.readFileSync(path.join(__dirname,'..','Aquarium','app.js'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  assert.match(app,/\$\('cards'\)\.addEventListener\('click',[\s\S]*?focusApi\.handleCardClick\(button,document\.activeElement,e\.detail===0,\$\('show-residents'\),change\)/);
  assert.match(app,/else change\(type,!button\.classList\.contains\('remove'\)\)/);
});
