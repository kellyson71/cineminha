import {carteira,itens,premiar} from '../public/core/pipocas.js'

// A compra e a entrega são uma operação única. Um segundo clique nunca cobra novamente.
export async function presentear(redis,de,para,id) {
  const item=itens.find(i=>i.id===id)
  if(!item?.preco || !para || de===para)return {erro:'Escolha outra pessoa.'}
  const a='pipocas:'+de, b='pipocas:'+para
  for(let tentativa=0;tentativa<3;tentativa++){
    const [origem,destino]=await redis('MGET',a,b)
    const clube=origem?JSON.parse(origem):carteira()
    const outro=destino?JSON.parse(destino):carteira()
    if(outro.compras.includes(id))return {clube,erro:'Essa pessoa já tem o item.'}
    if(clube.saldo<item.preco)return {clube,erro:'Faltam pipocas para esse presente.'}
    clube.saldo-=item.preco
    clube.stats.gastou=(clube.stats.gastou||0)+item.preco
    clube.stats.presentes=(clube.stats.presentes||0)+1
    premiar(clube)
    outro.compras.push(id)
    outro.presentes={...outro.presentes,[id]:de}
    const ok=await redis('EVAL',`
      if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] or
         (redis.call('GET',KEYS[2]) or '') ~= ARGV[2] then return 0 end
      redis.call('MSET',KEYS[1],ARGV[3],KEYS[2],ARGV[4])
      return 1`,2,a,b,origem||'',destino||'',JSON.stringify(clube),JSON.stringify(outro))
    if(ok)return {clube,aplicado:true}
  }
  return {erro:'Saldo atualizado. Tente outra vez.'}
}
