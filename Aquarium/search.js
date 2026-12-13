'use strict';
const normalizeAnimalSearch=text=>text.toLowerCase().normalize('NFD')
  .replace(/(\p{Script=Latin})\p{M}+/gu,'$1')
  .replace(/['’]/g,'').replace(/[-‐‑–—]/g,' ').replace(/\s+/g,' ').trim();
const residentTypeSet=(fish=[],inverts=[])=>new Set(
  [...fish,...inverts].map(animal=>animal.type).filter(Boolean)
);
// The global Escape handler closes the Add animals drawer, but while the
// animal search reports an active input-method composition (a candidate
// list is open), Escape belongs to the IME: it cancels the composition and
// the drawer must stay open.
const cancelingSearchComposition=e=>!!e && e.key==='Escape' && e.isComposing===true &&
  !!e.target && e.target.id==='search-animals';
if(typeof module!=='undefined'){
  module.exports=normalizeAnimalSearch;
  module.exports.residentTypeSet=residentTypeSet;
  module.exports.cancelingSearchComposition=cancelingSearchComposition;
}
