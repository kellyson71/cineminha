import test from 'node:test'
import assert from 'node:assert/strict'
import {stat,readFile} from 'node:fs/promises'
import {ritmo,sequencias,temCena,temTrilha} from '../public/core/brincadeiras.js'
import {fatia,raioDe} from '../public/core/roleta.js'
import {brincadeiras,gratis,podeBrincar,nomeItem} from '../public/core/catalogo-sala.js'

test('toda brincadeira tem cena, som gravado e nome',async()=>{
  for(const id of [...gratis,...brincadeiras]){
    assert.ok(temCena(id)&&temTrilha(id)&&nomeItem(id),id)
  }
  const fonte=await readFile(new URL('../public/core/brincadeiras.js',import.meta.url),'utf8')
  assert.doesNotMatch(fonte,/createOscillator/)
  const nomes=new Set([...fonte.slice(fonte.indexOf('const trilhas'),fonte.indexOf('export const temTrilha')).matchAll(/\['([a-z-]+?)'(\+i%4)?,/g)].flatMap(m=>m[2]?[0,1,2,3].map(i=>m[1]+i):[m[1]]))
  for(const n of ['abre','passa','escolhe','combo'])nomes.add(n)
  assert.ok(nomes.size>20)
  for(const n of nomes){
    const p=n==='palmas'?'sounds/palmas.mp3':['papel','golpe','carimbo','moeda','moedas'].includes(n)?'jogos/coup/sons/'+n+'.mp3':'sounds/brincar/'+n+'.mp3'
    assert.ok((await stat(new URL('../public/'+p,import.meta.url))).size>700,n)
  }
})
test('cutucar é de todos; o resto continua pedindo a compra',()=>{
  assert.equal(podeBrincar('cutucao',[]),true)
  assert.equal(podeBrincar('tomate',[]),false)
  assert.equal(podeBrincar('tomate',['tomate']),true)
  assert.equal(podeBrincar('inventado',['inventado']),false)
})
test('rajada curta e depois uma por vez, por pessoa',()=>{
  const r=ritmo(3,1000)
  assert.deepEqual([0,0,0,0].map(t=>r('a',t)),[true,true,true,false])
  assert.equal(r('b',0),true)
  assert.equal(r('a',900),false)
  assert.equal(r('a',1100),true)
  assert.equal(r('a',1200),false)
})
test('a sequência conta repetição e zera ao trocar de alvo, de item ou demorar',()=>{
  const s=sequencias(1000)
  assert.deepEqual([s('a','tomate','b',0),s('a','tomate','b',500),s('a','tomate','b',1400)],[1,2,3])
  assert.equal(s('a','tomate','c',1500),1)
  assert.equal(s('a','neve','c',1600),1)
  assert.equal(s('a','neve','c',2700),1)
})
test('a direção escolhe a fatia; o meio não escolhe nada',()=>{
  assert.equal(fatia(3,4,8),-1)
  assert.deepEqual([[0,-90],[90,0],[0,90],[-90,0],[-4,-90]].map(([x,y])=>fatia(x,y,8)),[0,2,4,6,0])
  for(let n=1;n<=16;n++)for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2-Math.PI/2
    assert.equal(fatia(Math.cos(a)*90,Math.sin(a)*90,n),i)
  }
  assert.ok(raioDe(15)>raioDe(3))
})
