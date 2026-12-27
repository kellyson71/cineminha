// Brincadeiras: o que uma pessoa joga na outra. Um canvas só para voo, partículas e luz; o boneco reage
// de verdade e fica com o "resto" (balde na cabeça, neve, tomate escorrendo) por alguns segundos.
// O canvas existe só enquanto há algo em cena. Os sons são gravações (créditos em sounds/brincar/CREDITOS.txt).
import {figura,brinquedos} from './poltronas.js'
import {imagemDe} from './desenhos.js'

const quieto=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('plateia-quieta')
const raiz=()=>document.fullscreenElement||document.body
const TAU=Math.PI*2, CONTORNO='#3a1a16', MAX=700
const sorte=(a,b)=>a+Math.random()*(b-a)
const entre=(a,b,t)=>a+(b-a)*t
const trava=t=>Math.max(0,Math.min(1,t))
const sai=t=>1-(1-t)**3
const passa=t=>1+2.7*(t-1)**3+1.7*(t-1)**2 // passa do ponto e volta
const mola=t=>t<=0?0:t>=1?1:2**(-10*t)*Math.sin((t*10-.75)*TAU/3)+1

/* ---------- Ritmo e sequência (sem tela: testados em tests/brincadeiras.mjs) ---------- */
// Dá para mandar uma rajada curta; depois, uma de cada vez.
export function ritmo(max,cada){
  const fichas=new Map()
  return (quem,agora=Date.now())=>{
    const f=fichas.get(quem)||{n:max,t:agora}
    f.n=Math.min(max,f.n+(agora-f.t)/cada); f.t=agora
    fichas.set(quem,f)
    if(f.n<1)return false
    f.n--
    return true
  }
}
// Repetir a mesma brincadeira na mesma pessoa vira ×2, ×3…
export function sequencias(prazo=3800){
  const m=new Map()
  return (de,id,para,agora=Date.now())=>{
    const a=m.get(de), segue=a&&a.id===id&&a.para===para&&agora-a.t<prazo
    const n=segue?a.n+1:1
    m.set(de,{id,para,t:agora,n})
    return n
  }
}

/* ---------- Som: [gravação, instante em segundos, volume, velocidade] ---------- */
const trilhas={
  tomate:[['lanca',.02,.5],['soco',.42,.75,1.1],['molhado',.44,.9,.8],['molhado',.52,.5,1.25]],
  neve:[['lanca',.02,.5,1.1],['molhado',.44,.6,1.3],['neve',.45,1]],
  balde:[['lanca-leve',0,.5],['graos',.62,.8],...Array.from({length:11},(_,i)=>['grao'+i%4,.72+i*.062,.34+i%3*.1,.9+i%4*.16]),['tampa',1.52,.85,.85]],
  rosa:[['lanca-leve',.05,.3,.8],['sino-doce',.9,1.5]],
  lanterna:[['clique',.02,1],['clique',.9,.8,.8],['alerta',.92,.45,1.2]],
  ursinho:[['molhado',.02,.3,1.6],['molhado',.3,.35,1.7],['molhado',.6,.4,1.8],['pop',.98,.8],['cura',1.02,.45]],
  foto:[['clique',.4,.6,1.3],['camera',.62,1],['papel',.95,1.3,.7]],
  campainha:[['molhado',.36,.4,1.3],['campainha',.52,1],['campainha',.82,1],['campainha',1.12,1]],
  microfone:[['lanca-leve',.1,.4],['tampa',.44,.7,1.3],['palmas',.55,.55]],
  varinha:[['brilho',.02,.5],['pop',.76,1,.7],['bau',.78,.45]],
  brinde:[['lanca-leve',.05,.35,1.2],['vidro',.48,1.3,1.35],['vidro',.51,.7,1.7]],
  aviao:[['lanca-leve',.02,.4,1.2],['lanca-leve',.62,.3,1.4],['papel',1.48,1.8]],
  cutucao:[['tampa',.2,.6,1.5],['tampa',.42,.7,1.65]],
  bigorna:[['lanca',.02,.45,.62],['golpe',.5,1.2,.8],['soco',.5,.8,.6],['tampa',.53,.9,.5],['pop',1.42,.7,.8]],
  carimbo:[['lanca-leve',.05,.35,1.3],['carimbo',.42,1.4],['soco',.42,.35,1.5],['papel',.9,.5]],
  dinheiro:[['papel',.05,1.2],['moedas',.3,.8],['moeda',.75,.7],['papel',.8,1,1.2],['moeda',1.15,.6,1.15],['moedas',1.5,.6,1.1]],
  oculos:[['brilho',.05,.3,.6],['clique',1.02,1,.7],['golpe',1.04,.7,.7],['palmas',1.3,.35]],
  abducao:[['brilho',.05,.5,.5],['bau',.35,.35,.7],['brilho',1.1,.4,.7],['lanca-leve',2,.4,.8],['tampa',2.32,.8,.8]]
}
export const temTrilha=id=>Object.hasOwn(trilhas,id)
const onde={palmas:'palmas.mp3',...Object.fromEntries(['papel','golpe','carimbo','moeda','moedas'].map(n=>[n,'../jogos/coup/sons/'+n+'.mp3']))}
const arquivos=new Map(), buffers=new Map()
function gravacao(ac,nome){
  if(!buffers.has(nome)){
    if(!arquivos.has(nome))arquivos.set(nome,fetch(new URL('../sounds/'+(onde[nome]||'brincar/'+nome+'.mp3'),import.meta.url)).then(r=>{
      if(!r.ok)throw Error(nome)
      return r.arrayBuffer()
    }))
    buffers.set(nome,arquivos.get(nome).then(d=>ac.decodeAudioData(d.slice(0))).catch(()=>{arquivos.delete(nome);buffers.delete(nome)}))
  }
  return buffers.get(nome)
}
function tocar([ac,dest],nome,quando,volume,vel=1){
  const pedido=ac.currentTime, fontes=[]
  const pronto=gravacao(ac,nome).then(b=>{
    // Som que chega atrasado do primeiro download só atrapalha.
    if(!b||fontes.parado||ac.currentTime>pedido+quando+.18)return
    const f=ac.createBufferSource(),g=ac.createGain()
    f.buffer=b; f.playbackRate.value=vel; g.gain.value=volume
    f.connect(g).connect(dest)
    f.onended=()=>g.disconnect()
    f.start(Math.max(ac.currentTime,pedido+quando))
    fontes.push(f)
  })
  return {pronto,parar(){fontes.parado=true;for(const f of fontes)try{f.stop()}catch{}}}
}
export function somBrincadeira(id,audio,volume=1,n=1){
  if(!audio||!volume)return
  const sobe=2**(Math.min(n-1,8)/12) // cada repetição sobe meio tom
  const vozes=trilhas[id].map(([nome,t,v,r=1])=>tocar(audio,nome,t,v*volume,r*sobe*sorte(.97,1.03)))
  if(n>1)vozes.push(tocar(audio,'combo',.44,.5*volume,sobe**2))
  return {stop(){for(const v of vozes)v.parar()}}
}
// Toques da roleta: só quem está escolhendo ouve.
export function somRoleta(nome,audio,volume=1,vel=1){if(audio)tocar(audio,nome,0,volume,vel)}

let artes
const arte=nome=>artes?.[nome]
export function aquecer(audio){
  if(!artes){
    artes={}
    for(const nome of ['brinquedos','pets']){const i=artes[nome]=new Image();i.src=new URL('../assets/'+nome+'.png',import.meta.url)}
    for(const id of ['neve','aviao','cutucao','bigorna','carimbo','dinheiro','oculos','abducao']){const i=artes[id]=new Image();i.src=imagemDe(id)}
  }
  if(audio)for(const nome of new Set(['abre','passa','escolhe','combo',...Object.values(trilhas).flat().map(x=>x[0])]))gravacao(audio[0],nome)
}

/* ---------- Tela ---------- */
const telas=new Map()
// area: [esquerda, alto, direita, baixo]. Sem ela, a tela toda (lanterna e flash).
function tela(dentro,area){
  const pai=dentro||raiz()
  let T=telas.get(pai)
  if(!T){
    const c=document.createElement('canvas')
    c.className='bb-tela'+(dentro?' bb-tela--previa':'')
    c.ariaHidden='true'
    pai.append(c)
    T={pai,c,w:dentro?pai.clientWidth:innerWidth,h:dentro?pai.clientHeight:innerHeight,dentro,ctx:c.getContext('2d'),atores:[],graos:[],tarefas:[],t:0,antes:performance.now()}
    telas.set(pai,T)
    requestAnimationFrame(agora=>quadro(T,agora))
  }
  // O canvas cobre só onde há ação, e cresce se outra brincadeira precisar.
  const v=T.area, n=area&&!dentro?area:[0,0,T.w,T.h]
  const q=[Math.max(0,Math.min(n[0],v?.[0]??1e5)),Math.max(0,Math.min(n[1],v?.[1]??1e5)),Math.min(T.w,Math.max(n[2],v?.[2]??0)),Math.min(T.h,Math.max(n[3],v?.[3]??0))].map(Math.round)
  if(v&&q.every((x,i)=>x===v[i]))return T
  T.area=q
  const w=q[2]-q[0],h=q[3]-q[1]
  // Área enorme desenha em resolução menor: é movimento rápido, ninguém percebe.
  T.z=Math.min(2,devicePixelRatio||1,Math.sqrt(3e6/(w*h||1)))
  T.c.width=Math.round(w*T.z);T.c.height=Math.round(h*T.z)
  T.c.style.cssText=`left:${q[0]}px;top:${q[1]}px;width:${w}px;height:${h}px`
  return T
}
function quadro(T,agora){
  const {ctx}=T, passou=Math.min(.3,Math.max(0,(agora-T.antes)/1000)), dt=Math.min(.05,passou)
  T.antes=agora; T.t+=passou // o tempo da cena segue o relógio: num PC lento caem quadros, mas o som continua certo
  if(!T.c.isConnected)return void telas.delete(T.pai)
  const hora=T.tarefas.filter(x=>x.t<=T.t)
  if(hora.length){T.tarefas=T.tarefas.filter(x=>x.t>T.t);for(const x of hora)x.fn()}
  const [ox,oy]=T.area, z=T.z
  ctx.setTransform(z,0,0,z,-ox*z,-oy*z)
  ctx.clearRect(ox,oy,T.area[2]-ox,T.area[3]-oy)
  ctx.lineJoin=ctx.lineCap='round'
  const pinta=a=>{
    ctx.save()
    a.fn(trava((T.t-a.t0)/a.dur),T.t-a.t0,dt)
    ctx.restore()
  }
  T.atores.sort((a,b)=>a.camada-b.camada)
  for(const a of T.atores)if(a.camada<1)pinta(a)
  graos(T,dt)
  for(const a of T.atores.slice())if(a.camada>=1)pinta(a)
  T.atores=T.atores.filter(a=>T.t-a.t0<a.dur)
  if(!T.atores.length&&!T.graos.length&&!T.tarefas.length){T.c.remove();telas.delete(T.pai);return}
  requestAnimationFrame(t=>quadro(T,t))
}
const em=(T,seg,fn)=>T.tarefas.push({t:T.t+seg,fn})
const ator=(T,dur,fn,camada=1)=>T.atores.push({t0:T.t,dur,fn,camada})

// Desenho de um item, centrado em x,y.
function sprite(T,id,x,y,tam,giro=0,sx=1,sy=sx,alfa=1){
  const {ctx}=T
  let img,cel=-1
  if(id==='ursinho'){img=arte('pets');cel=8}
  else if(brinquedos.includes(id)){img=arte('brinquedos');cel=brinquedos.indexOf(id)}
  // A nave é o desenho sem o feixe: só a metade de cima.
  else if(id==='abducao-nave'){
    img=arte('abducao')
    if(!img?.complete||!img.naturalWidth)return
    const l=img.naturalWidth
    ctx.save();ctx.translate(x,y);ctx.rotate(giro);ctx.drawImage(img,0,0,l,l*.59,-tam/2,-tam*.42,tam,tam*.59);ctx.restore()
    return
  }else img=arte(id)
  if(!img?.complete||!img.naturalWidth)return
  ctx.save()
  ctx.globalAlpha*=alfa
  ctx.translate(x,y);ctx.rotate(giro);ctx.scale(sx,sy)
  if(cel>=0){const l=img.naturalWidth/3;ctx.drawImage(img,cel%3*l,Math.floor(cel/3)*l,l,l,-tam/2,-tam/2,tam,tam)}
  else ctx.drawImage(img,-tam/2,-tam/2,tam,tam)
  ctx.restore()
}
// Formas pequenas pré-desenhadas: a partícula só copia pixels.
const moldes=new Map()
function molde(forma,cor){
  const k=forma+cor
  if(moldes.has(k))return moldes.get(k)
  const c=document.createElement('canvas');c.width=c.height=64
  const x=c.getContext('2d')
  x.translate(32,32);x.fillStyle=cor;x.strokeStyle=CONTORNO;x.lineWidth=5;x.lineJoin='round'
  const borda=()=>{x.stroke();x.fill()}
  x.beginPath()
  if(forma==='po'){
    const g=x.createRadialGradient(0,0,4,0,0,30)
    g.addColorStop(0,cor);g.addColorStop(.55,cor);g.addColorStop(1,'transparent')
    x.fillStyle=g;x.arc(0,0,30,0,TAU);x.fill()
  }else if(forma==='nuvem'){x.arc(0,0,27,0,TAU);borda()}
  else if(forma==='gota'){x.moveTo(29,0);x.bezierCurveTo(8,-20,-26,-20,-26,0);x.bezierCurveTo(-26,20,8,20,29,0);borda()}
  else if(forma==='estrela'){for(let i=0;i<8;i++){const a=i*TAU/8,r=i%2?9:30;x.lineTo(r*Math.cos(a),r*Math.sin(a))}x.closePath();x.fill()}
  else if(forma==='coracao'){x.moveTo(0,25);x.bezierCurveTo(-42,-4,-20,-34,0,-12);x.bezierCurveTo(20,-34,42,-4,0,25);borda()}
  else if(forma==='petala'){x.moveTo(-25,0);x.bezierCurveTo(-10,-24,20,-18,26,0);x.bezierCurveTo(20,16,-10,20,-25,0);borda()}
  else if(forma==='papel'){x.fillRect(-26,-13,52,26)}
  else if(forma==='nota'){x.lineWidth=3;x.rect(-28,-15,56,30);borda();x.fillStyle='#eafbe9';x.beginPath();x.arc(0,0,8,0,TAU);x.fill()}
  else if(forma==='moeda'){x.arc(0,0,25,0,TAU);borda();x.fillStyle='#fff3b8';x.fillRect(-4,-13,8,26)}
  else if(forma==='grao'){
    for(const passo of [0,1])for(const [a,b,r] of [[-11,-7,13],[10,-9,14],[-7,11,13],[12,9,11],[0,0,12]]){
      x.beginPath();x.arc(a,b,r+(passo?0:4),0,TAU);x.fillStyle=passo?cor:CONTORNO;x.fill()
    }
    x.fillStyle='#fffbe6';x.beginPath();x.arc(7,-13,5,0,TAU);x.fill()
    x.fillStyle='#e0a53a';x.beginPath();x.arc(-1,4,5,0,TAU);x.fill()
  }
  moldes.set(k,c)
  return c
}
/* Partícula: g gravidade, ar atrito, chao onde quica, bola {x,y,r} em que bate, vento balanço lateral. */
function solta(T,p){
  if(T.graos.length>=MAX)return
  T.graos.push({vx:0,vy:0,g:900,ar:.6,giro:sorte(0,TAU),vg:sorte(-8,8),vida:1,i:0,some:.3,r:8,...p,arte:molde(p.forma,p.cor)})
}
function graos(T,dt){
  const {ctx}=T
  T.graos=T.graos.filter(p=>(p.i+=dt)<p.vida)
  for(const p of T.graos){
    const f=Math.max(0,1-p.ar*dt)
    p.vx*=f;p.vy=p.vy*f+p.g*dt
    if(p.vento)p.vx+=Math.cos(p.i*5+p.giro)*p.vento*dt
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.giro+=p.vg*dt
    if(p.bola){
      const dx=p.x-p.bola.x,dy=p.y-p.bola.y,d=Math.hypot(dx,dy)||1,min=p.bola.r+p.r*.5
      const v=(p.vx*dx+p.vy*dy)/d
      if(d<min&&v<0){p.vx-=1.55*v*dx/d;p.vy-=1.55*v*dy/d;p.x=p.bola.x+dx/d*min;p.y=p.bola.y+dy/d*min;p.vg=sorte(-14,14)}
    }
    if(p.chao&&p.y>p.chao&&p.vy>0){p.y=p.chao;p.vy*=-(p.quica??.42);p.vx*=.7;p.vg*=.5;if(Math.abs(p.vy)<30)p.vy=p.g=p.vg=0}
    const a=Math.min(1,(p.vida-p.i)/p.some), s=p.r*2*(p.cresce?entre(p.cresce,1,sai(trava(p.i/.35))):1)
    const giro=p.forma==='gota'?Math.atan2(p.vy,p.vx):p.giro
    ctx.save()
    ctx.globalAlpha=a*(p.alfa??1)
    ctx.translate(p.x,p.y);ctx.rotate(giro)
    if(['papel','petala','nota','moeda'].includes(p.forma))ctx.scale(1,Math.cos(p.i*7+p.r))
    ctx.drawImage(p.arte,-s/2,-s/2,s,s)
    ctx.restore()
  }
}
const chuva=(T,n,fn)=>{for(let i=0;i<n;i++)solta(T,fn(i))}

/* ---------- Peças de cena ---------- */
function voo(T,id,tam,a,b,dur,{alto=120,giro=0,rastro=.22,pequeno=.55}={}){
  const cx=(a.x+b.x)/2,cy=Math.min(a.y,b.y)-alto
  const ponto=t=>[(1-t)**2*a.x+2*t*(1-t)*cx+t*t*b.x,(1-t)**2*a.y+2*t*(1-t)*cy+t*t*b.y]
  ator(T,dur,u=>{
    for(let k=4;k>=0;k--){
      const t=u-k*.045
      if(t<0)continue
      const [x,y]=ponto(t)
      sprite(T,id,x,y,tam*(1-k*.09),giro*t,entre(pequeno,1,Math.min(1,t*1.8)),undefined,k?rastro*(1-k/5):1)
    }
  })
}
const anel=(T,x,y,r,cor,dur=.42,grosso=9)=>ator(T,dur,u=>{
  const {ctx}=T
  ctx.globalAlpha=1-u;ctx.strokeStyle=cor;ctx.lineWidth=grosso*(1-u)+1
  ctx.beginPath();ctx.arc(x,y,r*sai(u)+4,0,TAU);ctx.stroke()
})
const riscos=(T,x,y,r,cor,n=9)=>{
  const g=sorte(0,1)
  ator(T,.3,u=>{
    const {ctx}=T
    ctx.strokeStyle=cor;ctx.lineWidth=5*(1-u)+1;ctx.beginPath()
    for(let i=0;i<n;i++){const a=(i+g)/n*TAU,d=r*(i%2?1:.72);ctx.moveTo(x+Math.cos(a)*d*entre(.4,.95,sai(u)),y+Math.sin(a)*d*entre(.4,.95,sai(u)));ctx.lineTo(x+Math.cos(a)*d*sai(trava(u*2)),y+Math.sin(a)*d*sai(trava(u*2)))}
    ctx.stroke()
  })
}
const letreiro=(T,txt,x,y,tam,cor,dur=.95)=>ator(T,dur,(u,t)=>{
  const {ctx}=T,s=mola(trava(t/.5))
  ctx.globalAlpha=Math.min(1,(1-u)*4)
  ctx.translate(x,y-26*sai(u));ctx.rotate(-.1);ctx.scale(s,s)
  ctx.font='900 '+tam+'px Inter,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.lineWidth=tam*.26;ctx.strokeStyle='#1d0d14';ctx.strokeText(txt,0,0)
  ctx.fillStyle=cor;ctx.fillText(txt,0,0)
},9)

/* ---------- O boneco reage ---------- */
function mexe(av,quadros,duration,extra){
  av?.animate(quadros.map(([transform,offset])=>({transform,transformOrigin:'50% 96%',...(offset!=null&&{offset})})),{duration,easing:'cubic-bezier(.3,.7,.3,1)',...extra})
}
const empurra=(av,lado,f=1)=>{
  mexe(av,[['none'],['translate('+lado*15*f+'px,3px) rotate('+lado*15*f+'deg) scale(1.08,.9)',.12],['translate('+-lado*5*f+'px,0) rotate('+-lado*8*f+'deg) scale(.97,1.04)',.38],['rotate('+lado*4*f+'deg)',.62],['none']],620)
  av?.closest('.row')?.animate([{translate:'0'},{translate:lado*5+'px 3px'},{translate:-lado*4+'px -1px'},{translate:lado*2+'px 0'},{translate:'0'}],{duration:230})
}
const pula=(av,alto=17)=>mexe(av,[['none'],['scale(1.12,.84)',.14],['translateY(-'+alto+'%) scale(.93,1.09)',.42],['scale(1.09,.9)',.74],['none']],430)
const derrete=av=>mexe(av,[['none'],['rotate(-7deg)'],['rotate(6deg)'],['rotate(-4deg)'],['none']],1500,{easing:'ease-in-out'})
const treme=av=>av?.animate(Array.from({length:23},(_,i)=>({translate:(i&&i<22?i%2?2:-2:0)+'px 0'})),{duration:1300,delay:260})

// O que fica no boneco depois. Some sozinho; "max" iguais ao mesmo tempo.
function resto(av,id,conteudo,ms,max=1){
  if(!av||av.tagName==='IMG')return
  const iguais=[...av.querySelectorAll('.bb-resto[data-resto='+id+']:not(.sai)')]
  while(iguais.length>=max)iguais.shift().remove()
  const no=document.createElement('span')
  no.className='bb-resto';no.dataset.resto=id;no.ariaHidden='true'
  if(typeof conteudo==='string')no.innerHTML=conteudo
  else no.append(conteudo)
  av.append(no)
  setTimeout(()=>{no.classList.add('sai');setTimeout(()=>no.remove(),420)},ms)
  return no
}
const mancha=()=>{
  const gotas=[[27,46],[44,54],[60,44]].map(([x,y],i)=>`<rect class="escorre" style="animation-delay:${.15+i*.35}s" x="${x}" y="${y}" width="${8-i}" height="${30-i*7}" rx="4" fill="#e23020"/>`).join('')
  return `<svg viewBox="0 0 100 100">${gotas}<path d="M50 18c7-9 13 1 11 9 10-6 20-2 14 7 12 0 13 11 2 14 7 8-1 15-10 9-1 11-12 11-14 2-7 9-18 5-15-5-12 3-19-6-9-13-12-3-11-14 1-14-6-9 4-15 12-7 0-10 6-9 8-2Z" fill="#ed3a28" stroke="${CONTORNO}" stroke-width="3" stroke-linejoin="round"/><path d="M36 30q6-7 14-5" stroke="#ff9a85" stroke-width="5" stroke-linecap="round" fill="none"/><g fill="#ffe3a0"><ellipse cx="45" cy="42" rx="2.4" ry="3.6"/><ellipse cx="58" cy="37" rx="2.4" ry="3.6" transform="rotate(30 58 37)"/><ellipse cx="55" cy="52" rx="2.4" ry="3.6" transform="rotate(-30 55 52)"/></g></svg>`
}
const gorroNeve=`<svg viewBox="0 0 100 60"><path d="M6 46C2 30 18 24 26 26 28 8 50 2 62 14c14-4 26 6 24 16 12 4 12 18 2 20-4 8-14 6-16 0-4 10-16 10-20 0-4 8-16 8-18-1-6 7-24 7-28-3Z" fill="#f4fbff" stroke="#3b5b78" stroke-width="3.4" stroke-linejoin="round"/><path d="M34 22q8-9 20-6" stroke="#b9def5" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`

/* ---------- As brincadeiras ----------
   c = {T, a (de onde sai), b (cabeça de quem recebe), h (altura do boneco), chao, av, avDe, lado, s (tamanho do item), n, semente} */
const cenas={
  tomate({T,a,b,h,chao,av,lado,s,n}){
    voo(T,'tomate',s*.92,a,b,.42,{alto:h*.9,giro:lado*9})
    em(T,.42,()=>{
      empurra(av,lado,Math.min(1.7,1+n*.1))
      riscos(T,b.x,b.y,h*.85,'#fff3d8');anel(T,b.x,b.y,h*.6,'#ff6a4d')
      chuva(T,18+Math.min(n,6)*4,i=>{const g=sorte(0,TAU),v=sorte(90,430);return{forma:'gota',cor:i%4?'#ed3a28':'#ff7358',x:b.x,y:b.y,vx:Math.cos(g)*v+lado*130,vy:Math.sin(g)*v-170,r:sorte(4,10),g:1150,vida:sorte(.5,1),chao,quica:.12}})
      resto(av,'tomate',mancha(),9000,3)?.style.setProperty('--gira',sorte(-40,40)+'deg')
    })
  },
  neve({T,a,b,h,chao,av,lado,s,n}){
    voo(T,'neve',s*.86,a,b,.45,{alto:h*1.05,giro:lado*11})
    em(T,.45,()=>{
      empurra(av,lado,.9);treme(av)
      anel(T,b.x,b.y,h*.65,'#dff3ff')
      chuva(T,11,()=>({forma:'po',cor:'#f2faff',x:b.x,y:b.y,vx:sorte(-170,170),vy:sorte(-170,60),g:-20,ar:4,r:sorte(16,34),vida:sorte(.4,.8),some:.5,cresce:.3,alfa:.85}))
      chuva(T,16+n*3,()=>({forma:'nuvem',cor:'#f7fcff',x:b.x,y:b.y-6,vx:sorte(-280,280)+lado*70,vy:sorte(-420,-40),g:950,r:sorte(3,8),vida:sorte(.7,1.3),chao,quica:.2}))
      chuva(T,14,()=>({forma:'estrela',cor:'#d8f0ff',x:b.x+sorte(-h,h)*.6,y:b.y-sorte(10,h*.7),vy:20,g:34,ar:1,vento:130,r:sorte(4,8),vida:sorte(1.4,2.4),some:.8}))
      resto(av,'neve',gorroNeve,7500)
    })
  },
  balde({T,a,b,h,chao,av,s,n}){
    const topo={x:b.x-h*.2,y:b.y-h*.72}, z=s*1.12
    voo(T,'balde',z,a,topo,.5,{alto:h*.8,giro:TAU,rastro:.14})
    em(T,.5,()=>{
      let falta=0
      ator(T,1.02,(u,t,dt)=>{
        const vira=passa(trava((t-.06)/.2))*2.45, cai=trava((t-.88)/.14)
        const x=entre(topo.x,b.x-h*.02,cai)+Math.sin(t*46)*(t>.2&&t<.8?3:0), y=entre(topo.y-h*.1*Math.sin(trava(t/.2)*Math.PI),b.y-h*.12,cai**2)
        sprite(T,'balde',x,y,z,entre(vira,Math.PI,cai))
        if(t>.14&&t<.72)for(falta+=dt*(68+n*12);falta>1;falta--)solta(T,{forma:'grao',cor:Math.random()<.7?'#ffe9a8':'#ffd46b',x:x+h*.15+sorte(-9,12),y:y+z*.34,vx:sorte(-30,55),vy:sorte(20,130),g:1250,ar:.3,r:sorte(6,10),vida:sorte(1.5,2.7),chao:chao+sorte(-5,7),quica:sorte(.3,.55),bola:{x:b.x,y:b.y,r:h*.17}})
      },2)
      em(T,.24,()=>mexe(av,Array.from({length:9},(_,i)=>['scale('+(i%2?'1.05,.93':'1')+') rotate('+(i%2?i%4-2:0)*2+'deg)']),620,{easing:'linear'}))
      em(T,1.02,()=>{
        const f=figura('balde');f.className+=' bb-chapeu'
        resto(av,'balde',f,7000)
        mexe(av,[['none'],['scale(1.16,.78)',.16],['scale(.95,1.07)',.45],['none']],420)
        anel(T,b.x,b.y,h*.4,'#fff0b8',.3)
      })
    })
  },
  rosa({T,a,b,h,av,s,n}){
    const fim={x:b.x+h*.3,y:b.y+h*.24}
    ator(T,1,u=>{
      const e=u*u*(3-2*u),x=entre(a.x,fim.x,e),y=entre(a.y,fim.y,e)-Math.sin(u*Math.PI)*h*.95+Math.sin(u*11)*7
      sprite(T,'rosa',x,y,s*entre(.6,.95,u),Math.sin(u*9)*.35)
      if(Math.random()<.34)solta(T,{forma:'petala',cor:Math.random()<.5?'#f0385a':'#ff7d98',x,y,vx:sorte(-30,30),vy:20,g:55,ar:1.4,vento:220,r:sorte(5,8),vida:sorte(1,1.8)})
    })
    em(T,.95,()=>{
      resto(av,'rosa',figura('rosa'),10000)
      derrete(av)
      const total=9+Math.min(n,6)*3
      for(let i=0;i<total;i++)em(T,i*.07,()=>solta(T,{forma:'coracao',cor:['#ff4d74','#ff86a2','#ffc0cd'][i%3],x:b.x+sorte(-h,h)*.3,y:b.y+sorte(-5,h*.2),vy:sorte(-120,-70),g:-45,ar:.5,vento:190,giro:sorte(-.3,.3),vg:0,r:sorte(7,15),vida:sorte(1.1,1.8),cresce:.1,some:.6}))
    })
  },
  lanterna({T,a,b,h,av,s}){
    const base=Math.atan2(b.y-a.y,b.x-a.x), d=Math.max(80,Math.hypot(b.x-a.x,b.y-a.y))
    ator(T,2.7,(u,t)=>{
      const {ctx}=T, luz=Math.min(1,t*9,(1-u)*7)*(t>.05&&t<.12?.3:1)
      const ang=base+1.05*Math.cos(t*5.2)*Math.exp(-t*2.9)*(t<1.3?1:0), r=h*.62
      const x=a.x+Math.cos(ang)*d,y=a.y+Math.sin(ang)*d+h*.12
      ctx.globalAlpha=luz
      ctx.fillStyle='rgba(5,3,16,.7)';ctx.fillRect(0,0,T.w,T.h)
      ctx.globalCompositeOperation='destination-out'
      const nx=-Math.sin(ang),ny=Math.cos(ang)
      ctx.globalAlpha=luz*.45
      ctx.beginPath();ctx.moveTo(a.x+nx*7,a.y+ny*7);ctx.lineTo(x+nx*r,y+ny*r);ctx.lineTo(x-nx*r,y-ny*r);ctx.lineTo(a.x-nx*7,a.y-ny*7);ctx.fill()
      ctx.globalAlpha=luz
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
      ctx.globalCompositeOperation='source-over'
      const g=ctx.createLinearGradient(a.x,a.y,x,y)
      g.addColorStop(0,'rgba(255,240,170,.5)');g.addColorStop(1,'rgba(255,240,170,.1)')
      ctx.fillStyle=g
      ctx.beginPath();ctx.moveTo(a.x+nx*7,a.y+ny*7);ctx.lineTo(x+nx*r,y+ny*r);ctx.arc(x,y,r,ang+Math.PI/2,ang-Math.PI/2,true);ctx.lineTo(a.x-nx*7,a.y-ny*7);ctx.fill()
      ctx.globalAlpha=1
      sprite(T,'lanterna',a.x-Math.cos(ang)*s*.3,a.y-Math.sin(ang)*s*.3,s,ang,1,Math.cos(ang)<0?-1:1,trava((1-u)*8))
    },0)
    em(T,.92,()=>{pula(av,24);letreiro(T,'!',b.x+h*.36,b.y-h*.3,h*.42,'#ffe27a',1.1)})
  },
  ursinho({T,a,b,h,chao,av,lado,s}){
    document.querySelectorAll('.bb-resto[data-resto=ursinho]').forEach(n=>n.remove())
    const y0=chao-s*.42, y1=b.y+h*.36
    ator(T,1,u=>{
      const p=u*3,f=p%1,k=Math.min(2,Math.floor(p)), pouso=Math.min(f,1-f)<.12?1:0
      sprite(T,'ursinho',entre(a.x,b.x,u),entre(y0,y1,k===2?f:0)-Math.sin(f*Math.PI)*h*(.4+k*.2),s,lado*Math.sin(f*Math.PI)*.35*(k%2?-1:1),pouso?1.18:.96,pouso?.8:1.06)
    })
    em(T,1,()=>{
      resto(av,'ursinho',figura('ursinho'),60000)
      mexe(av,[['none'],['scale(.84,1.08)',.2],['scale(1.05,.96)',.6],['none']],700)
      chuva(T,9,i=>({forma:'coracao',cor:i%2?'#ff6f8f':'#ffb0c0',x:b.x,y:b.y+h*.2,vx:sorte(-150,150),vy:sorte(-230,-90),g:60,ar:1.6,giro:sorte(-.4,.4),vg:0,r:sorte(6,12),vida:sorte(.9,1.5),cresce:.1}))
    })
  },
  foto({T,a,b,h,chao,av,lado,s}){
    const cam={x:b.x-lado*h*.95,y:b.y+h*.1}, meio=b.y+h*.24
    const img=av?.tagName==='IMG'?av:av?.querySelector('.sprite-composto')||av?.querySelector('img')
    ator(T,1.5,(u,t)=>{
      const e=passa(trava(t/.38)),tranco=t>.62&&t<.74?7:0
      sprite(T,'foto',entre(a.x,cam.x,e)-lado*tranco,entre(a.y,cam.y,e),s*1.1,lado*-.06,1,1,trava((1-u)*6))
    },2)
    ator(T,.62,(u,t)=>{
      const {ctx}=T,m=entre(h*.85,h*.55,sai(trava(t/.4))),q=m*.36
      ctx.strokeStyle=t>.4?'#8dffb5':'#fff';ctx.lineWidth=3.5;ctx.beginPath()
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const x=b.x+i*m,y=meio+j*m;ctx.moveTo(x-i*q,y);ctx.lineTo(x,y);ctx.lineTo(x,y-j*q)}
      ctx.stroke()
    },3)
    em(T,.62,()=>{
      ator(T,.36,u=>{T.ctx.globalAlpha=(1-u)*.42;T.ctx.fillStyle='#fff';T.ctx.fillRect(0,0,T.w,T.h)},8)
      riscos(T,cam.x,cam.y-s*.2,h*.7,'#fff',12)
      pula(av,8)
    })
    em(T,.95,()=>ator(T,3.6,(u,t)=>{
      const {ctx}=T,l=h*.92,e=sai(trava(t/.5)),x=entre(cam.x,b.x+lado*h*.75,e),y=entre(cam.y+s*.2,b.y-h*.32,e)+Math.sin(t*2.4)*4
      ctx.globalAlpha=trava((1-u)*7)
      ctx.translate(x,y);ctx.rotate(lado*(.12+Math.sin(t*2.1)*.06));ctx.scale(entre(.5,1,passa(trava(t/.45))),entre(.2,1,trava(t/.45)))
      ctx.fillStyle='#0005';ctx.fillRect(-l*.4+4,-l*.48+6,l*.8,l*.98)
      ctx.fillStyle='#fffdf6';ctx.fillRect(-l*.4,-l*.48,l*.8,l*.98)
      const g=ctx.createLinearGradient(0,-l*.4,0,l*.26);g.addColorStop(0,'#7c5cff');g.addColorStop(1,'#ff8fb0')
      ctx.fillStyle=g;ctx.fillRect(-l*.33,-l*.41,l*.66,l*.66)
      const w=img?.naturalWidth||img?.width,k=img?.naturalHeight||img?.height
      if(w&&k){const q=Math.min(l*.6/w,l*.6/k);ctx.drawImage(img,-w*q/2,l*.24-k*q,w*q,k*q)}
      ctx.globalAlpha*=1-trava((t-.3)/1.1) // a foto revela aos poucos
      ctx.fillStyle='#2b2430';ctx.fillRect(-l*.33,-l*.41,l*.66,l*.66)
    },4))
  },
  campainha({T,a,b,h,av,s}){
    const y=b.y-h*.5
    voo(T,'campainha',s,a,{x:b.x,y},.4,{alto:h*.7})
    em(T,.4,()=>ator(T,1.5,(u,t)=>{
      const batida=[.1,.4,.7].map(x=>t-x).filter(x=>x>=0).pop()??9, k=Math.exp(-batida*9)
      sprite(T,'campainha',b.x,y+k*6,s*1.05,Math.sin(batida*42)*.13*Math.exp(-batida*6),1+k*.2,1-k*.26,trava((1-u)*6))
    },2))
    for(const t of [.5,.8,1.1])em(T,t,()=>{
      pula(av,13);anel(T,b.x,y,h*.95,'#ffd65c',.6,7);anel(T,b.x,y,h*.6,'#fff2b8',.5,4)
      chuva(T,4,()=>({forma:'estrela',cor:'#ffe48a',x:b.x,y,vx:sorte(-240,240),vy:sorte(-240,-60),g:300,r:sorte(6,10),vida:.6}))
    })
  },
  microfone({T,b,h,chao,av,s,n}){
    const fim={x:b.x+h*.34,y:b.y+h*.34}
    ator(T,3.4,(u,t)=>{
      const {ctx}=T,x=b.x+Math.sin(t*1.7)*h*.06
      ctx.globalAlpha=Math.min(1,t*5,(1-u)*4)
      const g=ctx.createLinearGradient(0,b.y-h*2.6,0,chao);g.addColorStop(0,'rgba(255,225,130,0)');g.addColorStop(1,'rgba(255,225,130,.42)')
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-h*.1,b.y-h*2.6);ctx.lineTo(x+h*.1,b.y-h*2.6);ctx.lineTo(b.x+h*.7,chao);ctx.lineTo(b.x-h*.7,chao);ctx.fill()
      ctx.fillStyle='rgba(255,236,165,.34)';ctx.beginPath();ctx.ellipse(b.x,chao,h*.7,h*.12,0,0,TAU);ctx.fill()
    },0)
    ator(T,.62,(u,t)=>{
      const q=trava(t/.42),y=entre(b.y-h*2,fim.y,q*q)-(q===1?Math.sin((t-.42)/.2*Math.PI)*16:0)
      sprite(T,'microfone',fim.x,y,s,entre(-5,.12,q))
    },2)
    em(T,.44,()=>{
      riscos(T,b.x,b.y,h*.95,'#ffe27a',14)
      chuva(T,46+n*6,i=>({forma:'papel',cor:['#ffd552','#ff6b81','#67d9ff','#8cf0a4','#c79bff'][i%5],x:b.x+(i%2?-1:1)*h*.7,y:chao,vx:(i%2?1:-1)*sorte(20,230),vy:sorte(-720,-330),g:620,ar:1.5,vento:210,r:sorte(4,8),vida:sorte(1.6,2.7),some:.5}))
      mexe(av,[['none'],...Array.from({length:7},(_,i)=>['translateY('+(i%2?0:-7)+'%) rotate('+(i%2?6:-6)+'deg)']),['none']],2300,{easing:'ease-in-out'})
    })
    em(T,.62,()=>resto(av,'microfone',figura('microfone'),6500))
  },
  varinha({T,a,b,h,av,s,semente}){
    const alvo={x:b.x,y:b.y+h*.2}
    ator(T,.8,(u,t)=>sprite(T,'varinha',a.x,a.y-10,s,-.9+passa(trava(t/.3))*1.5,1,1,trava((1-u)*5)))
    ator(T,.6,u=>{
      const e=u*u*(3-2*u),q=Math.sin(u*Math.PI)
      for(let k=0;k<2;k++){
        const f=u*19+k*Math.PI,x=entre(a.x+s*.3,alvo.x,e)+Math.cos(f)*h*.22*q,y=entre(a.y-s*.4,alvo.y,e)-q*h*.5+Math.sin(f)*h*.22*q
        solta(T,{forma:'estrela',cor:k?'#ffe27a':'#d6a8ff',x,y,vx:sorte(-20,20),vy:sorte(-20,20),g:40,r:sorte(6,13),vida:sorte(.35,.7),some:.4})
        solta(T,{forma:'po',cor:'#b678ff',x,y,g:0,r:11,vida:.3,alfa:.6})
      }
    })
    const nuvem=()=>{
      const p=medir(T,av)||{b,h}
      const N=tela(T.dentro,emVolta([p.b],h))
      anel(N,p.b.x,p.b.y+h*.2,h*.9,'#d6a8ff',.5)
      chuva(N,15,i=>({forma:'nuvem',cor:i%3?'#efe2ff':'#d9bcff',x:p.b.x+sorte(-h,h)*.2,y:p.b.y+sorte(0,h*.5),vx:sorte(-190,190),vy:sorte(-170,60),g:-60,ar:4,r:sorte(15,30),vida:sorte(.45,.85),some:.3,cresce:.25}))
      chuva(N,12,()=>({forma:'estrela',cor:'#ffe99a',x:p.b.x,y:p.b.y+h*.2,vx:sorte(-300,300),vy:sorte(-330,70),g:240,ar:1.6,r:sorte(6,12),vida:sorte(.6,1.1)}))
    }
    em(T,.76,()=>{
      nuvem()
      if(!av||av.tagName==='IMG')return
      const bichos=['sapo','capivara','pinguim','gato','papagaio','coruja']
      resto(av,'bicho',figura(bichos[semente%bichos.length]),6400)
      av.classList.add('bb-virou')
      clearTimeout(av._volta)
      av._volta=setTimeout(()=>{av.classList.remove('bb-virou');if(av.offsetWidth&&!document.hidden)nuvem()},6300)
    })
  },
  brinde({T,a,b,h,av,avDe,s}){
    const m={x:(a.x+b.x)/2,y:Math.min(a.y,b.y)-h*.35}, lado=b.x>=a.x?1:-1
    for(const [p,q] of [[a,-lado],[b,lado]])ator(T,1.15,(u,t)=>{
      const vai=trava(t/.48),volta=trava((t-.6)/.5),perto={x:m.x+q*s*.36,y:m.y}
      const e=vai<1?vai*vai:1, x=entre(entre(p.x,perto.x,e),p.x+q*h*.1,sai(volta)), y=entre(entre(p.y,perto.y,e),p.y+h*.12,sai(volta))-Math.sin(vai*Math.PI)*h*.3
      const bate=t>.48?Math.exp(-(t-.48)*9):0
      sprite(T,'brinde',x+q*bate*16,y,s*1.08,-q*.42*vai*(1-volta)+q*bate*.3,1+bate*.15,1-bate*.12,trava((1-u)*7))
    })
    em(T,.48,()=>{
      riscos(T,m.x,m.y,h*.9,'#fff',12);anel(T,m.x,m.y,h*.6,'#a8fff4')
      chuva(T,26,i=>({forma:'gota',cor:i%3?'#39d6cb':'#b4fff7',x:m.x,y:m.y-s*.3,vx:sorte(-290,290),vy:sorte(-430,-130),g:1000,r:sorte(4,9),vida:sorte(.6,1.1)}))
      letreiro(T,'TIM-TIM!',m.x,m.y-h*.62,h*.27,'#a8fff4',1.1)
    })
    em(T,1.05,()=>{for(const [x,l] of [[av,lado],[avDe,-lado]])mexe(x,[['none'],['rotate('+l*13+'deg) translateY(-3%)',.35],['rotate('+l*13+'deg)',.7],['none']],900)})
  },
  aviao({T,a,b,h,av,lado,s}){
    const alto=Math.min(a.y,b.y)-h*1.1, d=b.x-a.x, p=[a,a,{x:a.x+d*.35,y:alto+h*.3},{x:a.x+d*.62+lado*h*.3,y:alto-h*.2},{x:a.x+d*.62,y:alto-h*.75},{x:a.x+d*.62-lado*h*.35,y:alto-h*.3},{x:a.x+d*.7,y:alto+h*.15},{x:b.x,y:b.y-h*.14},{x:b.x,y:b.y-h*.14}]
    const curva=t=>{ // Catmull-Rom pelos pontos do looping
      const k=Math.min(p.length-4,Math.floor(t*(p.length-3))),f=t*(p.length-3)-k,[q,r,v,w]=p.slice(k,k+4)
      const c=e=>.5*(2*r[e]+(v[e]-q[e])*f+(2*q[e]-5*r[e]+4*v[e]-w[e])*f*f+(3*r[e]-q[e]-3*v[e]+w[e])*f**3)
      return [c('x'),c('y')]
    }
    ator(T,1.5,u=>{
      const {ctx}=T,[x,y]=curva(u),[x2,y2]=curva(Math.max(0,u-.015))
      ctx.strokeStyle='#d3ebff';ctx.lineWidth=2.6;ctx.setLineDash([3,9]);ctx.globalAlpha=.8;ctx.beginPath()
      for(let t=Math.max(0,u-.4);t<u-.03;t+=.012)ctx.lineTo(...curva(t))
      ctx.stroke();ctx.globalAlpha=1
      sprite(T,'aviao',x,y,s*.86,(u<.01?-Math.PI/4*lado:Math.atan2(y-y2,x-x2))+Math.PI/4)
    })
    em(T,1.5,()=>{
      const no=resto(av,'aviao',figura('aviao'),8500)
      no?.style.setProperty('--espelha',lado)
      mexe(av,[['none'],['rotate('+lado*11+'deg)',.18],['rotate('+-lado*4+'deg)',.5],['none']],520)
      riscos(T,b.x,b.y-h*.14,h*.4,'#fff',7)
    })
  },
  cutucao({T,b,h,av,lado,s}){
    const x0=b.x-lado*h*.82,y=b.y+h*.2
    ator(T,.8,(u,t)=>{
      const toque=[.2,.42].map(q=>Math.max(0,1-Math.abs(t-q)/.09)).reduce((x,q)=>Math.max(x,q))
      sprite(T,'cutucao',x0+lado*(toque*h*.4-(1-sai(trava(t/.12)))*30),y,s,0,lado*(1+toque*.12),1-toque*.1,Math.min(1,t*12,(1-u)*7))
    })
    for(const t of [.2,.42])em(T,t,()=>{
      mexe(av,[['none'],['translate('+lado*9+'px,0) rotate('+lado*10+'deg) scale(.95,1.03)',.25],['rotate('+-lado*4+'deg)',.6],['none']],t<.3?210:460)
      riscos(T,b.x-lado*h*.2,y,h*.36,'#fff3b0',7)
    })
  }
}
export const vereditos=['CRINGE','LENDA','SUS','FLOPOU','ICÔNICO','GOLPISTA','NPC','MITOU','CANCELADO','É SOBRE ISSO']
Object.assign(cenas,{
  bigorna({T,a,b,h,chao,av,lado,s,n}){
    const z=s*1.3, topo=b.y-h*(2+Math.min(n,5)*.25), pousa=b.y-h*.05
    ator(T,.5,u=>{ // a sombra cresce antes: dá tempo de ver o que vem
      const {ctx}=T
      ctx.globalAlpha=u*.5;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(b.x,chao,h*.55*u,h*.1*u,0,0,TAU);ctx.fill()
    },0)
    ator(T,1.45,(u,t)=>{
      const cai=trava((t-.2)/.3), y=t<.2?topo:entre(topo,pousa+h*.38,cai**2.4), bate=t>.5?Math.exp(-(t-.5)*9)*Math.sin((t-.5)*34)*6:0
      const some=trava((t-1.2)/.25)
      sprite(T,'bigorna',b.x+some*lado*h*.9,y+bate-Math.sin(some*Math.PI)*h*.3,z,some*lado*1.6,1,1,1-some)
    },2)
    em(T,.5,()=>{
      mexe(av,[['none'],['scale(1.42,.24)',.03],['scale(1.36,.3)',.5],['scale(1.4,.26)',.56],['scale(.72,1.34)',.68],['scale(1.16,.86)',.79],['scale(.94,1.06)',.9],['none']],1700,{easing:'ease-out'})
      av?.closest('.row')?.animate([0,9,-6,4,-2,0].map(y=>({translate:'0 '+y+'px'})),{duration:340})
      anel(T,b.x,chao,h*1.1,'#e8eef7',.4,12);riscos(T,b.x,chao-h*.1,h*1.05,'#fff3d8',14)
      chuva(T,14,i=>({forma:'po',cor:'#cfc6ba',x:b.x+(i%2?1:-1)*h*.3,y:chao,vx:(i%2?1:-1)*sorte(80,330),vy:sorte(-90,-10),g:-10,ar:3.4,r:sorte(12,26),vida:sorte(.5,.9),some:.5,cresce:.3,alfa:.8}))
    })
    em(T,1.45,()=>chuva(T,6,i=>({forma:'estrela',cor:'#ffe27a',x:b.x+Math.cos(i)*h*.3,y:b.y-h*.2,vx:sorte(-120,120),vy:sorte(-170,-60),g:260,r:sorte(6,11),vida:.8})))
  },
  carimbo({T,a,b,h,av,s,semente}){
    const txt=vereditos[semente%vereditos.length], y=b.y+h*.2, bom=['LENDA','ICÔNICO','MITOU'].includes(txt), cor=bom?'#1f9d55':'#d92d2d'
    ator(T,.85,(u,t)=>{
      const vai=sai(trava(t/.26)), desce=trava((t-.3)/.12)**3, sobe=sai(trava((t-.56)/.29))
      sprite(T,'carimbo',entre(a.x,b.x,vai),entre(entre(a.y,b.y-h*1.05,vai),y-h*.3,desce)-sobe*h,s*1.35,0,1+(t>.4&&t<.5?.14:0),1-(t>.4&&t<.5?.2:0),1-sobe)
    },3)
    em(T,.42,()=>{
      mexe(av,[['none'],['scale(1.2,.74)',.12],['scale(.95,1.07)',.46],['none']],480)
      anel(T,b.x,y,h*.75,cor,.36,10);riscos(T,b.x,y,h*.7,'#fff',10)
      const no=document.createElement('b');no.textContent=txt;no.style.cssText='--cor:'+cor+';--letras:'+txt.length
      if(!resto(av,'carimbo',no,8500))letreiro(T,txt,b.x,b.y,h*.3,cor,1.6)
    })
  },
  dinheiro({T,b,h,chao,av,n}){
    let falta=0
    ator(T,2.1,(u,t,dt)=>{for(falta+=dt*(26+n*9);falta>1;falta--){
      const moeda=Math.random()<.34
      solta(T,{forma:moeda?'moeda':'nota',cor:moeda?'#ffd24d':Math.random()<.5?'#7ddc8b':'#5cc472',x:b.x+sorte(-h,h)*.95,y:b.y-h*sorte(1.4,2.1),vy:sorte(20,90),g:moeda?900:210,ar:moeda?.2:1.5,vento:moeda?0:260,r:moeda?sorte(7,10):sorte(11,16),vida:sorte(1.7,2.6),chao:chao+sorte(-6,6),quica:moeda?.5:.05,...(moeda&&{bola:{x:b.x,y:b.y,r:h*.18}})})
    }},0)
    em(T,.35,()=>mexe(av,[['none'],['rotate(-7deg) translateY(-3%)',.14],['rotate(7deg)',.32],['rotate(-7deg) translateY(-3%)',.5],['rotate(7deg)',.68],['scale(1.07)',.86],['none']],1900,{easing:'ease-in-out'}))
    em(T,.4,()=>letreiro(T,'+R$ '+[100,500,1000,3.5,50000][n%5].toLocaleString('pt-BR'),b.x,b.y-h*.62,h*.28,'#9af0a6',1.3))
  },
  oculos({T,b,h,av}){
    const y=b.y+h*.01,z=h*.62
    ator(T,1.05,(u,t)=>sprite(T,'oculos',b.x,entre(b.y-h*1.5,y,trava(t/1.02)),z,0,1,1,Math.min(1,t*6)),2)
    em(T,1.03,()=>{
      resto(av,'oculos',figura('oculos'),9000)
      ator(T,1.3,u=>{ // faixas de cinema: o mundo para um segundo
        const {ctx}=T,k=Math.min(1,u*7,(1-u)*6)*h*.34,[x0,y0,x1,y1]=T.area
        ctx.fillStyle='#08070c';ctx.fillRect(x0,y0,x1-x0,k);ctx.fillRect(x0,y1-k,x1-x0,k)
      },7)
      mexe(av,[['none'],['scale(1.1,.93)',.1],['rotate(-5deg)',.3],['rotate(-5deg)',.8],['none']],1300)
      riscos(T,b.x,y,h*.8,'#fff',12)
      ator(T,.5,u=>{ // o brilho que corre pela lente
        const {ctx}=T,x=b.x+entre(-z*.4,z*.4,u),r=h*.13*Math.sin(u*Math.PI)
        ctx.drawImage(molde('estrela','#fff'),x-r,y-h*.08-r,r*2,r*2)
      },8)
    })
  },
  abducao({T,b,h,chao,av,lado}){
    const alto=b.y-h*1.25, z=h*1.05
    const nave=t=>{const chega=passa(trava(t/.45)),vai=trava((t-2.35)/.4)**2;return [entre(b.x-lado*h*2.4,b.x,chega)+vai*lado*h*3+Math.sin(t*5)*4,entre(alto-h*.7,alto,chega)-vai*h*1.6+Math.sin(t*3.4)*4]}
    ator(T,2.4,(u,t)=>{
      const {ctx}=T,luz=trava((t-.42)/.15)*(1-trava((t-2.15)/.2)),[x,y]=nave(t)
      if(!luz)return
      const g=ctx.createLinearGradient(0,y,0,chao);g.addColorStop(0,'rgba(141,255,207,.75)');g.addColorStop(1,'rgba(141,255,207,.12)')
      ctx.globalAlpha=luz*(.86+Math.sin(t*40)*.08);ctx.fillStyle=g
      ctx.beginPath();ctx.moveTo(x-h*.16,y+h*.06);ctx.lineTo(x+h*.16,y+h*.06);ctx.lineTo(b.x+h*.55,chao);ctx.lineTo(b.x-h*.55,chao);ctx.fill()
      ctx.strokeStyle='#d8fff0';ctx.lineWidth=2
      for(let i=0;i<3;i++){const k=1-(t*1.3+i/3)%1,w=entre(h*.16,h*.55,k);ctx.globalAlpha=luz*.6;ctx.beginPath();ctx.ellipse(entre(x,b.x,k),entre(y+h*.1,chao,k),w,w*.2,0,0,TAU);ctx.stroke()}
    },0)
    ator(T,2.8,(u,t)=>{const [x,y]=nave(t);sprite(T,'abducao-nave',x,y,z,Math.sin(t*4)*.07+(t>2.35?lado*.3:0))},3)
    em(T,.55,()=>{
      mexe(av,[['none'],['translateY(-26%) rotate(9deg) scale(.96,1.05)',.2],['translateY(-46%) rotate(-13deg) scale(.9)',.4],['translateY(-50%) rotate(15deg) scale(.88)',.58],['translateY(-44%) rotate(-9deg) scale(.9)',.74],['translateY(-48%) scale(.94,1.06)',.84],['translateY(0) scale(1.24,.72)',.92],['scale(.95,1.06)',.97],['none']],1950,{easing:'ease-in-out'})
    })
    em(T,2.34,()=>{anel(T,b.x,chao,h*.8,'#b8ffe2',.4);chuva(T,10,i=>({forma:'po',cor:'#d5e9df',x:b.x,y:chao,vx:(i%2?1:-1)*sorte(50,230),vy:sorte(-60,0),g:0,ar:3.5,r:sorte(9,18),vida:.6,cresce:.3,alfa:.8}));letreiro(T,'?',b.x+h*.36,b.y-h*.3,h*.42,'#8dffcf',1.2)})
  }
})
export const temCena=id=>Object.hasOwn(cenas,id)
const arremessos=['tomate','neve','balde']

// Cabeça, altura e chão do boneco, nas coordenadas da tela.
function medir(T,av){
  const r=av?.getBoundingClientRect()
  if(!r?.width||!r.height)return
  const o=T.dentro?T.dentro.getBoundingClientRect():{left:0,top:0}
  const retrato=av.tagName==='IMG'||!!av.closest('.seat--pfp'), h=Math.max(58,Math.min(150,r.height))
  return {b:{x:r.left-o.left+r.width/2-(retrato?0:h*.04),y:r.top-o.top+r.height*(retrato?.5:.25)},h,chao:r.bottom-o.top-3}
}
const emVolta=(ps,h)=>{const x=ps.map(p=>p.x),y=ps.map(p=>p.y);return [Math.min(...x)-h*2.2,Math.min(...y)-h*2.7,Math.max(...x)+h*2.2,Math.max(...y)+h*1.5]}
export function brincar(id,{de,para,dentro,n=1,semente=0}={}){
  if(!temCena(id)||document.hidden)return
  aquecer()
  if(dentro&&getComputedStyle(dentro).position==='static')dentro.style.position='relative'
  const P={dentro,w:dentro?dentro.clientWidth:innerWidth,h:dentro?dentro.clientHeight:innerHeight}
  const m=medir(P,para)||{b:{x:P.w*.62,y:P.h*.5},h:Math.min(110,P.h*.4),chao:P.h*.62}
  const o=medir(P,de), a=o?{x:o.b.x,y:o.b.y+o.h*.1}:dentro?{x:P.w*.1,y:P.h*.74}:{x:P.w*.3,y:P.h*.62}
  const T=tela(dentro,['lanterna','foto'].includes(id)?null:emVolta([a,m.b],m.h))
  const s=m.h*(dentro?.55:.62)*(arremessos.includes(id)?1+Math.min(n-1,6)*.09:1)
  if(quieto())return ator(T,1.3,u=>sprite(T,id,m.b.x,m.b.y,s,0,1,1,Math.min(1,u*6,(1-u)*4)))
  cenas[id]({T,a,...m,av:para,avDe:de,lado:m.b.x>=a.x?1:-1,s,n,semente})
  if(n>1)letreiro(T,'×'+n,m.b.x+m.h*.5,m.b.y-m.h*.42,m.h*(.32+Math.min(n,8)*.03),['#fff','#ffe27a','#ffb14a','#ff7a5c','#ff5f9e'][Math.min(4,Math.floor(n/2))])
}
