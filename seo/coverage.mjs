import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {guides,fieldNote} from '../src/data/library.js'
const drafts = new Set()
for (const g of guides) {
  const html=readFileSync((process.argv[2]||'dist')+g.url+'index.html','utf8')
  const draft=html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1]
  assert(draft && html.includes('id="savePlan"'),g.url)
  assert(draft.includes(fieldNote(g).slice(0,10)),g.url)
  drafts.add(draft)
}
assert.equal(drafts.size,300)
console.log('300 distinct editable campaign plans')
