// Loja: vitrine da semana, novidades, fileiras por tipo e a ficha do item.
import {itens} from './pipocas.js'
import {estreias} from './catalogo-sala.js'
import {grupos,grupoDe,doGrupo,espacos,temAcao,ehSom} from './clube-itens.js'

export function criarLoja(pecas,loja){
  const {el,t,icone,moeda,valor,btn,arte,manequim,fundo,comMoldura}=pecas
  const {conta,possui,usando,ir,render}=loja
  let filtro='Todos', aberto=null, presente=false
  const deVitrine=manequim(), daFicha=manequim()
  const semana=()=>Math.floor(Date.now()/604800000)
  // Uma poltrona, um pet ou um item vistoso por semana, igual para toda a turma.
  const destaque=()=>{
    const lista=['lounge','racer','balanco','dragao','streamer','papai','axolote','boucle','capitone','robo','puff'].map(id=>itens.find(i=>i.id===id))
    return lista[semana()%lista.length]
  }
  function estado(i){
    if(usando(i))return el('span',{className:'selo selo--uso'},icone('check'),'Em uso')
    if(!i.preco)return t('span','Grátis','selo')
    if(possui(i))return t('span','Seu','selo')
    return valor(i.preco,conta().saldo<i.preco?'valor--falta':'')
  }
  function cartao(i){
    const b=el('button',{type:'button',className:'cartao-item'+(usando(i)?' em-uso':''),onclick:()=>abrirFicha(i)},
      arte(i),el('span',{className:'cartao-item__pe'},t('b',i.nome),estado(i)))
    b.dataset.id=i.id
    return b
  }
  const grade=(lista,classe='')=>el('div',{className:'grade '+classe},...lista.map(cartao))
  function fileira(nome,lista,todos){
    if(!lista.length)return ''
    return el('section',{className:'fileira'},el('header',{},t('h3',nome),todos?btn('Ver tudo',todos,{classe:'bt--texto',ic:'chevron-right'}):''),grade(lista))
  }
  function inicio(){
    const i=destaque(), c=conta()
    deVitrine.vestir({...c.usando,[i.tipo]:i.id})
    const heroi=el('section',{className:'heroi',style:'--tinta:'+i.a},
      el('div',{className:'heroi__cena'},deVitrine.no),
      el('div',{className:'heroi__texto'},t('small','Destaque da semana'),t('h2',i.nome),t('p',i.efeito),
        el('div',{className:'linha'},btn(possui(i)?'Ver na sua coleção':'Ver de perto',()=>abrirFicha(i),{classe:'bt--forte'}),estado(i))))
    const novos=estreias.map(id=>itens.find(x=>x.id===id)).filter(x=>x!==i&&!possui(x)).slice(0,8)
    const cabe=itens.filter(x=>x.preco&&!possui(x)&&x.preco<=c.saldo&&!novos.includes(x)).sort((a,b)=>b.preco-a.preco).slice(0,4)
    return [heroi,fileira('Chegaram agora',novos),fileira('Cabe no seu bolso',cabe),
      ...grupos.map(g=>{
        const lista=doGrupo(g).filter(x=>x.preco&&!novos.includes(x)&&!cabe.includes(x)).sort((a,b)=>possui(a)-possui(b)).slice(0,4)
        return fileira(g.nome,lista,()=>ir('Loja',g.id))
      })]
  }
  function doTipo(g){
    const todos=doGrupo(g), meus=todos.filter(possui)
    const opcoes={Todos:todos,'Não tenho':todos.filter(i=>!possui(i)),Meus:meus}
    const barra=el('div',{className:'segmento',role:'group',ariaLabel:'Filtrar itens'},...Object.entries(opcoes).map(([nome,lista])=>{
      const b=btn([nome,t('small',String(lista.length))],()=>{filtro=nome;render()})
      b.ariaPressed=String(filtro===nome)
      return b
    }))
    const lista=opcoes[filtro]
    const partes=g.tipos.map(tipo=>[tipo,lista.filter(i=>i.tipo===tipo)]).filter(([,l])=>l.length)
    return [el('header',{className:'titulo'},el('div',{},t('h2',g.nome),t('p',g.frase)),barra),
      ...(lista.length?partes.map(([tipo,l])=>partes.length>1||g.tipos.length>1?fileira(espacos[tipo][0],l):grade(l)):
        [el('div',{className:'vazio'},icone(g.icone),t('b',filtro==='Meus'?'Você ainda não tem nenhum item daqui':'Você já tem todos'),
          btn('Ver todos',()=>{filtro='Todos';render()},{classe:'bt--forte'}))])]
  }
  function abrirFicha(i){aberto=i;presente=false;loja.pararFala();render();(document.querySelector('.ficha .bt--forte')||document.querySelector('.ficha button'))?.focus({preventScroll:true})}
  function fecharFicha(){
    const id=aberto?.id
    aberto=null
    loja.pararFala()
    render()
    if(id)document.querySelector('.cartao-item[data-id="'+id+'"]')?.focus({preventScroll:true})
  }
  function cena(i){
    const c=conta(), palco=el('div',{className:'cena',style:'--tinta:'+i.a})
    if(i.tipo==='Moldura'){palco.append(comMoldura(i));return palco}
    const noFundo=i.tipo==='Galeria'?i:itens.find(x=>x.id===c.usando.Galeria)
    if(noFundo){palco.style.background='linear-gradient(#0a0b1022,#0a0b10aa),'+fundo(noFundo);palco.classList.add('cena--fundo')}
    daFicha.vestir({...c.usando,...(temAcao(i)?{}:{[i.tipo]:i.id})},i.tipo==='Entrada')
    palco.append(daFicha.no)
    if(temAcao(i)||i.tipo==='Saída'||i.tipo==='Reação')palco.append(el('div',{className:'cena__item'},arte(i)))
    return palco
  }
  function ficha(){
    const i=aberto, c=conta(), g=grupoDe(i.tipo), tem=possui(i), usa=usando(i), brinca=i.tipo==='Brincadeira', falta=i.preco-c.saldo
    // A cena continua a mesma entre atualizações para não reiniciar animações.
    const antiga=document.querySelector('.ficha[data-id="'+i.id+'"] .cena')
    const palco=antiga||cena(i)
    const principal=!loja.ligado()?btn('Conectando…',null,{classe:'bt--forte',desligado:true})
      :tem&&brinca?el('p',{className:'ficha__nota'},icone('check'),'É seu. Está no menu de reações e no cartão de cada amigo.')
      :usa?btn('Tirar',()=>loja.equipar(i),{classe:'bt--grande'})
      :tem?btn('Usar',()=>loja.equipar(i),{classe:'bt--forte bt--grande'})
      :btn(falta>0?['Faltam ',moeda(),String(falta)]:[brinca?'Comprar':'Comprar e usar',moeda(),String(i.preco)],e=>{e.currentTarget.disabled=true;loja.comprar(i)},{classe:'bt--forte bt--grande',desligado:falta>0})
    const acoes=[principal]
    if(i.tipo==='Companhia')acoes.push(btn('Conhecer o pet',()=>{aberto=null;ir('Pets',i.id)},{ic:'paw-print'}))
    else if(temAcao(i))acoes.push(btn(ehSom(i)?'Ouvir':'Ver em ação',()=>loja.testar(i.id,palco),{ic:'play'}))
    const amigos=loja.amigos()
    const deQuem=c.presentes?.[i.id]
    const caixa=el('div',{className:'ficha__caixa',role:'group',ariaLabel:i.nome},
      palco,
      el('div',{className:'ficha__info'},
        t('small',espacos[i.tipo][0]),t('h2',i.nome),t('p',i.efeito),
        usa?el('span',{className:'selo selo--uso'},icone('check'),'Em uso'):'',
        deQuem?t('p','Presente de '+(amigos.find(p=>p.id===deQuem)?.nome||'um amigo'),'ficha__nota'):'',
        el('div',{className:'ficha__acoes'},...acoes),
        !tem&&falta<=0?t('small','Você fica com '+(-falta)+' pipocas','apagado'):'',
        !tem&&falta>0?t('small','Você tem '+c.saldo+'. Jogue partidas e desbloqueie conquistas para juntar mais.','apagado'):'',
        i.preco&&amigos.length&&loja.ligado()?presentear(i,amigos,falta):''),
      btn('',fecharFicha,{classe:'bt--fechar',ic:'x',rotulo:'Fechar item'}))
    const no=el('div',{className:'ficha',onclick:e=>{if(e.target===no)fecharFicha()}},caixa)
    no.dataset.id=i.id
    return no
  }
  function presentear(i,amigos,falta){
    if(!presente)return btn('Dar de presente',()=>{presente=true;render()},{classe:'bt--texto',ic:'gift'})
    return el('div',{className:'presente'},t('b',falta>0?'Faltam '+falta+' pipocas para presentear':'Quem vai receber?'),
      falta>0?'':el('div',{className:'presente__turma'},...amigos.map(p=>{
        const b=el('button',{type:'button',title:'Dar para '+p.nome,onclick:()=>{
          b.disabled=true
          loja.presentear(i,p).finally(()=>{presente=false;render()})
        }},loja.retrato(p.id,40),t('span',p.nome))
        return b
      })))
  }
  return {
    lateral:secao=>[['','Início','store'],...grupos.map(g=>[g.id,g.nome,g.icone])].map(([id,nome,ic])=>({id,nome,ic,ativo:id===(secao||''),
      nota:id?doGrupo(grupos.find(g=>g.id===id)).filter(i=>i.preco&&possui(i)).length||'':''})),
    miolo:secao=>{const g=grupos.find(x=>x.id===secao);return g?doTipo(g):inicio()},
    sobre:()=>aberto?ficha():'',
    voltar(){if(!aberto)return false;fecharFicha();return true},
    limpar(){aberto=null;presente=false;filtro='Todos'},
    abrirFicha,cartao
  }
}
