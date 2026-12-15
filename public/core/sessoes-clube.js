import { sha } from './rede.js'

// Tempo em primeiro plano. Enviar só identificadores, nunca o nome do arquivo.
export function criarSessaoClube(me, enviar) {
  const tempos = new Map(), enviados = new Set()
  let ultimo = 0, anterior = ''
  async function registrar(modo, md) {
    const pessoa = me.key
    const titulo = md?.titulo?.trim().toLowerCase()
    if (!titulo || !pessoa || (md.tipo==='serie' && !md.e)) return
    const obra = JSON.stringify([md.tipo,titulo,md.s||0,md.e||0])
    const chave = pessoa + modo + obra
    if (enviados.has(chave)) return
    enviados.add(chave)
    const hash = async valor => (await sha(pessoa + ':' + valor)).slice(0,32)
    const id = await hash(obra), serie = modo==='serie' ? await hash(titulo) : undefined
    if (pessoa===me.key) enviar({tipo:'sessao',modo,id,serie})
  }
  function observar(md, projeta, agora) {
    const id = md?.titulo && ['serie','filme'].includes(md.tipo) && (md.tipo!=='serie'||md.e)
      ? JSON.stringify([me.key,md.tipo,md.titulo,md.s,md.e,projeta]) : ''
    const ms = agora - ultimo
    ultimo = agora
    if (!id || anterior!==id || ms>15000) { anterior=id; return }
    const total = (tempos.get(id)||0)+ms
    tempos.set(id,total)
    if (total<300000) return
    registrar(md.tipo,md)
    if (projeta) registrar('projetor',md)
  }
  return {observar, avaliar:md=>{if(md?.tipo==='serie') return registrar('nota',md)}}
}
