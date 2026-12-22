import {objetosExtras} from '../objetos.js'
import {imagemDe} from './desenhos.js'
import {assentos,assento,QUADRO} from './assentos.js'
import {encaixeCadeira} from './encaixe-cadeira.js'
// A unidade é a altura da arte original. A mão de cada pessoa é calibrada uma vez.
// x e y indicam o punho como porcentagem da largura e altura da imagem.
const maos={
  kellyson:[83,58,'#aa7354'],otavio:[78,57,'#ffd9c3'],jeyce:[84,59,'#ffdcc5'],
  kauan:[77,58,'#976242'],pedro:[80,59,'#ffdeca'],luiz:[81,58,'#ffdfce'],
  gabi:[72,56,'#ffdcc5'],meris:[69,55,'#ffdcc5'],milenny:[83,59,'#ffdbc2'],
  matheus:[90,60,'#f5ccb3'],vitoria:[89,60,'#d79b79'],rodrigues:[92,60,'#dfaf8c'],
  convidado:[80,57,'#b9c4c9']
}
export const itensMao={
  controle:{nome:'Controle',celula:0,tamanho:25,angulo:9,pega:[.57,.68]},
  celular:{nome:'Celular',celula:1,tamanho:23,angulo:16,pega:[.47,.77]},
  pipoca:{nome:'Pipoca',celula:2,tamanho:23,angulo:-7,pega:[.44,.72]},
  ...objetosExtras,
  copo:{nome:'Copo',celula:3,tamanho:24,angulo:8,pega:[.46,.74]}
}
// Lanches da loja vão na mão, mas não aparecem no estúdio de quem não os tem.
const lanchesMao={
  hotdog:{tamanho:27,angulo:20,pega:[.5,.62]},nachos:{tamanho:25,angulo:4,pega:[.5,.72]},
  pizza:{tamanho:25,angulo:-150,pega:[.5,.2]},algodao:{tamanho:36,angulo:6,pega:[.49,.88]},
  cha:{tamanho:25,angulo:8,pega:[.5,.64]}
}
export const lancheMao=id=>({milho:'pipoca',refri:'copo'})[id]||(Object.hasOwn(lanchesMao,id)?id:'')
const itemMao=id=>itensMao[id]||{...lanchesMao[id],src:imagemDe(id)}
export const basePadrao=p=>p.poses?p.poses+'base.webp':p.boneco
export const imagemItem=i=>i?.imagem || (i?.src?carregarArte(i.src):folha())
const limitar=(v,min,max,padrao)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):padrao
export function encaixe(key,d){
  const [x,y,cor]=maos[key]||maos.convidado
  return {
    x:limitar(d?.x,0,100,x),y:limitar(d?.y,0,100,y),
    cor:typeof d?.cor==='string' && /^#[a-f0-9]{6}$/i.test(d.cor)?d.cor:cor,
    escala:limitar(d?.escala,60,160,100),angulo:limitar(d?.angulo,-75,75,0),
    modo:['auto','livre',...Object.keys(itensMao)].includes(d?.modo)?d.modo:'auto'
  }
}
export function escolherObjeto(d,estado,roupa=[],reacao){
  if(estado.away || reacao==='palmas')return ''
  if(reacao==='pipoca')return 'pipoca'
  if(d.modo!=='auto')return d.modo==='livre'?'':d.modo
  if(estado.typing || estado.hidden)return 'celular'
  if(estado.jogando)return 'controle'
  const lanche=roupa.map(lancheMao).find(Boolean)
  if(lanche)return lanche
  if(estado.assistindo)return 'pipoca'
  return ''
}
const imagens=new Map()
export function carregarArte(src){
  if(!imagens.has(src)){
    const img=new Image()
    img.src=src
    imagens.set(src,img.decode().then(()=>img).catch(e=>{imagens.delete(src);throw e}))
  }
  return imagens.get(src)
}
export const folha=()=>carregarArte(new URL('../assets/objetos.png',import.meta.url).href)
export function desenharSprite(canvas,base,imagem,item,d,mostrarPonto=false,cadeira){
  const c=canvas.getContext('2d'), altura=canvas.height, largura=canvas.width
  const escala=Math.min(altura/base.height,largura/base.width)
  const w=base.width*escala,h=base.height*escala
  const x=(largura-w)/2+d.x*w/100, y=altura-h+d.y*h/100
  c.clearRect(0,0,largura,altura)
  const encaixar=arte=>{
    const [sx,sy,tx,ty]=cadeira.lugar
    c.drawImage(arte,(largura-w)/2+(QUADRO.x*sx+tx)*escala,altura-h+(QUADRO.y*sy+ty)*escala,QUADRO.w*sx*escala,QUADRO.h*sy*escala)
  }
  if(cadeira?.tras)encaixar(cadeira.tras)
  c.save()
  // Perfis com o pulso dobrado no fim do apoio. Recorta só os dedos em repouso.
  const dobrado=item && w/h>.65 && w/h<.66 && d.x>=88 && d.y>=58 && d.y<=62
  const ponta=(largura+w)/2
  if(dobrado){
    c.beginPath()
    c.rect(0,0,largura,altura)
    c.rect(ponta-h*.075,y+h*.006,h*.085,h*.076)
    c.clip('evenodd')
  }
  c.drawImage(base,(largura-w)/2,altura-h,w,h)
  c.restore()
  if(cadeira?.frente)encaixar(cadeira.frente)
  if(dobrado){
    c.beginPath()
    c.moveTo(ponta-h*.078,y)
    c.quadraticCurveTo(ponta-h*.019,y,ponta-h*.037,y+h*.085)
    c.lineTo(ponta-h*.078,y+h*.085)
    c.fillStyle='#282323';c.fill()
  }
  if(item){
    c.save()
    c.translate(x,y)
    c.scale(h/100,h/100)
    const lado=item.tamanho*d.escala/100
    c.save()
    c.rotate((item.angulo+d.angulo)*Math.PI/180)
    const col=item.celula%2, linha=Math.floor(item.celula/2)
    if(item.celula!=null)c.drawImage(imagem,col*320,linha*320,320,320,-lado*item.pega[0],-lado*item.pega[1],lado,lado)
    else {
      const f=lado/Math.max(imagem.width,imagem.height)
      c.drawImage(imagem,-imagem.width*f*item.pega[0],-imagem.height*f*item.pega[1],imagem.width*f,imagem.height*f)
    }
    c.restore()
    // Punho e polegar na frente do objeto, braço e manga preservados atrás.
    c.fillStyle=d.cor
    c.strokeStyle='#30191a';c.lineWidth=.48;c.lineCap='round'
    c.beginPath()
    c.moveTo(-4,-2)
    c.bezierCurveTo(-2,-2,0,-4,1,-3.7)
    c.quadraticCurveTo(2,-3.3,1,-2.1)
    c.bezierCurveTo(5,-3,5,1.5,3,2)
    c.quadraticCurveTo(1,3.4,-4,2)
    c.fill();c.stroke()
    c.beginPath();c.moveTo(4,-.6);c.lineTo(2.6,-.25);c.moveTo(3.9,.75);c.lineTo(2.7,1);c.stroke()
    c.restore()
  }
  if(mostrarPonto){
    c.beginPath();c.arc(x,y,altura*.038,0,Math.PI*2)
    c.strokeStyle='#221527';c.lineWidth=5;c.stroke()
    c.strokeStyle='#ffd379';c.lineWidth=2;c.stroke()
  }
}
// Troca a cadeira que vem na arte: o par <pose>-corpo.webp traz a pessoa sem ela.
// As poltronas antigas continuam por cima, como figura, e só precisam do corpo limpo.
async function camadas(src,cadeira){
  const lugar=cadeira && encaixeCadeira[src.match(/poses\/(.+)\.webp$/)?.[1]]
  if(!lugar)return [await carregarArte(src)]
  const corpo=carregarArte(src.replace(/\.webp$/,'-corpo.webp'))
  if(!assentos.includes(cadeira))return [await corpo]
  const {tras,frente}=assento(cadeira)
  const [base,a,b]=await Promise.all([corpo,carregarArte(tras),carregarArte(frente)])
  return [base,{lugar,tras:a,frente:b}]
}
// Só recompõe quando o item, a base, a cadeira ou o ajuste muda. O quadro anterior fica
// até o novo ficar pronto, e uma decodificação antiga não substitui uma pose mais recente.
export function compor(no,src,id,d,cadeira=''){
  const chave=id||cadeira?JSON.stringify([src,id,d,cadeira]):''
  if((no._sprite||'')===chave)return
  no._sprite=chave
  const limpar=()=>{
    no.querySelector('.sprite-composto')?.remove()
    no.classList.remove('com-objeto','com-lanche')
  }
  if(!chave)return limpar()
  Promise.all([camadas(src,cadeira),id?imagemItem(itemMao(id)):null]).then(([[base,assentada],img])=>{
    if(no._sprite!==chave)return
    const tela=document.createElement('canvas')
    tela.width=660;tela.height=660;tela.className='sprite-composto'
    desenharSprite(tela,base,img,id?itemMao(id):null,d,false,assentada)
    limpar()
    no.append(tela)
    no.classList.add('com-objeto')
    no.classList.toggle('com-lanche',!!id)
  }).catch(()=>{if(no._sprite===chave){no._sprite=null;limpar()}})
}
