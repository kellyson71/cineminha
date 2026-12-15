import test from 'node:test'
import assert from 'node:assert/strict'
import Redis from 'ioredis-mock'
import {createHash} from 'node:crypto'
import cfg from '../public/config.js'
import {mes,chave,medirTurma,lerCotas,ajustar,amostra,recibo,niveis,faixa} from '../api/_cotas.js'
import {usarRedisLocal} from '../api/_redis.js'
import conta from '../api/conta.js'

const banco=new Redis()
const executar=(comando,...args)=>banco[comando.toLowerCase()](...args)
test('limites independentes e virada UTC',()=>{
  assert.deepEqual([.799,.8,.95,1,1.1].map(faixa),[0,80,95,100,100])
  assert.deepEqual(niveis({comandos:0,trafego:8e9,segundos:0,bytes:5e10}),[80,100])
  assert.equal(mes(Date.parse('2027-01-01T00:00Z')),'2027-01')
})
test('só aceita recibos válidos com duração possível',()=>{
  const inicio=Date.now()-61000,id='a'.repeat(36)
  const d={id,inicio,assinatura:recibo(id,inicio,'local'),segundos:60,bytes:600}
  assert.equal(amostra(d,Date.now(),'local'),d)
  assert.equal(amostra({...d,segundos:3000},Date.now(),'local'),null)
  assert.equal(amostra(d,Date.now(),'outro'),null)
})
test('soma salas sem duplicar a sessão, aceita referência e preserva novos consumos',async()=>{
  await banco.del(chave())
  const enviar=(id,segundos)=>medirTurma(executar,{total:5,bytes:80,amostra:{id,segundos,bytes:segundos*10}})
  await enviar('a',50);await enviar('a',20);await enviar('a',50)
  const r=await enviar('b',30)
  assert.equal(r.segundos,80)
  assert.equal(r.bytes,800)
  assert.equal(r.comandos,24)
  assert.equal(await ajustar(executar,{mes:'antigo',comandos:500000}),false)
  assert.equal(await ajustar(executar,{mes:mes(),comandos:400000,segundos:200}),true)
  const novo=await enviar('b',40)
  assert.equal(novo.segundos,210)
  assert.equal(novo.comandos,400006)
  assert.ok((await banco.ttl(chave()))>0)
  assert.equal((await lerCotas(executar)).dados.bytes.usado,900)
})
test('o admin recebe o painel e o público só vê o nível de alerta',async()=>{
  process.env.CINE_MEDIR_LOCAL='1'
  usarRedisLocal(executar)
  const hash=cfg.adminHash
  cfg.adminHash=createHash('sha256').update('admin:teste').digest('hex')
  const pedir=async tok=>{
    const h={}
    const res={setHeader(k,v){h[k]=v},end(s){this.data=JSON.parse(s)}}
    await conta({method:'POST',body:{op:'cotas',tok}},res)
    return {...res,h}
  }
  try{
    assert.equal((await pedir('incorreto')).statusCode,403)
    const r=await pedir('teste')
    assert.equal(r.statusCode,200)
    assert.equal(r.data.dados.segundos.limite,300000)
    assert.match(r.h['X-Cine-Cotas'],/^\d+,\d+$/)
    usarRedisLocal(()=>{throw Error('offline')})
    assert.equal((await pedir('teste')).statusCode,500)
  }finally{cfg.adminHash=hash;delete process.env.CINE_MEDIR_LOCAL}
})

test('cota mensal do Redis sinaliza contingência mesmo sem conseguir ler os contadores',async()=>{
  const anterior=globalThis.fetch
  usarRedisLocal(null)
  globalThis.fetch=async()=>new Response(JSON.stringify({error:'ERR max requests limit exceeded'}),{status:400})
  const h={}
  try{
    const res={setHeader(k,v){h[k]=v},end(){}}
    await conta({method:'GET',url:'/?perfis=1'},res)
    assert.equal(h['X-Cine-Cotas'],'100,0')
    assert.equal(res.statusCode,500)
  }finally{globalThis.fetch=anterior}
})
