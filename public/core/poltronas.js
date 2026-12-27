import {desenhoCadeira} from './cadeiras.js'
import {artefatos,cadeiras,pets,brincadeiras,sons,vitorias,derrotas,chegadas,despedidas} from './catalogo-sala.js'
import {temDesenho,imagemDe} from './desenhos.js'
import {assentos,assento} from './assentos.js'
// Ordem das células de pets.png e brinquedos.png. Itens mais novos ficam em desenhos.js.
const bichos=['caramelo','papagaio','pinguim','dragao','capivara','ovni','gato','fantasma','ursinho']
export const brinquedos=['balde','rosa','lanterna','tomate','foto','campainha','microfone','varinha','brinde']
const eventos=[...brincadeiras,...sons,...vitorias,...derrotas,...despedidas,'aplauso']
// Um único atlas para a loja, a sala e os distintivos.
export const atlas = ['milho','refri','gato','fantasma','ouro-real','mago','bilhete','direcao','coruja']
export const extras=['camarote','orbital','aplauso','chuva','fumaca','cometa','letreiro']
export const objetos=[...artefatos,...atlas,...extras]
export function figura(id) {
  const i = atlas.indexOf(id)
  const f = document.createElement('i')
  f.className = 'cine-figura'
  f.ariaHidden = 'true'
  if(assentos.includes(id)){
    f.classList.add('desenho','assento')
    f.style.backgroundImage='url("'+assento(id).inteira+'")'
    return f
  }
  if(cadeiras.includes(id)){
    f.classList.add('cadeira')
    f.innerHTML=desenhoCadeira(id,true)
    return f
  }
  if(temDesenho(id)){
    f.classList.add('desenho')
    if(pets.includes(id))f.classList.add('mascote')
    f.style.backgroundImage='url("'+imagemDe(id)+'")'
    return f
  }
  if(id==='coruja')f.classList.add('mascote','celula')
  if(bichos.includes(id)||brinquedos.includes(id)){
    const pet=bichos.includes(id), n=(pet?bichos:brinquedos).indexOf(id)
    f.classList.add(pet?'mascote':'brinquedo')
    f.style.backgroundPosition=(n%3)*50+'% '+Math.floor(n/3)*50+'%'
    return f
  }
  f.style.backgroundPosition = (i%3)*50+'% '+Math.floor(i/3)*50+'%'
  return f
}
export const cadeiraDe=(roupa=[])=>roupa.find(id=>cadeiras.includes(id))||''
export const madrugada = data => {
  const minutos = data.getHours()*60+data.getMinutes()
  return minutos>=30 && minutos<360
}
const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const animar = (node, quadros, duracao) => {
  if (!reduz()) node?.animate(quadros,{duration:duracao,easing:'ease-in-out'})
}
export function vestir(node, itens, entrada=false) {
  if (!node) return
  const ids = objetos.filter(id=>itens?.includes(id))
  const chave = ids.join(' ')
  if (node.dataset.roupa===chave && !entrada) return
  node.dataset.roupa=chave
  node.querySelectorAll(':scope > .cine-figura').forEach(n=>n.remove())
  for(const id of ids) {
    // Estas poltronas são desenhadas junto com o corpo, em sprites.js.
    if(eventos.includes(id)||assentos.includes(id))continue
    if (chegadas.includes(id) && !entrada) continue
    const f=figura(id)
    if(cadeiras.includes(id))f.innerHTML=desenhoCadeira(id)
    f.dataset.item=id
    node.append(f)
    if(chegadas.includes(id)) setTimeout(()=>f.remove(),2000)
  }
}
export function gesto(node,id) {
  if(!node || reduz() || document.body.classList.contains("plateia-quieta")) return
  const av=node.querySelector('.seat__avatar')
  if(!av) return
  const riso=id==='1f602' || id==='1f923'
  const susto=id==='1f631' || id==='toque'
  const rot=riso?[0,-7,6,-6,5,0]:susto?[0,-8,8,0]:[0,5,-3,0]
  animar(av,rot.map((r,i)=>({rotate:r+'deg',translate:'0 '+(i%2 && i!==rot.length-1?(susto?-13:-4):0)+'%'})),580)
  const roupa=av.dataset.roupa?.split(' ')||[]
  if(id==='saiu'&&roupa.includes('disco')){
    av.style.background='linear-gradient(transparent,#7affdd77)'
    animar(av,[{opacity:1},{translate:'0 -95%',opacity:0}],540)
    setTimeout(()=>av.style.background='',550)
  }
  if(id==='ganhou' || id==='perdeu' || id==='saiu' || id==='aplauso'){
    const especial=id==='saiu'?despedidas.find(d=>roupa.includes(d)):({ganhou:'chuva',perdeu:'fumaca',aplauso:'aplauso'})[id]
    if(especial && roupa.includes(especial)){
      const f=figura(especial)
      f.classList.add('cine-bonus')
      node.append(f)
      animar(f,[{transform:'scale(.6)',opacity:0},{opacity:1,offset:.28},{transform:'translateY(-55%) scale(1.25)',opacity:0}],id==='saiu'?500:1600)
      setTimeout(()=>f.remove(),1600)
    }
    if(id==='perdeu' || id==='saiu')return
    id='1f44f'
  }
  if(!['1f37f','2764_fe0f','1f44f','toque'].includes(id)) return
  for(let i=0;i<5;i++) {
    const part=document.createElement('i')
    part.className='cine-particula'
    part.textContent=id==='2764_fe0f'?'♥':id==='1f37f'?'●':id==='toque'?'!':'✦'
    node.append(part)
    const x=(i-2)*20
    animar(part,[{transform:'scale(.3)'},{transform:'translate('+x+'px,-'+(40+Math.random()*27)+'px)',offset:.55},{transform:'translate('+x*1.4+'px,5px)',opacity:0}],900+i*60)
    setTimeout(()=>part.remove(),900+i*60)
  }
}

// Delegação para retratos que os jogos substituem durante uma rodada.
// Abre ao segurar; com o mouse, arrastar já abre na hora.
const ESPERA=230
export function instalarGesto({inicio,mover,fim,cancelar,pode}) {
  let atual, bloquear
  function ativar(a){
    clearTimeout(a.timer)
    if(atual!==a)return
    // Os jogos redesenham a mesa o tempo todo: se o retrato foi trocado, segue no novo.
    if(!a.no.isConnected)a.no=[...document.querySelectorAll('[data-cochicho]')].find(n=>n.dataset.cochicho===a.key&&n.getClientRects().length)||a.no
    if(!a.no.isConnected || !pode(a.key)){atual=null;a.no.classList.remove('cochicho-alvo');return}
    a.ativo=true
    inicio(a.key,a.x,a.y,a.no)
  }
  function soltar(e) {
    if(e.type==='blur' && e.target!==window)return
    if(!atual || (e.pointerId!=null && e.pointerId!==atual.id)) return
    const a=atual
    atual=null
    clearTimeout(a.timer)
    a.no.classList.remove('cochicho-alvo')
    if(!a.ativo)return
    bloquear={x:e.clientX??a.x,y:e.clientY??a.y,key:a.key,ate:performance.now()+450}
    if(e.type==='pointerup')fim(a.key,e.clientX,e.clientY)
    else cancelar(a.key)
  }
  // Com a barra do vídeo à mostra, os cliques atravessam a fileira. O gesto ainda vale fora dos botões.
  const alvo=e=>e.target.closest?.('[data-cochicho]')||(e.target.closest?.('.stage')&&!e.target.closest('button,a,input,select,[role=slider],[role=menu]')?
    [...document.querySelectorAll('.stage:has(.tile.player-visible) .seat.online [data-cochicho]')].find(n=>{const r=n.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom}):null)
  document.addEventListener('pointerdown',e=>{
    bloquear=null
    const no=alvo(e), key=no?.dataset.cochicho
    if(atual || e.button!==0 || !key || !pode(key))return
    const a=atual={no,key,id:e.pointerId,x:e.clientX,y:e.clientY,mouse:e.pointerType==='mouse'}
    no.classList.add('cochicho-alvo')
    a.timer=setTimeout(()=>ativar(a),ESPERA)
  },true)
  document.addEventListener('pointermove',e=>{
    const a=atual
    if(!a || e.pointerId!==a.id)return
    if(!a.ativo){
      if(Math.hypot(e.clientX-a.x,e.clientY-a.y)<=10)return
      if(!a.mouse)return soltar(e)
      ativar(a)
    }
    if(a.ativo)mover(e.clientX,e.clientY)
  },true)
  for(const ev of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(ev,soltar,true)
  // Segurando: o navegador não arrasta a imagem nem rola a página.
  document.addEventListener('dragstart',e=>{if(atual)e.preventDefault()},true)
  document.addEventListener('touchmove',e=>{if(atual?.ativo&&e.cancelable)e.preventDefault()},{passive:false,capture:true})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&atual?.ativo){e.stopPropagation();soltar({})}},true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)soltar({})})
  document.addEventListener('contextmenu',e=>{if(atual && alvo(e))e.preventDefault()},true)
  document.addEventListener('click',e=>{
    if(bloquear && performance.now()<bloquear.ate && (alvo(e)?.dataset.cochicho===bloquear.key || Math.hypot(e.clientX-bloquear.x,e.clientY-bloquear.y)<22)){
      e.preventDefault(); e.stopImmediatePropagation()
    }
    bloquear=null
  },true)
}
