import {artefatos,cadeiras,gravacoes,brincadeiras,podeBrincar} from '../public/core/catalogo-sala.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {atlas,extras} from '../public/core/poltronas.js'
import { itens } from '../public/core/pipocas.js'
import {assentos,assento,desenhoAssento} from '../public/core/assentos.js'
import {encaixeCadeira} from '../public/core/encaixe-cadeira.js'
import {desenhados,desenho} from '../public/core/desenhos.js'

test('cada cosmético tem arte animada própria e respeita movimento reduzido', async()=>{
  const artes=new Set()
  const png=await readFile(new URL('../public/assets/bomboniere.png',import.meta.url))
  assert.equal(png.readUInt32BE(16),720)
  assert.equal(png.readUInt32BE(20),720)
  const css=await readFile(new URL('../public/poltronas.css',import.meta.url),'utf8')
  assert.match(css,/prefers-reduced-motion:no-preference/)
  for (const item of itens) {
    if(assentos.includes(item.id)){assert.ok(item.efeito);artes.add(desenhoAssento(item.id));continue}
    if(desenhados.includes(item.id)){assert.ok(item.efeito);artes.add(desenho(item.id));continue}
    if(artefatos.includes(item.id)){assert.ok(item.efeito);artes.add(item.id);continue}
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

import {carteira,atualizar} from '../public/core/pipocas.js'
import {falas,indicesFala} from '../public/core/falas-pets.js'
import {escolherFala} from '../public/core/palco.js'
import {desenhoCadeira} from '../public/core/cadeiras.js'
test('companhias têm falas completas, filtro e rotação sem repetição',async()=>{
  for(const {id} of itens.filter(i=>i.tipo==='Companhia')){
    const ns=[...indicesFala(false,true),...indicesFala(true,true)]
    assert.equal(new Set(ns).size,falas[id].length)
    for(const n of ns){
      assert.ok(falas[id][n])
      assert.ok((await readFile(new URL('../public/sounds/pets/'+id+'-'+n+'.mp3',import.meta.url))).length>3000)
    }
    for(const venceu of [true,false])for(const acido of [true,false]){
      const lista=indicesFala(venceu,acido,id)
      const sorteio=lista.map(()=>escolherFala(id,venceu,acido))
      assert.deepEqual(new Set(sorteio),new Set(lista))
      if(!venceu&&!acido)assert.ok(sorteio.every(n=>n<2))
    }
  }
})
test('cadeiras distintas, gravações grátis e brincadeiras cumulativas',async()=>{
  assert.equal(new Set(cadeiras.map(id=>assentos.includes(id)?desenhoAssento(id):desenhoCadeira(id))).size,cadeiras.length)
  assert.ok(assentos.every(id=>cadeiras.includes(id)))
  // A pessoa fica entre a camada de trás e a da frente: as duas precisam existir.
  for(const id of assentos){
    const {tras,frente}=assento(id)
    assert.ok([tras,frente].every(x=>decodeURIComponent(x).includes('<path')),id)
  }
  // Toda pose com encaixe tem o boneco sem a cadeira vermelha.
  for(const [pose,m] of Object.entries(encaixeCadeira)){
    assert.equal(m.length,4)
    assert.ok(m.every(Number.isFinite),pose)
    assert.ok((await readFile(new URL('../public/assets/poses/'+pose+'-corpo.webp',import.meta.url))).length>3000,pose)
  }
  const c=carteira()
  for(const [id,nome] of Object.entries(gravacoes)){
    assert.ok((await readFile(new URL('../public/sounds/'+nome+'.mp3',import.meta.url))).length>1000)
    assert.ok(atualizar(c,{tipo:'equipar',id}))
    assert.equal(atualizar(c,{tipo:'comprar',id}),false)
  }
  assert.equal(c.saldo,20)
  assert.equal(c.compras.length,0)
  assert.equal(podeBrincar('ursinho',[],true),true)
  assert.equal(podeBrincar('tomate',[],true),false)
  c.saldo=2000
  for(const id of brincadeiras)assert.ok(atualizar(c,{tipo:'comprar',id}))
  assert.equal(c.usando.Brincadeira,undefined)
  assert.ok(brincadeiras.every(id=>podeBrincar(id,c.compras)))
})
