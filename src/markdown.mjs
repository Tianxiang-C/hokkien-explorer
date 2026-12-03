// Small display-only Markdown subset. All content is rendered as Vue text nodes.
// Never interpret raw HTML, execute code, or create links from model-generated URLs.
export function displayText(value){
 return String(value??'').replace(/\r\n?/g,'\n').normalize('NFC')
}
export function inlineTokens(value){
 const s=String(value??''), out=[]
 const re=/(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|\*[^*\n]+\*|_[^_\n]+_)/gu
 let pos=0
 for(const m of s.matchAll(re)){
  if(m.index>pos)out.push({type:'text',text:s.slice(pos,m.index)})
  const t=m[0],two=t.startsWith('**')||t.startsWith('__')||t.startsWith('~~')
  const type=t[0]==='\x60'?'code':t.startsWith('~~')?'del':two?'strong':'em'
  out.push({type,text:t.slice(two?2:1,two?-2:-1)})
  pos=m.index+t.length
 }
 if(pos<s.length)out.push({type:'text',text:s.slice(pos)})
 return out
}
const heading=/^ {0,3}(#{1,6})[ \t]+(.+?)\s*#*\s*$/
const fence=/^ {0,3}(\x60{3,}|~{3,})(.*)$/
const rule=/^ {0,3}(?:-\s*-\s*-[-\s]*|\*\s*\*\s*\*[*\s]*|_\s*_\s*_[_\s]*)$/
const item=/^(\s*)([-+*]|\d+[.)])\s+(.+)$/
const quote=/^ {0,3}>\s?(.*)$/
const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'))
const isTable=(a,b)=>a?.includes('|')&&b?.includes('|')&&cells(b).length>=2&&cells(a).length===cells(b).length&&cells(b).every(c=>/^:?-{3,}:?$/.test(c))
export function parseMarkdown(value,{withRanges=false}={}){
 const lines=displayText(value).split('\n'), blocks=[]
 let i=0,start=0
 const emit=b=>blocks.push(withRanges?{...b,lineFrom:start,lineTo:i-1}:b)
 const special=(n)=>heading.test(lines[n]||'')||fence.test(lines[n]||'')||rule.test(lines[n]||'')||item.test(lines[n]||'')||quote.test(lines[n]||'')||isTable(lines[n],lines[n+1])
 while(i<lines.length){
  start=i;const l=lines[i]
  if(!l.trim()){i++;continue}
  const f=l.match(fence)
  if(f){i++;const content=[];const close=new RegExp('^ {0,3}'+f[1][0]+'{'+f[1].length+',}\\s*$');while(i<lines.length&&!close.test(lines[i]))content.push(lines[i++]);if(i<lines.length)i++;emit({type:'code',text:content.join('\n')});continue}
  const h=l.match(heading)
  if(h){i++;emit({type:'heading',level:Math.min(6,Math.max(2,h[1].length+1)),text:h[2]});continue}
  if(rule.test(l)){i++;emit({type:'rule'});continue}
  if(isTable(l,lines[i+1])){
   const header=cells(l),align=cells(lines[i+1]).map(c=>c.startsWith(':')&&c.endsWith(':')?'center':c.endsWith(':')?'right':'left'),rows=[]
   i+=2;while(i<lines.length&&lines[i].trim()&&lines[i].includes('|')&&!special(i)){rows.push(cells(lines[i++]));}
   emit({type:'table',header,align,rows});continue
  }
  const m=l.match(item)
  if(m){
   const ordered=/^\d/.test(m[2]),indent=m[1].length,items=[]
   while(i<lines.length){
    const n=lines[i].match(item)
    if(!n||/^\d/.test(n[2])!==ordered||n[1].length!==indent)break
    let text=n[3];i++
    while(i<lines.length&&lines[i].trim()&&!special(i)&&/^\s{2,}/.test(lines[i]))text+='\n'+lines[i++].trim()
    items.push(text)
   }
   emit({type:'list',ordered,start:ordered?parseInt(m[2],10):1,items});continue
  }
  if(quote.test(l)){const content=[];while(i<lines.length&&quote.test(lines[i]))content.push(lines[i++].match(quote)[1]);emit({type:'quote',text:content.join('\n')});continue}
  const text=[l];i++;while(i<lines.length&&lines[i].trim()&&!special(i))text.push(lines[i++]);emit({type:'paragraph',text:text.join('\n')})
 }
 return blocks
}

// DeepSeek citation offsets are Unicode code points in the original answer.
// Associate each validated reference with the containing Markdown block,
// before NFC/newline normalization, so emphasis/table syntax stays intact.
export function citedMarkdown(value,citations=[]){
 const raw=String(value??''),chars=[...raw],lineAt=[]
 let line=0
 for(let i=0;i<chars.length;i++){lineAt[i]=line;if(chars[i]==='\n'||chars[i]==='\r'&&chars[i+1]!=='\n')line++}
 const blocks=parseMarkdown(raw,{withRanges:true}).map(b=>({...b,refs:[]}))
 for(const c of citations){
  if(!Number.isInteger(c?.end)||c.end<1||c.end>chars.length||!Number.isInteger(c.index)||c.index<1||c.index>40)continue
  let pos=c.end-1;while(pos>0&&/\s/u.test(chars[pos]))pos--
  const n=lineAt[pos],b=blocks.find(x=>x.lineFrom<=n&&x.lineTo>=n)
  if(b&&!b.refs.includes(c.index))b.refs.push(c.index)
 }
 return blocks
}
