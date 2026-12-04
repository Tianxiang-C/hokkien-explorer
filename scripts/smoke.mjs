import assert from 'node:assert/strict'
const base=new URL(process.argv[2]||'http://127.0.0.1:8787')
const expectedLogin=process.env.EXPECT_LOGIN==='true'
const expectedAI=process.env.EXPECT_AI==='true'
async function request(path){const r=await fetch(new URL(path,base),{redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(10000)});return r}
let status
for(let i=0;i<30;i++){try{status=await request('/api/status');if(status.ok)break}catch{}await new Promise(r=>setTimeout(r,1000))}
assert.ok(status?.ok,'Worker status endpoint unavailable')
assert.match(status.headers.get('cache-control')||'',/no-store/)
assert.deepEqual(await status.json(),{login:expectedLogin,ai:expectedAI,chatgptPlan:false})
// Worker deployments can become visible at different edge locations after deploy returns.
// Do not accept an old bundle: retry the canonical home and require the new version.
let js='',lastAsset=''
for(let i=0;i<30;i++){
 try{
  const home=await request('/');assert.equal(home.status,200)
  const html=await home.text();assert.match(html,/闽南语探索/);assert.match(html,/rel="icon"[^>]*href="\.\/favicon-min\.svg"/);assert.match(html,/rel="icon"[^>]*href="\.\/icons\/min-32\.png"/);assert.match(html,/rel="apple-touch-icon"[^>]*href="\.\/icons\/min-180\.png"/)
  const entry=html.match(/<script[^>]+src="([^"]+\.js)"/);assert.ok(entry,'compiled entry missing')
  lastAsset=entry[1];const bundle=await request(entry[1]);assert.equal(bundle.status,200)
  js=await bundle.text();if(js.includes('v0.9.1'))break
 }catch{}
 if(i<29)await new Promise(r=>setTimeout(r,2000))
}
assert.ok(js.includes('v0.9.1'),'Expected v0.9.1 bundle not visible at canonical home; last entry: '+lastAsset)
assert.ok(js.includes('连续短语匹配'));assert.ok(js.includes('简繁匹配，保留原字形'));assert.ok(js.includes('对照释义简繁匹配'));assert.ok(js.includes('词头精确匹配'));assert.ok(js.includes('普通话释义'));assert.ok(js.includes('联网核查'));assert.ok(js.includes('web-toggle'));assert.ok(js.includes('学习资料已同步'));assert.ok(js.includes('收藏同步冲突'));assert.ok(js.includes('DeepSeek 联网与普通对话共享近期上下文'));assert.ok(js.includes('临时联网问答'));assert.ok(!js.includes('本次独立核查'));assert.ok(js.includes('Google 返回的检索来源'));assert.ok(js.includes('DeepSeek 返回的检索来源'));assert.ok(js.includes('DeepSeek Flash（默认）'));assert.ok(js.includes('历史会话'));assert.ok(js.includes('另存为新会话'));assert.ok(js.includes('一个中国原则'));assert.ok(js.includes('查看原始结构化返回'));assert.ok(js.includes('本次未识别到有效的结构化例句'))
const dict=await request('/data/itaigi.json');assert.equal(dict.status,200);const data=await dict.json();assert.equal(data.entries.length,data.count);assert.ok(data.count>=10000);assert.equal(data.license,'CC0-1.0')
const {unifiedSearch}=await import('../src/dictionary.mjs')
const firstSearchStart=performance.now()
const greeting=unifiedSearch(data.entries,'你好')
const firstSearchMs=performance.now()-firstSearchStart
const secondSearchStart=performance.now()
const traditional=unifiedSearch(data.entries,'學校'),simplified=unifiedSearch(data.entries,'学校')
const repeatSearchMs=performance.now()-secondSearchStart
assert.ok(traditional.length>0&&simplified.length>0,'Real dataset school query unavailable')
assert.ok(traditional.some(w=>simplified.some(s=>s.id===w.id)),'No common source record across school spellings')
console.log('Real dataset school lookup:',traditional.length,'traditional;',simplified.length,'simplified; first query',Math.round(firstSearchMs),'ms; two repeat queries',Math.round(repeatSearchMs),'ms')
console.log('Real dataset greeting lookup:',greeting.length,'matches; if empty, UI offers free AI query')
assert.ok(unifiedSearch(data.entries,data.entries[0].traditional||data.entries[0].roman).length>0)
const ids=await (await request('/data/itaigi-ids.json')).json();assert.equal(ids.length,data.count);assert.equal(new Set(ids).size,data.count);assert.equal(ids[0],data.entries[0].id)
const refResponse=await request('/data/basic-vocabulary-1956.json');assert.equal(refResponse.status,200)
const {validateReference,referenceIndex,searchReference}=await import('../src/reference.mjs');const reference=validateReference(await refResponse.json());assert.ok(reference.count>=5000);assert.ok(reference.entries.some(r=>r.LekuPoj&&r.LekuHoabun));assert.ok(searchReference(referenceIndex(reference),'知道').length>0);assert.ok(js.includes('历史教材参考'));assert.ok(js.includes('原始例句（白话字）'));console.log('Historical reference:',reference.count,'records; examples:',reference.entries.filter(r=>r.LekuPoj).length,'records')
const officialResponse=await request('/data/official-dictionary.json');assert.equal(officialResponse.status,200)
const {validateOfficial,officialIndex,searchOfficial}=await import('../src/official-dictionary.mjs');const official=validateOfficial(await officialResponse.json());assert.ok(official.counts.詞目>=10000);assert.ok(official.counts.義項>=10000);assert.ok(official.counts.例句>=10000);const officialHits=searchOfficial(officialIndex(official),'知影');assert.ok(officialHits.some(e=>e.word.漢字==='知影'&&e.senses.length));assert.ok(js.includes('官方词典原文'));assert.ok(js.includes('CC BY-ND 3.0 TW'));console.log('Official dictionary:',JSON.stringify(official.counts),'real query matches:',officialHits.length)
const notices=await request('/licenses/opencc-js/PROJECT-NOTICE.txt');assert.equal(notices.status,200);assert.match(await notices.text(),/opencc-js 1.4.2/)
const svgIcon=await request('/favicon.svg');assert.equal(svgIcon.status,200);assert.match(svgIcon.headers.get('content-type')||'',/image\/svg\+xml/);const svgText=await svgIcon.text();assert.match(svgText,/<svg[^>]*viewBox="0 0 1000 1000"/);assert.ok(svgText.includes('闽南语探索')&&svgText.includes('fill-rule="evenodd"')&&svgText.includes('M450,309'));for(const path of ['/favicon-min.svg','/favicon-speech.svg']){const alias=await request(path);assert.equal(alias.status,200);assert.equal(await alias.text(),svgText)}
for(const [path,size] of [['/icons/favicon-32.png',32],['/icons/apple-touch-icon.png',180],['/icons/speech-32.png',32],['/icons/speech-180.png',180],['/icons/min-32.png',32],['/icons/min-180.png',180]]){const r=await request(path);assert.equal(r.status,200);assert.match(r.headers.get('content-type')||'',/image\/png/);const b=Buffer.from(await r.arrayBuffer());assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size)}
const ico=await request('/favicon.ico');assert.equal(ico.status,200);const icoBytes=Buffer.from(await ico.arrayBuffer());assert.equal(icoBytes.readUInt16LE(2),1);assert.equal(icoBytes.readUInt16LE(4),1);assert.equal(icoBytes[6],32);assert.equal(icoBytes.subarray(23,26).toString(),'PNG');console.log('Browser favicon, ICO fallback and Apple touch icon verified')
const manifest=await (await request('/manifest.webmanifest')).json();assert.equal(manifest.display,'standalone');assert.deepEqual(manifest.icons.map(i=>i.src),['icons/min-192.png','icons/min-512.png'])
for(const icon of manifest.icons){const r=await request('/'+icon.src);assert.equal(r.status,200);assert.equal(Buffer.from(await r.arrayBuffer()).subarray(1,4).toString(),'PNG')}
const sw=await request('/sw.js');assert.equal(sw.status,200);const swText=await sw.text();assert.match(swText,/relative\.startsWith\('api\/'\)/);for(const path of ['favicon.svg','favicon.ico','icons/favicon-32.png','icons/apple-touch-icon.png','favicon-speech.svg','icons/speech-32.png','icons/speech-180.png','icons/speech-192.png','icons/speech-512.png','favicon-min.svg','icons/min-32.png','icons/min-180.png','icons/min-192.png','icons/min-512.png'])assert.ok(swText.includes(path))
assert.equal((await request('/api/bookmarks')).status,expectedLogin?401:503)

if(expectedLogin){
 for(const path of ['/api/study','/api/keys','/api/conversations'])assert.equal((await request(path)).status,401)
 const me=await request('/api/me');assert.equal(me.status,200);assert.deepEqual(await me.json(),{user:null})
 const auth=await request('/api/auth/start');assert.equal(auth.status,302)
 const location=new URL(auth.headers.get('location'))
 assert.equal(location.origin,'https://github.com')
 assert.equal(location.pathname,'/login/oauth/authorize')
 assert.equal(location.searchParams.get('redirect_uri'),new URL('/api/auth/callback',base).href)
 assert.ok(Boolean(location.searchParams.get('client_id')),'OAuth client ID missing')
 assert.equal(location.searchParams.get('code_challenge_method'),'S256')
 assert.ok(/^[A-Za-z0-9_-]{43}$/.test(location.searchParams.get('code_challenge')||''),'PKCE challenge invalid')
 assert.ok(/^[a-f0-9]{64}$/.test(location.searchParams.get('state')||''),'OAuth state invalid')
 const sessionCookie=auth.headers.get('set-cookie')||''
 for(const flag of ['__Host-hokkien-oauth=','Secure','HttpOnly','SameSite=Lax','Path=/'])assert.ok(sessionCookie.includes(flag),'OAuth cookie security flag missing')
 assert.match(auth.headers.get('cache-control')||'',/no-store/)
 assert.equal((await request('/api/auth/callback?state=invalid&code=invalid')).status,400)
 const foreign=await fetch(new URL('/api/study',base),{method:'PUT',headers:{Origin:'https://example.invalid','Content-Type':'application/json'},body:'{}',redirect:'manual',signal:AbortSignal.timeout(10000)})
 assert.equal(foreign.status,403)
 console.log('OAuth entry, PKCE, cookie flags, invalid callback and unauthenticated access checks passed; interactive GitHub login still requires a tester.')
}

console.log('HTTP smoke checks passed:',data.count,'dictionary entries, assets, PWA and unauthenticated API')
