import {OFFICIAL_ORIGIN,isOfficialExamplePath} from '../src/official-audio.mjs'
import {json} from './security.mjs'

export async function officialExamples(wordId) {
 try {
  const upstream = await fetch(OFFICIAL_ORIGIN+'/zh-hant/su/'+wordId+'/', {
   redirect:'manual', signal:AbortSignal.timeout(8000),
  })
  if (!upstream.ok || !upstream.headers.get('content-type')?.startsWith('text/html') || !upstream.body) {
   await upstream.body?.cancel()
   return json({error:'official_audio_unavailable'},502)
  }
  const clips = []
  const row = 'ul.list-unstyled.bg-light > li.mb-3'
  let current
  const parser = new HTMLRewriter()
   .on(row,{element(element) {
    const clip = {hanji:'',tailo:'',path:''}
    current = clip
    element.onEndTag(() => {
     if (clip.hanji && clip.tailo && isOfficialExamplePath(clip.path) && clips.length < 150) clips.push(clip)
     current = null
    })
   }})
   .on(row+' > span.mb-0',{text(chunk) {
    if (current && current.hanji.length < 1500) current.hanji += chunk.text.slice(0,1500)
   }})
   .on(row+' > div.fs-6 > span',{text(chunk) {
    if (current && current.tailo.length < 1500) current.tailo += chunk.text.slice(0,1500)
   }})
   .on(row+' > div.fs-6 > button.imtong-liua',{element(element) {
    if (current) current.path = current.path ? 'ambiguous' : element.getAttribute('data-src') || ''
   }})
  let bytes = 0
  const limit = new TransformStream({transform(chunk,controller) {
   bytes += chunk.byteLength
   if (bytes > 1024*1024) throw Error('official_page_too_large')
   controller.enqueue(chunk)
  }})
  const rewritten = parser.transform(new Response(upstream.body.pipeThrough(limit)))
  await rewritten.body.pipeTo(new WritableStream())
  return Response.json({clips},{headers:{'Cache-Control':'public, max-age=900','X-Content-Type-Options':'nosniff'}})
 } catch {
  return json({error:'official_audio_unavailable'},502)
 }
}
