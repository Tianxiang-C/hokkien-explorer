<script>
import {defineComponent,h} from 'vue'
import {parseMarkdown,inlineTokens,citedMarkdown} from './markdown.mjs'
import {safeSourceUrl} from './web-search.mjs'
const inline=text=>inlineTokens(text).map(t=>t.type==='text'?t.text:h(t.type,t.text))
const renderBlock=(b,i)=>{
 const key=i
 switch(b.type){
 case 'heading':return h('h'+b.level,{key},inline(b.text))
 case 'rule':return h('hr',{key})
 case 'code':return h('pre',{key},[h('code',b.text)])
 case 'quote':return h('blockquote',{key},inline(b.text))
 case 'list':return h(b.ordered?'ol':'ul',{key,...(b.ordered?{start:b.start}:{})},b.items.map((v,j)=>h('li',{key:j},inline(v))))
 case 'table':return h('div',{key,class:'md-table-scroll'},[h('table',[
  h('thead',[h('tr',b.header.map((v,j)=>h('th',{key:j,scope:'col',style:{textAlign:b.align[j]}},inline(v))))]),
  h('tbody',b.rows.map((row,j)=>h('tr',{key:j},b.header.map((_,k)=>h('td',{key:k,style:{textAlign:b.align[k]}},inline(row[k]||''))))))
 ])])
 default:return h('p',{key},inline(b.text))
 }
}
export default defineComponent({name:'MarkdownAnswer',props:{content:{type:String,default:''},citations:{type:Array,default:()=>[]},sources:{type:Array,default:()=>[]}},setup(props){return ()=>h('div',{class:'markdown-answer'},(props.citations.length?citedMarkdown(props.content,props.citations):parseMarkdown(props.content)).map((b,i)=>{const block=renderBlock(b,i);const refs=(b.refs||[]).filter(n=>safeSourceUrl(props.sources[n-1]?.url));return refs.length?h('div',{key:i,class:'md-cited-block'},[block,h('span',{class:'md-citations','aria-label':'本段引用'},refs.map(n=>h('sup',{key:n},[h('a',{href:props.sources[n-1].url,target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer'},'['+n+']')])))]):block}))}})
</script>
