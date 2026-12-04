import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
const dist='dist'
await mkdir(join(dist,'icons'),{recursive:true})
// User-approved 闽 character mark traced from the generated icon; rasterize the same SVG geometry.
function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,c])}
// Read the source SVG path; each polygon is closed and filled with the even-odd rule.
const iconSvg=await readFile('public/favicon-min.svg','utf8')
const pathData=iconSvg.match(/<path[^>]* d="([^"]+)"/)?.[1]
if(!pathData)throw Error('Missing Min icon path')
const polygons=pathData.split('Z').filter(Boolean).map(s=>s.slice(1).trim().split(/\s+/).map(pair=>pair.split(',').map(Number)))
const green=[3,79,57],cream=[253,242,219]
function background(x,y){
 const dx=Math.max(160-x,0,x-840),dy=Math.max(160-y,0,y-840)
 return dx*dx+dy*dy<=160*160
}
function crossings(y){
 const xs=[]
 for(const poly of polygons)for(let i=0;i<poly.length;i++){
  const [ax,ay]=poly[i],[bx,by]=poly[(i+1)%poly.length]
  if((ay>y)!==(by>y))xs.push(ax+(y-ay)*(bx-ax)/(by-ay))
 }
 return xs.sort((a,b)=>a-b)
}
function icon(size){
 const raw=Buffer.alloc((size*4+1)*size),ss=4
 const sums=new Uint32Array(size*size*4)
 for(let sy=0;sy<size*ss;sy++){
  const y=(sy+.5)*1000/(size*ss),xs=crossings(y);let edge=0,inside=false
  for(let sx=0;sx<size*ss;sx++){
   const x=(sx+.5)*1000/(size*ss)
   while(edge<xs.length&&xs[edge]<=x){inside=!inside;edge++}
   if(!background(x,y))continue
   const c=inside?cream:green,i=(Math.floor(sy/ss)*size+Math.floor(sx/ss))*4
   sums[i]+=c[0];sums[i+1]+=c[1];sums[i+2]+=c[2];sums[i+3]++
  }
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,j=y*(size*4+1)+1+x*4,a=sums[i+3]
  raw.set(a?[Math.round(sums[i]/a),Math.round(sums[i+1]/a),Math.round(sums[i+2]/a),Math.round(a*255/(ss*ss))]:[0,0,0,0],j)
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size);h.writeUInt32BE(size,4);h[8]=8;h[9]=6
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
for(const n of [192,512]){const bytes=icon(n);await writeFile(join(dist,'icons','icon-'+n+'.png'),bytes);await writeFile(join(dist,'icons','speech-'+n+'.png'),bytes);await writeFile(join(dist,'icons','min-'+n+'.png'),bytes)}
// All formats use the same Min character mark. Keep old paths for compatibility.
const favicon=icon(32)
await writeFile(join(dist,'icons','favicon-32.png'),favicon)
await writeFile(join(dist,'icons','speech-32.png'),favicon)
await writeFile(join(dist,'icons','min-32.png'),favicon)
const touch=icon(180)
await writeFile(join(dist,'icons','apple-touch-icon.png'),touch)
await writeFile(join(dist,'icons','speech-180.png'),touch)
await writeFile(join(dist,'icons','min-180.png'),touch)
// ICO header and single PNG image; no external dependency.
const icoHeader=Buffer.alloc(22)
icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(1,4)
icoHeader[6]=32;icoHeader[7]=32
icoHeader.writeUInt16LE(1,10);icoHeader.writeUInt16LE(32,12)
icoHeader.writeUInt32LE(favicon.length,14);icoHeader.writeUInt32LE(22,18)
await writeFile(join(dist,'favicon.ico'),Buffer.concat([icoHeader,favicon]))
// Preserve dependency license and attribution alongside the distributed browser bundle.
const openccPath='node_modules/opencc-js',licenseDir=join(dist,'licenses','opencc-js')
await mkdir(licenseDir,{recursive:true})
const licenseRoots=(await readdir(openccPath,{withFileTypes:true})).filter(n=>/^(licenses?|notice|copyright|copying|third[_-]party[_-]licenses)([._-].*)?$/i.test(n.name))
if(!licenseRoots.length)throw Error('Missing opencc-js license files')
const noticeFiles=[]
async function copyLicense(relative){
 const source=join(openccPath,relative),target=join(licenseDir,relative)
 const {stat}=await import('node:fs/promises')
 if((await stat(source)).isDirectory()){
  await mkdir(target,{recursive:true})
  for(const n of await readdir(source))await copyLicense(relative+'/'+n)
 }else{
  await writeFile(target,await readFile(source))
  noticeFiles.push('licenses/opencc-js/'+relative)
 }
}
for(const n of licenseRoots)await copyLicense(n.name)
if(!noticeFiles.length)throw Error('Missing opencc-js license text')
await writeFile(join(licenseDir,'PROJECT-NOTICE.txt'),'opencc-js 1.4.2 — https://github.com/nk2028/opencc-js\nMIT AND Apache-2.0; upstream license files: '+noticeFiles.join(', ')+'\n')
noticeFiles.push('licenses/opencc-js/PROJECT-NOTICE.txt')
const assets=(await readdir(join(dist,'assets'))).filter(x=>/\.(js|css)$/.test(x)).sort().map(x=>'assets/'+x)
const files=['','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','favicon.svg','favicon.ico','icons/favicon-32.png','icons/apple-touch-icon.png','favicon-speech.svg','icons/speech-32.png','icons/speech-180.png','icons/speech-192.png','icons/speech-512.png','favicon-min.svg','icons/min-32.png','icons/min-180.png','icons/min-192.png','icons/min-512.png',...assets,...noticeFiles]
const h=createHash('sha256')
const template=await readFile('scripts/sw-template.js','utf8')
h.update(template)
for(const f of files)h.update(await readFile(join(dist,f||'index.html')))
// Changing the dictionary must invalidate its lazy cache too.
for(const name of ['itaigi.json','basic-vocabulary-1956.json','official-dictionary.json']){try{h.update(await readFile(join(dist,'data',name)))}catch{}}
const revision=h.digest('hex').slice(0,16)
await writeFile(join(dist,'sw.js'),template.replace('__REVISION__',revision).replace('__FILES__',JSON.stringify(files)))
console.log('PWA offline shell generated:',revision,files.length,'files')
