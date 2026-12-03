// Temporary provisioning endpoint only. Replaced by worker/index.mjs and built assets.
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
  if(url.pathname==='/api/status'){
   return Response.json({login:false,ai:false,chatgptPlan:false,provisioning:true},{headers})
  }
  if(url.pathname==='/'){
   return new Response('闽南语探索：测试环境已创建，完整学习网站尚未发布。',{status:503,headers:{...headers,'Content-Type':'text/plain; charset=utf-8','Retry-After':'3600'}})
  }
  return new Response('Not found',{status:404,headers})
 }
}
