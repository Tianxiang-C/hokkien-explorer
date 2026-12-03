import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stagingConfig} from '../scripts/staging-config.mjs'
const env={STAGING_ORIGIN:'https://hokkien-explorer-staging.example.workers.dev'}
test('staging target is isolated and guest by default',()=>{const c=stagingConfig(env);assert.equal(c.name,'hokkien-explorer-staging');assert.equal(c.vars.ENABLE_AI,'false');assert.equal(c.d1_databases,undefined);assert.equal(c.preview_urls,false)})
test('reject unsafe targets or missing tester restrictions',()=>{assert.throws(()=>stagingConfig({...env,STAGING_ORIGIN:'https://hokkien-explorer.example.workers.dev'}));assert.throws(()=>stagingConfig({...env,STAGING_ENABLE_AI:'true'}));const db='12345678-1234-1234-1234-123456789abc';assert.throws(()=>stagingConfig({...env,STAGING_D1_ID:db}));assert.equal(stagingConfig({...env,STAGING_D1_ID:db,STAGING_TESTER_IDS:'123'}).d1_databases[0].database_id,db)})
