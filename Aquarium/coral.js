'use strict';

// Attachment, tip and tip radius, in pixels on the original 1672 × 941 reef.
// Short rear polyps and long foreground polyps have different ranges of motion.
const hammerStalks = [
  [833,414,861,359,11], [816,413,829,366,11], [804,403,812,356,11],
  [753,406,758,366,11], [773,414,789,369,11], [843,420,865,385,11],
  [860,414,882,381,9], [793,428,813,387,17], [767,432,778,395,15],
  [723,412,698,380,12], [695,438,687,402,16], [668,437,661,397,12],
  [774,454,791,408,16], [810,471,831,431,15], [844,462,873,405,9],
  [862,464,893,420,11], [877,470,916,442,9], [679,479,668,443,16],
  [723,477,711,426,18], [746,477,737,414,17], [757,487,761,429,19],
  [780,497,785,452,15], [827,495,856,445,11], [840,499,886,468,11],
  [852,507,899,487,11], [690,539,685,468,17], [709,530,729,463,11],
  [647,521,641,475,15], [670,519,660,469,10], [631,509,613,462,12],
  [627,528,596,479,10], [596,523,573,487,11], [569,517,550,497,12],
  [771,544,751,503,19], [780,555,789,508,11], [796,551,818,521,13],
  [805,535,840,490,13], [813,548,857,513,10], [797,577,846,537,10],
  [731,565,723,521,16], [732,590,683,542,23], [654,563,615,527,12],
  [593,565,533,535,15], [581,549,527,522,10], [583,579,522,551,13],
  [720,595,640,567,22], [637,589,566,579,14], [595,585,507,577,14],
  [643,609,585,601,16], [604,611,520,603,13], [734,615,696,601,14],
  [767,612,728,581,13], [727,627,633,639,14], [703,634,653,654,12],
  [640,621,560,641,11]
];
const coralBounds={x:464,y:334,width:486,height:352};

function coralCurrent(t){
  // Slow changes in current strength, with a faster secondary eddy.
  const swell=t*.79+.62*Math.sin(t*.23);
  const eddy=t*1.27+.44*Math.sin(t*.31+.7);
  const strength=3.95*(.75+.16*Math.sin(t*.37+.3)+.09*Math.sin(t*.16-1.1));
  return [strength*(.76*Math.sin(swell)+.24*Math.sin(eddy)),
          strength*(.76*Math.cos(swell)+.24*Math.cos(eddy))];
}

function makeCoralField(){
  const {x:left,y:top,width,height}=coralBounds, total=width*height;
  const sums=new Float32Array(total*4), weights=new Float32Array(total);
  function ease(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);}
  for(const [ax,ay,tx,ty,r] of hammerStalks){
    const length=Math.hypot(tx-ax,ty-ay), ux=(tx-ax)/length,uy=(ty-ay)/length;
    const nx=-uy,ny=ux;
    const exposure=(.35+.65*Math.abs(nx))*Math.min(1.12,.50+length/115);
    const tipPhase=.67*Math.sin(tx*.033+ty*.014)+.38*Math.sin(ty*.046-tx*.011);
    const pad=r+5;
    const x0=Math.max(left,Math.floor(Math.min(ax,tx)-pad)),x1=Math.min(left+width-1,Math.ceil(Math.max(ax,tx)+pad));
    const y0=Math.max(top,Math.floor(Math.min(ay,ty)-pad)),y1=Math.min(top+height-1,Math.ceil(Math.max(ay,ty)+pad));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-ax,dy=y+.5-ay;
      const along=dx*ux+dy*uy,across=Math.abs(dx*nx+dy*ny);
      if(along<=0 || along>length+r*.84)continue;
      const progress=Math.min(1,along/length);
      const radius=r*(.36+.64*ease((progress-.58)/.33));
      // A short, soft margin around the head carries its silhouette with it.
      const side=ease((radius+3.3-across)/5.4);
      const end=ease((length+r*.84-along)/(r*.50+1.5));
      const weight=side*end*ease((progress-.10)/.79);
      if(weight===0)continue;
      const i=(y-top)*width+x-left, phase=tipPhase-.52*progress;
      const c=weight*exposure*Math.cos(phase),s=weight*exposure*Math.sin(phase);
      weights[i]+=weight;
      sums[i*4]+=nx*c;sums[i*4+1]+=ny*c;sums[i*4+2]+=nx*s;sums[i*4+3]+=ny*s;
    }
  }
  // Two signed displacement vectors per texel, shared by both renderers.
  const bytes=new Uint8Array(total*4), moving=[];
  for(let i=0;i<total;i++){
    const divisor=Math.max(1,weights[i]);
    let active=false;
    for(let k=0;k<4;k++){
      const value=Math.max(-127,Math.min(127,Math.round(sums[i*4+k]*112/divisor)));
      bytes[i*4+k]=128+value;
      if(value)active=true;
    }
    if(active)moving.push(i);
  }
  return {bytes,moving:new Uint32Array(moving)};
}

// Software rendering samples the same displacement field when WebGL is unavailable.
function canvasCoral(image,field){
  const {x,y,width,height}=coralBounds;
  const tile=document.createElement('canvas');tile.width=width;tile.height=height;
  const g=tile.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,x,y,width,height,0,0,width,height);
  const pixels=g.getImageData(0,0,width,height),base=new Uint8ClampedArray(pixels.data);
  return (t,ctx,ox,oy,ww,wh)=>{
    const [a,b]=coralCurrent(t),bytes=field.bytes;
    for(const i of field.moving){
      const j=i*4;
      const dx=((bytes[j]-128)*a+(bytes[j+2]-128)*b)/112;
      const dy=((bytes[j+1]-128)*a+(bytes[j+3]-128)*b)/112;
      const ix=Math.floor(dx),iy=Math.floor(dy),fx=dx-ix,fy=dy-iy;
      const src=(i+ix+iy*width)*4,below=src+width*4;
      for(let k=0;k<3;k++){
        const upper=base[src+k]+fx*(base[src+4+k]-base[src+k]);
        const lower=base[below+k]+fx*(base[below+4+k]-base[below+k]);
        pixels.data[j+k]=upper+fy*(lower-upper);
      }
    }
    g.putImageData(pixels,0,0);
    ctx.drawImage(tile,ox+x*ww/image.width,oy+y*wh/image.height,width*ww/image.width,height*wh/image.height);
  };
}
if(typeof module!=='undefined')module.exports={coralCurrent,coralBounds,makeCoralField};
