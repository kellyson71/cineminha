import {cenasPet} from './repertorio.js'
import {figura} from './poltronas.js'
import {falas,indicesFala,pausas} from './falas-pets.js'
import {gravacoes,sons} from './catalogo-sala.js'
import {brincar,somBrincadeira,temCena,temTrilha} from './brincadeiras.js'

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
// Procura a pausa da gravação perto do ponto esperado, em blocos de 10 ms.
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
  const pausa=audio&&!quieto()?pausas[id][n]:0
  texto.textContent=pausa?frase.slice(0,pausa):frase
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
    const res=await fetch(new URL('../sounds/pets/'+id+'-'+n+'.mp3?v=3',import.meta.url))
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
  taca:[523,659,784,1047,1319],lapide:[196,185,175,98],fogos:[392,523,659,1047],louros:[523,659,784,1047],garoa:[523,494,440,392],bandeira:[330,311,294,220]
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
  if(temTrilha(id))return somBrincadeira(id,audio,volume)
  const [ac,dest]=audio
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
    const t=ac.currentTime+i*(id.endsWith('jazz')?.035:.095)
    const dur=id.endsWith('arcade')?.13:.72
    o.type=id.endsWith('arcade')?'square':id.endsWith('jazz')?'triangle':'sine'
    o.frequency.setValueAtTime(hz,t)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(volume*.072,t+.008)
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
  if(temCena(id))return brincar(id,{de,para,dentro:palco,semente:Math.floor(Math.random()*99)})
  const area=document.createElement('div')
  area.className='fx-sala'
  ;(palco||raiz()).append(area)
  const w=area.clientWidth,h=area.clientHeight
  const [x,y]=palco?[w*.56,h*.54]:ponto(para,.64,.53)
  const [a,b]=palco?[w*.09,h*.75]:ponto(de,.26,.65)
  const s=palco?Math.min(49,w*.25):60
  const k=(x,y,rot=0,z=1,opacity=1)=>({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+rot+'deg) scale('+z+')',opacity})
  function soltar(arte,tam,frames,dur,delay=0,css=''){
    const f=typeof arte==='string'?document.createElement('div'):arte
    if(typeof arte==='string')f.textContent=arte
    f.style.cssText+=';position:absolute;left:0;top:0;width:'+tam+'px;height:'+tam+'px;font-size:'+tam+'px;text-align:center;line-height:1;color:#ffe47c;'+css
    area.append(f)
    f.animate(frames,{duration:dur,delay,fill:'forwards',easing:'ease-in-out'})
  }
  setTimeout(()=>area.remove(),3600)
  if(quieto()){
    soltar(figura(id),s,[k(x,y),k(x,y)],1200)
    return
  }
  if(id==='fogos'||id==='fogo'){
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
