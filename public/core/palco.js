import {cenasPet} from './repertorio.js'
import {figura} from './poltronas.js'
import {falas,indicesFala} from './falas-pets.js'
import {gravacoes,sons} from './catalogo-sala.js'
import {desenhoCadeira} from './cadeiras.js'

const quieto=()=>matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('plateia-quieta')
const raiz=()=>document.fullscreenElement||document.body
const filas=new Map()
export function escolherFala(id,venceu,acido){
  const chave=[id,venceu,acido].join()
  let lista=filas.get(chave)
  if(!lista?.length){
    lista=indicesFala(venceu,acido,id)
    for(let i=lista.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[lista[i],lista[j]]=[lista[j],lista[i]]
    }
    if(!venceu&&acido&&lista[0]<2)lista.push(...lista.splice(0,lista.findIndex(i=>i>=2)))
    filas.set(chave,lista)
  }
  return lista.shift()
}
// Procura a pausa da gravação perto das reticências, em blocos de 10 ms.
export function pausaDaFala(buffer,fracao){
  const pcm=buffer.getChannelData(0),passo=Math.round(buffer.sampleRate/100)
  const esperado=Math.round(buffer.duration*100*fracao)
  let silencio=0,melhor=esperado,distancia=80
  for(let i=0;i<pcm.length;i+=passo){
    const bloco=pcm.subarray(i,i+passo)
    if(!bloco.some(x=>Math.abs(x)>.012)){silencio++;continue}
    const fim=i/passo
    if(silencio>=14&&fim>silencio+8&&Math.abs(fim-esperado)<distancia){
      melhor=fim
      distancia=Math.abs(fim-esperado)
    }
    silencio=0
  }
  return melhor*10
}
let fala
export function pararFala(){
  clearTimeout(fala?.timer)
  clearTimeout(fala?.legenda)
  fala?.voz?.stop()
  fala?.balao.remove()
  fala=null
}
export function pararPrevia(){if(fala?.palco)pararFala()}
export async function falar(id,n,palco,audio,depois){
  pararFala()
  const balao=document.createElement('div'), texto=document.createElement('span')
  const frase=falas[id][n]??cenasPet.find(c=>c.indice===n)?.linhas[id]
  const pausa=audio&&!quieto()?frase.indexOf('...'):-1
  texto.textContent=pausa>0?frase.slice(0,pausa+3):frase
  balao.className='fala-pet'
  balao.setAttribute('role','status')
  balao.append(figura(id),texto)
  ;(palco||raiz()).append(balao)
  const atual=fala={balao,palco}
  const fim=()=>{
    if(fala!==atual)return
    pararFala()
    depois?.()
  }
  atual.timer=setTimeout(fim,audio?7000:Math.max(3700,frase.length*53))
  if(!audio)return
  try{
    const [ac,saida]=audio
    const res=await fetch(new URL('../sounds/pets/'+id+'-'+n+'.mp3?v=2',import.meta.url))
    const buffer=await ac.decodeAudioData(await res.arrayBuffer())
    if(fala!==atual||!balao.isConnected)return
    const voz=atual.voz=ac.createBufferSource()
    voz.buffer=buffer
    voz.connect(saida)
    voz.start()
    clearTimeout(atual.timer)
    if(pausa>0)atual.legenda=setTimeout(()=>{texto.textContent=frase},pausaDaFala(buffer,pausa/frase.length))
    atual.timer=setTimeout(fim,Math.max(depois?2300:3900,buffer.duration*1000+(depois?220:650)))
    return voz
  }catch{texto.textContent=frase;balao.title='Áudio indisponível'}
}
const notas={
  'entrada-arcade':[330,495,660,990],'entrada-sinos':[1319,988,784,659,1047],'entrada-jazz':[262,330,392,494,587],
  'saida-arcade':[523,392,262,131],'saida-ceu':[880,659,440],'saida-jazz':[392,349,294,220,147],
  balde:[480,710,620,870,480,800,720,955],rosa:[659,784,988],lanterna:[190,670],tomate:[180,95,60],
  ursinho:[440,550,440],campainha:[1175,1760],foto:[140,82],microfone:[262,523,784],varinha:[587,784,988,1175,1568,1976],
  brinde:[1568,1864],neve:[900,420,240],aviao:[880,988,1175,988],taca:[523,659,784,1047,1319],lapide:[196,185,175,98],fogos:[392,523,659,1047],louros:[523,659,784,1047],garoa:[523,494,440,392],bandeira:[330,311,294,220]
}
const amostras=new Map()
function gravacao(ac,nome){
  if(!amostras.has(nome)){
    const pedido=fetch(new URL('../sounds/'+nome+'.mp3',import.meta.url))
      .then(res=>res.arrayBuffer()).then(data=>ac.decodeAudioData(data))
      .catch(err=>{amostras.delete(nome);throw err})
    amostras.set(nome,pedido)
  }
  return amostras.get(nome)
}
export function somItem(id,audio,volume=1,remoto=false){
  if(!audio||!volume)return
  const [ac,dest]=audio
  const rapido=['tomate','foto','balde','neve'].includes(id)
  if(gravacoes[id]){
    const nome=(remoto&&({'entrada-slack':'entrou','saida-slack':'saiu'})[id])||gravacoes[id]
    return gravacao(ac,nome).then(buffer=>{
      const fonte=ac.createBufferSource(),g=ac.createGain()
      fonte.buffer=buffer
      g.gain.value=volume*(id.endsWith('slack')?1:.58)
      fonte.connect(g).connect(dest)
      fonte.start()
      return fonte
    }).catch(()=>somItem(id.startsWith('entrada')?'entrada-sinos':'saida-ceu',audio,volume))
  }
  const osciladores=[]
  notas[id]?.forEach((hz,i)=>{
    const o=ac.createOscillator(),g=ac.createGain()
    const t=ac.currentTime+i*(rapido?.046:id.endsWith('jazz')?.035:.095)+({tomate:.57,neve:.5,brinde:.48,balde:.5}[id]||0)
    const dur=rapido?.095:id.endsWith('arcade')?.13:.72
    o.type=id.endsWith('arcade')?'square':rapido||id.endsWith('jazz')?'triangle':'sine'
    o.frequency.setValueAtTime(hz,t)
    if(rapido)o.frequency.exponentialRampToValueAtTime(hz*(id==='balde'?2:.4),t+dur)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(volume*(rapido?.17:.072),t+.008)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    osciladores.push(o)
    o.connect(g).connect(dest)
    o.start(t);o.stop(t+dur)
  })
  return {stop(){for(const o of osciladores)o.stop()}}
}
const ponto=(node,x,y)=>{
  const r=node?.getBoundingClientRect()
  return r?.width&&r.height? [r.left+r.width/2,r.top+r.height/2]:[innerWidth*x,innerHeight*y]
}
export function efeito(id,de,para,palco){
  if(sons.includes(id))return
  const area=document.createElement('div')
  area.className='fx-sala'
  ;(palco||raiz()).append(area)
  const w=area.clientWidth,h=area.clientHeight
  const [x,y]=palco?[w*.56,h*.54]:ponto(para,.64,.53)
  const [a,b]=palco?[w*.09,h*.75]:ponto(de,.26,.65)
  const s=palco?Math.min(49,w*.25):60, d=Math.atan2(y-b,x-a), r=Math.hypot(x-a,y-b)
  const k=(x,y,rot=0,z=1,opacity=1)=>({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+rot+'deg) scale('+z+')',opacity})
  function soltar(arte,tam,frames,dur,delay=0,css=''){
    const f=typeof arte==='string'?document.createElement('div'):arte
    if(typeof arte==='string')f.textContent=arte
    f.style.cssText='position:absolute;left:0;top:0;width:'+tam+'px;height:'+tam+'px;font-size:'+tam+'px;text-align:center;line-height:1;color:#ffe47c;'+css
    area.append(f)
    f.animate(frames,{duration:dur,delay,fill:'forwards',easing:'ease-in-out'})
  }
  setTimeout(()=>area.remove(),3600)
  if(quieto()){
    soltar(figura(id),s,[k(x,y),k(x,y)],1200)
    return
  }
  const particulas=(arte,n,color,delay)=>{
    for(let i=0;i<n;i++){
      const dx=(Math.random()-.5)*s*2.5,dy=Math.random()*s
      const gota=id==='tomate'
      soltar(arte,6+Math.random()*8,[k(x,y-20,0,.4),k(x+dx*.6,y-46-dy,88),k(x+dx,y+22,169),k(x+dx*1.1,y+(gota?33:-dy*.35),235,.7),k(x+dx*1.2,y+40,320,.35,0)],gota?850:1250,delay+i*18,'background:'+color+';border-radius:45% 65% 50% 35%;box-shadow:inset 2px 2px #fff7,0 2px 4px #0003')
    }
  }
  const voo=(art,altura=0)=>soltar(figura(art),s,[k(a,b,-45,.45),k((a+x)/2,Math.min(b,y)-s,10,1.24),k(x,y-altura,art==='balde'?155:0),k(x,y-altura,0,.85,0)],1050)
  if(id==='balde'){
    voo(id,s*.89)
    particulas('',24,'#fff1a3',540)
    para?.querySelector('[data-item=gato]')?.animate([k(0,0),k(34,-45),k(0,0)],{delay:560,duration:800})
  }else if(id==='tomate'){
    soltar(figura(id),s,[k(a,b,-140,.5),k((x+a)/2,Math.min(y,b)-s*1.5,20,1.35),k(x,y,210,.85)],590)
    particulas('',18,'#ff3726',565)
    for(let i=0;i<9;i++){
      const u=x+Math.sin(i*4)*26,v=y+Math.cos(i*4)*14
      soltar('',32,[k(x,y,0,.2),k(u,v,0,1.16),k(u,v),k(u,v+18,0,.85,0)],1360,570,'background:#ed2719;border-radius:46% 55%;box-shadow:inset 3px 4px #ff6847')
      soltar('',6,[k(u,v),k(u,v+30+Math.random()*46,0,1,0)],1100,910,'height:21px;background:#eb2717;border-radius:60%')
    }
  }else if(id==='neve'){
    soltar(figura(id),s*.8,[k(a,b,-90,.5),k((x+a)/2,Math.min(y,b)-s*1.4,120,1.1),k(x,y,300,.95)],560)
    particulas('',20,'#eaf6ff',540)
    for(let i=0;i<9;i++)soltar('❄',13+i%3*5,[k(x,y-14,0,.3),k(x+Math.sin(i*2.1)*58,y-46+Math.cos(i*3)*22,90),k(x+Math.sin(i*2.1)*66,y+30,200,.8,0)],1650,560+i*45,'color:#e3f4ff;text-shadow:0 0 6px #7fc4ff')
  }else if(id==='aviao'){
    const topo=Math.min(y,b)-s*1.7
    soltar(figura(id),s*.9,[k(a,b,0,.5),k(a+(x-a)*.45,topo,-14,1),k(a+(x-a)*.8,topo-s*.5,-60),k(a+(x-a)*.62,topo-s*.9,-190),k(a+(x-a)*.5,topo,-340),k(x,y-18,-332,.9),k(x,y-18,-332,.9,0)],2300)
  }else if(id==='lanterna'){
    const angle=d*180/Math.PI
    soltar('',r+45,[-26,12,0,0,0].map((o,i)=>k(a+(r+45)/2,b,angle+o,1,i===4?0:1)),2100,0,'height:104px;transform-origin:0 50%;clip-path:polygon(0 44%,100% 0,100% 100%,0 56%);background:linear-gradient(90deg,#fff4bbde,#ffeb9233)')
    soltar(figura(id),s,[k(a,b,angle+20),k(a,b,angle+48),k(a,b,angle+48,1,0)],2100)
    soltar('',130,[k(x,y,0,.3,0),k(x,y),k(x,y,0,1.4,0)],1420,680,'background:radial-gradient(#fff9bcaa,transparent 70%)')
  }else if(id==='varinha'){
    soltar(figura(id),s,[k(a,b,-62),k(a,b,24),k(a,b,35,.4,0)],850)
    for(let i=0;i<22;i++){
      const t=i/22,u=a+(x-a)*t,v=b+(y-b)*t-30*Math.sin(t*Math.PI*2)
      soltar('✦',10+i%4*5,[k(u,v,0,.1),k(u,v,80),k(u,v-26,180,.4,0)],580,280+i*24,'color:#e8caff;text-shadow:0 0 8px #b05bff')
    }
    const chair=figura('nuvem')
    chair.innerHTML=desenhoCadeira('nuvem')
    chair.classList.add('feitico')
    para?.append(chair)
    chair.animate([0,0,1,1,1,1,1,0].map(opacity=>({opacity,scale:.7+opacity*.3})),3200)
    setTimeout(()=>chair.remove(),3200)
    particulas('',12,'#d5a6ff',810)
  }else if(id==='brinde'){
    for(const lado of [-1,1])soltar(figura(id),s,[k(lado===1?a:x,lado===1?b:y),k((a+x)/2-lado*19,(y+b)/2-23,lado*24),k((a+x)/2-lado*42,(y+b)/2,0,1,0)],1180)
    soltar('✦',35,[k((a+x)/2,(b+y)/2-44),k((a+x)/2,(b+y)/2-79,30,.5,0)],620,525)
  }else if(id==='fogos'||id==='fogo'){
    for(let j=0;j<3;j++)for(let i=0;i<16;i++){
      const u=x+(j-1)*45,v=y-70+j%2*45
      soltar('✦',13,[k(x,y,0,.1),k(u,v),k(u+55*Math.sin(i*.4),v+55*Math.cos(i*.4),60,.4,0)],1030,j*305,'color:'+['#ffab35','#fff88d','#ff7450'][j])
    }
  }else if(id==='taca'){
    soltar(figura(id),s*1.25,[k(x,y,0,.15),k(x,y-72,-10,1.15),k(x,y-64,6,1),k(x,y-66,0,1),k(x,y-96,0,.7,0)],2600)
    for(let i=0;i<14;i++)soltar('✦',11+i%4*4,[k(x,y-66,0,.1),k(x+72*Math.sin(i*.9),y-66+58*Math.cos(i*.9),90),k(x+84*Math.sin(i*.9),y-40+58*Math.cos(i*.9),160,.3,0)],1100,430+i*70,'color:'+['#ffd552','#fff3b8','#ff9f3f'][i%3])
  }else if(id==='lapide'){
    soltar(figura(id),s*1.1,[k(x+s*.7,y-s*2.6,8,1),k(x+s*.7,y,0,1.06),k(x+s*.7,y-7,-3,1),k(x+s*.7,y,0,1),k(x+s*.7,y,0,1),k(x+s*.7,y,0,1),k(x+s*.7,y,0,1,0)],2900)
    for(let i=0;i<8;i++)soltar('',11,[k(x+s*.7,y+s*.45,0,.3),k(x+s*.7+(i-3.5)*15,y+s*.4-8*(i%2),0,1.5,.8),k(x+s*.7+(i-3.5)*20,y+s*.3,0,2,0)],700,430,'background:#c9c3d3;border-radius:50%')
  }else if(id==='garoa'||id==='louros'||id==='bandeira'){
    if(id==='garoa')for(let i=0;i<29;i++)soltar('',3,[k(x+i*19%85-42,y-50),k(x+i*19%85-47,y+32,0,.65,0)],520,i*51,'background:#94dfff;height:13px;border-radius:4px')
    soltar(figura(id),s*1.15,[k(x,y,0,.1),k(x,y-47,-4),k(x,y-57,3),k(x,y-60,0,.6,0)],2380)
  }else{
    voo(id,24)
    if(id==='rosa')particulas('',11,'#ff6098',420)
    if(id==='foto')soltar('',180,[k(x,y),k(x,y,0,2,0)],480,555,'background:radial-gradient(white,transparent 70%)')
    if(id==='campainha'||id==='microfone')for(let i=0;i<4;i++)soltar(id==='microfone'?'♫':'◯',24,[k(x,y-30),k(x+Math.sin(i*2)*40,y-80,20,1.6,0)],800,530+i*155)
  }
}

export function passeio(fila){
  if(document.hidden||quieto())return
  for(const [i,av] of fila.entries()){
    const pet=av.querySelector('.mascote')
    if(!pet)continue
    const id=pet.dataset.item
    if(id==='gato')pet.classList.toggle('dorme')
    if(id==='ovni'){
      const milho=figura('milho')
      milho.style.cssText='width:19%;left:25%;bottom:4%'
      av.append(milho)
      milho.animate([{translate:'0 0'},{translate:'-30% -215%',scale:.65},{translate:'-30% -215%',scale:.3},{translate:'0 0'}],3100)
      setTimeout(()=>milho.remove(),3100)
    }
    if(!['pinguim','capivara','sapo'].includes(id))continue
    const vizinho=fila[i+1]||fila[i-1]
    if(!vizinho)continue
    const dx=Math.max(-130,Math.min(130,vizinho.getBoundingClientRect().left-av.getBoundingClientRect().left))
    const frames=Array.from({length:21},(_,j)=>({
      transform:'translate('+dx*Math.min(1,j/8,(20-j)/8)+'px,'+(id==='pinguim'?0:(id==='sapo'?-20:-5)*(j%2))+'px) scaleX('+(dx*(10-j)>=0?1:-1)+')'
    }))
    pet.animate(frames,id==='pinguim'?3200:6100)
  }
}
export function reagirPet(av,id,arte){
  if(!av||quieto())return
  const pet=av.querySelector('.mascote')
  if(!pet)return
  const tipo=pet.dataset.item
  if(tipo==='dragao'&&id==='ganhou'){
    for(let i=0;i<8;i++){
      const brasa=document.createElement('span')
      brasa.textContent='🔥'
      brasa.style.cssText='position:absolute;left:80%;top:40%;font-size:17px'
      pet.append(brasa)
      brasa.animate([{transform:'scale(.3)'},{transform:'translate(45px,-24px) scale(1.4)',opacity:0}],{duration:780,delay:i*95,fill:'both'})
      setTimeout(()=>brasa.remove(),1600)
    }
  }
  if(tipo==='papagaio'&&arte){
    arte.style.cssText='position:absolute;left:5%;top:0'
    pet.append(arte)
    arte.animate([{opacity:0},{opacity:1,translate:'0 -18px'},{opacity:0,translate:'0 -32px'}],{duration:1550,delay:480,fill:'both'})
    setTimeout(()=>arte.remove(),2100)
  }
  if(tipo==='sapo'&&id==='ganhou'){
    pet.animate([0,-46,0,-30,0].map((y,i)=>({transform:'translateY('+y+'%) scale('+(i%2?.94:1.08)+','+(i%2?1.1:.92)+')'})),1150)
  }
  if(tipo==='axolote'){
    pet.animate([0,-9,9,-7,7,0].map(r=>({transform:'rotate('+r+'deg)'})),980)
  }
  if(tipo==='robo'){
    pet.animate([0,6,-6,0].map(x=>({transform:'translateX('+x+'%)'})),{duration:420,easing:'steps(3)',iterations:2})
  }
  if(tipo==='caramelo'&&id==='entrou'){
    pet.animate([0,-13,11,-12,10,-8,0].map((r,i)=>({transform:'rotate('+r+'deg) translateY('+(i%2?-7:0)+'px)'})),1060)
  }
  if(tipo==='gato'&&id==='1f37f'){
    pet.classList.remove('dorme')
    pet.animate([{transform:'none'},{transform:'translate(65%,-65%)'},{transform:'none'}],860)
    setTimeout(()=>pet.classList.add('dorme'),900)
  }
}
export function fotoTurma(fila){
  const tela=document.createElement('canvas')
  const cols=Math.min(6,fila.length)
  if(!cols)return
  tela.width=cols*212
  tela.height=86+Math.ceil(fila.length/cols)*246
  const ctx=tela.getContext('2d')
  ctx.fillStyle='#291933';ctx.fillRect(0,0,tela.width,tela.height)
  ctx.textAlign='center';ctx.fillStyle='#ffda94';ctx.font='bold 24px system-ui'
  ctx.fillText('CINEMINHA   •   '+new Date().toLocaleDateString('pt-BR'),tela.width/2,48,tela.width-20)
  fila.forEach(({av,nome},i)=>{
    const img=av.querySelector('.sprite-composto')||av.querySelector('img'),x=i%cols*212+106,y=72+Math.floor(i/cols)*246
    if(img?.width)ctx.drawImage(img,x-98,y,196,196)
    ctx.fillText(nome,x,y+220,195)
  })
  const link=document.createElement('a')
  link.className='foto-turma'
  link.download='cineminha.png'
  link.href=tela.toDataURL()
  link.append(tela,'Salvar foto da turma ↓')
  link.onclick=()=>setTimeout(()=>link.remove(),100)
  raiz().append(link)
  setTimeout(()=>link.remove(),12000)
}
