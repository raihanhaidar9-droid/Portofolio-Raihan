import hljs from 'highlight.js/lib/core'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import php from 'highlight.js/lib/languages/php'
import java from 'highlight.js/lib/languages/java'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import dart from 'highlight.js/lib/languages/dart'
import sql from 'highlight.js/lib/languages/sql'
import json from 'highlight.js/lib/languages/json'
for (const [name, lang] of Object.entries({ xml, css, javascript, typescript, python, php, java, c, cpp, dart, sql, json })) hljs.registerLanguage(name, lang)
/** highlight.js meng-escape input, jadi hasilnya aman dipakai sebagai HTML */
export const highlight = (code: string, language?: string) =>
  language ? hljs.highlight(code, { language }).value : code.replace(/&/g, '&amp;').replace(/</g, '&lt;')
