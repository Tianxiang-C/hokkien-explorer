export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function hashToken(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('')}
export async function pkceChallenge(value){return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export function cookie(req,name){const pair=(req.headers.get('Cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='));return pair?.slice(name.length+1)||''}
export function secureCookie(name,value,maxAge){return name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+maxAge}
export function validToken(t){return typeof t==='string'&&/^[a-f0-9]{64}$/.test(t)}
export function sameOrigin(req,origin){return req.headers.get('Origin')===origin}
export function json(body,status=200){return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
export async function readBody(req,limit=12000){
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw new Error('invalid_body')
 const reader=req.body?.getReader();if(!reader)throw new Error('invalid_body')
 const chunks=[];let size=0
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new Error('body_too_large')}chunks.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
 const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('invalid_body');return data
}
