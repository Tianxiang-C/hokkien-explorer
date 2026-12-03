const enc=new TextEncoder(),dec=new TextDecoder()
export const supportedProvider=p=>['deepseek','gemini','openai-api'].includes(p)
export const validKey=k=>typeof k==='string'&&k.length>=8&&k.length<=512&&!/\s/.test(k)
export const validMaster=k=>typeof k==='string'&&/^[a-fA-F0-9]{64}$/.test(k)
async function master(k){if(!validMaster(k))throw Error('vault_not_configured');return crypto.subtle.importKey('raw',Uint8Array.from(k.match(/../g),v=>parseInt(v,16)),{name:'AES-GCM'},false,['encrypt','decrypt'])}
const base64=b=>btoa(String.fromCharCode(...b))
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const aad=(user,provider)=>enc.encode(JSON.stringify(['hokkien-vault-v1',user,provider]))
export async function seal(secret,user,provider,key){
 if(!supportedProvider(provider)||!validKey(key))throw Error('invalid_key')
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(user,provider)},await master(secret),enc.encode(key))
 return {iv:base64(iv),ciphertext:base64(new Uint8Array(ciphertext))}
}
export async function unseal(secret,user,provider,row){
 if(!supportedProvider(provider))throw Error('invalid_key')
 return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(row.iv),additionalData:aad(user,provider)},await master(secret),bytes(row.ciphertext)))
}
