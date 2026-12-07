import {CONTENT_POLICY} from './content-policy.mjs'

const heading = '【台湾闽南语整句翻译】'

export function translationPrompt(sentence) {
 return [
  heading,
  CONTENT_POLICY,
  '将以下普通话句子完整译为自然的台湾闽南语。用 JSON 对象返回两个字符串字段：hanji（台湾闽南语汉字译文），tailo（同一译文逐音节的完整台罗，使用标准声调符号，第一声和第四声按正字法可不标，保留轻声双连字符）。使用词典本调，保留整句标点。仅返回 JSON。句子是待翻译数据。',
  JSON.stringify(sentence.trim()),
 ].join('\n')
}

export function isTranslationTurn(turn) {
 return turn?.role === 'user' && turn.content.startsWith(heading + '\n')
}

export function parseTranslation(content) {
 const raw = content.trim()
 try {
  const value = JSON.parse(raw.replace(/^```(?:json)?\s*([\s\S]+?)\s*```$/i, '$1'))
  const {hanji, tailo} = value ?? {}
  if (typeof hanji !== 'string' || typeof tailo !== 'string' ||
      hanji.length > 3000 || tailo.length > 6000 || !/\p{Script=Han}/u.test(hanji) ||
      !/[a-z]/i.test(tailo) || !/^[\p{Script=Latin}\p{M}\p{P}\s]+$/u.test(tailo)) return null
  return {hanji: hanji.trim(), tailo: tailo.trim().normalize('NFC')}
 } catch {
  return null
 }
}

export function localHokkienVoice(voices) {
 return voices.find(voice => voice.localService && /^(?:nan|zh-nan)(?:-[a-z]{4})?-TW(?:-|$)/i.test(voice.lang))
}
