// Três vinhetas originais. Os volumes passam pelo mesmo mixer dos jogos.
const trilhas = {
  vapor: [[523,0,.18,.12],[784,.08,.4,.14],[1046,.17,.55,.09],[1568,.18,.22,.025]],
  orbita: [[164,.01,.52,.14,330],[247,.06,.56,.13,494],[494,.18,.52,.12],[740,.25,.74,.08],[988,.26,.68,.045]],
  prisma: [[880,0,.85,.1],[1320,.09,1.2,.09],[1661,.18,1.1,.075],[2217,.25,1.25,.055],[3322,.19,.54,.027]],
}
export const estilos = {vapor:'Vapor',orbita:'Órbita',prisma:'Prisma'}
export function vinheta(ac, saida, estilo) {
  const t = ac.currentTime + .018
  for (const [f,i,d,v,ate] of trilhas[estilo]) {
    const o = ac.createOscillator(), g = ac.createGain()
    o.type = estilo === 'vapor' ? 'triangle' : 'sine'
    o.frequency.setValueAtTime(f,t+i)
    if (ate) o.frequency.exponentialRampToValueAtTime(ate,t+i+.17)
    g.gain.setValueAtTime(0,t+i)
    g.gain.linearRampToValueAtTime(v,t+i+(ate ? .055 : .009))
    g.gain.exponentialRampToValueAtTime(.0001,t+i+d)
    o.connect(g).connect(saida || ac.destination)
    o.onended = () => {o.disconnect(); g.disconnect()}
    o.start(t+i);o.stop(t+i+d+.01)
  }
}
export function avisos({el, som, arte, loja, cache}) {
  let atual, timer, indice = Math.floor(Math.random()*3)
  const fila = [], reduz = matchMedia('(prefers-reduced-motion: reduce)')
  const recipiente = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.fullscreenElement || document.body
  const mover = () => { if (atual && atual.parentNode !== recipiente()) recipiente().append(atual) }
  document.addEventListener('fullscreenchange',mover)
  document.addEventListener('close',mover,true)
  function proximo() {
    clearTimeout(timer)
    atual?.remove(); atual = null
    if (!fila.length) return
    const {tr,estilo,teste} = fila.shift()
    const canvas = el('canvas',{width:470,height:230, ariaHidden:'true'})
    const fechar = el('button',{type:'button',ariaLabel:'Dispensar conquista',textContent:'×',onclick:proximo})
    const box = el('div',{className:'premio '+estilo,role:'status'},canvas,
      el('div',{className:'premio-corpo'},arte(tr,true),
        el('div',{},el('small',{textContent:teste?'Prévia · '+estilos[estilo]:'Conquista desbloqueada'}),
          el('strong',{textContent:tr.nome}),el('span',{textContent:'+'+tr.premio+' pipocas · '+tr.nivel})),fechar))
    atual=box
    mover()
    if (loja.get(cache()+'.som')!==false) {
      try { const [ac,out]=som(); vinheta(ac,out,estilo) } catch {}
    }
    if (!reduz.matches) import('../vendor/premios.js').then(({animate,confetti})=>{
      if (atual!==box) return
      const alvo = box.querySelector('.distintivo')
      animate(alvo,{rotate:estilo==='orbita'?[-100,0]:[-10,0],scale:[.42,1],duration:650,ease:'outBack'})
      confetti.create(canvas,{resize:false})({particleCount:estilo==='vapor'?16:40,origin:{x:.34,y:.85},spread:100,
        colors:estilo==='orbita'?['#73f9a3','#30ddaf','#fcffd8']:estilo==='prisma'?['#7a90ff','#55dafa','#ffffff']:['#ffcb6c','#fca567','#fff7d4'],
        startVelocity:15,gravity:.75,scalar:.65,ticks:72,disableForReducedMotion:true})
    }).catch(()=>{})
    timer=setTimeout(()=>{box.classList.add('fim');timer=setTimeout(proximo,260)},teste?2600:3900)
  }
  function mostrar(novos,previa) {
    if (previa && atual?.querySelector('small')?.textContent.startsWith('Prévia')) proximo()
    for (const tr of novos) {
      const pref=loja.get(cache()+'.estilo')
      const estilo = previa || (Object.hasOwn(estilos,pref) ? pref : Object.keys(estilos)[indice++%3])
      fila.push({tr,estilo,teste:!!previa})
    }
    if (!atual) proximo()
  }
  return {mostrar,mover}
}
