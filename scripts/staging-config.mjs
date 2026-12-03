import {writeFile} from 'node:fs/promises'
const name='hokkien-explorer-staging'
export function stagingConfig(env){
 const origin=env.STAGING_ORIGIN||''
 const url=new URL(origin)
 if(url.protocol!=='https:'||url.origin!==origin||!new RegExp('^'+name+'\\.[a-z0-9-]+\\.workers\\.dev$').test(url.hostname))throw Error('STAGING_ORIGIN must be the exact HTTPS workers.dev staging origin')
 const db=env.STAGING_D1_ID||''
 if(db&&!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(db))throw Error('Invalid staging D1 ID')
 const ids=env.STAGING_TESTER_IDS||''
 if(ids&&!/^\d+(,\d+)*$/.test(ids))throw Error('Tester IDs must be comma-separated numeric GitHub IDs')
 if(db&&!ids)throw Error('Staging with a database requires an explicit tester allowlist')
 if(env.STAGING_ENABLE_AI==='true'&&!db)throw Error('AI needs a configured staging database')
 return {name,main:'worker/index.mjs',compatibility_date:'2026-12-03',workers_dev:true,preview_urls:false,assets:{directory:'./dist',binding:'ASSETS',not_found_handling:'single-page-application',run_worker_first:['/api','/api/*']},vars:{APP_ORIGIN:origin,ENABLE_AI:env.STAGING_ENABLE_AI==='true'?'true':'false',STAGING_TESTER_IDS:ids,STAGING_MODE:'true'},...(db?{d1_databases:[{binding:'DB',database_name:'hokkien-explorer-staging',database_id:db,migrations_dir:'migrations'}]}:{})}
}
if(process.argv[1]&&process.argv[1].endsWith('staging-config.mjs'))await writeFile('wrangler.staging.generated.json',JSON.stringify(stagingConfig(process.env),null,2)+'\n')
