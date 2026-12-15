import test from 'node:test'
import assert from 'node:assert/strict'
import { carteira, atualizar, resultado, itens } from '../public/core/pipocas.js'

// Meio-dia em Brasília: a conquista da madrugada não interfere nos saldos.
Date.now = () => Date.parse('2026-12-15T15:00:00Z')
import { JOGOS } from '../public/core/jogos.js'

test('somente participantes recebem, uma vez por partida e por rodada do Impostor', () => {
  const c = carteira()
  const v = { id:'mesa', rodada:1, fase:'resultado', js:[{key:'eu'}], op:{anon:true}, r:{ res:'limpa', ganhos:{eu:1}, imps:[], ultVoto:{votos:{eu:'nenhum'}} } }
  assert.equal(resultado('im', v, 'assistindo'), undefined)
  const p = resultado('im', v, 'eu')
  assert.ok(atualizar(c, p))
  assert.equal(c.saldo,80)
  assert.equal(atualizar(c, p),false)
  assert.equal(c.saldo,80)
  v.rodada++
  assert.ok(atualizar(c, resultado('im', v, 'eu')))
  assert.equal(c.saldo,90)
  v.r.res = 'pulada'
  assert.equal(resultado('im', v, 'eu'), undefined)
  assert.equal(resultado('up', {...v, fase:'fim', cancelada:true}, 'eu'), undefined)
})

test('compra exige saldo, não duplica e permite tirar e equipar', () => {
  const c = carteira()
  const comprar = { tipo:'comprar', id:'mel' }
  const equipar = { tipo:'equipar', id:'mel' }
  assert.equal(atualizar(c, comprar),false)
  assert.equal(atualizar(c, equipar),false)
  c.saldo=90
  assert.ok(atualizar(c,comprar))
  assert.equal(atualizar(c,comprar),false)
  assert.equal(c.usando.Moldura,'mel')
  assert.ok(atualizar(c,equipar))
  assert.equal(c.usando.Moldura,'')
  assert.ok(atualizar(c,equipar))
  assert.equal(c.saldo,70)
})

test('resultados dos doze títulos, coleção e troféus de Uma Palavra', () => {
  const c = carteira()
  for (const jogo of Object.keys(JOGOS)) {
    const v = { id:'sala', fase:jogo === 'im'?'resultado':'fim', js:[{key:'eu'}], times:{eu:'r'}, jog:{eu:{}}, placar:{eu:1},
      rodada:1, op:{}, r:{ res:'roubou', quem:'eu', ganhos:{eu:3}, imps:['eu'] }, total:5,
      feitas:Array.from({length:5},()=>({res:'acertou',quem:'eu'})), vencedor:jogo === 'ag' ? 'r' : 'eu' }
    assert.ok(atualizar(c,resultado(jogo,v,'eu')))
  }
  assert.equal(c.stats.vitorias,12)
  for (const id of ['perfeita1','palavras5','roubo1','blefe1','variedade12']) assert.ok(c.ganhos[id])
})

test('conta, persistência e autorização de mesa restrita a uma ação', async t => {
  const { default: handler } = await import('../api/conta.js')
  const { default: cfg } = await import('../public/config.js')
  const { createHash } = await import('node:crypto')
  const hash = x => createHash('sha256').update(x).digest('hex')
  const original = [cfg.senhaHash, cfg.adminHash]
  t.after(()=>{ [cfg.senhaHash,cfg.adminHash] = original })
  cfg.senhaHash = hash('sala-ficticia')
  cfg.adminHash = hash('admin:teste-local')
  const token = 'a'.repeat(48)
  const db = new Map([['conta:'+token, JSON.stringify({key:'kellyson',pw:'sala-ficticia'})]])
  t.mock.method(globalThis,'fetch',async (_,opts)=>{
    const [op,k,v,chave,antes,depois] = JSON.parse(opts.body)
    let result = db.get(k)
    if (op === 'SET') db.set(k,v)
    if (op === 'GETDEL') db.delete(k)
    if (op === 'EVAL') {
      result = Number((db.get(chave)||'') === antes)
      if (result) db.set(chave,depois)
    }
    return {json:async()=>({result})}
  })
  const post = async body=>{
    let out
    await handler({method:'POST',url:'/api/conta',body},{setHeader(){},end(raw){out=JSON.parse(raw)}})
    return out
  }
  const d = {id:'mesa',rodada:1,turno:1,acao:'tempo',valor:30}
  const pedido = {op:'autorizarMesa',d,t:token}
  assert.equal((await post(pedido)).ok,false)
  const autorizar = async()=> (await post({...pedido,senha:'teste-local'})).prova
  const validar = async dados=>(await post({op:'validarMesa',d:dados})).ok
  assert.equal(await validar({...d,prova:await autorizar(),valor:120}),false)
  const prova = await autorizar()
  assert.ok(prova)
  assert.equal(await validar({...d,prova}),true)
  assert.equal(await validar({...d,prova}),false)
  const conta = {op:'pipocas',t:token}
  assert.equal((await post({op:'pipocas'})).error,'conta')
  const fim = {...conta,pedido:{tipo:'fim',jogo:'im',id:'abc-1'}}
  const r = await Promise.all([post(fim),post(fim)])
  assert.equal(r.filter(x=>x.aplicado).length,1)
  assert.equal((await post(conta)).clube.saldo,40)
})

test('conquistas gerais: turma, mesa cheia, por jogo e contagem de troféus', () => {
  const c = carteira()
  const com = ['a','b','c','d','e','f','g']
  assert.ok(atualizar(c, { tipo:'fim', jogo:'coup', id:'m1', marcas:{ venceu:true, com } }))
  assert.equal(c.stats.amigos, 7)
  assert.equal(c.stats.mesa, 8)
  for (const id of ['amigos3','mesa5','mesa8','n_coup1']) assert.ok(c.ganhos[id], id)
  assert.equal(c.stats.trofeus, Object.keys(c.ganhos).length)
  assert.ok(atualizar(c, { tipo:'fim', jogo:'coup', id:'m2', marcas:{ com:['a', 'x'.repeat(99), 3] } }))
  assert.equal(c.stats.amigos, 7)
  assert.equal(c.stats.derrotas, 1)
})

test('a loja conserva compras antigas e permite combinar moldura e fundo', () => {
  const c=carteira()
  c.saldo=1000
  c.compras=['mel','neon','gelo','rubi','azul']
  c.stats.compras=5
  c.usando={Moldura:'mel',Galeria:'azul'}
  assert.equal(new Set(itens.map(i=>i.id)).size,itens.length)
  assert.ok(atualizar(c,{tipo:'comprar',id:'mata'}))
  assert.ok(c.ganhos.compras6)
  assert.deepEqual(c.usando,{Moldura:'mel',Galeria:'mata'})
  assert.ok(atualizar(c,{tipo:'comprar',id:'cosmos'}))
  assert.deepEqual(c.usando,{Moldura:'cosmos',Galeria:'mata'})
  assert.ok(atualizar(c,{tipo:'equipar',id:'rubi'}))
  assert.equal(c.usando.Galeria,'rubi')
})
