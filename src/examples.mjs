// Independent practice sentences, not quoted corpus examples or checked by a native speaker.
// Written tone marks are citation forms, not surface-tone transcription.
const rows=[
 ['我欲食飯。','Guá beh tsia̍h-pn̄g.','我想吃饭。',['gua','beh','tsiah'],'日常生活'],
 ['你欲啉茶？','Lí beh lim tê?','你想喝茶吗？',['li','beh','lim'],'饮食'],
 ['伊佇厝內。','I tī tshù-lāi.','他/她在家。',['i'],'日常生活'],
 ['咱來聽歌。','Lán lâi thiann kua.','我们来听歌吧。',['lan','thiann'],'兴趣'],
 ['我毋知影。','Guá m̄ tsai-iánn.','我不知道。',['gua','m','tsai-iann'],'交流'],
 ['我無錢。','Guá bô tsînn.','我没有钱。',['gua','bo'],'日常生活'],
 ['你欲講啥物？','Lí beh kóng siánn-mih?','你想说什么？',['li','beh','kong','siann-mih'],'交流'],
 ['我欲看冊。','Guá beh khuànn tsheh.','我想看书。',['gua','beh','khuann'],'学习'],
 ['咱來行。','Lán lâi kiânn.','我们来走吧。',['lan','kiann'],'出行'],
 ['我欲睏矣。','Guá beh khùn--ah.','我想睡了。',['gua','beh','khun'],'日常生活'],
 ['你咧想啥物？','Lí teh siūnn siánn-mih?','你在想什么？',['li','siunn','siann-mih'],'交流'],
 ['按怎講？','Án-tsuánn kóng?','怎么说？',['an-tsuann','kong'],'学习'],
 ['你食飽未？','Lí tsia̍h-pá--buē?','你吃饱了吗？',['li','tsiah'],'饮食'],
 ['你知影無？','Lí tsai-iánn--bô?','你知道吗？',['li','tsai-iann','bo'],'交流']
]
export const examples=rows.map(([han,roman,meaning,wordIds,topic],i)=>({id:'practice:'+String(i+1),han,roman,meaning,wordIds,topic,source:'authored-practice',verification:'pending-native-review'}))
export function examplesFor(word){
 if(!word)return []
 if(word.source==='independent-demo')return examples.filter(e=>e.wordIds.includes(word.id))
 // Match complete romanized word/phrase, not arbitrary character substrings.
 const normalize=s=>String(s||'').normalize('NFC').toLowerCase().trim()
 const roman=normalize(word.roman)
 if(!roman)return []
 const han=String(word.traditional||'').trim()
 return examples.filter(e=>e.wordIds.some(id=>coreLookup[id]===roman&&(!han||coreHan[id]===han)))
}
const coreHan={gua:'我',li:'你',i:'伊',lan:'咱',m:'毋',bo:'無',beh:'欲',tsiah:'食',lim:'啉',kong:'講',thiann:'聽',khuann:'看',kiann:'行',khun:'睏','tsai-iann':'知影',siunn:'想','siann-mih':'啥物','an-tsuann':'按怎'}
const coreLookup={gua:'guá',li:'lí',i:'i',lan:'lán',m:'m̄',bo:'bô',beh:'beh',tsiah:'tsia̍h',lim:'lim',kong:'kóng',thiann:'thiann',khuann:'khuànn',kiann:'kiânn',khun:'khùn','tsai-iann':'tsai-iánn',siunn:'siūnn','siann-mih':'siánn-mih','an-tsuann':'án-tsuánn'}
