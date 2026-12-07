import test from 'node:test'
import assert from 'node:assert/strict'
import {isTranslationTurn,localHokkienVoice,parseTranslation,translationPrompt} from '../src/translation.mjs'

test('translation prompts and replies can be recognized after chat restoration',()=>{
 const prompt=translationPrompt('你知道吗？')
 assert.ok(isTranslationTurn({role:'user',content:prompt}))
 assert.match(prompt,/词典本调/)
 assert.deepEqual(parseTranslation('```json\n{"hanji":"你敢知影？","tailo":"Lí kám tsai-iánn?"}\n```'),
  {hanji:'你敢知影？',tailo:'Lí kám tsai-iánn?'})
 assert.equal(parseTranslation('{"hanji":"你敢知影？","tailo":"Lí 知影?"}'),null)
 assert.equal(parseTranslation('{"hanji":"你敢知影？","tailo":"Li2 kam2 tsai-iann2"}'),null)
})

test('only a local voice explicitly tagged Southern Min can play translations',()=>{
 const mandarin={lang:'zh-TW',localService:true}
 const remote={lang:'nan-TW',localService:false}
 const voice={lang:'nan-TW',localService:true}
 assert.equal(localHokkienVoice([mandarin,remote,{lang:'nan',localService:true},{lang:'nan-CN',localService:true}]),undefined)
 assert.equal(localHokkienVoice([mandarin,remote,voice]),voice)
})
