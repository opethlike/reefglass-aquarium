'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {cancelingSearchComposition}=require('../Aquarium/search.js');

test('Escape during search IME composition is left to the input method',()=>{
  const search={id:'search-animals'};
  assert.equal(cancelingSearchComposition({key:'Escape',isComposing:true,target:search}),true);
});

test('Escape after composition ends still reaches the global handler',()=>{
  const search={id:'search-animals'};
  assert.equal(cancelingSearchComposition({key:'Escape',isComposing:false,target:search}),false);
});

test('only the animal search field is exempt during composition',()=>{
  assert.equal(cancelingSearchComposition({key:'Escape',isComposing:true,target:{id:'reef-mode'}}),false);
  assert.equal(cancelingSearchComposition({key:'Escape',isComposing:true,target:{id:'search-animals'}}),true);
});

test('non-Escape keys never count as a composition escape',()=>{
  assert.equal(cancelingSearchComposition({key:'Enter',isComposing:true,target:{id:'search-animals'}}),false);
  assert.equal(cancelingSearchComposition({key:'Escape',isComposing:true,target:null}),false);
});
