import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scheduleReview,dueWords,nextCore,validStudyId,loadStudy} from '../src/study.mjs'
import {examples,examplesFor} from '../src/examples.mjs'
import {words} from '../src/core.mjs'
test('review intervals and due queue',()=>{const now=100000;const r=scheduleReview(null,'good',now);assert.equal(r.interval,3);assert.equal(r.dueAt,now+3*86400000);assert.equal(scheduleReview(r,'again',now).dueAt,now+600000);assert.equal(scheduleReview(r,'easy',now).interval,9);assert.equal(dueWords(words,{gua:r},r.dueAt)[0].id,'gua');assert.equal(dueWords(words,{gua:r},now).length,0);assert.equal(nextCore({gua:r}).id,'li');assert.throws(()=>scheduleReview(null,'invalid',now))})
test('study records and account storage key are caller scoped',()=>{assert.equal(validStudyId('itaigi:123'),true);assert.equal(validStudyId('__proto__'),false);const mock={getItem:key=>key==='a'?'{"gua":{"note":"one"},"__proto__":{"note":"bad"}}':'{}'};assert.deepEqual(loadStudy(mock,'a'),{gua:{note:'one'}});assert.deepEqual(loadStudy(mock,'b'),{})})
test('examples explicitly marked unreviewed and linked to core IDs',()=>{assert.ok(examples.length>=14);assert.ok(examples.every(e=>e.verification==='pending-native-review'&&e.wordIds.every(id=>words.some(w=>w.id===id))));assert.ok(words.every(w=>examplesFor(w).length>0));assert.ok(examplesFor({source:'itaigi-cc0',roman:'tsai-iánn'}).length>0);assert.equal(examplesFor({source:'itaigi-cc0',roman:'x'}).length,0)})
