import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
const dist='dist'
await mkdir(join(dist,'icons'),{recursive:true})
// Original speech-wave mark, rasterized with supersampling without external dependencies.
function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,c])}
// The geometry and colors match public/favicon-speech.svg.
const green=[39,94,77],cream=[245,244,239]
function rounded(x,y,l,t,w,h,r){
 const dx=Math.max(l+r-x,0,x-(l+w-r)),dy=Math.max(t+r-y,0,y-(t+h-r))
 return x>=l&&x<=l+w&&y>=t&&y<=t+h&&dx*dx+dy*dy<=r*r
}
function triangle(x,y){
 return x>=28&&y>=65&&y<=85&&y>=65+(x-28)*5/21&&y<=85-(x-28)*15/21
}
function bar(x,y,c,top,bottom){
 const dy=Math.max(top-y,0,y-bottom)
 return (x-c)**2+dy**2<=3.5**2
}
function sample(x,y){
 if(!rounded(x,y,0,0,100,100,20))return [0,0,0,0]
 const bubble=rounded(x,y,15,18,70,56,19)||triangle(x,y)
 const wave=bar(x,y,36,42,50)||bar(x,y,50,32,60)||bar(x,y,64,39,53)
 return [...(bubble&&!wave?cream:green),255]
}
function icon(size){
 const raw=Buffer.alloc((size*4+1)*size),ss=4
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let r=0,g=0,b=0,a=0
  for(let sy=0;sy<ss;sy++)for(let sx=0;sx<ss;sx++){
   const c=sample((x+(sx+.5)/ss)*100/size,(y+(sy+.5)/ss)*100/size)
   if(c[3]){r+=c[0];g+=c[1];b+=c[2];a++}
  }
  const i=y*(size*4+1)+1+4*x
  raw.set(a?[Math.round(r/a),Math.round(g/a),Math.round(b/a),Math.round(a*255/(ss*ss))]:[0,0,0,0],i)
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size);h.writeUInt32BE(size,4);h[8]=8;h[9]=6
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
for(const n of [192,512]){const bytes=icon(n);await writeFile(join(dist,'icons','icon-'+n+'.png'),bytes);await writeFile(join(dist,'icons','speech-'+n+'.png'),bytes)}
// All formats use the same speech-wave mark. Keep old paths for compatibility.
const favicon=icon(32)
await writeFile(join(dist,'icons','favicon-32.png'),favicon)
await writeFile(join(dist,'icons','speech-32.png'),favicon)
const touch=icon(180)
await writeFile(join(dist,'icons','apple-touch-icon.png'),touch)
await writeFile(join(dist,'icons','speech-180.png'),touch)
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
const files=['','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','favicon.svg','favicon.ico','icons/favicon-32.png','icons/apple-touch-icon.png','favicon-speech.svg','icons/speech-32.png','icons/speech-180.png','icons/speech-192.png','icons/speech-512.png',...assets,...noticeFiles]
const h=createHash('sha256')
const template=await readFile('scripts/sw-template.js','utf8')
h.update(template)
for(const f of files)h.update(await readFile(join(dist,f||'index.html')))
// Changing the dictionary must invalidate its lazy cache too.
for(const name of ['itaigi.json','basic-vocabulary-1956.json','official-dictionary.json']){try{h.update(await readFile(join(dist,'data',name)))}catch{}}
const revision=h.digest('hex').slice(0,16)
await writeFile(join(dist,'sw.js'),template.replace('__REVISION__',revision).replace('__FILES__',JSON.stringify(files)))
console.log('PWA offline shell generated:',revision,files.length,'files')
