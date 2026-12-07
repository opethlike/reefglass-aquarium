'use strict';

// The offline surf mix contains a seamless stereo loop.
function makeWaterLoop(context){
  const encoded=typeof module==='undefined'?reefWaterRecording:require('./Art/water-recording.js');
  const recording=atob(encoded);
  const buffer=context.createBuffer(2,recording.length/2,24000);
  const levels=new Float32Array(256);
  // The recording was encoded at eight times the listening level to retain quiet surf.
  for(let byte=0;byte<256;byte++){
    const code=(~byte)&255,magnitude=(((code&15)*8+132)<<((code>>4)&7))-132;
    levels[byte]=(code&128?-magnitude:magnitude)/(32768*8);
  }
  for(let channel=0;channel<2;channel++){
    const samples=buffer.getChannelData(channel);
    for(let i=0;i<samples.length;i++)samples[i]=levels[recording.charCodeAt(i*2+channel)];
  }
  return buffer;
}

let recordingPromise;
function loadWaterRecording(){
  if(typeof reefWaterRecording!=='undefined')return Promise.resolve(reefWaterRecording);
  if(typeof module!=='undefined')return Promise.resolve(require('./Art/water-recording.js'));
  if(!recordingPromise){
    recordingPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='Art/water-recording.js';
      script.onload=()=>typeof reefWaterRecording!=='undefined'
        ?resolve(reefWaterRecording)
        :reject(Error('Ocean recording did not initialize.'));
      script.onerror=()=>{recordingPromise=null;reject(Error('Ocean recording could not be opened.'));};
      document.head.append(script);
    });
  }
  return recordingPromise;
}

function volumeToGain(level){
  const volume=Number.isFinite(level)?Math.max(0,Math.min(1,level)):1;
  return Math.pow(volume,1.8);
}

function waterPlayer(){
  let context,gain,source,timer,wanted=false,volume=1;
  return {
    get playing(){return wanted && !!source && context?.state==='running';},
    setVolume(level){
      volume=Number.isFinite(level)?Math.max(0,Math.min(1,level)):1;
      if(gain)gain.gain.setTargetAtTime(wanted?volumeToGain(volume):0,context.currentTime,.08);
    },
    async set(on){
      wanted=on;clearTimeout(timer);
      if(!context && !on)return;
      if(!context){
        context=new AudioContext();
        gain=context.createGain();gain.gain.value=0;gain.connect(context.destination);
      }
      if(on){
        // Resume synchronously inside the user gesture before awaiting the lazy recording script.
        const resumed=context.resume();
        await loadWaterRecording();
        await resumed;
        if(!wanted)return;
        if(!source){
          source=context.createBufferSource();source.buffer=makeWaterLoop(context);
          source.loop=true;source.connect(gain);source.start();
        }
      }
      const now=context.currentTime;
      gain.gain.setTargetAtTime(on ? volumeToGain(volume) : 0,now,on ? 1.2 : .15);
      if(!on)timer=setTimeout(()=>{if(!wanted)context.suspend().catch(()=>{});},1100);
    }
  };
}
if(typeof module!=='undefined')module.exports={makeWaterLoop,waterPlayer,volumeToGain};
