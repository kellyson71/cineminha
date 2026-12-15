import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {atlas,extras} from '../public/core/poltronas.js'
import { itens } from '../public/core/pipocas.js'

test('cada cosmético tem arte animada própria e respeita movimento reduzido', async()=>{
  const artes=new Set()
  const png=await readFile(new URL('../public/assets/bomboniere.png',import.meta.url))
  assert.equal(png.readUInt32BE(16),720)
  assert.equal(png.readUInt32BE(20),720)
  const css=await readFile(new URL('../public/poltronas.css',import.meta.url),'utf8')
  assert.match(css,/prefers-reduced-motion:no-preference/)
  for (const item of itens) {
    if(atlas.includes(item.id)||extras.includes(item.id)){
      assert.ok(item.efeito)
      assert.ok(css.includes('data-item="'+item.id+'"')||css.includes('data-objeto='+item.id+']'),item.id)
      artes.add(item.id)
      continue
    }
    const svg=await readFile(new URL('../public/assets/loja/'+item.id+'.svg',import.meta.url),'utf8')
    assert.match(svg,/animation:/)
    assert.match(svg,/prefers-reduced-motion:reduce/)
    assert.ok(item.efeito)
    artes.add(svg)
  }
  assert.equal(artes.size,itens.length)
})
