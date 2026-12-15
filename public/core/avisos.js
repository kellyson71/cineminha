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

export function avisos({el, som, arte, loja, cache}) {
  let atual, timer, fonte, previaAtiva, pedido=0
  function parar() {
    pedido++
    fonte?.stop()
    fonte=null
  }
  async function tocar(trilha) {
    const tentativa=pedido
    const [ac,out]=som()
    const buffer=await carregar(ac,trilha.arquivo)
    if (tentativa!==pedido || loja.get(cache()+'.som')===false) return
    const audio=ac.createBufferSource(), ganho=ac.createGain()
    audio.buffer=buffer
    ganho.gain.value=trilha.volume
    audio.connect(ganho).connect(out || ac.destination)
    audio.onended=()=>{audio.disconnect();ganho.disconnect();if(fonte===audio) fonte=null}
    fonte=audio
    audio.start(0,trilha.inicio || 0,trilha.duracao ?? buffer.duration)
  }
  const fila = [], reduz = matchMedia('(prefers-reduced-motion: reduce)')
  const recipiente = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.fullscreenElement || document.body
  const mover = () => { if (atual && atual.parentNode !== recipiente()) recipiente().append(atual) }
  document.addEventListener('fullscreenchange',mover)
  document.addEventListener('close',mover,true)
  function proximo() {
    clearTimeout(timer)
    parar()
    atual?.remove(); atual = null
    if (!fila.length) return
    const {tr,previa} = fila.shift()
    previaAtiva=!!previa
    const chave=cache()+'.ultimoSom'
    const id=previa || sortearSom(tr.raridade,loja.get(chave))
    if (!previa) loja.set(chave,id)
    const {estilo,nome,duracao}=trilhas[id]
    const ouro=tr.raridade==='lendaria', especial=ouro || tr.raridade==='epica'
    const tempo=Math.max(ouro?5500:especial?4500:previa?2600:3900,(duracao||0)*1000+250)
    const canvas = el('canvas',{width:470,height:230, ariaHidden:'true'})
    const fechar = el('button',{type:'button',ariaLabel:'Dispensar conquista',textContent:'×',onclick:proximo})
    const selo=el('div',{className:'premio-selo'},arte(tr,true))
    const texto=el('div',{className:'premio-texto'},
      el('small',{textContent:previa?'Prévia · '+nome:especial?'Conquista '+RARIDADES[tr.raridade].toLowerCase():'Conquista desbloqueada'}),
      el('strong',{textContent:tr.nome}),
      el('span',{textContent:'+'+tr.premio+' pipocas · '+(especial && !previa?'+'+tr.premio+' XP':RARIDADES[tr.raridade])}))
    const box = el('div',{className:'premio '+estilo+' '+tr.raridade,role:'status',style:'--tempo:'+tempo+'ms'},canvas,
      el('div',{className:'premio-corpo'},selo,texto,fechar))
    if(especial) {
      box.prepend(el('i',{className:'premio-halo',ariaHidden:'true'}))
      for (let i=0;i<(ouro?8:4);i++) {
        selo.append(el('i',{className:'premio-faisca',ariaHidden:'true',style:'--angulo:'+i*45+'deg;--atraso:'+(440+i*95)+'ms'}))
      }
    }
    atual=box
    mover()
    if (loja.get(cache()+'.som')!==false) {
      tocar(trilhas[id]).catch(e=>console.warn('Áudio de conquista indisponível',e))
    }
    if (!reduz.matches) import('../vendor/premios.js').then(({animate,confetti})=>{
      if (atual!==box) return
      const alvo = box.querySelector('.distintivo')
      animate(alvo,{rotate:especial?[ouro?-175:-65,0]:[-14,0],scale:[.25,1],duration:especial?940:590,ease:'outBack'})
      const disparar=confetti.create(canvas,{resize:false})
      const colors=ouro?['#fff7db','#ffdc73','#ff9c28','#fff']:especial?['#a885ff','#ecaeff','#fff','#77f6ff']:
        estilo==='orbita'?['#73f9a3','#30ddaf','#fcffd8']:estilo==='prisma'?['#7a90ff','#55dafa','#ffffff']:['#ffcb6c','#fca567','#fff7d4']
      function rajada(x,quantidade,velocidade) {
        if(atual!==box || reduz.matches) return
        disparar({particleCount:quantidade,origin:{x,y:.8},spread:105,colors,
          shapes:especial?['star','circle']:['square','circle'],startVelocity:velocidade,
          gravity:.72,scalar:especial ? .82 : .62,ticks:especial?112:70,disableForReducedMotion:true})
      }
      if(especial) {
        setTimeout(()=>rajada(.35,ouro?52:34,17),340)
        if(ouro) setTimeout(()=>rajada(.78,38,18),1050)
      } else rajada(.35,20,13)
    }).catch(()=>{})
    timer=setTimeout(()=>{box.classList.add('fim');timer=setTimeout(proximo,260)},tempo)
  }
  function mostrar(novos,previa) {
    if (previa && previaAtiva && atual) proximo()
    for (const tr of novos) fila.push({tr,previa})
    if (!atual) proximo()
  }
  return {mostrar,mover,parar}
}
