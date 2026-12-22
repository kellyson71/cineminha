// Clube da Pipoca: saldo, coleção, pets e conquistas de cada pessoa. A conta mora no servidor;
// aqui ficam a sincronia, a janela e as abas. Cada aba tem o seu módulo.
import {objetos} from './poltronas.js'
import {brincadeiras} from './catalogo-sala.js'
import {avisos} from './avisos.js'
import {RARIDADES,carteira,itens,resultado,trofeus} from './pipocas.js'
import {criarPecas,espacos,grupoDe} from './clube-itens.js'
import {criarLoja} from './clube-loja.js'
import {criarPets} from './clube-pets.js'
import {criarVisual} from './clube-visual.js'
import {criarArte,criarConquistas} from './clube-conquistas.js'

const abas=[['Loja','store'],['Pets','paw-print'],['Visual','shirt','Meu visual'],['Conquistas','trophy'],['Histórico','history']]
export function criarClube({me,el,loja,toast,chamar,rosto,som,teste,boneco,mao,amigos,equipou,testarItem,pararFala,resultadoLocal,
  retrato,nomeDe,editarBoneco,ouvirPet,ajustesPets,abrirJogo,discreto}) {
  let c=carteira(),chave,fila=Promise.resolve(),janela,sincronizado=false,turma=null,turmaEm=0
  let aba='Loja',sinos=false
  const secoes={}
  const cache=()=>'pipocas.'+me.key
  const pecas=criarPecas({el,boneco,mao:mao||(()=>({})),rosto})
  const {t,icone,moeda,btn,fundo,aro}=pecas
  const ativo=tipo=>itens.find(i=>i.id===c.usando[tipo])
  const possui=i=>!i.preco||c.compras.includes(i.id)

  /* ---------- Janela ---------- */
  const acoes={
    conta:()=>c,possui,usando:i=>c.usando[i.tipo]===i.id,ligado:()=>sincronizado,ir,render,teste,rosto,editarBoneco:editarBoneco&&(()=>{janela.close();editarBoneco()}),
    abrirJogo:abrirJogo&&(id=>{janela.close();abrirJogo(id)}),ajustesPets,eu:()=>me.key,nome:()=>me.name||'Você',
    amigos:()=>amigos?.()||[],retrato:(k,n)=>retrato?.(k,n)||rosto(),nomeDe:k=>nomeDe?.(k)||k,turma:()=>turma,
    pararFala:()=>pararFala?.(),testar:(id,palco)=>testarItem?.(id,palco),ouvirPet:(id,o,palco)=>ouvirPet?.(id,o,palco),
    comprar:i=>sincronizar({tipo:'comprar',id:i.id}).finally(render),
    equipar,presentear:(i,p)=>sincronizar({tipo:'presente',para:p.id,id:i.id},p.nome),verConquista
  }
  const lojaAba=criarLoja(pecas,acoes), petsAba=criarPets(pecas,acoes), visualAba=criarVisual(pecas,acoes)
  const arteTrofeu=criarArte(el), conquistasAba=criarConquistas(pecas,acoes,arteTrofeu)
  const aviso=avisos({el,som,arte:arteTrofeu,loja,cache,moeda,icone,abrir:verConquista,discreto})
  const comemorar=novos=>aviso.mostrar(novos)

  // Equipar aparece na hora e volta atrás se o servidor recusar.
  function equipar(i){
    const antes=c.usando
    c={...c,usando:{...c.usando,[i.tipo]:c.usando[i.tipo]===i.id?'':i.id}}
    pintar()
    return sincronizar({tipo:'equipar',id:i.id},'',()=>{c={...c,usando:antes};pintar()})
  }
  function ir(destino,secao=''){
    if(aba!==destino||secoes[destino]!==secao){lojaAba.limpar();conquistasAba.limpar()}
    acoes.pararFala()
    aba=destino
    sinos=false
    secoes[destino]=secao
    if(destino==='Conquistas')buscarTurma()
    render()
  }
  function verConquista(tr){
    const secao=tr.jogo||(tr.cat==='cinema'?'cinema':'geral')
    if(!janela?.open)abrir('Conquistas',secao)
    else ir('Conquistas',secao)
    const linha=janela.querySelector('.feito[data-id="'+tr.id+'"]')
    linha?.scrollIntoView({block:'center'})
    linha?.classList.add('achada')
  }
  async function buscarTurma(){
    if(Date.now()-turmaEm<300000)return
    turmaEm=Date.now()
    const r=await Promise.resolve(chamar({tipo:'turma'})).catch(()=>null)
    if(r?.turma){turma=r.turma;if(aba==='Conquistas')render()}
    else turmaEm=0
  }
  function lateral(lista){
    return el('nav',{className:'clube-lado',ariaLabel:'Seções'},...lista.map(s=>{
      if(s.titulo)return t('small',s.titulo)
      const b=el('button',{type:'button',onclick:()=>ir(aba,s.id)},s.capa?el('img',{src:s.capa,alt:''}):icone(s.ic),t('span',s.nome),s.nota?t('em',String(s.nota)):'')
      if(s.ativo)b.ariaCurrent='page'
      return b
    }))
  }
  function painelAvisos(){
    const mudo=aviso.mudo()
    return el('div',{className:'sinos',role:'group',ariaLabel:'Avisos de conquista'},
      t('b','Aviso de conquista'),
      el('label',{},el('input',{type:'checkbox',checked:!mudo,onchange:e=>{loja.set(cache()+'.som',e.target.checked);if(!e.target.checked)aviso.parar()}}),'Tocar som'),
      t('small','Durante um filme o aviso fica pequeno e sem som.'),
      t('small','Ver um exemplo'),
      el('div',{},...Object.entries(RARIDADES).map(([r,nome])=>btn(nome,()=>aviso.mostrar([trofeus.find(x=>x.raridade===r&&!x.secreto&&x.teste)||trofeus.find(x=>x.raridade===r&&!x.secreto)],true),{classe:'raro '+r}))))
  }
  let vista=''
  function render(){
    if(!janela?.open)return
    const secao=secoes[aba]||'', agora=aba+'/'+secao
    const antes=janela.querySelector('.clube-miolo')?.scrollTop||0, lado=janela.querySelector('.clube-lado'), ladoX=lado?.scrollLeft||0, ladoY=lado?.scrollTop||0
    const foco=document.activeElement, focado=janela.contains(foco)&&(foco.dataset.id||foco.textContent)
    const tabs=abas.map(([id,ic,nome])=>{
      const b=el('button',{type:'button',onclick:()=>ir(id,secoes[id])},icone(ic),t('span',nome||id))
      if(aba===id)b.ariaCurrent='page'
      return b
    })
    const sino=btn('',()=>{sinos=!sinos;render()},{classe:'bt--fechar',ic:'bell',rotulo:'Avisos de conquista'})
    sino.ariaExpanded=String(sinos)
    const lista=aba==='Loja'?lojaAba.lateral(secao):aba==='Conquistas'?conquistasAba.lateral(secao):null
    const conteudo=aba==='Loja'?lojaAba.miolo(secao):aba==='Pets'?petsAba.miolo(secao):aba==='Visual'?visualAba.miolo(secao):aba==='Conquistas'?conquistasAba.miolo(secao):conquistasAba.historico()
    const miolo=el('main',{className:'clube-miolo clube-miolo--'+aba.normalize('NFD').replace(/[^a-z]/gi,'').toLowerCase()},...conteudo)
    const sobre=aba==='Loja'?lojaAba.sobre():''
    const teste1=teste?.painel()
    if(sobre)miolo.inert=true
    janela.replaceChildren(...[
      el('header',{className:'clube-topo'},el('nav',{ariaLabel:'Clube da Pipoca'},...tabs),el('span',{className:'clube-bolso',title:'Suas pipocas'},moeda(),String(c.saldo)),sino,
        btn('',()=>janela.close(),{classe:'bt--fechar',ic:'x',rotulo:'Fechar'})),
      teste1,sinos?painelAvisos():null,
      el('div',{className:'clube-corpo'+(lista?'':' sem-lado')},lista?lateral(lista):'',miolo),sobre
    ].filter(Boolean))
    if(vista===agora)miolo.scrollTop=antes
    const novoLado=janela.querySelector('.clube-lado')
    if(novoLado){novoLado.scrollLeft=ladoX;novoLado.scrollTop=ladoY}
    vista=agora
    // Redesenhar não pode roubar o foco de quem usa o teclado.
    if(focado)[...janela.querySelectorAll('button')].find(b=>(b.dataset.id||b.textContent)===focado)?.focus({preventScroll:true})
    aviso.mover()
  }
  function abrir(destino,secao='') {
    if(janela?.open)return typeof destino==='string'?ir(destino,secao):undefined
    if(typeof destino==='string'){
      // Atalhos antigos mandam o tipo do item; a loja usa grupos.
      if(destino==='Coleção')destino='Visual'
      if(destino==='Loja'&&espacos[secao])secao=grupoDe(secao).id
      aba=abas.some(a=>a[0]===destino)?destino:'Loja'
      secoes[aba]=secao
    }
    sinos=false
    lojaAba.limpar()
    janela=el('dialog',{className:'clube',ariaLabel:'Clube da Pipoca'})
    // O navegador nem sempre deixa segurar o cancelamento: o Esc da ficha é tratado antes dele.
    janela.onkeydown=e=>{if(e.key==='Escape'&&lojaAba.voltar()){e.preventDefault();e.stopPropagation()}}
    janela.oncancel=e=>{if(e.target===janela&&lojaAba.voltar())e.preventDefault()}
    janela.onclose=()=>{pararFala?.();aviso.parar();janela.remove()}
    janela.addEventListener('keydown',e=>e.stopPropagation())
    janela.addEventListener('click',e=>{if(e.target===janela)janela.close()})
    ;(document.fullscreenElement||document.body).append(janela)
    janela.showModal()
    vista=''
    render()
    sincronizar()
    if(aba==='Conquistas')buscarTurma()
  }

  /* ---------- Conta ---------- */
  let visual=''
  function pintar(){
    const ids=Object.values(c.usando).filter(id=>objetos.includes(id)).concat(c.compras.filter(id=>brincadeiras.includes(id)))
    if(visual!==ids.join(' ')){visual=ids.join(' ');equipou?.(ids)}
    document.querySelectorAll('[data-progresso]').forEach(s=>{s.textContent=conquistasAba.progresso(s.dataset.progresso)})
    const g=ativo('Galeria'),m=ativo('Moldura')
    document.body.style.setProperty('--clube-fundo',g?'linear-gradient(#09091955,#090919dd),'+fundo(g):'#0e0e12')
    document.body.classList.toggle('com-cenario',!!g)
    document.body.style.setProperty('--clube-aro',m?aro(m):'none')
    document.body.classList.toggle('clube-aro',!!m)
    document.querySelectorAll('.clube-saldo').forEach(b=>b.replaceChildren(moeda(),String(c.saldo)))
    render()
  }
  function sincronizar(pedido,para,falhou){
    if(sincronizado&&pedido?.tipo==='sessao'&&c.sessoes?.includes(pedido.modo+':'+pedido.id))return Promise.resolve()
    const k=me.key
    fila=fila.then(async()=>{
      if(k!==me.key)return
      const res=await chamar(pedido)
      if(k!==me.key)return
      if(res?.erro){if(res.clube){c=res.clube;pintar()}return toast(res.erro)}
      sincronizado=!!res?.clube
      if(!sincronizado){
        if(['fim','sessao'].includes(pedido?.tipo))loja.set(cache()+'.fila',[...(loja.get(cache()+'.fila')||[]),pedido].slice(-100))
        else if(pedido){falhou?.();toast('Sem conexão com a loja. Tente de novo.')}
        return pintar()
      }
      const antes=c
      c=res.clube
      loja.set(cache(),c)
      pintar()
      if(!pedido)return
      if(!res.aplicado){
        if(!['fim','sessao'].includes(pedido.tipo))toast('Seu saldo ou sua coleção mudou. Confira e tente de novo.')
        return
      }
      if(pedido.tipo==='presente')toast(itens.find(i=>i.id===pedido.id).nome+' agora é de '+(para||'quem você escolheu')+'.')
      const novos=trofeus.filter(x=>c.ganhos[x.id]&&!antes.ganhos[x.id])
      if(novos.length)comemorar(novos)
      else if(pedido.tipo==='fim'&&c.saldo>antes.saldo)toast('+'+(c.saldo-antes.saldo)+' pipocas',2600)
    }).catch(()=>{falhou?.();toast('Não foi possível atualizar as pipocas.')})
    return fila
  }
  function iniciar(){
    if(!me.key||chave===me.key)return
    chave=me.key
    turma=null;turmaEm=0
    c=loja.get(cache())||carteira()
    pintar()
    sincronizar()
    const pendentes=loja.get(cache()+'.fila')||[]
    loja.del(cache()+'.fila')
    pendentes.forEach(p=>sincronizar(p))
  }
  const enviados=new Set()
  function premiar(jogo,v){
    const p=resultado(jogo,v,me.key)
    if(!p)return
    const k=me.key+':'+jogo+':'+p.id
    if(enviados.has(k))return
    enviados.add(k)
    if(!c.recentes.includes(jogo+':'+p.id))resultadoLocal?.(p.marcas,jogo)
    sincronizar(p)
  }
  return {iniciar,abrir,premiar,progresso:conquistasAba.progresso,ultimo:()=>c.historico?.[0],sessao:p=>sincronizar(p),saldo:()=>c.saldo,moeda,comemorar,
    pet:()=>ativo('Companhia'),atualizar:render}
}
