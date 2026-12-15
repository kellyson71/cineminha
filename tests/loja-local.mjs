import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { itens } from '../public/core/pipocas.js'

test('cada cosmético tem arte animada própria e respeita movimento reduzido', async()=>{
  const artes=new Set()
  for (const item of itens) {
    const svg=await readFile(new URL('../public/assets/loja/'+item.id+'.svg',import.meta.url),'utf8')
    assert.match(svg,/animation:/)
    assert.match(svg,/prefers-reduced-motion:reduce/)
    assert.ok(item.efeito)
    artes.add(svg)
  }
  assert.equal(artes.size,itens.length)
})
