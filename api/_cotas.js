import {createHmac, timingSafeEqual} from 'node:crypto'

export const limites={comandos:500000, trafego:10e9, segundos:300000, bytes:50e9}
export const mes=(agora=Date.now())=>new Date(agora).toISOString().slice(0,7)
export const chave=()=> 'cine:uso:'+mes()
export function faixa(valor){
  return valor>=1?100:valor>=.95?95:valor>=.8?80:0
}
export function niveis({comandos,trafego,segundos,bytes}){
  return [faixa(Math.max(comandos/limites.comandos,trafego/limites.trafego)),
    faixa(Math.max(segundos/limites.segundos,bytes/limites.bytes))]
}
export function recibo(id,inicio,segredo=process.env.LIVEKIT_API_SECRET){
  return createHmac('sha256',segredo).update('medir:'+id+':'+inicio).digest('hex')
}
export function amostra(d,agora=Date.now(),segredo=process.env.LIVEKIT_API_SECRET){
  if(!segredo || !d || !/^[a-f0-9]{36}$/.test(d.id) || !Number.isSafeInteger(d.inicio)
    || typeof d.assinatura!=='string'|| !/^[a-f0-9]{64}$/.test(d.assinatura)
    || !timingSafeEqual(Buffer.from(recibo(d.id,d.inicio,segredo)),Buffer.from(d.assinatura)))return null
  const max=Math.ceil((agora-d.inicio)/1000)+2
  if(max<0 || max>172800 || !Number.isSafeInteger(d.segundos) || !Number.isSafeInteger(d.bytes) ||
     d.segundos<0 || d.segundos>max || d.bytes<0 || d.bytes>max*12500000)return null
  return d
}

// Uma operação externa por resposta com acesso ao banco. Os acumulados por
// ligação tornam inofensivos os reenvios e a chegada fora de ordem.
export const script=`
local k=KEYS[1]
local function incr(c,n) return redis.call('HINCRBY',k,c,n) end
if redis.call('HSETNX',k,'inicio',ARGV[1])==1 then redis.call('EXPIRE',k,3456000) end
local ds,db=0,0
if ARGV[4]~='' then
  local a='s:'..ARGV[4]
  local b='b:'..ARGV[4]
  ds=math.max(0,tonumber(ARGV[5])-tonumber(redis.call('HGET',k,a) or '0'))
  db=math.max(0,tonumber(ARGV[6])-tonumber(redis.call('HGET',k,b) or '0'))
  if ds>0 then incr(a,ds) end
  if db>0 then incr(b,db) end
end
local function total(c,n)
  local x
  if n==0 then x=tonumber(redis.call('HGET',k,c) or '0') else x=incr(c,n) end
  return x+tonumber(redis.call('HGET',k,'base:'..c) or '0')
end
return {total('comandos',tonumber(ARGV[2])),total('trafego',tonumber(ARGV[3])),total('segundos',ds),total('bytes',db)}
`
export async function medirTurma(executar,p){
  const a=p.amostra
  const args=['EVAL',script,1,chave(),Date.now(),p.total+1,0,a?.id||'',a?.segundos||0,a?.bytes||0]
  args[6]=p.bytes+Buffer.byteLength(JSON.stringify(args))+64
  const [comandos,trafego,segundos,bytes]=await executar(...args)
  return {comandos,trafego,segundos,bytes}
}
export const campos=Object.keys(limites)
export async function lerCotas(redis){
  const [inicio,...valores]=await redis('HMGET',chave(),'inicio',...campos,...campos.map(c=>'base:'+c),...campos.map(c=>'data:'+c))
  const dados={}
  campos.forEach((c,i)=>dados[c]={usado:Number(valores[i]||0)+Number(valores[i+4]||0),limite:limites[c],referencia:Number(valores[i+8]||0)})
  return {mes:mes(),inicio:Number(inicio||Date.now()),dados}
}
export async function ajustar(redis,base){
  if(!base || base.mes!==mes())return false
  const valores=campos.filter(c=>Object.hasOwn(base,c))
  if(!valores.length || valores.some(c=>!Number.isSafeInteger(base[c])||base[c]<0||base[c]>limites[c]*2))return false
  await redis('EVAL',`
    for i=2,#ARGV,2 do
      local c=ARGV[i]
      local delta=tonumber(ARGV[i+1])-tonumber(redis.call('HGET',KEYS[1],c) or '0')
      redis.call('HSET',KEYS[1],'base:'..c,delta,'data:'..c,ARGV[1])
    end
    return 1`,1,chave(),Date.now(),...valores.flatMap(c=>[c,base[c]]))
  return true
}
