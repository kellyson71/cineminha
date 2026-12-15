import {basePadrao,imagemItem,carregarArte,desenharSprite,encaixe,folha,itensMao} from './sprites.js'

export async function atelier({el,eu,pessoas,config,salvar}){
  const arte=await folha()
  const bases=new Map(pessoas.map(p=>[p.id,p]))
  const itens={...itensMao}
  for(const [id,item] of Object.entries(itensMao))if(item.src){
    try{itens[id]={...item,imagem:await imagemItem(item)}}catch{delete itens[id]}
  }
  const ajustes=new Map()
  const inicial=k=>encaixe(k,k===eu?config:bases.get(k)?.mao)
  const ajuste=k=>ajustes.get(k)||inicial(k)
  const bt=(textContent,onclick)=>el('button',{type:'button',textContent,onclick})
  const rotulo=(texto,no)=>el('label',{},el('span',{textContent:texto}),no)
  const opcao=(value,textContent)=>el('option',{value,textContent})
  const quem=el('select',{ariaLabel:'Boneco'},...pessoas.map(p=>opcao(p.id,p.nome)))
  quem.value=eu
  const modos=el('select',{ariaLabel:'Na sala'},opcao('auto','Automático'),opcao('livre','Mãos livres'),
    ...Object.entries(itens).map(([id,i])=>opcao(id,i.nome)))
  const tela=el('canvas',{width:600,height:600,ariaLabel:'Arraste o objeto até a mão'})
  const chips=el('div',{className:'at-itens'})
  const aviso=el('small',{role:'status'})
  const cor=el('input',{type:'color'})
  let atual=itens[config?.modo]?config.modo:'controle',base
  const campos={}
  function range(nome,id,min,max){
    const input=el('input',{type:'range',min,max,step:1})
    campos[id]=input
    input.oninput=()=>editar({[id]:Number(input.value)})
    return rotulo(nome,input)
  }
  function pintar(){
    if(!base)return
    aplicar.disabled=quem.value!==eu || atual==='local'
    const d=ajuste(quem.value)
    desenharSprite(tela,base,itens[atual]?.imagem||arte,itens[atual],d,true)
    for(const [id,campo] of Object.entries(campos))campo.value=d[id]
    cor.value=d.cor
    modos.value=d.modo
    for(const b of chips.children)b.ariaPressed=String(b.dataset.id===atual)
  }
  function editar(patch){
    const k=quem.value
    ajustes.set(k,encaixe(k,{...ajuste(k),...patch}))
    pintar()
  }
  const fonte=p=>p.imagem||carregarArte(basePadrao(p))
  async function trocar(){
    const k=quem.value
    base=null
    aplicar.disabled=k!==eu || atual==='local'
    aviso.textContent=k===eu?'No automático, o objeto muda quando você joga, digita ou assiste.':'Modelo de teste para exportar. Apenas seu próprio perfil pode ser salvo.'
    try{
      const img=await fonte(bases.get(k))
      if(quem.value!==k)return
      base=img
      pintar()
    }catch{aviso.textContent='Não consegui abrir a imagem.'}
  }
  function adicionar(id,nome){
    const b=bt(nome,()=>{atual=id;if(id!=='local')editar({modo:id});else pintar()})
    b.dataset.id=id
    chips.append(b)
  }
  for(const [id,i] of Object.entries(itens))adicionar(id,i.nome)
  quem.onchange=trocar
  modos.onchange=()=>{atual=itens[modos.value]?modos.value:'controle';editar({modo:modos.value})}
  cor.oninput=()=>editar({cor:cor.value})
  function mover(e){
    if(!base)return
    const r=tela.getBoundingClientRect(),f=Math.min(r.width/base.width,r.height/base.height)
    const w=base.width*f,h=base.height*f
    editar({x:Math.round(100*(e.clientX-r.left-(r.width-w)/2)/w),y:Math.round(100*(e.clientY-r.bottom+h)/h)})
  }
  tela.onpointerdown=e=>{if(e.button===0){tela.setPointerCapture(e.pointerId);mover(e)}}
  tela.onpointermove=e=>{if(tela.hasPointerCapture(e.pointerId))mover(e)}
  const aplicar=bt('Salvar na sala',()=>{if(quem.value===eu){salvar(ajuste(eu));janela.close()}})
  aplicar.className='at-salvar'
  function importar(texto,fn){
    const inp=el('input',{type:'file',accept:'image/png,image/webp',hidden:true})
    inp.onchange=async()=>{
      const arq=inp.files[0]
      if(!arq)return
      try{
        if(!['image/png','image/webp'].includes(arq.type)||arq.size>5000000)throw Error()
        const imagem=await createImageBitmap(arq)
        if(imagem.width>4096 || imagem.height>4096)throw Error()
        fn(imagem)
      }catch{aviso.textContent='Use PNG ou WebP de até 5 MB e 4096 px.'}
    }
    return el('span',{},bt(texto,()=>inp.click()),inp)
  }
  const novaBase=importar('Importar boneco',imagem=>{
    if(!bases.has('local'))quem.append(opcao('local','Meu arquivo'))
    ajustes.delete('local');bases.set('local',{imagem})
    quem.value='local';trocar()
  })
  const novoItem=importar('Importar objeto',imagem=>{
    if(!itens.local)adicionar('local','Meu objeto')
    itens.local={imagem,tamanho:24,angulo:0,pega:[.5,.72]}
    atual='local';pintar()
    aviso.textContent='Objeto local para exportar. Ele não é enviado para a sala.'
  })
  function baixar(url,nome){el('a',{href:url,download:nome}).click()}
  async function exportar(turma){
    const conjunto=turma==='poses'
    const keys=conjunto?Object.keys(itens).map(()=>quem.value):turma?[...bases.keys()]:[quem.value]
    const id=atual
    const colunas=Math.min(keys.length,4)
    const quadro=el('canvas',{width:440,height:440})
    const saida=el('canvas',{width:440*colunas,height:440*Math.ceil(keys.length/colunas)})
    const ctx=saida.getContext('2d')
    try{
      for(const [i,k] of keys.entries()){
        const item=itens[conjunto?Object.keys(itens)[i]:id]
        const img=await fonte(bases.get(k))
        desenharSprite(quadro,img,item.imagem||arte,item,ajuste(k))
        ctx.drawImage(quadro,440*(i%colunas),440*Math.floor(i/colunas))
      }
      baixar(saida.toDataURL(),conjunto?keys[0]+'-poses.png':(turma?'turma':keys[0])+'-'+id+'.png')
    }catch{aviso.textContent='Confira se todos os arquivos abriram antes de exportar.'}
  }
  const janela=el('dialog',{className:'atelier',ariaLabel:'Estúdio de bonecos'},
    el('header',{},el('h2',{textContent:'Estúdio de bonecos'}),bt('Fechar',()=>janela.close())),
    el('section',{},el('div',{className:'at-arte'},tela,el('small',{textContent:'Arraste o objeto até a mão'})),
      el('div',{className:'at-controles'},quem,chips,
        range('Horizontal','x',0,100),range('Altura','y',0,100),range('Tamanho','escala',60,160),range('Inclinação','angulo',-75,75),
        rotulo('Tom da mão',cor),rotulo('Na sala',modos),aviso,
        el('footer',{},bt('Restaurar',()=>{ajustes.set(quem.value,encaixe(quem.value));pintar()}),aplicar))),
    el('details',{},el('summary',{textContent:'Importar e exportar sprites'}),
      el('p',{textContent:'Use imagens transparentes. Arquivos importados ficam neste teste. Cada quadro da folha da turma mede 440 × 440 px.'}),
      el('footer',{},novaBase,novoItem,bt('Baixar PNG',()=>exportar(false)),bt('Baixar turma',()=>exportar(true)),bt('Todas as poses',()=>exportar('poses')),
        bt('Baixar encaixes',()=>baixar('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(Object.fromEntries([...bases.keys()].map(k=>[k,ajuste(k)])),null,2)),'encaixes.json')))))
  janela.onclose=()=>janela.remove()
  ;(document.fullscreenElement||document.body).append(janela)
  janela.showModal()
  trocar()
}
