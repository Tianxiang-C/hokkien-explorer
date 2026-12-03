import assert from 'node:assert/strict'
const base=new URL(process.argv[2]||'http://127.0.0.1:8787')
const expectedLogin=process.env.EXPECT_LOGIN==='true'
const expectedAI=process.env.EXPECT_AI==='true'
async function request(path){const r=await fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(10000)});return r}
let status
for(let i=0;i<30;i++){try{status=await request('/api/status');if(status.ok)break}catch{}await new Promise(r=>setTimeout(r,1000))}
assert.ok(status?.ok,'Worker status endpoint unavailable')
assert.match(status.headers.get('cache-control')||'',/no-store/)
assert.deepEqual(await status.json(),{login:expectedLogin,ai:expectedAI,chatgptPlan:false})
const home=await request('/');assert.equal(home.status,200);assert.match(await home.text(),/闽南语探索/)
const dict=await request('/data/itaigi.json');assert.equal(dict.status,200);const data=await dict.json();assert.equal(data.entries.length,data.count);assert.ok(data.count>=10000);assert.equal(data.license,'CC0-1.0')
const ids=await (await request('/data/itaigi-ids.json')).json();assert.equal(ids.length,data.count);assert.equal(new Set(ids).size,data.count);assert.equal(ids[0],data.entries[0].id)
const manifest=await (await request('/manifest.webmanifest')).json();assert.equal(manifest.display,'standalone')
for(const icon of manifest.icons){const r=await request('/'+icon.src);assert.equal(r.status,200);assert.equal(Buffer.from(await r.arrayBuffer()).subarray(1,4).toString(),'PNG')}
const sw=await request('/sw.js');assert.equal(sw.status,200);assert.match(await sw.text(),/relative\.startsWith\('api\/'\)/)
assert.equal((await request('/api/bookmarks')).status,expectedLogin?401:503)
console.log('HTTP smoke checks passed:',data.count,'dictionary entries, assets, PWA and unauthenticated API')
