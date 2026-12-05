'use strict';

const byNameThenType=(a,b)=> a.name.localeCompare(b.name) || a.type.localeCompare(b.type);

function sortByName(entries){
    return [...entries].sort(byNameThenType)
}

function sortBySize(entries,direction){
    return [...entries].sort((a,b)=>direction*(a.cm-b.cm) || byNameThenType(a,b))
}

function sortSmallestFirst(entries){
  return sortBySize(entries,1);
}

function sortLargestFirst(entries){
  return sortBySize(entries,-1);
}

if(typeof module!=='undefined')module.exports={sortByName,sortSmallestFirst,sortLargestFirst};