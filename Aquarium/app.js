'use strict';

const $=id=>document.getElementById(id);
const icons={
  reef:'M12 22V8m0 8c-3 0-5-2-5-5V8m5 5c4 0 6-3 6-6V4M7 12c-3 0-4-2-4-5m9 4c-2 0-3-2-3-4V4m9 5c3 0 4-2 4-4m-10 3c2 0 3-2 3-4V2m-3 18c-3 0-6 0-8 2m8-2c3 0 6 0 8 2',
  desktop:'M3 4h18v13H3zM12 17v4m-5 0h10',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',
  shrink:'M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5',eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 .01 0',
  close:'M6 6l12 12M6 18L18 6',plus:'M12 5v14M5 12h14',
  speaker:'M3 9h4l5-4v14l-5-4H3zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6',
  volume:'M4 7h10m4 0h2M4 17h2m4 0h10M14 4v6M8 14v6'
};
const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
const host=window.webkit?.messageHandlers?.tank;
const phone=window.reefPlatform==='iphone';
const post=(type,value)=>host?.postMessage({type,value});
document.body.classList.toggle('native',!!host&&!phone);
document.body.classList.toggle('phone',phone);
$('desktop').hidden=!host||phone;$('full').hidden=phone;
$('tank-transfer').hidden=!!host;
$('privacy').hidden=!phone;
$('privacy').onclick=()=>post('privacy',null);
if(host&&!phone)post('catalog',Object.entries(animals).map(([type,s])=>({type,name:s.name,group:species[type]?'fish':'invertebrate'})));
let trafficHidden;
function traffic(hide){if(trafficHidden!==hide){trafficHidden=hide;post('immersive',hide);}}
let data=window.savedTank;
if(!host)try{data=JSON.parse(localStorage.getItem('reefglass-display-v2'));}catch{}
const state=Reef.restore(data);
let previewing = false
const sharedHash = !host && location.hash.startsWith('#reef=') ? location.hash : ''
if(sharedHash){
  previewing=true
  readSharedReef(sharedHash).then(shared =>{
    if(!shared){
      previewing=false
      history.replaceState(null,'',location.pathname+location.search)
      notify('That shared reef link could not be opened.',6000)
      return
    }

    const {desktop,waterSound,waterVolume,...rest}= shared
    Object.assign(state,rest)
    $('shared-text').textContent='Viewing a shared reef ('+state.fish.length+' fish. '+state.inverts.length+(state.inverts.length===1?' invert)':' inverts)')
    $('shared-banner').hidden=false
    scene?.draw()
    refresh()
  })
}
async function readSharedReef(hash){
  try{
    return decodeReef(await unpackText(hash.slice('#reef='.length)))}
  catch{
      return null
  }
}
$('shared-save').onclick=()=>{
  previewing=false
  history.replaceState(null,'',location.pathname+location.search)
  $('shared-banner').hidden=true
  save()
  notify('Shared reef is saved to my Reef')
}
$('shared-back').onclick=()=>{
  history.replaceState(null,'',location.pathname+location.search)
  location.reload()
}
$('share-reef').hidden=!!host
$('share-reef').onclick=async()=>{
  updateClock()
  let link
  try{
    link = location.origin + location.pathname+"#reef="+await packText(encodeReef(state))
  }
  catch{
    notify('Could not create a reef link. Please try again.')
    return
  }
  try{
    await navigator.clipboard.writeText(link)
  }
  catch{
    prompt('copy this link:',link)
    return
  }
  notify('Reef link is copied')
}
let scene, quiet=false, desktop=false, idleTimer,toastTimer,desktopTimer;
let saveFailed=false;
// WebKit can suspend animation behind the desktop or lock screen. Sampling
// elapsed session time on draw, interaction and save keeps growth independent
// of frame rate, with no wall-clock catch-up while the app was closed.
let clockSample=performance.now();
let sessionActive=true;
function updateClock(){
  const now=performance.now();if(sessionActive)state.time+=(now-clockSample)/1000;clockSample=now;
}
window.reefSnapshot=()=>{updateClock();return JSON.stringify(state);};
function save(){
  if(previewing) return
  const json=window.reefSnapshot();
  if(host){post('save',json);return;}
  let failed=false;
  try{localStorage.setItem('reefglass-display-v2',json);}catch{failed=true;}
  if(failed!==saveFailed){
    saveFailed=failed;
    $('save-warning').textContent=failed?'The browser could not save your reef. Changes will last only for this session.':'';
  }
}
function notify(text,duration=2300){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,duration);
}
const water=waterPlayer();
function showSound(){
  const button=$('water-sound'),on=state.waterSound;
  button.innerHTML='<i>'+svg(on?'speaker':'muted')+'</i>';
  button.setAttribute('aria-pressed',String(on));button.title=(on?'Mute':'Turn on')+' ocean waves';
  const percent=Math.round(state.waterVolume*100);
  $('water-volume').value=percent;
  $('water-volume').setAttribute('aria-valuetext',percent+'%');
  $('water-volume-value').textContent=percent+'%';
  water.setVolume(state.waterVolume);
  post('waterSound',on);
}
window.reefSetWaterSound=async on=>{
  state.waterSound=on;showSound();save();
  try{await water.set(on);}
  catch{if(on && state.waterSound){
    state.waterSound=false;water.set(false).catch(()=>{});showSound();save();notify('Ocean waves could not start.');
  }}
};
$('water-sound').onclick=()=>window.reefSetWaterSound(!state.waterSound);
// Touch screens have no hover, so this button opens the volume popover without touching waves.
// The popover is visible when opened by this button, hovered, or when its slider has focus.
const volumeButton=$('water-volume-toggle'),volumeControl=volumeButton.parentElement,volumeSlider=$('water-volume');
let volumeOpen=false,volumeHovered=false,volumeFocused=false;
function syncVolume(){
  volumeControl.classList.toggle('open',volumeOpen);
  volumeButton.setAttribute('aria-expanded',String(volumeOpen||volumeHovered||volumeFocused));
  volumeButton.title=(volumeOpen?'Hide':'Show')+' ocean volume';
}
volumeButton.onclick=()=>{volumeOpen=!volumeOpen;syncVolume();};
volumeControl.addEventListener('mouseenter',()=>{volumeHovered=true;syncVolume();});
volumeControl.addEventListener('mouseleave',()=>{volumeHovered=false;syncVolume();});
volumeSlider.addEventListener('focus',()=>{volumeFocused=true;syncVolume();});
volumeSlider.addEventListener('blur',()=>{volumeFocused=false;syncVolume();});
window.addEventListener('pointerdown',e=>{
  if(volumeOpen&&!volumeControl.contains(e.target)){volumeOpen=false;syncVolume();}
});
$('water-volume').oninput=e=>{
  const level=Number(e.target.value)/100;
  state.waterVolume=Number.isFinite(level)?Math.max(0,Math.min(1,level)):1;
  showSound();save();wake();
};
showSound();
if(state.waterSound){
  // A browser preview may require a gesture to resume a saved preference.
  if(host)window.reefSetWaterSound(true);
  else for(const event of ['pointerdown','keydown'])window.addEventListener(event,()=>{
    if(state.waterSound && !water.playing)water.set(true).catch(()=>{});
  },{once:true});
}
let group='fish',stage='mature',residentsOnly=false;
$('growth-note').textContent='Young fish grow to adult size over '+Reef.growthSeconds/3600+' hours while the reef runs.';
const searchable=Object.fromEntries(Object.entries(animals).map(([id,a])=>[id,normalizeAnimalSearch(a.name+' '+a.latin)]));
const pageSize=32;
let matches=[],page=0,lastFilter,lastView;
function refresh(){
  const reef=state.drift??state;
  $('population').textContent=state.drift && !reef.fish.length && !reef.inverts.length?'Awaiting the first visitor':
    reef.fish.length+' fish · '+reef.inverts.length+(reef.inverts.length===1?' invertebrate':' invertebrates');
  $('collection-total').textContent=$('population').textContent;
  const query=normalizeAnimalSearch($('search-animals').value);
  const residentTypes=new Set([...reef.fish,...reef.inverts].map(animal=>animal.type).filter(Boolean));
  const residentKey=residentsOnly?[...residentTypes].sort().join(','):'';
  const filterKey=[group,query,$('reef-rating').value,residentsOnly,residentKey].join('|');
  const filterChanged=filterKey!==lastFilter;
  if(filterChanged){
    page=0;lastFilter=filterKey;
    matches=Object.keys(animals).filter(type=>{
      const animal=animals[type];
      return !!species[type]===(group==='fish') && (!residentsOnly || residentTypes.has(type)) &&
        searchable[type].includes(query) &&
        (!$('reef-rating').value || animal.rating===$('reef-rating').value);
    });
  }
  const viewKey=filterKey+'|'+page;
  if(viewKey!==lastView){
    lastView=viewKey;
    const fragment=document.createDocumentFragment();
    for(const type of matches.slice(page*pageSize,(page+1)*pageSize)){
      const card=$('animal-card').content.firstElementChild.cloneNode(true),animal=animals[type];
      card.dataset.type=type;
      card.querySelector('.fish-name').textContent=animal.name;
      card.querySelector('.latin').textContent=animal.latin;
      const rating=animal.rating==='With Caution'?'Reef with caution':
        animal.rating==='Yes'?'Reef compatible':'Unrated';
      card.querySelector('.rating').textContent=animal.source?rating+' · LiveAquaria':rating;
      fragment.append(card);
    }
    $('cards').replaceChildren(fragment);
    if(filterChanged)$('library').scrollTop=0;
  }
  $('pages').hidden=matches.length<=pageSize;
  $('previous-page').disabled=page===0;
  $('next-page').disabled=(page+1)*pageSize>=matches.length;
  const pageCount=(page+1)+' / '+Math.ceil(matches.length/pageSize);
  if($('page-count').textContent!==pageCount)$('page-count').textContent=pageCount;

  document.querySelectorAll('.card').forEach(el=>{
    const type=el.dataset.type,isFish=!!species[type],list=isFish?state.fish:state.inverts;
    const residents=list.filter(f=>f.type===type && (!isFish || Reef.stageAt(f,state.time)===stage)),n=residents.length;

    const count=el.querySelector('.count');
    count.textContent=n+(isFish?' '+stage:' in reef');
    if(isFish && stage==='young' && n){
      const sizes=residents.map(f=>Number(Reef.currentLength(f,state.time).toFixed(1)));
      const lo=Math.min(...sizes),hi=Math.max(...sizes);
      count.textContent+=' · '+lo+(lo===hi?'':'–'+hi)+' cm';
    }
    const image=el.querySelector('img'),preview=stage==='young' && isFish && scene?.youngPortrait(type);
    if(image.dataset.young!==String(!!preview)){
      image.src=preview||'Art/'+(animals[type].portrait||type)+'.webp';image.dataset.young=String(!!preview);
    }
    el.querySelector('.measure').textContent=isFish?Reef.lengthCm(type,stage)+' cm':animals[type].cm+' cm '+animals[type].measure;
    const who=(isFish?stage+' ':'')+animals[type].name;
    el.querySelector('.add').setAttribute('aria-label','Add '+who);
    el.querySelector('.plus').setAttribute('aria-label','Add another '+who);
    el.querySelector('.remove').setAttribute('aria-label','Remove one '+who);
    el.querySelector('.remove').disabled=!n;
  });
  const noMatches=$('no-matches');
  if(matches.length){noMatches.hidden=true;noMatches.textContent='';}
  else{
    noMatches.hidden=false;
    const message=residentsOnly?'No residents match these filters.':'No matching species.';
    if(noMatches.textContent!==message)requestAnimationFrame(()=>{if(!noMatches.hidden)noMatches.textContent=message;});
  }
  $('life-stage').hidden=group!=='fish';
  $('growth-note').hidden=group!=='fish' || stage!=='young';
  for(const id of ['young','mature'])$(id).setAttribute('aria-pressed',String(id===stage));
  $('show-fish').setAttribute('aria-pressed',String(group==='fish'));
  $('show-inverts').setAttribute('aria-pressed',String(group==='inverts'));
  $('show-residents').setAttribute('aria-pressed',String(residentsOnly));
}
function change(type,adding,age=stage){
  if(state.drift || !Object.hasOwn(animals,type))return;
  updateClock();
  if(adding){
    const hasSpace=species[type]?state.fish.length<Reef.limit:state.inverts.length<Reef.invertLimit;
    const risks=hasSpace?Reef.predationWarnings(state,type,age):[];
    if(risks.length){
      const message=risks.join('\n')+'\n\nAdd '+animals[type].name+' to this reef?';
      if(!window.confirm(message))return;
    }
  }
  const done=adding?Reef.add(state,type,age):Reef.remove(state,type,age);
  if(!done){
    if(adding)notify(species[type]?'The reef holds '+Reef.limit+' fish.':'All '+Reef.invertLimit+' reef spots are occupied.');
    return;
  }
  refresh();scene?.draw();save();
  if(adding && scene)scene.loadArt(type).then(scene.draw).catch(()=>notify('The artwork for '+animals[type].name+' could not be opened.'));
  const label=species[type]?(age==='young'?'Young ':'Mature '):'';
  notify(label+animals[type].name+(adding?' added':' removed'));
}
window.reefAddFish=(type,age='mature')=>change(type,true,age);
$('reef-rating').onchange=refresh;
for(const [id,step] of [['previous-page',-1],['next-page',1]])$(id).onclick=()=>{
  const button=$(id),opposite=$(id==='next-page'?'previous-page':'next-page');
  const pressedWasFocused=document.activeElement===button;
  page+=step;refresh();$('library').scrollTop=0;
  if(pressedWasFocused&&button.disabled&&!opposite.disabled)opposite.focus({preventScroll:true});
};
$('search-animals').oninput=refresh;
$('show-residents').onclick=()=>{residentsOnly=!residentsOnly;refresh();};
for(const [id,next] of [['show-fish','fish'],['show-inverts','inverts']])$(id).onclick=()=>{
  if(group===next)return;
  group=next;$('search-animals').value='';$('library').scrollTop=0;refresh();
};
for(const id of ['young','mature'])$(id).onclick=()=>{stage=id;refresh();};
$('cards').addEventListener('click',e=>{
  const button=e.target.closest('button');if(button)change(button.closest('.card').dataset.type,!button.classList.contains('remove'));
});
function wake(){
  clearTimeout(idleTimer);document.body.classList.remove('idle');
  if(!quiet&&!desktop)traffic(false);
  idleTimer=setTimeout(()=>{
    if(!quiet&&!desktop&&$('library').hidden&&!document.querySelector('button:focus-visible,select:focus-visible,.sound-control:focus-within')&&!document.querySelector('button:hover,select:hover,.sound-control:hover')&&!document.activeElement?.matches('select')){
      document.body.classList.add('idle');traffic(true);
    }
  },6700);
}
function library(open){
  if(open && state.drift)return;
  $('library').hidden=!open;$('picker').setAttribute('aria-expanded',String(open));wake();
  if(open){updateClock();refresh();$('close').focus({preventScroll:true});}
}
const maxImportBytes=512*1024;
function exportTank(){
  if(host)return;
  const json=window.reefSnapshot();
  const date=new Date().toISOString().slice(0,10);
  const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  try{
    const link=document.createElement('a');
    link.href=url;link.download='reefglass-tank-'+date+'.json';
    link.click();
  }finally{
    URL.revokeObjectURL(url);
  }
  notify('Reef exported.');
}
async function importTankFile(file){
  if(!file || host)return;
  if(file.size>maxImportBytes){notify('That file is too large to be a Reefglass save.',4000);return;}
  let text;
  try{text=await file.text();}catch{notify('The selected file could not be read.',4000);return;}
  const result=Reef.parseImport(text);
  if(!result.ok){notify(result.error,4000);return;}
  for(const key of Object.keys(state))delete state[key];
  Object.assign(state,result.tank);
  clockSample=performance.now();
  if(state.drift)library(false);
  showSound();showMode();
  scene?.draw();scene?.loadResidents().then(scene.draw).catch(()=>notify('A reef portrait could not be opened.'));
  refresh();save();
  notify(result.skipped?'Reef imported ('+result.skipped+' skipped).':'Reef imported.');
}
$('export-tank').onclick=exportTank;
$('import-tank').onclick=()=>{$('import-file').value='';$('import-file').click();};
$('import-file').onchange=e=>importTankFile(e.target?.files?.[0]??$('import-file').files?.[0]);
function closeLibrary(){library(false);$('picker').focus();}
$('picker').onclick=()=>library($('library').hidden);$('close').onclick=closeLibrary;
function showMode(){
  const drift=!!state.drift;
  $('reef-mode').value=drift?'drift':'home';$('reef-title').textContent=drift?'Drifting Reef':'Coral Lagoon';
  $('picker').hidden=drift;post('drift',drift);refresh();
}
window.reefSetDrift=on=>{
  if(!!state.drift===on)return;
  updateClock();Reef.setDrift(state,on);library(false);showMode();
  scene?.draw();scene?.loadResidents().then(scene.draw).catch(()=>notify('A reef portrait could not be opened.'));
  save();
};
$('reef-mode').onchange=()=>window.reefSetDrift($('reef-mode').value==='drift');
$('wildlife').onclick=()=>{if(!desktop){if(!$('library').hidden)library(false);wake();}};
function setQuiet(on){
  quiet=on;library(false);document.body.classList.toggle('quiet',on);$('reveal').hidden=!on;
  traffic(on||desktop);if(!on)wake();
}
$('hide').onclick=()=>{const fromHide=document.activeElement===$('hide');setQuiet(true);if(fromHide)$('reveal').focus();};
$('reveal').onclick=()=>{const fromReveal=document.activeElement===$('reveal');setQuiet(false);if(fromReveal)$('hide').focus();};
window.fullscreenChanged=full=>{
  $('full').innerHTML='<i>'+svg(full?'shrink':'expand')+'</i>';$('full').setAttribute('aria-label',full?'Exit full screen':'Enter full screen');
};
function fullscreen(){if(phone)return;if(host)post('fullscreen',null);else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();}
$('full').onclick=fullscreen;document.addEventListener('fullscreenchange',()=>window.fullscreenChanged(!!document.fullscreenElement));
$('desktop').onclick=()=>post('desktop',true);
function updateVisitors(){
  if(!scene || !Reef.tickDrift(state))return;
  scene.loadResidents().catch(()=>notify('A visiting animal portrait could not be opened.'));
  refresh();save();
}
window.desktopChanged=on=>{
  desktop=on;state.desktop=on;document.body.classList.toggle('desktop',on);setQuiet(false);save();
  clearInterval(desktopTimer);
  // WebKit may stop drawing an obscured desktop while its ocean audio keeps playing.
  if(on)desktopTimer=setInterval(()=>{
    if(state.drift && performance.now()-clockSample>900){updateClock();updateVisitors();}
  },1500);
};
window.addEventListener('pointermove',()=>{if(!quiet&&!desktop)wake();},{passive:true});
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||desktop || (['INPUT','SELECT'].includes(e.target.tagName) && e.key!=='Escape'))return;
  if(!quiet)wake();
  if(e.key==='Escape'&&volumeOpen){volumeOpen=false;syncVolume();volumeButton.focus({preventScroll:true});}
  if(e.key==='Escape'){if(quiet)setQuiet(false);else if(!$('library').hidden)closeLibrary();}
  if(e.key.toLowerCase()==='h')setQuiet(!quiet);
  if(e.key.toLowerCase()==='f')fullscreen();
  if(e.key.toLowerCase()==='m'){
    window.reefSetWaterSound(!state.waterSound);
    notify(state.waterSound?'Ocean waves on.':'Ocean waves muted.');
  }
  if(e.key.toLowerCase()==='a'&&!state.drift&&$('library').hidden){setQuiet(false);library(true);}
});
window.addEventListener('pagehide',save);
let waterStage=$('reef');
if(phone){
  window.reefPhoneActivity=active=>{
    if(active===sessionActive)return;
    updateClock();sessionActive=active;
    if(active)wake();else save();
    if(state.waterSound)water.set(active).catch(()=>{});
  };
  document.addEventListener('visibilitychange',()=>window.reefPhoneActivity(!document.hidden));
  // The full aquascape remains within reach in portrait. Only the water pans.
  const viewport=document.createElement('div'),stage=document.createElement('div');
  viewport.className='reef-viewport';stage.className='reef-stage';
  $('backdrop').before(viewport);viewport.append(stage);stage.append($('backdrop'),$('wildlife'));
  const search=$('search-animals');
  search.enterKeyHint='search';
  search.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing){event.preventDefault();search.blur();}
  });
  let width=0;
  new ResizeObserver(()=>{
    if(viewport.clientWidth===width)return;
    width=viewport.clientWidth;viewport.scrollLeft=(stage.clientWidth-width)*.47;
  }).observe(viewport);
  const visible=window.visualViewport;
  if(visible){
    const keyboardInset=()=>document.body.style.setProperty('--keyboard-inset',
      Math.max(0,innerHeight-visible.height)+'px');
    visible.addEventListener('resize',keyboardInset);
    visible.addEventListener('scroll',keyboardInset);
  }
  waterStage=stage;
}else document.addEventListener('visibilitychange',save);
showMode();wake();
createScene(waterStage,state).then(s=>{
  scene=s;scene.loadResidents().catch(e=>notify(e.message));refresh();let previous=performance.now(),lastSave=previous,lastCollection=previous;
  function frame(now){
    requestAnimationFrame(frame);
    if(!sessionActive || now-previous<1000/30-1)return;
    updateClock();previous=now;
    updateVisitors();
    scene.draw();
    if(!$('library').hidden && now-lastCollection>=1000){refresh();lastCollection=now;}
    if(now-lastSave>45000){save();lastSave=now;}
  }
  requestAnimationFrame(frame);
  if(state.desktop && host)post('desktop',true);
  if(window.tankReadError)notify('The previous collection could not be read. A fresh reef is open.',6000);
}).catch(e=>notify('Unable to load the reef artwork. '+e.message,60000));
