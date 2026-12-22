import { RARIDADES } from './pipocas.js'

export const trilhas = {
  steam: {nome:'Steam', arquivo:'steam', estilo:'vapor', volume:.58},
  xbox: {nome:'Xbox 360', arquivo:'xbox-360', estilo:'orbita', volume:.68},
  ps4: {nome:'PS4', arquivo:'playstation-4', estilo:'prisma', volume:.46},
  diamante: {nome:'Xbox rara', arquivo:'xbox-rara', estilo:'orbita', volume:.88, especial:true, duracao:6.12},
  platina: {nome:'PS5 platina', arquivo:'ps5-platina', estilo:'prisma', volume:.39, especial:true, inicio:.59, duracao:1.36},
}
export function sortearSom(raridade, ultimo, aleatorio=Math.random) {
  const especial = raridade==='epica' || raridade==='lendaria'
  const opcoes = Object.keys(trilhas).filter(id=>!!trilhas[id].especial===especial && id!==ultimo)
  return opcoes[Math.floor(aleatorio()*opcoes.length)]
}

const audios = new Map()
function carregar(ac, arquivo) {
  if (!audios.has(arquivo)) {
    const url = new URL('../sounds/conquistas/'+arquivo+'.mp3',import.meta.url)
    audios.set(arquivo,fetch(url).then(async r=>{
      if (!r.ok) throw Error(r.statusText)
      return ac.decodeAudioData(await r.arrayBuffer())
    }).catch(e=>{audios.delete(arquivo);throw e}))
  }
  return audios.get(arquivo)
}

export function avisos({el, som, arte, loja, cache, moeda, icone, abrir, discreto}) {
  let atual, timer, fonte, pedido=0
  const mudo=()=>loja.get(cache()+'.som')===false
  function parar() {
    pedido++
    fonte?.stop()
    fonte=null
  }
  async function tocar(trilha) {
    const tentativa=pedido
    const [ac,out]=som()
    const buffer=await carregar(ac,trilha.arquivo)
    if (tentativa!==pedido || mudo()) return
    const audio=ac.createBufferSource(), ganho=ac.createGain()
    audio.buffer=buffer
    ganho.gain.value=trilha.volume
    audio.connect(ganho).connect(out || ac.destination)
    audio.onended=()=>{audio.disconnect();ganho.disconnect();if(fonte===audio) fonte=null}
    fonte=audio
    audio.start(0,trilha.inicio || 0,trilha.duracao ?? buffer.duration)
  }
  const fila = [], reduz = matchMedia('(prefers-reduced-motion: reduce)')
  const ordem = Object.keys(RARIDADES)
  const recipiente = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.fullscreenElement || document.body
  const mover = () => { if (atual && atual.parentNode !== recipiente()) recipiente().append(atual) }
  document.addEventListener('fullscreenchange',mover)
  document.addEventListener('close',mover,true)
  function proximo() {
    clearTimeout(timer)
    parar()
    atual?.remove(); atual = null
    if (!fila.length) return
    const {tr,outras,previa} = fila.shift()
    const chave=cache()+'.ultimoSom'
    const id=sortearSom(tr.raridade,loja.get(chave))
    loja.set(chave,id)
    const especial=tr.raridade==='epica' || tr.raridade==='lendaria', ouro=tr.raridade==='lendaria'
    // Durante uma projeção o aviso encolhe e fica sem som nem confete.
    const quieto=!previa && !!discreto?.()
    const tempo=quieto?4200:ouro?8000:especial?7000:5600
    const total=[tr,...outras].reduce((n,x)=>n+x.premio,0)
    const canvas = el('canvas',{width:500,height:300, ariaHidden:'true'})
    const corpo=el('button',{type:'button',className:'premio__corpo',title:'Ver conquista',onclick:()=>{const alvo=tr;proximo();abrir?.(alvo)}},
      el('span',{className:'premio__arte'},arte(tr,true)),
      el('span',{className:'premio__texto'},
        el('small',{textContent:outras.length?(outras.length+1)+' conquistas de uma vez':'Conquista '+RARIDADES[tr.raridade].toLowerCase()}),
        el('strong',{textContent:tr.nome}),
        quieto?'':el('span',{className:'premio__desc',textContent:tr.desc}),
        outras.length&&!quieto?el('span',{className:'premio__outras'},...outras.slice(0,5).map(x=>arte(x,true)),outras.length>5?el('b',{textContent:'+'+(outras.length-5)}):''):''),
      el('span',{className:'premio__ganho'},moeda(),'+'+total))
    const fechar = el('button',{type:'button',className:'premio__x',ariaLabel:'Dispensar',onclick:proximo},icone('x'))
    const box = el('div',{className:'premio '+tr.raridade+(quieto?' premio--quieto':''),role:'status',style:'--tempo:'+tempo+'ms'},canvas,corpo,fechar)
    atual=box
    mover()
    const sumir=ms=>{clearTimeout(timer);timer=setTimeout(()=>{box.classList.add('fim');timer=setTimeout(proximo,260)},ms)}
    // Com o ponteiro em cima, o aviso espera.
    box.onpointerenter=()=>{clearTimeout(timer);box.classList.add('parado')}
    box.onpointerleave=()=>{box.classList.remove('parado');sumir(1800)}
    sumir(tempo)
    if (quieto) return
    if (!mudo()) tocar(trilhas[id]).catch(e=>console.warn('Áudio de conquista indisponível',e))
    if (especial && !reduz.matches) import('../vendor/premios.js').then(({confetti})=>{
      if (atual!==box) return
      const disparar=confetti.create(canvas,{resize:false})
      const colors=ouro?['#ffe3a0','#ffc94d','#ffffff']:['#c79bff','#e9d6ff','#ffffff']
      const rajada=(x,particleCount)=>{ if(atual===box) disparar({particleCount,origin:{x,y:.75},spread:80,colors,shapes:['circle','square'],startVelocity:20,gravity:.8,scalar:.6,ticks:95,disableForReducedMotion:true}) }
      setTimeout(()=>rajada(.2,ouro?46:28),380)
      if(ouro) setTimeout(()=>rajada(.7,34),950)
    }).catch(()=>{})
  }
  // Várias conquistas do mesmo resultado viram um aviso só, com a mais rara na frente.
  function mostrar(novos,previa) {
    const [tr,...outras]=novos.slice().sort((a,b)=>ordem.indexOf(b.raridade)-ordem.indexOf(a.raridade)||b.premio-a.premio)
    if (!tr) return
    if (previa) fila.length=0
    fila.push({tr,outras,previa})
    if (!atual || previa) proximo()
  }
  return {mostrar,mover,parar,mudo}
}
