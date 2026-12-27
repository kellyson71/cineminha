// Roleta: segurar numa pessoa abre as opções em volta do ponteiro. Arrasta para uma e solta.
// Continuar parado no miolo sussurra enquanto segura. Soltar logo deixa aberta, para escolher com um clique ou com as setas.
const raiz=()=>document.fullscreenElement||document.body
const TAU=Math.PI*2, VAZIO=30
// Fatia que está na direção do ponteiro (a primeira fica no alto; anda no sentido do relógio).
export function fatia(dx,dy,n,vazio=VAZIO){
  if(!n||Math.hypot(dx,dy)<vazio)return -1
  return Math.round(((Math.atan2(dy,dx)+Math.PI/2+TAU)%TAU)/TAU*n)%n
}
export const raioDe=n=>Math.max(86,Math.ceil(n*50/TAU))

// parado(key): {espera, arte, nome, inicio(x,y), mover(x,y), fim, clique} ou nada, se não dá para sussurrar.
export function criarRoleta({el,opcoes,escolher,som,parado=()=>null}){
  let r
  function abrir(key,x,y,{segurando=false,titulo=''}={}){
    fechar()
    const itens=opcoes(key)
    if(!itens.length)return
    const R=raioDe(itens.length), folga=R+34
    const cx=innerWidth>folga*2?Math.max(folga,Math.min(innerWidth-folga,x)):innerWidth/2
    const cy=innerHeight>folga*2?Math.max(folga+30,Math.min(innerHeight-folga,y)):innerHeight/2
    const botoes=itens.map((o,i)=>{
      const a=i/itens.length*TAU-Math.PI/2
      const b=el('button',{type:'button',className:'roleta__item'+(o.classe?' '+o.classe:''),ariaLabel:o.nome,tabIndex:-1},el('span',{},o.arte()))
      b.setAttribute('role','menuitem')
      b.style.cssText=`--x:${(Math.cos(a)*R).toFixed(1)}px;--y:${(Math.sin(a)*R).toFixed(1)}px;--i:${i}`
      return b
    })
    const facho=el('i',{className:'roleta__facho'}), nome=el('b',{}), dica=el('small',{})
    const rotulo=el('div',{className:'roleta__rotulo'},nome,dica)
    const disco=el('div',{className:'roleta__disco'},el('i',{className:'roleta__fundo'}),facho,...botoes,rotulo)
    const no=el('div',{className:'roleta'+(segurando?' segurando':''),tabIndex:-1},disco)
    const miolo=parado(key), ouvido=miolo&&el('button',{type:'button',className:'roleta__ouvido',ariaLabel:miolo.nome,tabIndex:-1},miolo.arte())
    if(ouvido){ouvido.setAttribute('role','menuitem');ouvido.style.setProperty('--espera',miolo.espera+'ms');disco.append(ouvido)}
    no.setAttribute('role','menu'); no.ariaLabel='Brincar com '+titulo
    disco.style.cssText=`left:${cx}px;top:${cy}px;--r:${R}px;--fatia:${360/itens.length}deg`
    raiz().append(no)
    r={key,itens,botoes,miolo,ouvido,no,facho,nome,dica,titulo,cx,cy,x0:x,y0:y,segurando,x,y,sel:-1,ang:0,moveu:false,foco:document.activeElement}
    marcar(-1)
    encher()
    if(!segurando)no.focus({preventScroll:true})
    som('abre',.35)
    navigator.vibrate?.(9)
    no.addEventListener('pointermove',e=>{if(!r?.segurando)mover(e.clientX,e.clientY,true)})
    no.addEventListener('pointerdown',e=>{e.preventDefault();if(r&&!r.segurando){r.apertou=true;mover(e.clientX,e.clientY,true)}})
    no.addEventListener('pointerup',e=>{if(r&&!r.segurando&&r.apertou)confirmar(e.clientX,e.clientY)})
    no.addEventListener('contextmenu',e=>{e.preventDefault();fechar()})
    no.addEventListener('keydown',e=>{
      const passo={ArrowRight:1,ArrowDown:1,Tab:1,ArrowLeft:-1,ArrowUp:-1}[e.key]
      if(e.key==='Escape')fechar()
      else if(passo)marcar((Math.max(r.sel,passo>0?-1:0)+passo+r.itens.length)%r.itens.length)
      else if((e.key==='Enter'||e.key===' ')&&(r.sel>=0||r.miolo))confirmar(r.cx,r.cy)
      else return
      e.preventDefault();e.stopPropagation()
    })
  }
  // Parado no miolo: o anel enche e o sussurro começa.
  function encher(){
    clearTimeout(r.parou)
    const vai=r.segurando&&r.miolo&&r.sel<0
    r.ouvido?.classList.toggle('enchendo',!!vai)
    r.ouvido?.classList.toggle('longe',r.sel>=0)
    if(vai)r.parou=setTimeout(()=>{
      const m=r.miolo,{x,y}=r
      fechar();preso=m
      navigator.vibrate?.([14,40,14])
      m.inicio(x,y)
    },r.miolo.espera)
  }
  function marcar(i){
    if(!r)return
    const o=r.itens[i]
    if(i!==r.sel||!r.nome.textContent){
      r.botoes[r.sel]?.classList.remove('sel')
      r.botoes[i]?.classList.add('sel')
      if(o){
        // Gira pelo caminho mais curto.
        const alvo=i/r.itens.length*360
        r.ang+=((alvo-r.ang)%360+540)%360-180
        r.facho.style.setProperty('--ang',r.ang+'deg')
        som('passa',.5,1+i/r.itens.length*.5)
        navigator.vibrate?.(4)
      }
      r.facho.classList.toggle('on',!!o)
      const mudou=i!==r.sel
      r.sel=i
      if(mudou)encher()
    }
    r.nome.textContent=o?o.nome:r.titulo
    r.dica.textContent=o?(r.segurando?o.dica||'Solte para mandar':o.dicaClique||'Clique para mandar'):r.segurando?(r.miolo?'Fique parado: sussurra · Arraste: brinca':'Arraste para escolher'):r.miolo?'Meio: sussurrar · Em volta: brincar':'Escolha uma brincadeira'
  }
  let preso=null
  function mover(x,y,livre){
    if(preso)return preso.mover?.(x,y)
    if(!r)return
    r.x=x;r.y=y
    if(!r.moveu&&Math.hypot(x-r.x0,y-r.y0)<12&&!livre)return
    r.moveu=true
    marcar(fatia(x-r.cx,y-r.cy,r.itens.length))
  }
  function confirmar(x,y){
    const o=r?.itens[r.sel]
    if(!o){
      const m=r?.miolo&&Math.hypot(x-r.cx,y-r.cy)<VAZIO+4&&r.miolo
      fechar()
      return void m?.clique?.()
    }
    const {key,botoes,sel,no,parou}=r
    clearTimeout(parou)
    botoes[sel].classList.add('foi')
    no.classList.add('escolheu')
    r=null
    setTimeout(()=>no.remove(),260)
    som('escolhe',.4)
    navigator.vibrate?.(12)
    escolher(key,o,x,y)
  }
  // Soltou o botão do mouse (ou o dedo) depois de segurar.
  function soltar(x,y){
    if(preso){const o=preso;preso=null;o.fim?.();return}
    if(!r?.segurando)return
    if(r.sel>=0)return confirmar(x,y)
    if(r.moveu)return fechar()
    r.segurando=false
    r.no.classList.remove('segurando')
    encher()
    marcar(-1)
    r.no.focus({preventScroll:true})
  }
  function fechar(){
    if(!r)return
    const {no,foco,parou,segurando}=r
    clearTimeout(parou)
    r=null
    no.classList.add('fecha')
    setTimeout(()=>no.remove(),170)
    if(!segurando)foco?.focus?.({preventScroll:true})
  }
  function cancelar(){if(preso)soltar();else fechar()}
  return {abrir,mover,soltar,fechar,cancelar,get aberta(){return !!r}}
}

// Bolha que fica onde o ponteiro soltou: cada clique manda de novo. Também serve de "Revidar".
export function criarBolha({el}){
  let b
  function sair(){if(!b)return;const n=b.no;clearTimeout(b.timer);b=null;n.classList.add('fecha');setTimeout(()=>n.remove(),180)}
  function mostrar({arte,texto='',titulo,x,y,ms,acao}){
    sair()
    const conta=el('b',{}), no=el('button',{type:'button',className:'bolha'+(texto?' bolha--texto':''),title:titulo,ariaLabel:titulo},el('span',{className:'bolha__arte'},arte),texto?el('span',{className:'bolha__txt'},...texto):'',conta)
    const eu=b={no}
    no.style.left=Math.max(texto?130:40,Math.min(innerWidth-(texto?130:40),x))+'px'
    no.style.top=Math.max(40,Math.min(innerHeight-40,y))+'px'
    no.style.setProperty('--tempo',ms+'ms')
    const renova=()=>{clearTimeout(eu.timer);eu.timer=setTimeout(()=>{if(b===eu)sair()},ms);no.classList.remove('corre');void no.offsetWidth;no.classList.add('corre')}
    const aperta=()=>{
      const n=acao()
      no.classList.remove('bate','nega');void no.offsetWidth;no.classList.add(n?'bate':'nega')
      if(n>1)conta.textContent='×'+n
      if(n===true)sair()
      else if(n)renova()
    }
    // No pointerdown: responde na hora, sem esperar o clique terminar.
    no.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();e.stopPropagation();aperta()})
    no.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();aperta()}})
    raiz().append(no)
    renova()
  }
  return {mostrar,sair}
}
