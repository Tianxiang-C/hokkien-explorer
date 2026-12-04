import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
const dist='dist'
await mkdir(join(dist,'icons'),{recursive:true})
// Simple original book icon, generated as PNG without external dependencies.
function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,c])}
function icon(size){
 const raw=Buffer.alloc((size*3+1)*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x/size,b=y/size, i=y*(size*3+1)+1+3*x
  const page=b>.25&&b<.73&&((a>.19&&a<.47)||(a>.53&&a<.81))
  const line=page&&((b>.39&&b<.42)||(b>.49&&b<.52)||(b>.59&&b<.62))&&((a>.24&&a<.42)||(a>.58&&a<.76))
  const color=page&&!line?[245,244,239]:[39,94,77];raw.set(color,i)
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size);h.writeUInt32BE(size,4);h[8]=8;h[9]=2
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
for(const n of [192,512])await writeFile(join(dist,'icons','icon-'+n+'.png'),icon(n))
// Same original book mark as the installed PWA, with small-format browser fallbacks.
const favicon=icon(32)
await writeFile(join(dist,'icons','favicon-32.png'),favicon)
await writeFile(join(dist,'icons','apple-touch-icon.png'),icon(180))
// ICO header and single PNG image; no external dependency.
const icoHeader=Buffer.alloc(22)
icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(1,4)
icoHeader[6]=32;icoHeader[7]=32
icoHeader.writeUInt16LE(1,10);icoHeader.writeUInt16LE(24,12)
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
const files=['','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','favicon.svg','favicon.ico','icons/favicon-32.png','icons/apple-touch-icon.png',...assets,...noticeFiles]
const h=createHash('sha256')
const template=await readFile('scripts/sw-template.js','utf8')
h.update(template)
for(const f of files)h.update(await readFile(join(dist,f||'index.html')))
// Changing the dictionary must invalidate its lazy cache too.
for(const name of ['itaigi.json','basic-vocabulary-1956.json','official-dictionary.json']){try{h.update(await readFile(join(dist,'data',name)))}catch{}}
const revision=h.digest('hex').slice(0,16)
await writeFile(join(dist,'sw.js'),template.replace('__REVISION__',revision).replace('__FILES__',JSON.stringify(files)))
console.log('PWA offline shell generated:',revision,files.length,'files')
