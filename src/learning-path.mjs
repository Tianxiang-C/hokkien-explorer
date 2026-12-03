import {words} from './core.mjs'
// Teaching order, not a corpus-frequency ranking or validated CEFR level.
export const units=Object.freeze([
 {id:'identity',title:'人称与基本否定',ids:['gua','li','i','lan','m','bo']},
 {id:'daily',title:'饮食与日常动作',ids:['beh','tsiah','lim','kiann','khun']},
 {id:'communication',title:'交流与理解',ids:['kong','thiann','khuann','tsai-iann','siunn']},
 {id:'questions',title:'提问与对话',ids:['siann-mih','an-tsuann']}
])
const byId=new Map(words.map(w=>[w.id,w]))
export function unitWords(id){return (units.find(u=>u.id===id)?.ids||[]).map(id=>byId.get(id)).filter(Boolean)}
export function nextInUnit(id,records){return unitWords(id).find(w=>!records[w.id]?.reviews)||null}
