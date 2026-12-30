// Turns the two text files into what the code asks for: a word is a text, a word with {0} or with _one and _other is a function.
import en from './en.js';
import zh from './zh-TW.js';
export const RAW = { en, 'zh-TW': zh };
const fill = (text, values) => text.replace(/\{(\d)\}/g, (all, at) => String(values[at] ?? ''));
const count = value => (typeof value === 'number' ? value.toLocaleString('en-AU') : value);
export function ready(words) {
  const out = {};
  for (const [key, value] of Object.entries(words)) {
    if (value && typeof value === 'object') out[key] = ready(value);
    else if (key.endsWith('_one')) { const name = key.slice(0, -4); out[name] = (n, ...more) => fill(words[`${name}_${n === 1 ? 'one' : 'other'}`], [count(n), ...more]); }
    else if (!key.endsWith('_other')) out[key] = /\{\d\}/.test(value) ? (...values) => fill(value, values) : value;
  }
  return out;
}
export const TEXTS = { en: ready(en), 'zh-TW': ready(zh) };
export const of = part => ({ en: TEXTS.en[part], 'zh-TW': TEXTS['zh-TW'][part] });
