import {CONTENT_POLICY} from './content-policy.mjs'
// Independently authored demonstration vocabulary; not a frequency-ranked corpus.
export const words = [
 ['gua','我','我','guá','第一人称单数','代词'],
 ['li','你','你','lí','第二人称单数','代词'],
 ['i','伊','伊','i','第三人称单数','代词'],
 ['lan','咱','咱','lán','包含听者的我们','代词'],
 ['m','毋','毋','m̄','否定词，不','功能词'],
 ['bo','無','无','bô','没有','功能词'],
 ['beh','欲','欲','beh','想要','功能词'],
 ['tsiah','食','食','tsia̍h','吃','动词'],
 ['lim','啉','啉','lim','喝','动词'],
 ['kong','講','讲','kóng','说','动词'],
 ['thiann','聽','听','thiann','听','动词'],
 ['khuann','看','看','khuànn','看','动词'],
 ['kiann','行','行','kiânn','走','动词'],
 ['khun','睏','困','khùn','睡觉','动词'],
 ['tsai-iann','知影','知影','tsai-iánn','知道','动词'],
 ['siunn','想','想','siūnn','想','动词'],
 ['siann-mih','啥物','啥物','siánn-mih','什么','疑问词'],
 ['an-tsuann','按怎','按怎','án-tsuánn','怎么','疑问词']
].map(([id,traditional,simplified,roman,meaning,category])=>({id,traditional,simplified,roman,meaning,category,dialect:'taiwan-taigi',source:'independent-demo'}))
export function normalize(s) {
 return String(s ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
}
export function searchWords(query, category='全部') {
 const q=normalize(query)
 return words.filter(w=>(category==='全部'||w.category===category)&&[w.traditional,w.simplified,w.roman,w.meaning].some(v=>normalize(v).includes(q)))
}
export const providers = Object.freeze([
 {id:'chatgpt-plan',label:'ChatGPT 订阅',billing:'官方授权待验证',status:'experimental'},
 {id:'deepseek',label:'DeepSeek',billing:'用户 API Key',status:'planned'},
 {id:'gemini',label:'Gemini',billing:'用户 API Key（按供应商额度）',status:'planned'},
 {id:'openai-api',label:'OpenAI API',billing:'独立计费',status:'planned'}
])
export const tasks=['解释常见用法','比较近义词','生成口语练习','分析句型与变调','生成例句与逐句解析']
export function buildPrompt(word,task,question=''){
 const imported=word?.source==='itaigi-cc0'&&/^itaigi:[A-Za-z0-9._-]{1,80}$/.test(word.id)&&['traditional','roman','meaning'].every(k=>typeof word[k]==='string')
 if((!imported&&!words.some(w=>w.id===word?.id))||!tasks.includes(task)) throw new Error('Unknown word or task')
 if(typeof question!=='string'||question.length>2000) throw new Error('Invalid question')
 return ['你是一名台湾闽南语学习助手。请用简体中文讲解，语言名称统一使用“台湾闽南语”和“普通话”。','目标词：'+word.traditional+'（'+word.roman+'），'+(imported?'词典对应普通话：':'示例释义：')+word.meaning+'。','任务：'+task,task==='生成例句与逐句解析'?'请生成5个短句，逐句提供闽南语汉字、台罗本调拼写、普通话翻译、场景、语法说明；标注为 AI 自编待核查例句，不得声称来自语料库，不确定读音请说明；普通话翻译应自然表达原句含义，不要将可能的惯用语机械直译；不能确认惯用或引申义时明确标注不确定性，不得仅凭对照词编造用法。仅返回 JSON 对象，不附加 Markdown 或说明：{"examples":[{"han":"闽南语汉字","roman":"台罗本调","meaning":"普通话翻译","topic":"场景","grammar":"语法及不确定性说明"}]}。最多5条。':'','补充问题：'+question,imported?'资料来源：iTaigi 华台辞典（CC0），经 ChhoeTaigiDatabase 整理，词条 ID '+word.id+'。原始资料是对照词而非完整释义，不能据此推断未提供的用法。教育部词典核查入口：'+dictionaryUrl(word)+'。区分来源和生成例句；没有访问资料时不要声称核查，不要编造词频、读音、变调或引用。':'以上是独立编写的示例数据，不是已经核验的官方词典引文。请核查权威词典，区分已核实内容和生成例句；不能核实时明确说明，不要编造词频、读音、变调或引用。',CONTENT_POLICY].join('\n')
}
export function officialExamplesUrl(word){
 return 'https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_ku&tsha='+encodeURIComponent(word.traditional||word.roman)
}
export function dictionaryUrl(word){
 return 'https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_su&tsha='+encodeURIComponent(word.traditional||word.roman)
}
