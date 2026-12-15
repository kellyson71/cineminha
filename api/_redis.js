// Upstash Redis via REST (sem SDK): um comando por chamada
import { AsyncLocalStorage } from 'node:async_hooks'
import {medirTurma,niveis,amostra} from './_cotas.js'
const uso = new AsyncLocalStorage()
export function medir(handler){
  return (req,res)=>uso.run({res,total:0,bytes:0},async()=>{
    const p=uso.getStore()
    if(local && !process.env.CINE_MEDIR_LOCAL)return handler(req,res)
    const fim=res.end.bind(res)
    let saida
    res.end=(...args)=>{saida=args}
    try{
      await handler(req,res)
      if((p.total || p.amostra) && !p.bloqueio && !res.headersSent){
        try{
          const dados=await medirTurma(executar,p)
          res.setHeader('X-Cine-Redis',String(p.total+1))
          res.setHeader('X-Cine-Cotas',niveis(dados).join(','))
        }catch{ /* A contagem não interfere na gravação principal. */ }
      }
    }finally{
      res.end=fim
      if(saida)fim(...saida)
    }
  })
}
export function informarMidia(d){
  const p=uso.getStore()
  if(p)p.amostra=amostra(d)
}
let local
export function usarRedisLocal(executar) { local = executar }
export async function redis(...cmd) {
  const pedido=uso.getStore()
  if(pedido && !pedido.res.headersSent) pedido.res.setHeader('X-Cine-Redis',String(++pedido.total))
  if(pedido)pedido.bytes+=Buffer.byteLength(JSON.stringify(cmd))
  const valor=await executar(...cmd)
  if(pedido)pedido.bytes+=Buffer.byteLength(JSON.stringify(valor??null))
  return valor
}
async function executar(...cmd){
  if (local) return local(...cmd)
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
  const r = await fetch(url, { signal:AbortSignal.timeout(cmd[0]==='EVAL' && cmd[3]?.startsWith?.('cine:uso:')?2000:10000), method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(cmd) })
  const j = r.ok===false ? {error:await r.text()} : await r.json()
  if(j.error){
    const p=uso.getStore()
    if(p && /max (monthly )?(requests|bandwidth|data size) limit exceeded|monthly (request|bandwidth) limit/i.test(j.error)){
      p.bloqueio=true
      p.res.setHeader('X-Cine-Cotas','100,0')
    }
    throw new Error(p?.bloqueio?'Cota do Redis atingida':'Falha na operação do Redis')
  }
  return j.result
}
export const json = (res, code, body) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body)) }
export async function readBody(req, limit = 1_200_000) {
  if (req.body && typeof req.body === 'object') return req.body
  let s = ''
  for await (const c of req) { s += c; if (s.length > limit) throw new Error('Corpo da requisição muito grande') }
  try { return JSON.parse(s) } catch { return {} }
}
