'use strict'
const shareSource = typeof module==='undefined'? {Reef,species,invertebrates} : require('./tank.js')
const fishTypes = Object.keys(shareSource.species)
const invertTypes = Object.keys(shareSource.invertebrates)
const fishIndex = new Map(fishTypes.map((type,i)=> [type,i]))
const invertIndex = new Map(invertTypes.map((type,i)=> [type,i]))
const maxFish = shareSource.Reef.limit
const maxInverts = shareSource.Reef.invertLimit
const maxText = 4000

const round1 =(n)=> Math.round(n*10)/10
const round5 =(n)=> Math.round(n*100000)/100000
// Seeds must stay below 1 to decode, so a seed that rounds up to 1 is capped at 0.99999.
const seed5 =(n)=> Math.min(round5(n), 0.99999)
const isNumber =(n)=> Number.isFinite(n)


function encodeReef(state){
    const time = isNumber(state.time) && state.time >=0 ? round1(state.time) : 0;
    const fish = (state.fish || [])
            .filter((f)=> f && fishIndex.has(f.type) && isNumber(f.seed) && isNumber(f.born))
            .slice(0,maxFish)
            .map((f)=>{
                const parts = [fishIndex.get(f.type),seed5(f.seed),round1(f.born),f.stage ==='young' ? 0:1]
                if(f.stage === 'young')parts.push(round1(isNumber(f.growthStart) ? f.growthStart :f.born))
                return parts.join(":")
            })
    const inverts = (state.inverts || [])
            .filter((f)=> f && invertIndex.has(f.type) && Number.isInteger(f.site) && f.site>=0 && f.site<maxInverts 
                    && isNumber(f.seed) && isNumber(f.born))
            .slice(0,maxInverts)
            .map((f)=> [invertIndex.get(f.type),f.site, seed5(f.seed),round1(f.born)].join(':'))

    return ['2',time,fish.join(','),inverts.join(',')].join(';')
}

function fail() {throw new Error('bad share text')}

function number(text){
    if(text==='' || !isNumber(Number(text))) fail()
    return Number(text)
}
function unit(text){
    const n = number(text)
    if(n<0 || n>=1) fail()
    return n
}
function index(text,limit){
    if(!/^\d+$/.test(text) || Number(text) >= limit) fail()
    return Number(text)
}
function readFish(entry){
    const p = entry.split(':')
    if(p.length !==4 && p.length !==5 ) fail()
    const type = fishTypes[index(p[0],fishTypes.length)]
    const seed = unit(p[1])
    const born = number(p[2])
    if(p[3] === '0' && p.length === 5) return {type,seed,born, stage:'young',growthStart: number(p[4])}
    if(p[3] === '1' && p.length === 4) return {type,seed,born,stage:'mature'}
    return fail()
}

function readInvert(entry){
    const p = entry.split(':')
    if(p.length !== 4) fail()
    const type =invertTypes[index(p[0], invertTypes.length)]
    const site = index(p[1],maxInverts)
    return {type,site,seed:unit(p[2]),born:number(p[3])}
}

function decodeReef(text){
    try{
        if(typeof text !== 'string' || text.length > maxText) return null;
        const parts = text.replace(/^#reef=/,'').split(';')
        if(parts.length !== 4 || parts[0] !== '2')return null;
        const time = number(parts[1])
        if(time<0) return null;
        const fish = parts[2] ? parts[2].split(',').map(readFish): []
        const inverts = parts[3] ? parts[3].split(',').map(readInvert) :[]
        if(fish.length > maxFish || inverts.length > maxInverts) return null;

        return shareSource.Reef.restore({version: 2, time, desktop:false,waterSound:false,fish,inverts})
    }
    catch{ return null;}
}
async function packText(text){
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
    let binary = ''
    for(const b of bytes ) binary+= String.fromCharCode(b)
    return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
async function unpackText(text){
    const base64 = text.replace(/-/g,'+').replace(/_/g,'/')
    const binary = atob(base64+ '='.repeat((4 - base64.length %4)%4))
    const bytes = Uint8Array.from(binary, (c)=>c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    const reader = stream.getReader()
    const decoder = new TextDecoder()
    let decoded = ''
    try{
        while(true){
            const {value,done} = await reader.read()
            if(done) break
            for(let offset = 0; offset < value.length; offset += 1024){
                const bytes = value.subarray(offset, Math.min(offset + 1024, value.length))
                const chunk = decoder.decode(bytes,{stream:true})
                if(decoded.length + chunk.length > maxText){
                    await reader.cancel()
                    fail()
                }
                decoded += chunk
            }
        }
        const finalChunk = decoder.decode()
        if(decoded.length + finalChunk.length > maxText){
            await reader.cancel()
            fail()
        }
        return decoded + finalChunk
    }
    finally{
        reader.releaseLock()
    }
}
if(typeof module !== 'undefined')module.exports = {encodeReef,decodeReef,packText,unpackText}
