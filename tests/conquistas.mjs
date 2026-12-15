import test from 'node:test'
import assert from 'node:assert/strict'
import { carteira, atualizar, resultado, trofeus } from '../public/core/pipocas.js'
import { JOGOS } from '../public/core/jogos.js'
import { criarSessaoClube } from '../public/core/sessoes-clube.js'

test('cada jogo possui três desafios de mecânica além dos cinco marcos',()=>{
  assert.equal(new Set(trofeus.map(t=>t.id)).size, trofeus.length)
  for(const jogo of Object.keys(JOGOS)) {
    const lista=trofeus.filter(t=>t.jogo===jogo)
    assert.equal(lista.filter(t=>t.teste).length,3)
    assert.ok(lista.length>=8)
  }
})
test('o resultado só concede feitos do título correto, sem duplicação',()=>{
  const c=carteira()
  const pedido=resultado('coup',{id:'mesa',fase:'fim',vencedor:'a',js:[{key:'a',moedas:6,cartas:[{viva:true},{viva:true}]}]},'a')
  pedido.marcas.feitos.push('feito_nt_0')
  assert.ok(atualizar(c,pedido))
  assert.equal(c.stats.feito_coup_0,1)
  assert.equal(c.stats.feito_coup_1,1)
  assert.equal(c.stats.feito_coup_2,undefined)
  assert.equal(c.stats.feito_nt_0,undefined)
  assert.equal(atualizar(c,pedido),false)
})
test('cinco minutos ativos, sem pausa, duplicata ou título em claro',async()=>{
  const c=carteira(), lista=[]
  const sessao=criarSessaoClube({key:'p'},p=>{lista.push(p);atualizar(c,p)})
  const md={titulo:'Exemplo fictício',tipo:'serie',s:2,e:4}
  let t=0
  const ver=(md,vezes)=>{ for(let i=0;i<vezes;i++) sessao.observar(md,true,t+=5000) }
  ver(md,40);ver(null,90);ver(md,20)
  assert.equal(lista.length,0)
  ver(md,6)
  await sessao.avaliar(md)
  await new Promise(r=>setTimeout(r,30))
  assert.equal(c.stats.episodios,1)
  assert.equal(c.stats.projecoes,1)
  assert.equal(c.stats.criticas,1)
  assert.equal(JSON.stringify(lista).includes('fictício'),false)
  const ep=lista.find(p=>p.modo==='serie')
  assert.equal(atualizar(c,ep),false)
  assert.ok(atualizar(c,{...ep,id:'c'.repeat(32)}))
  assert.equal(c.stats.seguidos,2)
  assert.equal(c.stats.series,1)
  assert.ok(atualizar(c,{...ep,id:'f'.repeat(32),modo:'filme'}))
  assert.equal(c.stats.filmes,1)
  assert.equal(c.stats.partidas,undefined)
})
