// Meu visual: o boneco como está agora e um espaço por tipo de item.
import {itens} from './pipocas.js'
import {espacos,grupoDe,temAcao} from './clube-itens.js'

const secoes=[['No boneco',['Poltrona','Companhia','Acessório','Lanche','Placa']],['Na sua foto e na sala',['Moldura','Galeria']],
  ['Chegada e saída',['Entrada','SomEntrada','Saída','SomSaida']],['Fim de partida',['Vitória','Derrota','Reação']]]
export function criarVisual(pecas,loja){
  const {el,t,icone,btn,arte,manequim,fundo,comMoldura}=pecas
  const {conta,possui,usando,ir}=loja
  const eu=manequim()
  // Sem poltrona da loja, o boneco senta na vermelha do cinema.
  const vazia=(tipo,ic)=>tipo==='Poltrona'?el('div',{className:'arte arte--cinema'},el('img',{src:'assets/poltrona-vazia.png',alt:''})):el('div',{className:'arte arte--vazia'},icone(ic))
  function espaco(tipo,secao){
    const i=itens.find(x=>x.id===conta().usando[tipo]), [nome,ic]=espacos[tipo]
    const b=el('button',{type:'button',className:'espaco'+(i?' cheio':''),onclick:()=>ir('Visual',tipo)},
      i?arte(i):vazia(tipo,ic),
      el('span',{},t('small',nome),t('b',i?i.nome:tipo==='Poltrona'?'Vermelha do cinema':'Vazio')))
    b.ariaPressed=String(secao===tipo)
    return b
  }
  function escolher(tipo){
    const meus=itens.filter(i=>i.tipo===tipo&&possui(i)), [nome]=espacos[tipo], atual=conta().usando[tipo]
    const nada=el('button',{type:'button',className:'cartao-item cartao-item--nada'+(atual?'':' em-uso'),onclick:()=>{if(atual)loja.equipar(itens.find(i=>i.id===atual))}},
      vazia(tipo,'x'),el('span',{className:'cartao-item__pe'},t('b',tipo==='Poltrona'?'Vermelha do cinema':'Nenhum')))
    return [
      el('header',{className:'titulo'},btn('Todos os espaços',()=>ir('Visual',''),{classe:'bt--texto',ic:'chevron-left'}),t('h2',nome),
        btn('Mais na loja',()=>ir('Loja',grupoDe(tipo).id),{ic:'store'})),
      el('div',{className:'grade'},nada,...meus.map(i=>{
        const b=el('button',{type:'button',className:'cartao-item'+(usando(i)?' em-uso':''),onclick:()=>{
          if(!usando(i))loja.equipar(i)
          if(temAcao(i))loja.testar(i.id,document.querySelector('.provador .cena'))
        }},arte(i),el('span',{className:'cartao-item__pe'},t('b',i.nome),usando(i)?el('span',{className:'selo selo--uso'},icone('check'),'Em uso'):''))
        return b
      })),
      meus.length?'':t('p','Você ainda não tem nada para este espaço. Dê uma olhada na loja.','apagado')
    ]
  }
  return {
    miolo(secao){
      const c=conta(), cenario=itens.find(i=>i.id===c.usando.Galeria), moldura=itens.find(i=>i.id===c.usando.Moldura)
      eu.vestir(c.usando)
      const cena=el('div',{className:'cena'+(cenario?' cena--fundo':'')},eu.no)
      if(cenario)cena.style.background='linear-gradient(#0a0b1022,#0a0b10aa),'+fundo(cenario)
      const foto=moldura?comMoldura(moldura):el('div',{className:'aro'},loja.rosto())
      return [el('div',{className:'provador'},
        el('aside',{},cena,
          el('div',{className:'provador__eu'},foto,el('span',{},t('b',loja.nome()),t('small','Como a turma vê você'))),
          loja.editarBoneco?btn('Editar boneco',loja.editarBoneco,{ic:'pencil'}):''),
        el('div',{className:'provador__lista'},...(espacos[secao]?escolher(secao):
          secoes.map(([nome,tipos])=>el('section',{className:'fileira'},t('h3',nome),el('div',{className:'espacos'},...tipos.map(x=>espaco(x,secao))))))))]
    }
  }
}
