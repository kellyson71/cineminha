// Presença: o que o boneco mostra sem precisar se mexer. A onda ao lado do nome e a luz atrás da pessoa seguem a voz
// de verdade (mesmo analisador do áudio); a plaquinha diz se ela saiu da aba, dormiu ou está projetando.
const quieto=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('plateia-quieta')

// Volume em dB → 0 a 1. Abaixo de -56 é silêncio; -20 já é voz cheia.
export const nivelDe=db=>Math.max(0,Math.min(1,(db+56)/36))
// Sobe rápido e desce devagar: acompanha a sílaba sem tremer.
export const suaviza=(antes,alvo)=>antes+(alvo-antes)*(alvo>antes?.55:.16)
export function tempoFora(ms){
  const min=Math.floor(ms/60000)
  return min<1?'':min<60?min+' min':Math.floor(min/60)+' h'
}
const buf=new Float32Array(1024)
export function volume(an){
  if(!an)return
  const n=Math.min(buf.length,an.fftSize), parte=n===buf.length?buf:buf.subarray(0,n)
  an.getFloatTimeDomainData(parte)
  let s=0
  for(const v of parte)s+=v*v
  return nivelDe(20*Math.log10(Math.sqrt(s/n)+1e-6))
}
// alvos(): [{no, an}] de quem está falando agora. Só roda enquanto alguém fala.
export function medidorDeVoz(alvos){
  const estados=new Map()
  let rodando=false, ultimo=0
  function limpa(no){estados.delete(no);no.style.removeProperty('--voz');for(const b of no.querySelectorAll('.onda i'))b.style.transform=''}
  function passo(t){
    if(t-ultimo<38)return requestAnimationFrame(passo)
    ultimo=t
    const lista=alvos(), vivos=new Set(lista.map(x=>x.no))
    for(const no of estados.keys())if(!vivos.has(no))limpa(no)
    if(!lista.length||document.hidden){for(const no of [...estados.keys()])limpa(no);rodando=false;return}
    for(const {no,an} of lista){
      let e=estados.get(no)
      if(!e)estados.set(no,e={v:0,hist:[0,0,0,0,0]})
      // Sem analisador (voz por outro caminho), uma onda calma no lugar da medida.
      e.v=suaviza(e.v,volume(an)??.42+.2*Math.sin(t/170))
      e.hist.pop();e.hist.unshift(e.v)
      no.style.setProperty('--voz',e.v.toFixed(2))
      if(quieto())continue
      // A barra do meio é o agora; as de fora mostram o instante anterior.
      no.querySelectorAll('.onda i').forEach((b,i)=>{b.style.transform='scaleY('+(.2+.8*e.hist[Math.abs(i-2)*2]).toFixed(2)+')'})
    }
    requestAnimationFrame(passo)
  }
  return ()=>{if(!rodando&&!document.hidden){rodando=true;requestAnimationFrame(passo)}}
}
export const onda=(el,classe='')=>el('span',{className:'onda '+classe,ariaHidden:'true'},...Array.from({length:5},()=>el('i')))

const rotulos={fora:['monitor-x','Fora da aba'],dormindo:['clock','Ausente'],projetando:['projector','Projetando'],digitando:['','Digitando']}
export function plaquinha(node,qual,{el,icon,nome,chamar}){
  let p=node.querySelector('.placa')
  const agora=Date.now()
  if((node._situacao||'')!==qual){
    const antes=node._situacao, desde=node._desde
    node._situacao=qual; node._desde=agora
    p?.remove(); p=null
    if(antes==='fora'&&!qual&&node.classList.contains('online')&&agora-desde>4000)voltou(node,el,tempoFora(agora-desde))
    else if(qual)node.querySelector('.placa--voltou')?.remove()
    if(qual){
      const [ic,txt]=rotulos[qual], conteudo=qual==='digitando'?[el('i'),el('i'),el('i')]:[icon(ic),el('span',{className:'placa__txt',textContent:txt})]
      p=el(chamar&&qual!=='digitando'&&qual!=='projetando'?'button':'span',{className:'placa placa--'+qual},...conteudo)
      if(p.tagName==='BUTTON'){
        p.type='button'
        p.append(el('b',{className:'placa__chama'},icon('bell'),'Chamar'))
        p.ariaLabel='Chamar '+nome+' de volta'
        p.addEventListener('click',e=>{e.stopPropagation();chamar();p.classList.remove('foi');void p.offsetWidth;p.classList.add('foi')})
      }
      node.append(p)
    }
  }
  const txt=p?.querySelector('.placa__txt')
  if(txt&&(qual==='fora'||qual==='dormindo')){
    const t=tempoFora(agora-node._desde), novo=rotulos[qual][1]+(t?' · '+t:'')
    if(txt.textContent!==novo)txt.textContent=novo
  }
}
function voltou(node,el,tempo){
  node.querySelector('.placa--voltou')?.remove()
  const p=el('span',{className:'placa placa--voltou',textContent:tempo?'Voltou · '+tempo:'Voltou'})
  node.append(p)
  if(!quieto())node.querySelector('.seat__avatar')?.animate([{transform:'none'},{transform:'scale(1.05,.93)',offset:.2},{transform:'translateY(-9%) scale(.97,1.04)',offset:.5},{transform:'none'}],{duration:460,easing:'ease-out'})
  setTimeout(()=>p.remove(),2200)
}

// Fio entre quem cochicha e quem ouve. O lugar é procurado a cada passo, porque os jogos redesenham os retratos.
export function fiosDeSussurro(raiz,ondeEsta){
  const ns='http://www.w3.org/2000/svg'
  let svg, timer, pares=[]
  function desenha(){
    if(!svg)return
    if(svg.parentNode!==raiz())raiz().append(svg)
    pares.forEach(({de,para,fala},i)=>{
      const g=svg.children[i], A=ondeEsta(de), B=ondeEsta(para), some=!A||!B||[A,B].some(n=>n.checkVisibility?.({opacityProperty:true})===false), a=!some&&A.getBoundingClientRect(), b=!some&&B.getBoundingClientRect()
      g.style.display=a?.width&&b?.width?'':'none'
      if(g.style.display)return
      const x1=a.left+a.width/2,y1=a.top+a.height*.2,x2=b.left+b.width/2,y2=b.top+b.height*.2
      const alto=Math.min(y1,y2)-Math.min(90,26+Math.abs(x2-x1)*.16)
      const d=`M${x1.toFixed(0)} ${y1.toFixed(0)}Q${((x1+x2)/2).toFixed(0)} ${alto.toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}`
      for(const p of g.children)p.setAttribute('d',d)
      g.classList.toggle('fala',!!fala)
    })
  }
  return lista=>{
    pares=lista.filter(p=>p.de&&p.para)
    if(!pares.length){svg?.remove();svg=null;clearInterval(timer);timer=0;return}
    if(!svg){svg=document.createElementNS(ns,'svg');svg.setAttribute('class','sus-fios');svg.setAttribute('aria-hidden','true')}
    while(svg.children.length>pares.length)svg.lastChild.remove()
    while(svg.children.length<pares.length){const g=document.createElementNS(ns,'g');g.append(document.createElementNS(ns,'path'),document.createElementNS(ns,'path'));svg.append(g)}
    timer||=setInterval(desenha,250)
    desenha()
  }
}
