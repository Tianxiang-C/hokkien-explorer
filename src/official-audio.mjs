export const OFFICIAL_ORIGIN = 'https://sutian.moe.edu.tw'
export const officialId = /^[1-9][0-9]{0,8}$/
const examplePath = /^\/media\/senn\/mp3\/imtong\/leku\/\d{1,6}\/\d{1,9}\.mp3$/
const comparable = text => text.normalize('NFC').trim().replace(/\s+/g,' ')

export function officialExampleAudioUrl(example, clips) {
 const word = example.詞目id
 const filename = example.音檔檔名
 const parts = typeof filename === 'string' ? /^(\d+)-(\d+)-(\d+)$/.exec(filename) : null
 if (!officialId.test(word) || parts?.[1] !== word || parts[3] !== example.例句順序) return null
 const text = comparable(example.漢字)
 const roman = comparable(example.羅馬字)
 if (!text || !roman) return null
 const matches = clips.filter(clip =>
  typeof clip?.hanji === 'string' && typeof clip.tailo === 'string' &&
  comparable(clip.hanji) === text && comparable(clip.tailo) === roman && examplePath.test(clip.path))
 return matches.length === 1 ? OFFICIAL_ORIGIN+matches[0].path : null
}

export function isOfficialExamplePath(path) {
 return examplePath.test(path)
}
