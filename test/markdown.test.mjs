import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseMarkdown,inlineTokens,displayText} from '../src/markdown.mjs'
test('renders headings, emphasis, list and dividers from tutor answers',()=>{
 const blocks=parseMarkdown('### 3. 吃饱了吗？\n* **汉字**：食飽未？\n* **台罗**：Tsia̍h-pá--bē?\n\n---\n\n说明')
 assert.deepEqual(blocks.map(b=>b.type),['heading','list','rule','paragraph'])
 assert.equal(inlineTokens(blocks[1].items[0])[0].type,'strong')
 assert.equal(inlineTokens(blocks[1].items[0])[0].text,'汉字')
})
test('preserves all romanization tone marks',()=>{
 const s='Tsia\u030dh-pn\u0304g, lí, guá, siánn-mih'
 assert.equal(displayText(s).normalize('NFD'),s.normalize('NFD'))
 assert.ok(displayText(s).includes('\u030d'))
})
test('handles tables, numbered lists and code safely',()=>{
 const blocks=parseMarkdown('| 汉字 | 台罗 |\n| --- | :---: |\n| 我 | guá |\n\n2. 你好\n3. 再见\n\n~~~html\n<script>alert(1)</script>\n~~~')
 assert.deepEqual(blocks.map(b=>b.type),['table','list','code'])
 assert.equal(blocks[0].rows[0][1],'guá')
 assert.equal(blocks[1].start,2)
 assert.equal(blocks[2].text,'<script>alert(1)</script>')
})
test('untrusted markup and links remain text, not executable nodes',()=>{
 const blocks=parseMarkdown('<img src=x onerror=alert(1)>\n[click](javascript:alert(1))')
 assert.equal(blocks[0].type,'paragraph')
 assert.deepEqual(inlineTokens(blocks[0].text),[{type:'text',text:blocks[0].text}])
})
test('plain text and unfinished fences are preserved',()=>{
 assert.equal(parseMarkdown('第一行\n第二行')[0].text,'第一行\n第二行')
 assert.equal(parseMarkdown('~~~\n未完')[0].text,'未完')
 assert.deepEqual(parseMarkdown(''),[])
})

import {citedMarkdown} from '../src/markdown.mjs'
test('citation blocks preserve Markdown emphasis, Unicode offsets and table formatting',()=>{
 const raw='**𠮷詞**\r\n\r\n| A | B |\r\n| --- | --- |\r\n| 台 | 羅 |'
 const chars=[...raw],end=chars.indexOf('詞')+1
 const blocks=citedMarkdown(raw,[{end,index:1},{end,index:1},{end:chars.length,index:2},{end:999,index:3}])
 assert.deepEqual(blocks.map(b=>b.type),['paragraph','table'])
 assert.deepEqual(blocks.map(b=>b.refs),[[1],[2]])
 assert.equal(inlineTokens(blocks[0].text)[0].type,'strong')
 assert.deepEqual(blocks[1].rows,[['台','羅']])
})
