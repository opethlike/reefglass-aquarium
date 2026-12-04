'use strict';
const normalizeAnimalSearch=text=>text.toLowerCase().normalize('NFD')
  .replace(/(\p{Script=Latin})\p{M}+/gu,'$1')
  .replace(/['’]/g,'').replace(/[-‐‑–—]/g,' ').replace(/\s+/g,' ').trim();
if(typeof module!=='undefined')module.exports=normalizeAnimalSearch;
