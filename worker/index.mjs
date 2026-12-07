import {officialExamples} from './official-audio.mjs'
import {conversationRoute} from './conversations.mjs'
import {seal,unseal,validMaster,validKey,supportedProvider} from './vault.mjs'
import {cleanRecord} from '../src/record.mjs'
import { words } from '../src/core.mjs'
import { runAI, validateAI, ProviderError } from './ai.mjs'
import { randomToken, hashToken, pkceChallenge, cookie, secureCookie, validToken, sameOrigin, json, readBody } from './security.mjs'
const SID='__Host-hokkien-session', OAUTH='__Host-hokkien-oauth'
const validIds=new Set(words.map(w=>w.id))
let manifestPromise=null
async function knownWordId(id,env){
 if(validIds.has(id))return true
 if(typeof id!=='string'||!/^itaigi:[A-Za-z0-9._-]{1,80}$/.test(id)||!env.ASSETS)return false
 if(!manifestPromise)manifestPromise=(async()=>{const r=await env.ASSETS.fetch(new Request(env.APP_ORIGIN+'/data/itaigi-ids.json'));if(!r.ok)throw Error('manifest_unavailable');const ids=await r.json();if(!Array.isArray(ids)||ids.length>100000||ids.some(x=>typeof x!=='string'||!/^itaigi:[A-Za-z0-9._-]{1,80}$/.test(x)))throw Error('manifest_invalid');return new Set(ids)})().catch(e=>{manifestPromise=null;throw e})
 return (await manifestPromise).has(id)
}
const now=()=>Math.floor(Date.now()/1000)
const configured=e=>Boolean(e.DB&&e.APP_ORIGIN&&e.GITHUB_CLIENT_ID&&e.GITHUB_CLIENT_SECRET&&(e.STAGING_MODE!=='true'||/^\d+(,\d+)*$/.test(e.STAGING_TESTER_IDS||'')))
const permitted=(env,id)=>env.STAGING_MODE!=='true'||String(env.STAGING_TESTER_IDS||'').split(',').includes(String(id).replace(/^github:/,''))
const redirect=(url,cookies=[])=>{const h=new Headers({Location:url,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:302,headers:h})}
async function user(req,env){
 const token=cookie(req,SID);if(!validToken(token))return null
 const row=await env.DB.prepare('SELECT users.id,users.login FROM sessions JOIN users ON users.id=sessions.user_id WHERE token_hash=? AND expires_at>?').bind(await hashToken(token),now()).first()
 return row&&permitted(env,row.id)?row:null
}
async function start(env){
 const state=randomToken(), verifier=randomToken()
 await env.DB.prepare('DELETE FROM oauth_attempts WHERE expires_at<=?').bind(now()).run()
 await env.DB.prepare('INSERT INTO oauth_attempts(state_hash,verifier,expires_at) VALUES(?,?,?)').bind(await hashToken(state),verifier,now()+600).run()
 const url=new URL('https://github.com/login/oauth/authorize')
 for(const [k,v] of Object.entries({client_id:env.GITHUB_CLIENT_ID,redirect_uri:env.APP_ORIGIN+'/api/auth/callback',state,code_challenge:await pkceChallenge(verifier),code_challenge_method:'S256'}))url.searchParams.set(k,v)
 return redirect(url.toString(),[secureCookie(OAUTH,state,600)])
}
// Return bounded diagnostic codes, never upstream bodies, tokens, URLs or exception text.
async function callback(req,env,url){
 const state=url.searchParams.get('state'), code=url.searchParams.get('code')
 if(!validToken(state)||state!==cookie(req,OAUTH)||!code||code.length>512)return json({error:'invalid_oauth_state'},400)
 let attempt
 try{attempt=await env.DB.prepare('DELETE FROM oauth_attempts WHERE state_hash=? AND expires_at>? RETURNING verifier').bind(await hashToken(state),now()).first()}catch{return json({error:'oauth_state_storage_failed'},503)}
 if(!attempt)return json({error:'expired_oauth_state'},400)
 let grant
 try{
 const body=new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,redirect_uri:env.APP_ORIGIN+'/api/auth/callback',code_verifier:attempt.verifier}).toString()
 const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded','User-Agent':'hokkien-explorer'},body,redirect:'manual',signal:AbortSignal.timeout(15000)})
 if(!r.ok)return json({error:'oauth_exchange_http_failed'},502)
 grant=await r.json()
 }catch{return json({error:'oauth_exchange_transport_failed'},502)}
 if(typeof grant?.access_token!=='string'||!grant.access_token){
 const known=['incorrect_client_credentials','bad_verification_code','redirect_uri_mismatch','unverified_user_email','access_denied','incorrect_code_verifier']
 return json({error:'oauth_exchange_failed',reason:known.includes(grant?.error)?grant.error:'provider_rejected'},400)
 }
 let p
 try{
 const pr=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+grant.access_token,Accept:'application/vnd.github+json','User-Agent':'hokkien-explorer','X-GitHub-Api-Version':'2022-11-28'},redirect:'manual',signal:AbortSignal.timeout(15000)})
 if(!pr.ok)return json({error:'oauth_profile_http_failed'},502)
 p=await pr.json()
 }catch{return json({error:'oauth_profile_transport_failed'},502)}
 if(!Number.isSafeInteger(p?.id)||typeof p.login!=='string')return json({error:'oauth_profile_invalid'},502)
 if(!permitted(env,p.id))return json({error:'tester_not_allowed'},403)
 try{
 const id='github:'+p.id,token=randomToken(),old=cookie(req,SID)
 await env.DB.batch([
 env.DB.prepare('INSERT INTO users(id,login,created_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login').bind(id,p.login,now()),
 env.DB.prepare('DELETE FROM sessions WHERE expires_at<=? OR token_hash=?').bind(now(),validToken(old)?await hashToken(old):''),
 env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hashToken(token),id,now()+604800)])
 return redirect(env.APP_ORIGIN+'/',[secureCookie(SID,token,604800),secureCookie(OAUTH,'',0)])
 }catch{return json({error:'oauth_session_storage_failed'},503)}
}
export async function handle(req,env){
 const url=new URL(req.url),path=url.pathname,method=req.method
 if(path!=='/api'&&!path.startsWith('/api/'))return env.ASSETS.fetch(req)
 if(path==='/api/status'&&method==='GET')return json({login:configured(env),ai:configured(env)&&env.ENABLE_AI==='true',chatgptPlan:false})
 const audioWord = /^\/api\/official-examples\/([1-9][0-9]{0,8})$/.exec(path)
 if (audioWord && method==='GET') return officialExamples(audioWord[1])
 if(!configured(env))return json({error:'service_not_configured'},503)
 if(url.origin!==env.APP_ORIGIN)return json({error:'wrong_origin'},400)
 if(!['GET','HEAD'].includes(method)&&!sameOrigin(req,env.APP_ORIGIN))return json({error:'origin_rejected'},403)
 if(path==='/api/auth/start'&&method==='GET')return start(env)
 if(path==='/api/auth/callback'&&method==='GET')return callback(req,env,url)
 const u=await user(req,env)
 if(path==='/api/me'&&method==='GET')return json({user:u})
 if(!u)return json({error:'login_required'},401)
 // The session remains authoritative; expected account only rejects stale browser tabs.
 const expected=req.headers.get('X-Hokkien-Account');if(expected!==null&&expected!==u.id)return json({error:'account_changed'},409)
 if(path==='/api/logout'&&method==='POST'){
 await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hashToken(cookie(req,SID))).run()
 const r=json({ok:true});r.headers.append('Set-Cookie',secureCookie(SID,'',0));return r
 }
 if(path==='/api/conversations'||path.startsWith('/api/conversations/'))return conversationRoute(req,env.DB,u.id,id=>knownWordId(id,env))
 if(path==='/api/bookmarks'&&method==='GET'){
 const r=await env.DB.prepare('SELECT word_id,present,revision FROM bookmarks WHERE user_id=?').bind(u.id).all()
 return json({bookmarks:r.results})
 }
 if(path==='/api/bookmarks'&&method==='PUT'){
 const b=await readBody(req)
 if(!(await knownWordId(b.wordId,env))||typeof b.present!=='boolean'||!Number.isSafeInteger(b.revision)||b.revision<0)return json({error:'invalid_bookmark'},400)
 const row=await env.DB.prepare('INSERT INTO bookmarks(user_id,word_id,present,revision) SELECT ?,?,?,1 WHERE ?=0 ON CONFLICT(user_id,word_id) DO UPDATE SET present=excluded.present,revision=bookmarks.revision+1 WHERE bookmarks.revision=? RETURNING word_id,present,revision').bind(u.id,b.wordId,Number(b.present),b.revision,b.revision).first()
 // Existing revisions > 0 cannot use the insert branch; perform guarded update.
 const updated=row|| (b.revision>0?await env.DB.prepare('UPDATE bookmarks SET present=?,revision=revision+1 WHERE user_id=? AND word_id=? AND revision=? RETURNING word_id,present,revision').bind(Number(b.present),u.id,b.wordId,b.revision).first():null)
 if(!updated)return json({error:'revision_conflict'},409)
 return json({bookmark:updated})
 }
 if(path==='/api/study'&&method==='GET'){
 const r=await env.DB.prepare('SELECT word_id,payload,revision FROM study_records WHERE user_id=?').bind(u.id).all()
 return json({records:r.results.map(x=>({wordId:x.word_id,record:JSON.parse(x.payload),revision:x.revision}))})
 }
 if(path==='/api/study'&&method==='PUT'){
 const b=await readBody(req,48000)
 if(!(await knownWordId(b.wordId,env))||!Number.isSafeInteger(b.revision)||b.revision<0)return json({error:'invalid_study_record'},400)
 let payload;try{payload=JSON.stringify(cleanRecord(b.record))}catch{return json({error:'invalid_study_record'},400)}
 if(new TextEncoder().encode(payload).length>36000)return json({error:'record_too_large'},400)
 const row=b.revision===0?await env.DB.prepare('INSERT INTO study_records(user_id,word_id,payload,revision) VALUES(?,?,?,1) ON CONFLICT DO NOTHING RETURNING revision').bind(u.id,b.wordId,payload).first():await env.DB.prepare('UPDATE study_records SET payload=?,revision=revision+1 WHERE user_id=? AND word_id=? AND revision=? RETURNING revision').bind(payload,u.id,b.wordId,b.revision).first()
 return row?json({wordId:b.wordId,record:JSON.parse(payload),revision:row.revision}):json({error:'revision_conflict'},409)
 }
 if(path==='/api/keys'&&method==='GET'){
 if(!validMaster(env.VAULT_MASTER_KEY))return json({enabled:false,providers:[]})
 const r=await env.DB.prepare('SELECT provider FROM provider_keys WHERE user_id=?').bind(u.id).all()
 return json({enabled:true,providers:r.results.map(x=>x.provider)})
 }
 if(path==='/api/keys'&&['PUT','DELETE'].includes(method)){
 const b=await readBody(req)
 if(!supportedProvider(b.provider))return json({error:'provider_unavailable'},400)
 if(method==='DELETE'){await env.DB.prepare('DELETE FROM provider_keys WHERE user_id=? AND provider=?').bind(u.id,b.provider).run();return json({ok:true})}
 if(!validMaster(env.VAULT_MASTER_KEY))return json({error:'vault_not_configured'},503)
 if(!validKey(b.key))return json({error:'invalid_key'},400)
 const encrypted=await seal(env.VAULT_MASTER_KEY,u.id,b.provider,b.key)
 await env.DB.prepare('INSERT INTO provider_keys(user_id,provider,ciphertext,iv) VALUES(?,?,?,?) ON CONFLICT(user_id,provider) DO UPDATE SET ciphertext=excluded.ciphertext,iv=excluded.iv').bind(u.id,b.provider,encrypted.ciphertext,encrypted.iv).run()
 return json({ok:true})
 }
 if(path==='/api/account'&&method==='DELETE'){
 await env.DB.prepare('DELETE FROM users WHERE id=?').bind(u.id).run()
 const r=json({ok:true});r.headers.append('Set-Cookie',secureCookie(SID,'',0));return r
 }
 if(path==='/api/ai'&&method==='POST'){
 if(env.ENABLE_AI!=='true')return json({error:'ai_disabled'},503)
 const b=await readBody(req,48000)
 if(!b.key&&b.useSavedKey===true){
 if(!supportedProvider(b.provider)||!validMaster(env.VAULT_MASTER_KEY))return json({error:'vault_not_configured'},503)
 const row=await env.DB.prepare('SELECT ciphertext,iv FROM provider_keys WHERE user_id=? AND provider=?').bind(u.id,b.provider).first()
 if(!row)return json({error:'key_not_saved'},400)
 try{b.key=await unseal(env.VAULT_MASTER_KEY,u.id,b.provider,row)}catch{return json({error:'key_decryption_failed'},503)}
 }
 validateAI(b)
 const bucket=Math.floor(now()/3600)
 const quota=await env.DB.prepare('INSERT INTO ai_rate(user_id,bucket,count) VALUES(?,?,1) ON CONFLICT(user_id,bucket) DO UPDATE SET count=count+1 WHERE count<20 RETURNING count').bind(u.id,bucket).first()
 if(!quota)return json({error:'app_rate_limited'},429)
 await env.DB.prepare('DELETE FROM ai_rate WHERE bucket<?').bind(bucket-48).run()
 return json(await runAI(b))
 }
 return json({error:'not_found'},404)
}
export default {async fetch(req,env){try{return await handle(req,env)}catch(e){if(e instanceof ProviderError)return json({error:e.code},e.status);if(['invalid_body','body_too_large'].includes(e?.message)||e instanceof SyntaxError)return json({error:'invalid_body'},400);return json({error:'internal_error'},500)}}}
