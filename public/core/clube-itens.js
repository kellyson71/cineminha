// Peças que loja, pets e visual compartilham: grupos, arte de cada item, moeda e o boneco vestido.
import {ICONS} from '../icons.js'
import {itens} from './pipocas.js'
import {sons,brincadeiras,vitorias,derrotas,chegadas,despedidas} from './catalogo-sala.js'
import {objetos,figura,vestir,cadeiraDe} from './poltronas.js'
import {compor,lancheMao} from './sprites.js'

export const grupos=[
  {id:'poltronas',nome:'Poltronas',icone:'armchair',tipos:['Poltrona'],frase:'O seu lugar na sala, do seu jeito.'},
  {id:'pets',nome:'Pets',icone:'paw-print',tipos:['Companhia'],frase:'Sentam com você e comentam o jogo.'},
  {id:'chapeus',nome:'Chapéus',icone:'crown',tipos:['Acessório'],frase:'Vão na cabeça do seu boneco.'},
  {id:'lanches',nome:'Lanches',icone:'popcorn',tipos:['Lanche'],frase:'Ficam na mão do seu boneco.'},
  {id:'molduras',nome:'Molduras',icone:'user',tipos:['Moldura'],frase:'Em volta da sua foto, em toda a sala.'},
  {id:'fundos',nome:'Fundos',icone:'film',tipos:['Galeria'],frase:'O cenário da sua sala de espera. Só você vê.'},
  {id:'placas',nome:'Placas',icone:'lightbulb',tipos:['Placa'],frase:'Ao lado da sua poltrona.'},
  {id:'chegada',nome:'Chegada e saída',icone:'door-open',tipos:['Entrada','SomEntrada','Saída','SomSaida'],frase:'O que a turma vê e ouve quando você entra ou sai.'},
  {id:'placar',nome:'Vitória e derrota',icone:'flag',tipos:['Vitória','Derrota','Reação'],frase:'O que aparece sobre você no fim da partida.'},
  {id:'brincadeiras',nome:'Brincadeiras',icone:'party-popper',tipos:['Brincadeira'],frase:'Segure numa pessoa da sala, arraste e solte para mandar.'}
]
// Um lugar por tipo no boneco: nome do espaço e ícone.
export const espacos={
  Poltrona:['Poltrona','armchair'],Companhia:['Pet','paw-print'],Acessório:['Chapéu','crown'],Lanche:['Lanche','popcorn'],
  Placa:['Placa','lightbulb'],Moldura:['Moldura','user'],Galeria:['Fundo','film'],
  Entrada:['Efeito ao chegar','door-open'],SomEntrada:['Som ao chegar','volume-2'],Saída:['Efeito ao sair','log-out'],SomSaida:['Som ao sair','volume-2'],
  Vitória:['Quando vence','trophy'],Derrota:['Quando perde','flag'],Reação:['Reação extra','party-popper'],Brincadeira:['Brincadeira','party-popper']
}
export const grupoDe=tipo=>grupos.find(g=>g.tipos.includes(tipo))
export const doGrupo=g=>itens.filter(i=>g.tipos.includes(i.tipo))
export const temAcao=i=>[...sons,...brincadeiras,...vitorias,...derrotas].includes(i.id)
export const ehSom=i=>sons.includes(i.id)

export function criarPecas({el,boneco,mao,rosto}){
  const t=(tag,textContent,className='')=>el(tag,{textContent,className})
  const icone=nome=>{
    const s=document.createElementNS('http://www.w3.org/2000/svg','svg')
    for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v)
    s.innerHTML=ICONS[nome]||''
    return s
  }
  // A moeda é uma pipoca estourada. Substitui o emoji, que muda em cada aparelho.
  const moeda=()=>{
    const s=el('i',{className:'moeda',ariaHidden:'true'})
    s.innerHTML='<svg viewBox="0 0 24 24"><path d="M7.200 20.500c-3.400 0-5.200-2.700-4-5.200C.900 13.700 1.200 9.900 4.400 9.100 3.900 5.400 7.800 3 10.600 4.700c2.200-2.900 7-2 7.800 1.500 3.200.200 4.700 4 2.500 6.300 1.700 3-.500 6.300-3.700 5.900-1.300 2.600-4.700 3.100-6.300 1.200-1 .700-2.300.900-3.700.900Z" fill="#ffe9b8"/><path d="M8.500 10.200c1.700-.900 3.200.300 3.300 1.700 1.300-1.200 3.500-.700 3.900 1-.900 2.100-2.900 1.900-3.900 1.200-1.300 1.300-3.200.900-3.900-.600-.400-1.200-.200-2.500.600-3.300Z" fill="#f2a93b"/></svg>'
    return s
  }
  const valor=(n,classe='')=>el('span',{className:'valor '+classe,ariaLabel:n+' pipocas'},moeda(),String(n))
  const btn=(texto,onclick,{classe='',ic,desligado=false,rotulo}={})=>{
    const b=el('button',{type:'button',className:'bt '+classe,onclick,disabled:desligado},ic?icone(ic):'',...[].concat(texto).map(x=>typeof x==='string'?el('span',{textContent:x}):x))
    if(rotulo)b.ariaLabel=rotulo
    return b
  }
  const imagem=i=>'url("'+new URL('../assets/loja/'+i.id+'.svg',import.meta.url)+'")'
  const fundo=i=>imagem(i)+' center/cover'
  const aro=i=>imagem(i)+' center/100% 100% no-repeat'
  function comMoldura(i){
    const foto=rosto()
    foto.classList.remove('clube-eu')
    return el('div',{className:'aro',style:'--aro:'+aro(i)},foto)
  }
  // Arte do item sozinho, para cartões e espaços.
  function arte(i){
    const caixa=el('div',{className:'arte arte--'+grupoDe(i.tipo).id,style:'--tinta:'+i.a})
    if(i.tipo==='Galeria')caixa.style.background=fundo(i)
    else if(i.tipo==='Moldura')caixa.append(comMoldura(i))
    else caixa.append(figura(i.id))
    if(ehSom(i))caixa.append(el('span',{className:'arte__som'},icone('play')))
    return caixa
  }
  // Boneco que muda de roupa sem ser recriado, para a prévia não piscar.
  function manequim(){
    const no=el('div',{className:'cine-modelo'})
    let base
    return {no,vestir(usando,estreia=false){
      const src=boneco?.()
      if(!no.firstChild||base!==src){
        base=src
        no.replaceChildren(src?el('img',{src,alt:''}):rosto())
        delete no.dataset.roupa
        no._sprite=''
      }
      const ids=Object.values(usando).filter(id=>objetos.includes(id)&&(estreia||!chegadas.includes(id))&&!despedidas.includes(id))
      vestir(no,ids,estreia)
      if(src)compor(no,src,lancheMao(usando.Lanche),mao(),cadeiraDe(ids))
    }}
  }
  return {el,t,icone,moeda,valor,btn,fundo,aro,comMoldura,arte,manequim}
}
