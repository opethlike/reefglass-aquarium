'use strict';
const normalizeAnimalSearch=text=>text.toLowerCase().normalize('NFD')
  .replace(/(\p{Script=Latin})\p{M}+/gu,'$1')
  .replace(/['’]/g,'').replace(/[-‐‑–—]/g,' ').replace(/\s+/g,' ').trim();
const residentTypeSet=(fish=[],inverts=[])=>new Set(
  [...fish,...inverts].map(animal=>animal.type).filter(Boolean)
);
const matchesRating=(animal,rating)=>!rating || (rating==='Unrated'
  ? animal.rating!=='Yes' && animal.rating!=='With Caution'
  : animal.rating===rating);
const filterByRating=(types,animals,rating)=>types.filter(type=>matchesRating(animals[type],rating));
if(typeof module!=='undefined'){
  module.exports=normalizeAnimalSearch;
  module.exports.residentTypeSet=residentTypeSet;
  module.exports.matchesRating=matchesRating;
  module.exports.filterByRating=filterByRating;
}
