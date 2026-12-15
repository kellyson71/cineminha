import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import Redis from 'ioredis-mock'
import sala,{campoProjecao} from '../api/sala.js'
import sessoes from '../api/sessoes.js'
import chat from '../api/chat.js'
import {usarRedisLocal} from '../api/_redis.js'
import {entradaLiveKit} from '../api/_livekit.js'
import cfg from '../public/config.js'
import {carteira,atualizar,resultado} from '../public/core/pipocas.js'
import {combina} from '../public/core/conversa.js'
import {contabilizar,consumo,mes} from '../public/core/consumo.js'

const redis=new Redis()
usarRedisLocal(async (nome,...args)=>{
  const dados=await redis[nome.toLowerCase()](...args)
  return nome==='HGETALL'?Object.entries(dados).flat():dados
})
async function chamar(fn,body,url='/'){
  const headers={}
  let data
  const res={setHeader(k,v){headers[k]=v},end(s){data=JSON.parse(s)}}
  await fn({method:body?'POST':'GET',body,url},res)
  assert.equal(res.statusCode,200,JSON.stringify(data))
  return {data,n:+headers['X-Cine-Redis']}
}
test('presença estável, diário e reconhecimento de episódios',async()=>{
  const senha=cfg.senhaHash
  cfg.senhaHash=createHash('sha256').update('local').digest('hex')
  try{
    const b={op:'aqui',r:'abcdef12',pw:'local',key:'a',name:'Bia',registra:true,nuvem:true}
    const inicio=await chamar(sala,b)
    assert.equal(inicio.data.pres[0].nuvem,true)
    const proxima=await chamar(sala,b)
    assert.equal(proxima.n,5)
    assert.equal(inicio.data.callIni,proxima.data.callIni)
    const proj=e=>({t:'Mesmo título',m:{ti:'Minha série',tp:'serie',s:1,e}})
    assert.notEqual(campoProjecao(proj(1)),campoProjecao(proj(2)))
    for(const e of [1,2])assert.equal((await chamar(sala,{...b,proj:proj(e)})).n,7)
    const lista=await chamar(sessoes,null,'/?series=1')
    assert.equal(lista.data.series[0].eps,2)
    const repetida=await chamar(sessoes,null,'/?series=1')
    assert.equal(repetida.n,lista.n-1)
    const voto=key=>chamar(sala,{...b,op:'nota1',ti:'Minha série',s:1,e:2,key,v:4})
    await Promise.all([voto('a'),voto('b')])
    const detalhe=await chamar(sessoes,null,'/?serie=Minha%20s%C3%A9rie')
    assert.deepEqual(detalhe.data.eps.find(x=>x.e===2).notas,{a:4,b:4})
    await Promise.all(['a','b'].map(key=>chamar(sala,{...b,key,name:key,jogos:['im']})))
    assert.equal(await redis.hget('cham:'+b.r+':'+inicio.data.callIni,'jg:im:b'),'b')
  }finally{cfg.senhaHash=senha}
})
test('contagem isolada por solicitação, chat incremental e limite de 500',async()=>{
  const r='aabbcc',m={id:'x',text:'olá',key:'a'}
  const [a,b]=await Promise.all([chamar(chat,{r,m}),chamar(chat,null,'/?r=bbccee')])
  assert.equal(a.n,1);assert.equal(b.n,1)
  assert.equal((await chamar(chat,null,'/?r='+r)).n,2)
  assert.equal((await chamar(chat,null,'/?r='+r+'&novas=1')).n,1)
  await redis.lpush('chat:'+r,...Array(499).fill(JSON.stringify(m)))
  assert.equal((await chamar(chat,{r,m})).n,2)
  assert.equal(await redis.llen('chat:'+r),500)
})
test('metadados de presença não publicam credenciais',()=>{
  const conta={nome:'Bia',key:'bia',pw:'privada'}
  const {jwt}=entradaLiveKit('',{LIVEKIT_URL:'wss://localhost',LIVEKIT_API_KEY:'key',LIVEKIT_API_SECRET:'secret'},conta)
  const dados=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url'))
  assert.deepEqual(JSON.parse(dados.metadata),{key:'bia'})
  assert.equal(dados.name,conta.nome)
  assert.ok(!JSON.stringify(dados).includes(conta.pw))
})
test('sem vencedor não é derrota e reaplicar não duplica o histórico',()=>{
  const c=carteira()
  const p=resultado('nt',{id:'rodada',fase:'fim',vencedor:[],js:[{key:'a'}]},'a')
  assert.ok(atualizar(c,p));assert.equal(atualizar(c,p),false)
  assert.equal(c.stats.derrotas,undefined)
  assert.equal(c.historico.length,1)
  assert.equal(c.historico[0].resultado,'sem vencedor')
})
test('busca ignora acentos e encontra opções de enquete',()=>{
  const m={name:'Otávio',key:'o',text:'Hoje?',poll:['Ação','Drama']}
  assert.ok(combina(m,'otavio','todas','a'))
  assert.ok(combina(m,'acao','enquetes','a'))
  assert.ok(!combina(m,'','minhas','a'))
})
test('contador vira o mês sem registrar conteúdo ou tokens',()=>{
  let dados=JSON.stringify({mes:'2020-01',grupos:{Chat:900}})
  globalThis.localStorage={getItem:()=>dados,setItem:(_,valor)=>{dados=valor}}
  try{
    contabilizar('chat?r=privado',{text:'privado'},{headers:new Headers({'X-Cine-Redis':'2'})})
    assert.deepEqual(consumo(),{'Chat e imagens':2})
    assert.equal(JSON.parse(dados).mes,mes())
    assert.ok(!dados.includes('privado'))
  }finally{delete globalThis.localStorage}
})
