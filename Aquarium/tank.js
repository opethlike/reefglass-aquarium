'use strict';

const tankWidthCm=300;
const species=Object.fromEntries([
  ['ocellaris','Ocellaris clownfish','Amphiprion ocellaris',11,'ocellaris'],
  ['blue-tang','Blue tang','Paracanthurus hepatus',31,'blue-tang'],
  ['yellow-tang','Yellow tang','Zebrasoma flavescens',20,'yellow-tang'],
  ['gramma','Royal gramma','Gramma loreto',8,'gramma'],
  ['cardinal','Banggai cardinalfish','Pterapogon kauderni',8.6,'cardinal'],
  ['flame','Flame angelfish','Centropyge loriculus',15,'flame'],
  ['powder-blue','Powder blue tang','Acanthurus leucosternon',19,'blue-tang'],
  ['purple-tang','Purple tang','Zebrasoma xanthurum',22,'yellow-tang'],
  ['convict-tang','Convict tang','Acanthurus triostegus',17,'blue-tang'],
  ['kole-tang','Kole tang','Ctenochaetus strigosus',18.9,'yellow-tang'],
  ['foxface','One-spot foxface','Siganus unimaculatus',24,'blue-tang'],
  ['copperband','Copperband butterflyfish','Chelmon rostratus',20,'yellow-tang'],
  ['coral-beauty','Coral beauty angelfish','Centropyge bispinosa',11.5,'flame'],
  ['bicolor-angel','Bicolor angelfish','Centropyge bicolor',15,'flame'],
  ['lemonpeel','Lemonpeel angelfish','Centropyge flavissima',14,'flame'],
  ['flameback','Flameback angelfish','Centropyge acanthops',8,'ocellaris'],
  ['lyretail','Lyretail anthias','Pseudanthias squamipinnis',7,'blue-tang'],
  ['chromis','Blue-green chromis','Chromis viridis',10,'blue-tang'],
  ['six-line','Six-line wrasse','Pseudocheilinus hexataenia',10,'flame'],
  ['orchid','Orchid dottyback','Pseudochromis fridmani',6.3,'gramma'],
  ['neon-goby','Neon goby','Elacatinus oceanops',5,'gramma'],
  ['watchman','Yellow watchman goby','Cryptocentrus cinctus',12.9,'gramma'],
  ['firefish','Firefish','Nemateleotris magnifica',9,'cardinal'],
  ['pajama','Pajama cardinalfish','Sphaeramia nematoptera',8.5,'cardinal'],
  ['tailspot-blenny','Tailspot blenny','Ecsenius stigmatura',6,'gramma'],
  ['bicolor-blenny','Bicolor blenny','Ecsenius bicolor',11,'gramma'],
  ['midas-blenny','Midas blenny','Ecsenius midas',13,'blue-tang'],
  ["green-mandarin", "Green mandarin", "Synchiropus splendidus", 8, "gramma"],
  ["spotted-mandarin", "Spotted mandarin", "Synchiropus picturatus", 7, "gramma"],
  ["scooter-dragonet", "Scooter dragonet", "Synchiropus ocellatus", 8, "gramma"],
  ["flame-hawkfish", "Flame hawkfish", "Neocirrhites armatus", 9, "flame"],
  ["longnose-hawkfish", "Longnose hawkfish", "Oxycirrhites typus", 12, "flame"],
  ["blue-dot-jawfish", "Blue dot jawfish", "Opistognathus rosenblatti", 10, "gramma"],
  ["yellowhead-jawfish", "Yellowhead jawfish", "Opistognathus aurifrons", 10, "gramma"],
  ["yellowtail-damsel", "Yellowtail damselfish", "Chrysiptera parasema", 7, "ocellaris"],
  ["azure-damsel", "Azure damselfish", "Chrysiptera hemicyanea", 7, "ocellaris"],
  ["yellow-wrasse", "Yellow wrasse", "Halichoeres chrysus", 12, "flame"],
  ["melanurus", "Melanurus wrasse", "Halichoeres melanurus", 12, "flame"],
  ["carpenters-flasher", "Carpenter’s flasher wrasse", "Paracheilinus carpenteri", 8, "flame"]
].map(([id,name,latin,cm,family])=>[id,{name,latin,cm,family}]));
const invertebrates={
  trochus:{name:'Banded trochus snail',motion:'graze',cm:5,measure:'shell'},
  'cleaner-shrimp':{name:'Skunk cleaner shrimp',motion:'shrimp',cm:6,measure:'body',bodyFraction:.71},
  'fire-shrimp':{name:'Blood fire shrimp',motion:'shrimp',cm:4,measure:'body',bodyFraction:.70},
  'scarlet-hermit':{name:'Scarlet reef hermit',motion:'scuttle',cm:3,measure:'span'},
  'tuxedo-urchin':{name:'Blue tuxedo urchin',motion:'graze',cm:5,measure:'test',bodyFraction:.88},
  'fromia-star':{name:'Orange Fromia sea star',motion:'star',cm:5,measure:'span'},
  'porcelain-crab':{name:'Porcelain anemone crab',portrait:'neopetrolisthes-ohshimai',motion:'scuttle',cm:7,measure:'span'},
  'maxima-clam':{name:'Maxima clam',motion:'clam',cm:20,measure:'shell'},
  'derasa-clam':{name:'Derasa clam',motion:'clam',cm:28,measure:'shell'},
  'crocea-clam':{name:'Crocea clam',motion:'clam',cm:13,measure:'shell'},
  'bubble-tip':{name:'Bubble-tip anemone',motion:'anemone',cm:22,measure:'span'},
  'rock-flower':{name:'Rock flower anemone',motion:'anemone',cm:10,measure:'span'},
  'long-tentacle':{name:'Long-tentacle anemone',motion:'anemone',cm:25,measure:'span'}
};
const catalogData=typeof module==='undefined'?reefCatalog:require('./catalog.js');
for(const [type,latin] of Object.entries(catalogData.invertNames))invertebrates[type].latin=latin;
for(const [type,name,latin,motion,cm,measure] of catalogData.inverts)
  invertebrates[type]={name,latin,cm,motion,measure};
for(const [type,name,latin,cm,group,motion,measure,,faceSlot,eyes] of catalogData.expansion){
  if(group==='fish')species[type]={name,latin,cm,family:motion,illustrated:true,faceSlot,eyes};
  else invertebrates[type]={name,latin,cm,motion,measure,illustrated:true};
}
const swimProfile=typeof module==='undefined'?reefSwimming:require('./swimming.js');
for(const animal of Object.values(species))animal.swim=swimProfile(animal.latin);
const animals={...species,...invertebrates};
for(const animal of Object.values(animals)){
  const entry=catalogData.references[animal.latin];
  if(entry)[animal.rating,animal.source]=entry;
}
const compareResidents=typeof module==='undefined'?findPredationWarnings:require('./predation.js');
const Reef = (() => {
  const limit=36, tau=Math.PI*2;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const noise=(seed,n)=>{const x=Math.sin(seed*12.987+n*48.19)*43758.5453;return x-Math.floor(x);};
  const growthSeconds=12*60*60;
  function fish(type,seed,born=-120,stage='mature',growthStart=born){
    return stage==='young'?{type,seed,born,stage,growthStart}:{type,seed,born,stage};
  }
  function lengthCm(type,stage){return Math.round(species[type].cm*(stage==='young'?5:10))/10;}
  function growth(f,t){
    return f.stage==='young'?clamp((t-(f.growthStart??f.born))/growthSeconds,0,1):1;
  }
  function stageAt(f,t){return growth(f,t)<1?'young':'mature';}
  function currentLength(f,t){
    const adult=species[f.type].cm;
    return adult-(adult-lengthCm(f.type,'young'))*(1-growth(f,t));
  }
  function fresh(){
    return {version:2,time:0,desktop:false,waterSound:false,waterVolume:1,inverts:starterSnails(),fish:[
      fish('ocellaris',.88),fish('ocellaris',.34),fish('blue-tang',.48),
      fish('gramma',.15),fish('yellow-tang',.84),fish('cardinal',.43)
    ]};
  }
  function restore(s){
    if (!s || s.version!==2 || !Number.isFinite(s.time) || s.time<0 || !Array.isArray(s.fish)) return fresh();
    const residents=s.fish.filter(f=>f && Object.hasOwn(species,f.type) && Number.isFinite(f.seed) && Number.isFinite(f.born)).slice(0,limit).map(f=>{
      // Previously fixed-size juveniles start growing from their saved size on upgrade.
      const start=Number.isFinite(f.growthStart)?clamp(f.growthStart,0,s.time):s.time;
      return fish(f.type,f.seed,f.born,f.stage==='young'?'young':'mature',start);
    });
    const inverts=Array.isArray(s.inverts)?[]:starterSnails();
    if(Array.isArray(s.inverts))for(const f of s.inverts){
      if(f && Object.hasOwn(invertebrates,f.type) && Number.isFinite(f.seed) && Number.isFinite(f.born) &&
        Number.isInteger(f.site) && sites[f.site] && !inverts.some(b=>b.site===f.site))inverts.push(f);
    }
    const tank={version:2,time:s.time,desktop:s.desktop===true,waterSound:s.waterSound===true,
      waterVolume:Number.isFinite(s.waterVolume)?clamp(s.waterVolume,0,1):1,fish:residents,inverts};
    if(Array.isArray(s.drift?.fish)){
      const visitors=s.drift.fish.filter(f=>f && visitorTypes.includes(f.type) && Number.isFinite(f.born) &&
        f.born<=s.time && Number.isFinite(f.seed) && f.seed>=0 && f.seed<=1).slice(0,maxVisitors).map(f=>{
        const v=fish(f.type,f.seed,f.born,f.stage==='young'?'young':'mature');
        v.visitor=true;
        if(Number.isFinite(f.leaveAt) && f.leaveAt>=f.born && f.leaveAt<=s.time)v.leaveAt=f.leaveAt;
        return v;
      });
      const crew=[];
      for(const f of Array.isArray(s.drift.inverts)?s.drift.inverts:[]){
        if(!f || !mobileInverts.includes(f.type) || !visitorSites.includes(f.site) || crew.some(b=>b.site===f.site) ||
          !Number.isFinite(f.seed) || f.seed<0 || f.seed>1 || !Number.isFinite(f.born) || f.born>s.time)continue;
        const v={type:f.type,site:f.site,seed:f.seed,born:f.born,visitor:true};
        if(Number.isFinite(f.leaveAt) && f.leaveAt>=f.born && f.leaveAt<=s.time)v.leaveAt=f.leaveAt;
        crew.push(v);if(crew.length===3)break;
      }
      tank.drift={fish:visitors,inverts:crew,nextAt:Number.isFinite(s.drift.nextAt)?Math.min(s.drift.nextAt,s.time+60):s.time+3,
        nextInvertAt:Number.isFinite(s.drift.nextInvertAt)?Math.min(s.drift.nextInvertAt,s.time+90):s.time+10};
    }
    return tank;
  }
  function parseImport(text){
    if(typeof text!=='string' || !text.trim())return {ok:false,error:'Tank file is empty.'};
    let s;
    try{s=JSON.parse(text);}catch{return {ok:false,error:'The selected file is not valid JSON.'};}
    if(!s || typeof s!=='object' || Array.isArray(s))return {ok:false,error:'Tank file must contain a JSON object.'};
    if(s.version!==2)return {ok:false,error:'Unsupported tank version (expected version 2).'};
    if(!Number.isFinite(s.time) || s.time<0)return {ok:false,error:'Tank file has an invalid clock time.'};
    if(!Array.isArray(s.fish))return {ok:false,error:'Tank file is missing a fish list.'};
    const tank=restore(s);
    const skipped=(s.fish.length-tank.fish.length)+
      (Array.isArray(s.inverts)?s.inverts.length-tank.inverts.length:0)+
      (Array.isArray(s.drift?.fish)?s.drift.fish.length-tank.drift.fish.length:0)+
      (Array.isArray(s.drift?.inverts)?s.drift.inverts.length-tank.drift.inverts.length:0);
    return {ok:true,tank,skipped};
  }
  function add(s,type,stage='mature'){
    if(Object.hasOwn(invertebrates,type)){
      const free=sites.map((_,i)=>i).filter(i=>!s.inverts.some(f=>f.site===i));
      if(!free.length)return false;
      s.inverts.push({type,seed:Math.random(),born:s.time,site:free[Math.floor(Math.random()*free.length)]});return true;
    }
    if(!Object.hasOwn(species,type) || s.fish.length>=limit)return false;
    let newcomer,best,score=-Infinity;
    // Release in the portion of the reef visible beside the collection.
    for(let i=0;i<24;i++){
      newcomer=fish(type,Math.random(),s.time,stage==='young'?'young':'mature');
      const p=location(newcomer,s.time);
      const clearance=Math.min(4,...s.fish.map(other=>{
        const q=location(other,s.time);
        return Math.hypot(p.x-q.x,(p.y-q.y)*.563,(p.depth-q.depth)*depthScale)*tankWidthCm/((lengthCm(type,stage)+currentLength(other,s.time))*.55);
      }));
      const rating=clearance-(p.depth>=reefDepth?4:0)-(p.x>.60?.6:0);
      if(rating>score){score=rating;best=newcomer;}
      if(rating>=1.5)break;
    }
    s.fish.push(best);return true;
  }
  function predationWarnings(s,type,stage='mature'){
    const animal=animals[type];
    const cm=species[type]?lengthCm(type,stage):animal.cm;
    const residents=s.fish.map(f=>({animal:species[f.type],cm:currentLength(f,s.time)}));
    for(const f of s.inverts)residents.push({animal:invertebrates[f.type],cm:invertebrates[f.type].cm});
    return compareResidents({animal,cm},residents);
  }
  function remove(s,type,stage){
    const residents=Object.hasOwn(invertebrates,type)?s.inverts:s.fish;
    const i=residents.map(f=>f.type===type && (!stage || !species[type] || stageAt(f,s.time)===stage)).lastIndexOf(true);
    if(i<0)return false;
    residents.splice(i,1);return true;
  }
  // Small, non-overlapping grazing patches on sand, ledges and coral shelves.
  const sites=[
    [.24,.865,.020,-.18],[.802,.903,.020,.20],[.508,.842,.015,.20],[.345,.945,.022,.05],
    [.647,.927,.023,.06],[.459,.968,.020,.05],[.895,.951,.021,.05],[.111,.868,.012,-.15],
    [.435,.751,.011,-.27],[.584,.845,.013,-.10],[.868,.685,.013,.11],[.946,.84,.014,-.19],
    [.768,.50,.011,.18],[.58,.418,.010,-.17],[.052,.729,.012,-.08],[.348,.577,.010,-.25]
  ];
  function starterSnails(){return [0,1,2].map(site=>({type:'trochus',seed:.13+site*.337,born:-120,site}));}
  function floorPose(f,t){
    const [x,y,reach,slope]=sites[f.site],animal=invertebrates[f.type],kind=animal.motion;
    const size=animal.cm/(animal.bodyFraction??1)/tankWidthCm/(1+.74*(.22-.43));
    const angle=Math.atan(slope*.563);
    if(kind==='anemone' || kind==='clam' || kind==='worm' || kind==='attached')return {x,y,angle,size,phase:t*.78+f.seed*34};
    const speed={shrimp:.075,scuttle:.072,graze:.020,star:.012}[kind];
    const cycle=t*speed*(.84+.3*f.seed)+f.seed*47;
    const phase=kind==='scuttle'?cycle+.67*Math.sin(cycle):cycle;
    const dx=reach*Math.sin(phase);
    const p={x:x+dx,y:y+dx*slope+.002*Math.sin(phase*1.8),angle:kind==='star'?angle+.19*Math.sin(phase):angle,
      size,phase:t*(kind==='shrimp'?2.3:3.7)+f.seed*34};
    if(f.visitor){
      const duration=crawlSeconds(f),q=f.leaveAt===undefined?(t-f.born)/duration:1-(t-f.leaveAt)/duration;
      if(q>=1)return p;
      const u=clamp(q,0,1),w=u*(2-u),edge=x<.5?-size*.62-.012:1+size*.62+.012;
      p.x=edge+(p.x-edge)*w;
      p.y=.945+(p.y-.945)*w+.01*Math.sin(w*Math.PI);
    }
    return p;
  }
  // Closed circuits in reef-image coordinates (x, y, depth away from the glass).
  // A fish changes sides of the reef in the open channel or inside the arch.
  const reefDepth=.47, depthScale=.31;
  const circuits={
    ocellaris:{seconds:37,points:[
      [.36,.475,.25],[.40,.48,.22],[.415,.47,.16],[.399,.449,.10],[.35,.396,.14],[.27,.32,.30],
      [.23,.315,.49],[.268,.34,.69],[.335,.395,.80],[.391,.445,.79],[.411,.456,.73],
      [.399,.45,.66],[.354,.416,.63],[.271,.36,.64],[.216,.33,.53],[.22,.352,.35],[.282,.42,.25]]},
    'blue-tang':{seconds:74,points:[
      [.26,.28,.17],[.47,.285,.073],[.67,.30,.10],[.744,.28,.13],[.77,.256,.19],
      [.746,.225,.26],[.65,.198,.27],[.408,.139,.23],[.244,.155,.46],[.31,.19,.71],
      [.48,.245,.76],[.567,.277,.76],[.607,.27,.735],[.623,.24,.715],
      [.602,.215,.651],[.53,.185,.645],[.40,.164,.66],[.27,.17,.65],[.16,.225,.51],[.16,.27,.27]]},
    'yellow-tang':{seconds:72,points:[
      [.24,.35,.20],[.48,.43,.10],[.69,.455,.12],[.766,.426,.155],[.792,.39,.22],
      [.76,.355,.285],[.65,.321,.28],[.399,.243,.25],[.251,.231,.46],[.27,.265,.68],
      [.38,.32,.77],[.48,.369,.79],[.525,.378,.77],[.548,.35,.71],[.528,.316,.64],
      [.46,.285,.61],[.28,.24,.66],[.15,.24,.57],[.125,.28,.34]]},
    gramma:{seconds:46,points:[
      [.55,.64,.12],[.519,.606,.115],[.502,.586,.165],[.509,.572,.225],[.542,.579,.255],
      [.594,.635,.21],[.642,.708,.30],[.639,.705,.49],[.647,.695,.69],
      [.705,.706,.79],[.751,.688,.83],[.777,.668,.80],[.779,.651,.745],[.756,.652,.685],
      [.688,.677,.68],[.646,.71,.67],[.628,.717,.56],[.621,.717,.39],[.601,.71,.22]]},
    cardinal:{seconds:50,points:[
      [.269,.45,.23],[.315,.425,.18],[.337,.39,.24],[.317,.34,.31],[.236,.307,.46],
      [.19,.336,.62],[.174,.469,.72],[.148,.563,.76],[.13,.545,.71],[.134,.451,.64],
      [.145,.349,.62],[.173,.279,.56],[.18,.298,.38],[.207,.399,.27]]},
    flame:{seconds:57,points:[
      [.31,.53,.22],[.48,.54,.13],[.585,.48,.12],[.628,.43,.16],[.643,.405,.22],
      [.62,.369,.28],[.52,.308,.28],[.351,.263,.28],[.252,.289,.48],[.279,.33,.70],
      [.378,.417,.79],[.438,.446,.80],[.468,.432,.76],[.477,.40,.70],[.452,.372,.64],
      [.37,.338,.64],[.245,.285,.67],[.195,.287,.51],[.20,.319,.32],[.234,.466,.26]]}
  };
  function spline(a,b,c,d,u){
    return (a+4*b+c+u*(3*(c-a)+u*(3*(a-2*b+c)+u*(d-a+3*(b-c)))))/6;
  }
  const ledges=[[.109,.715],[.177,.747],[.322,.694],[.46,.691],[.552,.569],[.754,.565],[.873,.668]];
  const sand=[[.238,.872],[.328,.91],[.435,.942],[.551,.913],[.662,.917],[.752,.95],[.863,.966]];
  const dens=[[.54,.80],[.692,.78],[.275,.77],[.831,.834]];
  const traits=new WeakMap();
  function swimTraits(f){
    let tr=traits.get(f);if(tr)return tr;
    const animal=species[f.type],mode=animal.swim;
    const a=noise(f.seed,1),b=noise(f.seed,2),c=noise(f.seed,3);
    const sites=mode.site==='sand'?sand:mode.site==='den'?dens:ledges;
    const [homeX,homeY]=mode.site==='host'?[.42,.525]:sites[Math.floor(a*sites.length)];
    const speciesPhase=[...f.type].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,0)%997/997*tau;
    const cadence=clamp((18/animal.cm)**.28,.68,1.48)*(.87+.23*c);
    tr={a,b,c,mode,homeX,homeY,speciesPhase,cadence,waypoints:[],period:(mode.seconds??10)*(.85+.35*b)};
    traits.set(f,tr);return tr;
  }
  const smooth=x=>x*x*(3-2*x);
  const angleBetween=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  function fromGlass(x,y,depth){
    const distance=1+.74*(depth-.43);
    return {x:.5+(x-.5)*distance,y:.40+(y-.40)*distance,depth};
  }
  function nearHome(f,t,tr){
    const {a,b,c,mode,homeX,homeY,period}=tr,id=mode.id;
    const body=currentLength(f,t)/tankWidthCm,depth=.135+.075*b;
    if(id==='moray'){
      // Extend from the surveyed cave lip and back into the same crevice.
      // Place the snout at the opening even when most of a long coil is hidden.
      const sign=b>.5?1:-1,z=.68+.04*c,q=t/(36+20*b)+a*61,n=Math.floor(q),u=q-n;
      const excursion=smooth(clamp(u/.31,0,1))*(1-smooth(clamp((u-.66)/.20,0,1)));
      const heading=(sign>0?0:Math.PI)+.18*Math.sin(t*.21+c*tau);
      const span=body*mode.span/(1+.74*(z-.43)),lip=sign>0?.563:.722;
      const reach=excursion*Math.min(.105,span*(.46+.25*noise(f.seed,n+37)));
      const x=lip+sign*(reach-.012)-span*(mode.spine[0].x-.5)*Math.cos(heading);
      const y=.699-mode.spine[0].y*span/.563-.006*excursion;
      return {...fromGlass(x,y,z),heading,posture:0,travel:q,drive:.13+.50*Math.sin(excursion*Math.PI)**2};
    }
    if(id==='garden'||id==='jaw'){
      const garden=id==='garden',q=t/(garden?25:13)+a*10,u=q-Math.floor(q);
      // Rise slowly above the opening, hold in the current, then back down.
      const extension=u<.18?smooth(u/.18):1-smooth(clamp((u-.72)/.13,0,1));
      const facing=(b>.5?Math.PI:0)+.28*Math.sin(t*.36+a*tau);
      const lean=Math.sin(t*.69+a*tau);
      const width=body/(1+.74*(depth-.43)),height=width/.563;
      // Follow the curved eel where its body actually intersects the sand.
      // When the centre is underground, only its exposed portion occupies water.
      const row=-.045+.925*extension;
      const offsetX=garden?width*(.34-.77*Math.exp(-4.65*Math.max(.03,row)))*Math.cos(facing):body*.14*lean;
      const offsetY=height*(garden?.5-row:.17-.96*extension);
      const p=fromGlass(homeX+offsetX,homeY+Math.min(0,offsetY),depth);
      return {...p,heading:facing,posture:garden?.035*lean:-1.04+.08*lean,bed:homeY,burrowX:homeX,submerged:Math.max(0,offsetY),travel:q,
        drive:.09+.65*Math.sin(Math.PI*extension)**2};
    }
    const clock=t/period+a*83,i=Math.floor(clock),u=clock-i;
    function waypoint(n){
      const slot=n&15,old=tr.waypoints[slot];if(old?.n===n)return old;
      const reach=mode.reach,side=noise(f.seed,n+19)*2-1;
      const x=homeX+reach*side;
      const level=mode.site==='sand'?0:mode.id==='host'?-.015:mode.id==='hover'?-.09:0;
      const lift=id==='hover'||id==='host'||id==='territory'||id==='stalk'||id==='pipe'?.047:.009;
      const y=homeY+level+side*reach*.12+lift*(noise(f.seed,n+56)-.5);
      const z=depth+(noise(f.seed,n+94)-.5)*(id==='host'?.14:.077);
      return tr.waypoints[slot]={...fromGlass(x,y,z),glassY:y,surfaceY:homeY+side*reach*.12,n,curve:.33*(noise(f.seed,n+107)-.5)};
    }
    const prev=waypoint(i-1),here=waypoint(i),next=waypoint(i+1);
    const rest=clamp(mode.rest+.12*(noise(f.seed,i+47)-.5),.12,.90);
    const moving=clamp((u-rest)/(1-rest),0,1),s=smooth(moving);
    const direction=(p,q,s)=>{
      const dx=q.x-p.x,dz=(q.depth-p.depth)*depthScale,bow=2*p.curve*(1-2*s);
      return Math.atan2(-dz-bow*dx,dx-bow*dz);
    };
    const arrived=direction(prev,here,1),depart=direction(here,next,0);
    const sweep=angleBetween(arrived,depart);
    const active=id==='host'||id==='territory'||id==='hover';
    const turnSeconds=active?2.2+.7*a:2.1+.85*Math.abs(sweep)+.7*b;
    const turnTime=Math.min(rest*.92,turnSeconds/period);
    const turn=smooth(clamp(1+(u-rest)/turnTime,0,1));
    // Turn around the planted fins or scull through a wider arc in open water.
    // The turn and the outgoing leg share their tangent at the join.
    const dx=next.x-here.x,dz=(here.depth-next.depth)*depthScale;
    const radius=Math.min((active?.23:.15)*species[f.type].cm/tankWidthCm,.18*Math.hypot(dx,dz))*Math.sin(sweep/2);
    let heading=arrived+sweep*turn;
    let arcX=radius*(Math.sin(heading)-Math.sin(arrived)),arcZ=radius*(Math.cos(arrived)-Math.cos(heading));
    if(u>=rest){
      const slope=2*here.curve*(1-2*s),taper=6*s*(1-s);
      heading=Math.atan2(dz-slope*dx-taper*arcZ,dx+slope*dz-taper*arcX);
      arcX*=1-smooth(s);arcZ*=1-smooth(s);
    }
    const drive=4*moving*(1-moving),arc=Math.sin(Math.PI*s);
    const bow=2*here.curve*s*(1-s);
    const d=here.depth+(next.depth-here.depth)*s+(bow*dx-arcZ)/depthScale;
    const clearance=f.type==='bothus-lunatus'?.095:id==='hitch'?.50:mode.site==='den'?.13:id==='perch'||id==='ambush'||id==='flat'?.35:id==='sift'||id==='watch'?.29:.42;
    const hop=(id==='perch'||id==='sift'||id==='watch')?Math.min(.026,body*.48,.19*Math.hypot(dx,dz)/.563):0;
    const pick=id==='sift'?.20*(1-turn)*Math.sin(Math.PI*clamp(u/rest,0,1)):0;
    const suspend=['host','hover','hitch','pipe','territory','stalk'].includes(id);
    const trim=suspend?.0008*(1-drive)*Math.sin(t*(.45+.18*c)+c*tau):0;
    const glassY=here.glassY+(next.glassY-here.glassY)*s,supportY=here.surfaceY+(next.surfaceY-here.surfaceY)*s;
    const y=.40+(glassY-.40)*(1+.74*(d-.43))-Math.min(.16,body*clearance/.563)-hop*arc+trim;
    return {x:here.x+dx*s+bow*dz+arcX,y,depth:d,heading,supportY,posture:pick,travel:i+s,drive};
  }
  function residentLocation(f,t){
    const tr=swimTraits(f),{a,b,c,mode}=tr;
    if(mode.site)return nearHome(f,t,tr);
    // Group movement follows a common heading. Each schoolmate has its own
    // offset, reaction lag and fin cadence; the usual avoidance pass still applies.
    if(mode.id==='shoal'){
      const q=(t+(a-.5)*2.2)*.098+tr.speciesPhase;
      const p=fromGlass(.32+.135*Math.sin(q)+.036*Math.sin(q*.43)+.064*(b-.5),
        .29+.049*Math.sin(q*.73)+.058*(c-.5)+.004*Math.sin(q*1.67+a*tau),
        .22+.087*Math.cos(q)+.09*(a-.5));
      return {...p,travel:t,drive:.51+.37*Math.cos(q*2+a*.6)};
    }
    // Warp elapsed time continuously: thrust leads the fast part, then the
    // animal coasts. Only vary the geometry away from surveyed rock crossings.
    const beat=.32+.14*b,omega=t*beat+c*tau;
    const pulse=mode.id==='cruiser'?.24:mode.id==='wrasse'?.59:.46;
    const elapsed=t+pulse*Math.sin(omega)/beat+.13*Math.sin(t*.115+a*tau)/.115;
    const drive=clamp(.45+.48*Math.cos(omega+.58)+.10*Math.sin(t*.115),0,1);
    if(species[f.type].illustrated && species[f.type].cm>26){
      const q=elapsed*(.058+.021*b)*mode.pace+f.seed*tau;
      const bottom=mode.id==='shelter',high=mode.id==='cruiser';
      const y=(bottom?.55:high?.23:.37)+.076*Math.sin(q*.71+c*tau)+.021*Math.sin(q*1.92);
      const p=fromGlass(.48+(.17+.07*a)*Math.cos(q)+.036*Math.sin(q*.57),y,
        .17+.085*Math.sin(q)+.024*Math.cos(q*.51));
      return {...p,travel:elapsed,drive};
    }
    // Keep the established reef passages for the original roaming residents.
    const route=species[f.type].illustrated?mode.route:species[f.type].family;
    const {points,seconds}=circuits[route],n=points.length;
    const clock=elapsed*mode.pace*(.91+.18*b)/seconds+a;
    const phase=(clock+.007*Math.sin(clock*tau*2+c*tau))*n;
    const k=Math.floor(phase),i=(k%n+n)%n,u=phase-k;
    const prev=points[(i+n-1)%n],here=points[i],next=points[(i+1)%n],after=points[(i+2)%n];
    const sample=j=>spline(prev[j],here[j],next[j],after[j],u);
    const cave=route==='gramma',angle=clock*tau;
    const depth=sample(2)+.012*Math.sin(angle*.72+a*tau);
    const free=smooth(clamp((Math.abs(depth-reefDepth)-.17)/.10,0,1));
    const sx=sample(0)+(cave?.004:.014)*(Math.sin(angle*1.56+c*tau)+a-.5)+free*.013*Math.sin(t*.087+c*tau);
    const sy=sample(1)+(cave?.005:.014)*(Math.sin(angle*.83+b*tau)+c-.5)+free*.012*Math.sin(t*.13+a*tau);
    return {...fromGlass(sx,sy,depth),travel:elapsed,drive};
  }
  const maxVisitors=9;
  const visitorTypes=Object.keys(species).filter(type=>!species[type].swim.site && species[type].cm<=38);
  const crawlRate={shrimp:.012,scuttle:.008,graze:.0026,star:.0019};
  const mobileInverts=Object.keys(invertebrates).filter(type=>Object.hasOwn(crawlRate,invertebrates[type].motion));
  const visitorSites=[0,1,6,7];
  function crawlSeconds(f){
    const x=sites[f.site][0],animal=invertebrates[f.type];
    return (Math.min(x,1-x)+.03+animal.cm/tankWidthCm*.7)/crawlRate[animal.motion]*(.9+.2*f.seed);
  }
  const crossingSeconds=f=>10+5*f.seed;
  function setDrift(s,on){
    if(on && !s.drift)s.drift={fish:[],inverts:[],nextAt:s.time+2+3*Math.random(),nextInvertAt:s.time+8+8*Math.random()};
    if(!on)delete s.drift;
  }
  function tickVisitors(d,t,random){
    const previous=d.fish.length;
    // Leave room for the school planner's 2.52-second yielding delay before removal.
    for(let i=d.fish.length-1;i>=0;i--){
      const f=d.fish[i];if(f.leaveAt!==undefined && t>=f.leaveAt+crossingSeconds(f)+3)d.fish.splice(i,1);
    }
    if(t<d.nextAt)return d.fish.length!==previous;
    const n=d.fish.length;
    d.nextAt=t+(n<5?11+random()*9:22+random()*22);
    if(n<5 || (n<maxVisitors && random()<(maxVisitors-n)/4)){
      // Join a normal route in front of the reef, with room to swim in.
      for(let k=0;k<40;k++){
        const type=visitorTypes[Math.floor(random()*visitorTypes.length)];
        const f=fish(type,random(),t,random()<.32?'young':'mature');
        const join=t+crossingSeconds(f),p=residentLocation(f,join);
        if(p.depth>.25)continue;
        const rightward=residentLocation(f,join+.2).x>p.x;
        if((rightward && p.x>.64)||(!rightward && p.x<.36))continue;
        f.visitor=true;d.fish.push(f);return true;
      }
    }else{
      const available=d.fish.filter(f=>f.leaveAt===undefined && t-f.born>crossingSeconds(f)+12 && residentLocation(f,t).depth<.25);
      if(available.length){
        const f=available[Math.floor(random()*available.length)];
        d.fish[d.fish.indexOf(f)]={...f,leaveAt:t};return true;
      }
    }
    d.nextAt=t+3;return d.fish.length!==previous;
  }
  function tickDrift(s,random=Math.random){
    const d=s.drift,t=s.time;if(!d)return false;
    let changed=tickVisitors(d,t,random);
    for(let i=d.inverts.length-1;i>=0;i--){
      const f=d.inverts[i];
      if(f.leaveAt!==undefined && t>=f.leaveAt+crawlSeconds(f)){d.inverts.splice(i,1);changed=true;}
    }
    if(t<d.nextInvertAt)return changed;
    const n=d.inverts.length;
    d.nextInvertAt=t+(n<2?25+random()*18:45+random()*40);
    if(n<2 || (n<3 && random()<.5)){
      const free=visitorSites.filter(site=>!d.inverts.some(f=>f.site===site));
      d.inverts.push({type:mobileInverts[Math.floor(random()*mobileInverts.length)],site:free[Math.floor(random()*free.length)],
        seed:random(),born:t,visitor:true});return true;
    }
    if(!d.inverts.some(f=>f.leaveAt!==undefined)){
      const settled=d.inverts.filter(f=>t-f.born>crawlSeconds(f)+15);
      if(settled.length){settled[Math.floor(random()*settled.length)].leaveAt=t;return true;}
    }
    d.nextInvertAt=t+12;return changed;
  }
  function location(f,t){
    const p=residentLocation(f,t);
    if(!f.visitor)return p;
    const duration=crossingSeconds(f),leaving=f.leaveAt!==undefined && t>=f.leaveAt;
    const join=leaving?f.leaveAt:f.born+duration;
    if(!leaving && t>=join)return p;
    const traits=swimTraits(f),key=leaving?'exit':'entry';
    let path=traits[key];
    if(!path){
      const a=residentLocation(f,join),before=residentLocation(f,join-.15),after=residentLocation(f,join+.15);
      const sign=leaving?1:-1,side=(after.x-before.x)*sign<0?-.13:1.13;
      const screenY=.4+(a.y-.4)/(1+.74*(a.depth-.43));
      const edge=fromGlass(side,clamp(screenY+(f.seed-.5)*.09,.12,.78),a.depth);
      const slope={};
      for(const k of ['x','y','depth'])slope[k]=(after[k]-before[k])*duration*sign/.30;
      // Keep the centreline in front of the photographed rock on the trip to the glass edge.
      slope.depth=clamp(slope.depth,-.21,.21);
      path=traits[key]={a,edge,slope};
    }
    const u=clamp(Math.abs(t-join)/duration,0,1),w=smooth(u),{a,edge,slope}=path;
    for(const k of ['x','y','depth']){
      const edgeSlope=k==='x'?(edge.x-a.x)*.85:0;
      p[k]=a[k]+(edge[k]-a[k])*w+u*(1-u)**2*slope[k]+u*u*(u-1)*edgeSlope;
    }
    p.drive+=(.72-p.drive)*w;
    return p;
  }
  function pose(f,t,path=location){
    const dt=.16,p=path(f,t),prev=path(f,t-dt),next=path(f,t+dt);
    const lx=(p.x-prev.x)/dt,lz=(prev.depth-p.depth)*depthScale/dt;
    const rx=(next.x-p.x)/dt,rz=(p.depth-next.depth)*depthScale/dt;
    const vx=(lx+rx)*.5,vz=(lz+rz)*.5,vy=(next.y-prev.y)*.563/(2*dt);
    const speed=Math.hypot(vx,vz);
    const yaw=p.heading??Math.atan2(vz,vx);
    const turn=p.heading===undefined?Math.atan2(lx*rz-lz*rx,lx*rx+lz*rz)/dt:
      angleBetween(prev.heading,next.heading)/(2*dt);
    const liftSpeed=((next.lift??0)-(prev.lift??0))/(2*dt);
    const mode=species[f.type].swim,resting=p.heading!==undefined;
    const perspective=1/(1+.74*(p.depth-.43));
    const bodyLength=currentLength(f,t)/tankWidthCm,size=bodyLength*perspective;
    // Fins can carry a fish up a little while its body stays level, especially
    // near a standstill. Reserve sustained pitch for an actual climb or dive.
    const climb=(vy-liftSpeed)*(resting?p.drive:1)+liftSpeed;
    const trim=.43*Math.tanh(climb/(.43*(speed+.24*bodyLength+(resting?.004:0))));
    const pitch=p.bed!==undefined?p.posture:(p.posture??0)+trim*(mode.id==='moray'?.22:1);
    const screenX=.5+(p.x-.5)*perspective,screenY=.40+(p.y-.40)*perspective;
    const shade=1-.12*p.depth;
    const {b,c,cadence}=swimTraits(f),effort=clamp(Math.hypot(speed,vy)/(bodyLength*1.2),0,1);
    const acceleration=clamp((Math.hypot(rx,rz)-Math.hypot(lx,lz))/(dt*bodyLength),-1,1);
    const power=clamp(effort*(.45+.55*p.drive+.38*acceleration)+.16*p.drive,0,1);
    const tail=mode.gait==='dorsal'||mode.gait==='anchored'?.055:mode.gait==='ripple'?.17:
      mode.gait==='paddle'?.35:mode.gait==='wave'?1.22:mode.gait==='fan'?.30:.78;
    const rate=mode.gait==='wave'?.73:mode.gait==='fan'?1.0:1.45;
    const phase=(resting?t*(mode.gait==='wave'?.46:.66)+p.travel*1.25:t*.12+p.travel*rate)*tau*cadence+f.seed*91;
    const finPhase=t*(mode.gait==='dorsal'?32:mode.gait==='ripple'?21:9)*cadence+.64*Math.sin(t*.63+b*tau)+c*tau;
    return {...p,screenX,screenY,yaw,pitch,size,phase,finPhase,shade,
      finPower:clamp(.22+.63*power+.16*Math.abs(turn),0,1),
      bank:(f.type==='bothus-lunatus'?-1.24:0)+clamp(turn*(resting?.035:.14),-.21,.21),
      bend:clamp(turn*bodyLength/(speed+.016)*.36,-.83,.83)*(resting?.25+.75*p.drive:1),
      stroke:tail*((resting?.013:.049)+power)};
  }
  // Compare short detours ahead on the existing swim circuits. Every step can
  // move by one lane, so yielding begins before contact and includes a way out.
  function swimmingSchool(clearWater){
    const tickSeconds=.14,step=5*tickSeconds,horizon=26,cols=13,rows=17,center=(rows*cols-1)/2;
    const lanes=Array.from({length:cols*rows},(_,i)=>{
      const v=Math.floor(i/cols),d=i%cols;
      const y=(v-(rows-1)/2)*.014,delay=(d-(cols-1)/2)*3*tickSeconds;
      const adjacent=[];
      for(let dv=-1;dv<=1;dv++)for(let dd=-1;dd<=1;dd++){
        if((dv||dd) && v+dv>=0 && v+dv<rows && d+dd>=0 && d+dd<cols)adjacent.push(i+dv*cols+dd);
      }
      return {y,delay,d,cost:y*y+.00028*delay*delay,adjacent};
    });
    const knots=new Map();
    let roster=[],last=-Infinity;
    function extend(fish,start){
      const frames=Array.from({length:horizon},(_,n)=>({t:(start+n)*step,fish:new Map(),bodies:[]}));
      const anchored=f=>['garden','jaw','moray'].includes(species[f.type].swim.id);
      const order=fish.some(anchored)?[...fish.filter(anchored),...fish.filter(f=>!anchored(f))]:fish;
      for(const f of order){
        const before=knots.get(start-1)?.get(f)?.lane??center;
        const middle=(cols-1)/2,forecasts=new Map();
        function sample(n,d){
          // Route times lie on a 0.14 s lattice. Several detours predict the
          // same pose; only their neighbours at the encounter time differ.
          const tick=(start+n)*5+(d-middle)*3;
          let body=forecasts.get(tick);
          if(!body){
            const p=pose(f,tick*tickSeconds),scale=1/(1+.74*(p.depth-.43)),length=p.size/scale*(species[f.type].swim.span??1);
            const side=Math.abs(Math.cos(p.yaw)),end=Math.abs(Math.sin(p.yaw));
            const sx=length*(.53*side+.16*end),sz=length*(.53*end+.16*side);
            const sy=length*({cardinal:.42,'yellow-tang':.39,flame:.35}[species[f.type].family]??.31);
            body={p,scale,length,x:p.x,y:p.y*.563,z:p.depth*depthScale,sx,sy,sz};
            forecasts.set(tick,body);
          }
          const near=frames[n].bodies.filter(b=>Math.abs(b.x-body.x)<(body.sx+b.sx)*1.5 &&
            Math.abs(b.z-body.z)<(body.sz+b.sz)*1.5 && Math.abs(b.y-body.y)<(body.sy+b.sy)*1.5+.115);
          return {...body,near};
        }
        const samples=frames.map((_,n)=>{const row=[];row[middle]=sample(n,middle);return row;});
        const route=new Uint8Array(horizon).fill(center);
        if(!anchored(f) && (before!==center || samples.some(s=>s[(cols-1)/2].near.length))){
          for(let n=0;n<horizon;n++)for(let d=0;d<cols;d++)if(d!==middle)samples[n][d]=sample(n,d);
          let costs=new Float64Array(lanes.length).fill(Infinity);costs[before]=0;
          const parents=new Uint8Array(horizon*lanes.length);
          for(let n=0;n<horizon;n++){
            const next=new Float64Array(lanes.length);
            for(let i=0;i<lanes.length;i++){
              const lane=lanes[i],dy=lane.y;
              const {p,x,y,z,length,sx,sy,sz,near,scale}=samples[n][lane.d];
              let parent=i,price=costs[i];
              for(const j of lane.adjacent)if(costs[j]+.0006<price){parent=j;price=costs[j]+.0006;}
              parents[n*lanes.length+i]=parent;
              if(!Number.isFinite(price)){next[i]=Infinity;continue;}
              const v=p.screenY+dy*scale/.563;
              if(dy && (v<p.size*.72+.01 || v>.94-p.size*.7 || (dy>0 && species[f.type].swim.site==='sand') ||
                (Math.abs(z-reefDepth*depthScale)<sz+.014 &&
                 !clearWater(p.screenX,v,(sx+.007)*scale,(length*.40+.007)*scale/.563)))){
                next[i]=Infinity;continue;
              }
              price+=lane.cost;
              for(const b of near){
                const gap=Math.max(Math.abs(x-b.x)/(sx+b.sx),Math.abs(y+dy-b.y)/(sy+b.sy),
                  Math.abs(z-b.z)/(sz+b.sz));
                price+=2*Math.max(0,1.25-gap)**2+40*Math.max(0,1-gap)**2;
              }
              next[i]=price;
            }
            costs=next;
          }
          let best=center;
          for(let i=0;i<lanes.length;i++)if(costs[i]<costs[best])best=i;
          for(let n=horizon-1;n>=0;n--){route[n]=best;best=parents[n*lanes.length+best];}
        }
        for(let n=0;n<horizon;n++){
          const lane=route[n],{y:dy,delay,d}=lanes[lane],s=samples[n][d];
          frames[n].fish.set(f,{y:dy,delay,lane});
          frames[n].bodies.push({x:s.x,y:s.y+dy,z:s.z,sx:s.sx,sy:s.sy,sz:s.sz});
        }
      }
      frames.forEach((frame,n)=>knots.set(start+n,frame.fish));
      last=start+horizon-1;
    }
    const straight={y:0,delay:0,lane:center};
    return (fish,t)=>{
      if(fish.length<2){knots.clear();last=-Infinity;return fish.map(f=>({f,p:pose(f,t)}));}
      const i=Math.floor(t/step);
      const changed=fish.length!==roster.length || fish.some((f,n)=>roster[n]!==f);
      if(!knots.has(i-2) || i>last-2){
        knots.clear();extend(fish,i-8);
      }else if(changed || last<i+14){
        // Preserve the interpolated position and tangent across edits and replans.
        extend(fish,i+3);
      }
      roster=fish.slice();
      for(const k of knots.keys())if(k<i-3)knots.delete(k);
      function steered(f,time){
        const at=time/step,k=Math.floor(at),u=at-k;
        const a=knots.get(k-1)?.get(f)??straight,b=knots.get(k)?.get(f)??straight;
        const c=knots.get(k+1)?.get(f)??straight,d=knots.get(k+2)?.get(f)??straight;
        const routeTime=time+spline(a.delay,b.delay,c.delay,d.delay,u);
        const base=location(f,routeTime);
        let lift=spline(a.y,b.y,c.y,d.y,u);
        const length=currentLength(f,time)/tankWidthCm;
        if(lift && Math.abs(base.depth-reefDepth)*depthScale<length*.57+.006){
          // Interpolation between safe knots still needs clearance at a narrow
          // cave lip. Keep the whole swept body on the open side of that edge.
          const p=pose(f,routeTime),side=Math.abs(Math.cos(p.yaw)),end=Math.abs(Math.sin(p.yaw));
          if(Math.abs(p.depth-reefDepth)*depthScale<length*(.52*end+.16*side)+.006){
            const scale=1/(1+.74*(p.depth-.43)),span=p.size*(.52*side+.14*end);
            const clear=fraction=>{
              const shift=lift*fraction*scale/.563;
              return clearWater(p.screenX,p.screenY+shift*.5,span,p.size*.63+Math.abs(shift)*.5);
            };
            if(!clear(1)){
              let low=0,high=1;
              for(let j=0;j<7;j++){const mid=(low+high)/2;if(clear(mid))low=mid;else high=mid;}
              lift*=low;
            }
          }
        }
        base.lift=lift;base.y+=lift/.563;
        return base;
      }
      return fish.map(f=>{
        const active=[-2,-1,0,1,2,3].some(n=>(knots.get(i+n)?.get(f)?.lane??center)!==center);
        return {f,p:pose(f,t,active?steered:location)};
      });
    };
  }
  // Text for the "Who's visiting?" list, or null when My Reef is shown.
  function visitorSummary(s){
    if(!s.drift)return null;
    const counts=new Map();
    for(const f of [...s.drift.fish,...s.drift.inverts]){
      const animal=animals[f.type];if(!animal)continue;
      const leaving=f.leaveAt!==undefined;
      const key=f.type+'|'+(leaving?'leaving':'here');
      const entry=counts.get(key)||{animal,leaving,n:0};
      entry.n++;counts.set(key,entry);
    }
    const parts=[...counts.values()].map(({animal,leaving,n})=>
      animal.name+(animal.latin?' ('+animal.latin+')':'')+(n>1?' ×'+n:'')+(leaving?' (leaving)':''));
    return parts.length?'Who’s visiting? '+parts.join(' · '):'Who’s visiting? Nobody yet. Visitors are listed here as they arrive.';
  }
  return {fresh,restore,parseImport,add,remove,setDrift,tickDrift,visitorSummary,predationWarnings,lengthCm,currentLength,growth,growthSeconds,stageAt,pose,clamp,limit,reefDepth,swimmingSchool,floorPose,invertLimit:sites.length};
})();
if(typeof module!=='undefined')module.exports={Reef,species,invertebrates};
