import {itens} from './pipocas.js'
import {pets,cadeiras,brincadeiras,sons,vitorias,derrotas} from './catalogo-sala.js'
import {figura,vestir} from './poltronas.js'
import {falas,indicesFala} from './falas-pets.js'
import {efeito,somItem} from './palco.js'
const main=document.querySelector('main')
function criar(pai,tag,texto='',classe=''){
  const el=document.createElement(tag)
  el.className=classe
  el.textContent=texto
  pai.append(el)
  return el
}
const voz=new Audio()
let tocando,ac,fonte,versao=0
function parar(){
  versao++
  fonte?.stop()
  voz.pause()
  tocando?.setAttribute('aria-pressed','false')
  tocando=null
}
voz.onended=parar
document.querySelector('#parar').onclick=parar
for(const [chave,titulo,ids] of [
  ['pets','Os donos da sala',[...pets,'coruja']],['cadeiras','Poltronas',cadeiras],
  ['itens','Brincadeiras',brincadeiras],['sons','Chegadas e despedidas',sons],
  ['final','Vitórias e derrotas',[...vitorias,...derrotas]]
]){
  criar(main,'h2',titulo).id=chave
  let filtro
  if(chave==='pets'){
    filtro=criar(main,'select')
    filtro.setAttribute('aria-label','Filtrar por companheiro')
    criar(filtro,'option','Todos os pets').value=''
    filtro.onchange=()=>{
      parar()
      for(const card of grade.children)card.hidden=!!filtro.value&&card.dataset.id!==filtro.value
    }
  }
  const grade=criar(main,'section')
  for(const id of ids){
    const item=itens.find(i=>i.id===id)
    const card=criar(grade,'article')
    card.dataset.id=id
    if(filtro)criar(filtro,'option',item.nome).value=id
    card.style.setProperty('--a',item.a)
    const arte=criar(card,'div','','vitrine-arte')
    const modelo=document.createElement('div')
    modelo.className='cine-modelo'
    const base=criar(modelo,'img')
    base.src='assets/avatar1.png'
    vestir(modelo,[id])
    if(cadeiras.includes(id))arte.append(modelo)
    else arte.append(figura(id))
    criar(card,'h3',item.nome)
    criar(card,'p',item.efeito)
    if(falas[id]){
      const ordem=indicesFala(false,true).concat(indicesFala(true,true))
      ordem.forEach(n=>{
        const texto=falas[id][n]
        const rotulo=({2:'Derrota sem filtro · +18',0:'Derrota',4:'Vitória'})[n]
        if(rotulo)criar(card,'small',rotulo)
        const b=criar(card,'button',texto)
        b.onclick=()=>{
          const mesmo=b===tocando
          parar()
          if(mesmo)return
          tocando=b
          b.setAttribute('aria-pressed','true')
          voz.src='sounds/pets/'+id+'-'+n+'.mp3'
          voz.play().catch(()=>{if(tocando===b)parar()})
        }
      })
    }else if(!cadeiras.includes(id)){
      criar(card,'button',sons.includes(id)?'Ouvir':'Ver em ação').onclick=()=>{
        parar()
        ac??=new AudioContext()
        ac.resume()
        const atual=versao
        Promise.resolve(somItem(id,[ac,ac.destination])).then(src=>{
          if(versao!==atual)src?.stop()
          else fonte=src
        })
        if(sons.includes(id))return
        arte.replaceChildren(modelo)
        efeito(id,null,modelo,arte)
      }
    }
  }
}
