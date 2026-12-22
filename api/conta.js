import { presentear } from './_presente.js'
import {lerCotas,ajustar,recibo,limites} from './_cotas.js'
import { entradaLiveKit } from './_livekit.js'
import { carteira, atualizar, nivel } from '../public/core/pipocas.js'
import { createHash, randomBytes } from 'node:crypto'
import { redis, json, readBody, medir } from './_redis.js'
import cfg from '../public/config.js'

// Contas: quem entra uma vez fica logado neste navegador (token), e cada pessoa fixa tem um perfil (foto e cor).
//   GET  ?t=token           → { key, nome, pw } (a senha da sala vem junto para entrar sem digitar)
//   GET  ?perfis=1          → { perfis: { key: { foto, cor } } }
//   POST { op: 'login', pw, key }        → { token }
//   POST { op: 'perfil', t, foto?, cor? } → salva o perfil de quem é dono do token
//   POST { op: 'sair', t }               → apaga o token
const DIAS = 180
const okRoomPw = pw => createHash('sha256').update(String(pw || '')).digest('hex') === cfg.senhaHash
const fixa = key => (cfg.pessoas || []).find(p => p.id === key)
const okKey = k => typeof k === 'string' && (fixa(k) || /^g:[^\n]{1,24}$/.test(k))
const okTok = t => typeof t === 'string' && /^[a-f0-9]{48}$/.test(t)

// o login também fica num cookie definido pelo servidor: o Safari apaga o localStorage de sites parados há 7 dias,
// mas não um cookie HttpOnly de primeira parte. Quem perdeu o localStorage volta logado pelo cookie.
const COOKIE = 'cine_conta'
export const poeCookie = (res, token) => res.setHeader('set-cookie', `${COOKIE}=${token}; Max-Age=${DIAS * 86400}; Path=/; HttpOnly; Secure; SameSite=Lax`)
const tiraCookie = res => res.setHeader('set-cookie', `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`)
const doCookie = req => (String(req.headers.cookie || '').match(/(?:^|;\s*)cine_conta=([a-f0-9]{48})/) || [])[1] || ''
export async function novaConta(key, nome, pw) {
  const token = randomBytes(24).toString('hex')
  await redis('SET', `conta:${token}`, JSON.stringify({ key, nome, pw, criado: Date.now() }), 'EX', DIAS * 86400)
  return token
}
async function dono(t) {
  if (!okTok(t)) return null
  const raw = await redis('GET', `conta:${t}`)
  const c = raw ? JSON.parse(raw) : null
  return c && okRoomPw(c.pw) ? c : null
}

export default medir(handler)
async function handler(req, res) {
  try {
    const u = new URL(req.url, 'http://x').searchParams
    if (req.method === 'GET') {
      if (u.get('perfis')) {
        const flat = (await redis('HGETALL', 'perfis')) || []
        const perfis = {}
        for (let i = 0; i < flat.length; i += 2) { try { perfis[flat[i]] = JSON.parse(flat[i + 1]) } catch {} }
        return json(res, 200, { perfis })
      }
      // token do localStorage; se o navegador perdeu, o do cookie
      const t = okTok(u.get('t')) ? u.get('t') : doCookie(req)
      const c = await dono(t)
      if (!c || !okRoomPw(c.pw)) { if (t === doCookie(req)) tiraCookie(res); return json(res, 404, { error: 'conta' }) } // senha da sala mudou: entra de novo
      await redis('EXPIRE', `conta:${t}`, DIAS * 86400) // renova enquanto usar
      poeCookie(res, t)
      return json(res, 200, { key: c.key, nome: c.nome, pw: c.pw, token: t })
    }
    if (req.method !== 'POST') return json(res, 405, { error: 'método' })
    const b = await readBody(req, 180_000)
    if (b.op==='cotas'){
      if(typeof b.tok!=='string' || createHash('sha256').update('admin:'+b.tok).digest('hex')!==cfg.adminHash)
        return json(res,403,{error:'admin'})
      if(b.base && !await ajustar(redis,b.base))return json(res,400,{error:'base'})
      const painel=await lerCotas(redis)
      const info=await redis('INFO').catch(()=>null)
      if(info){
        const usado=Number(info.match(/^total_data_size:(\d+)/m)?.[1])
        const limite=Number(info.match(/^max_data_size:(\d+)/m)?.[1])
        if(Number.isFinite(usado)&&limite>0)painel.espaco={usado,limite}
      }
      return json(res,200,painel)
    }
    if (b.op === 'login') {
      if (!okRoomPw(b.pw) || !okKey(b.key)) return json(res, 400, { error: 'login' })
      const nome = fixa(b.key)?.nome || String(b.nome || b.key.slice(2)).slice(0, 24)
      const token = await novaConta(b.key, nome, b.pw)
      poeCookie(res, token)
      return json(res, 200, { token })
    }
    // A senha nunca vai para o anfitrião. Cada autorização vale para uma única ação.
    if (b.op === 'validarMesa' || b.op === 'autorizarMesa') {
      const { id, rodada, turno, acao, valor, prova } = b.d || {}
      const resumo = createHash('sha256').update(JSON.stringify([id, rodada, turno, acao, valor])).digest('hex')
      if (b.op === 'validarMesa') {
        if (!okTok(prova)) return json(res, 403, { ok: false })
        return json(res, 200, { ok: await redis('GETDEL', 'mesa:' + prova) === resumo })
      }
      const usuario = await dono(b.t)
      if (usuario?.key !== 'kellyson' || createHash('sha256').update('admin:' + b.senha).digest('hex') !== cfg.adminHash) return json(res, 403, { ok: false })
      const ticket = randomBytes(24).toString('hex')
      await redis('SET', 'mesa:' + ticket, resumo, 'EX', 20)
      return json(res, 200, { prova: ticket })
    }
    const c = await dono(b.t)
    if (!c) return json(res, 403, { error: 'conta' })
    if (b.op === 'midia') {
      if (b.canal && !await redis('HEXISTS','canais',b.canal)) return json(res,404,{error:'canal'})
      const acesso=entradaLiveKit(b.canal,process.env,c)
      if(acesso){
        const {dados}=await lerCotas(redis)
        if(dados.segundos.usado>=limites.segundos || dados.bytes.usado>=limites.bytes)
          return json(res,200,{esgotado:true})
        acesso.inicio=Date.now()
        acesso.assinatura=recibo(acesso.id,acesso.inicio)
      }
      return json(res,200,{acesso,krisp:process.env.LIVEKIT_KRISP==='1'})
    }
    if (b.op === 'pipocas') {
      if(b.pedido?.tipo==='presente'){
        const {para,id}=b.pedido
        if(!fixa(para) || !fixa(c.key))return json(res,400,{erro:'Escolha um perfil da turma.'})
        return json(res,200,await presentear(redis,c.key,para,id))
      }
      // Conquistas da turma: só nível e troféus das pessoas fixas. Saldo, compras e histórico ficam de fora.
      if(b.pedido?.tipo==='turma'){
        if(!fixa(c.key))return json(res,403,{error:'turma'})
        const quem=(cfg.pessoas||[]).filter(p=>!p.ausente).map(p=>p.id)
        const contas=await redis('MGET',...quem.map(id=>'pipocas:'+id))
        const turma={}
        quem.forEach((id,i)=>{
          if(!contas[i])return
          try{
            const dela=JSON.parse(contas[i]), {n,xp}=nivel(dela)
            turma[id]={ganhos:Object.keys(dela.ganhos),nivel:n,xp}
          }catch{}
        })
        return json(res,200,{turma})
      }
      const chave = 'pipocas:' + c.key
      // Evita débito duplicado se dois dispositivos comprarem ao mesmo tempo.
      for (let i = 0; i < 4; i++) {
        const raw = await redis('GET', chave)
        const clube = raw ? JSON.parse(raw) : carteira()
        if (!b.pedido || !atualizar(clube, b.pedido)) return json(res, 200, { clube, aplicado: false })
        const gravou = await redis('EVAL', "if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end redis.call('SET',KEYS[1],ARGV[2]) return 1", 1, chave, raw || '', JSON.stringify(clube))
        if (gravou) return json(res, 200, { clube, aplicado: true })
      }
      return json(res, 409, { error: 'Tente novamente' })
    }
    if (b.op === 'perfil') {
      if (!fixa(c.key)) return json(res, 400, { error: 'só pessoas fixas têm perfil' })
      let cur = {}
      try { cur = JSON.parse(await redis('HGET', 'perfis', c.key)) || {} } catch {}
      if (b.foto === null) delete cur.foto
      else if (b.foto != null) {
        if (typeof b.foto !== 'string' || !/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.foto) || b.foto.length > 160_000) return json(res, 400, { error: 'foto' })
        cur.foto = b.foto
      }
      if (b.cor === null) delete cur.cor
      else if (b.cor != null) { if (!/^#[0-9a-f]{6}$/i.test(b.cor)) return json(res, 400, { error: 'cor' }); cur.cor = b.cor }
      await redis('HSET', 'perfis', c.key, JSON.stringify(cur))
      return json(res, 200, { ok: true, perfil: cur })
    }
    if (b.op === 'sair') { await redis('DEL', `conta:${b.t}`); tiraCookie(res); return json(res, 200, { ok: true }) }
    json(res, 400, { error: 'op' })
  } catch (e) { json(res, 500, { error: String(e.message || e) }) }
}
