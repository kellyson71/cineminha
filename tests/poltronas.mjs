import test from 'node:test'
import assert from 'node:assert/strict'
import Redis from 'ioredis-mock'
import {madrugada,objetos} from '../public/core/poltronas.js'
import {carteira,atualizar,itens,trofeus} from '../public/core/pipocas.js'
import {presentear} from '../api/_presente.js'

test('luz da sessão segue o relógio local',()=>{
  for(const [h,m,on] of [[23,59,false],[0,29,false],[0,30,true],[5,59,true],[6,0,false]]){
    assert.equal(madrugada(new Date(2026,3,7,h,m)),on)
  }
})
test('um acessório por categoria sem perder o restante',()=>{
  const c=carteira()
  c.saldo=itens.reduce((s,i)=>s+i.preco,0)
  for(const id of objetos)assert.ok(atualizar(c,{tipo:itens.find(i=>i.id===id).preco?'comprar':'equipar',id}),id)
  assert.equal(c.usando.Companhia,'coruja')
  assert.equal(c.usando.Lanche,'refri')
  assert.equal(c.usando.Poltrona,'orbital')
  assert.ok(atualizar(c,{tipo:'equipar',id:'gato'}))
  assert.equal(c.usando.Companhia,'gato')
  assert.equal(new Set(itens.map(i=>i.id)).size,itens.length)
  assert.equal(new Set(trofeus.map(i=>i.id)).size,trofeus.length)
})
test('grupo, virada e festival usam resultados únicos',()=>{
  const c=carteira()
  for(let n=0;n<10;n++){
    const partida={tipo:'fim',id:String(n),jogo:['im','up','coup','dc'][n%4],marcas:{venceu:n>=3,com:n%2?['a','b']:['b','a']}}
    assert.ok(atualizar(c,partida))
    assert.equal(atualizar(c,partida),false)
  }
  assert.ok(c.ganhos.virada1 && c.ganhos.panelinha10 && c.ganhos.festival4)
})
test('presente simultâneo debita só uma vez sem trocar o que o amigo veste',async()=>{
  const banco=new Redis()
  const redis=(nome,...args)=>banco[nome.toLowerCase()](...args)
  const entregar=()=>presentear(redis,'ana','juca','milho')
  const r=await Promise.all([entregar(),entregar()])
  assert.equal(r.filter(x=>x.aplicado).length,1)
  const de=JSON.parse(await banco.get('pipocas:ana'))
  const para=JSON.parse(await banco.get('pipocas:juca'))
  assert.equal(de.stats.gastou,15)
  assert.equal(de.saldo,15)
  assert.deepEqual(para.compras,['milho'])
  assert.deepEqual(para.usando,{})
  assert.equal(para.presentes.milho,'ana')
  assert.ok((await presentear(redis,'ana','juca','mago')).erro)
  banco.disconnect()
})

import {basePadrao,encaixe,escolherObjeto} from '../public/core/sprites.js'
test('um boneco novo funciona com uma única base e as mesmas quatro poses',()=>{
  const novo={boneco:'assets/nova.png'}
  assert.equal(basePadrao(novo),novo.boneco)
  const d=encaixe('nova')
  assert.equal(escolherObjeto(d,{typing:true,jogando:true}),'celular')
  assert.equal(escolherObjeto(d,{jogando:true}),'controle')
  assert.equal(escolherObjeto(d,{assistindo:true}),'pipoca')
  assert.equal(escolherObjeto(d,{},['refri']),'copo')
  assert.equal(escolherObjeto(d,{away:true},['refri']),'')
  assert.equal(escolherObjeto(encaixe('nova',{modo:'livre'}),{jogando:true}),'')
  assert.equal(escolherObjeto(encaixe('nova',{modo:'copo'}),{jogando:true}),'copo')
})
test('perfil recebido limita o encaixe e não carrega endereço externo',()=>{
  const d=encaixe('kellyson',{x:-3,y:115,escala:240,angulo:90,cor:'red',modo:'https://invalido.example'})
  assert.deepEqual(d,{x:0,y:100,escala:160,angulo:75,cor:'#aa7354',modo:'auto'})
})
