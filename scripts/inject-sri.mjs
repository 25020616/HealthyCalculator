import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const dist = path.join(root, 'dist')
const htmlPath = path.join(dist, 'index.html')

let html = (await readFile(htmlPath, 'utf8')).replace(/\r\n/g, '\n')

async function addSri(tag, attr, url) {
  if (!url || /^(https?:|data:|blob:)/i.test(url)) return tag
  const rel = url.replace(/^\.?\//, '')
  const abs = path.resolve(dist, rel)
  const raw = (await readFile(abs, 'utf8')).replace(/\r\n/g, '\n')
  await writeFile(abs, raw, 'utf8')
  const sri = 'sha384-' + createHash('sha384').update(Buffer.from(raw, 'utf8')).digest('base64')
  const cleaned = tag.replace(/\s+integrity="[^"]*"/gi, '').replace(/\s+crossorigin(?:="[^"]*")?/gi, '')
  return cleaned.replace(`${attr}="${url}"`, `crossorigin="anonymous" integrity="${sri}" ${attr}="${url}"`)
}

for (const m of [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)]) {
  html = html.replace(m[0], await addSri(m[0], 'src', m[1]))
}
for (const m of [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gi)]) {
  html = html.replace(m[0], await addSri(m[0], 'href', m[1]))
}

await writeFile(htmlPath, html, 'utf8')
console.log('[SRI] Injected SHA-384 integrity into dist/index.html')
