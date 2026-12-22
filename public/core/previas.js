import {cenaPet,cenasPet} from './repertorio.js'
import {itens} from './pipocas.js'
import {pets,cadeiras,brincadeiras,sons,vitorias,derrotas} from './catalogo-sala.js'
import {assentos} from './assentos.js'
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
  voz.onended=parar
  voz.pause()
  document.querySelector('.papo .falando')?.classList.remove('falando')
  tocando?.setAttribute('aria-pressed','false')
  tocando=null
}
voz.onended=parar
document.querySelector('#parar').onclick=parar
function laboratorio(){
  criar(main,'h2','Papo de pets').id='papo'
  const palco=criar(main,'div','','papo')
  const opcoes=criar(palco,'div','','papo-opcoes')
  const elenco=itens.filter(i=>i.tipo==='Companhia')
  function selecao(nome,lista){
    const label=criar(opcoes,'label',nome)
    const select=criar(label,'select')
    for(const item of lista)criar(select,'option',item.nome).value=item.id
    select.onchange=atualizar
    return select
  }
  const cena=selecao('Situação',[{id:'dupla',nome:'Conversa em dupla'},...cenasPet.filter(c=>!['pergunta','resposta'].includes(c.id))])
  const primeiro=selecao('Seu pet',elenco),segundo=selecao('Pet do amigo',elenco)
  const busca=new URLSearchParams(location.search)
  primeiro.value=elenco.some(p=>p.id===busca.get('pet'))?busca.get('pet'):'papagaio'
  if([...cena.options].some(o=>o.value===busca.get('cena')))cena.value=busca.get('cena')
  segundo.value='capivara'
  const falantes=criar(palco,'div','','papo-elenco')
  const tocar=criar(palco,'button','▶ Ouvir conversa')
  const dica=criar(palco,'p')
  const linha=(pet,nome)=>{
    const bloco=criar(falantes,'div')
    bloco.append(figura(pet))
    const texto=criar(bloco,'div')
    criar(texto,'small',itens.find(i=>i.id===pet).nome)
    criar(texto,'span',cenaPet[nome].linhas[pet])
    return {bloco,src:'sounds/pets/'+pet+'-'+cenaPet[nome].indice+'.mp3?v=2'}
  }
  let fila
  function atualizar(){
    parar()
    const dupla=cena.value==='dupla'
    segundo.parentElement.hidden=!dupla
    falantes.replaceChildren()
    fila=dupla?[linha(primeiro.value,'pergunta'),linha(segundo.value,'resposta')]:[linha(primeiro.value,cena.value)]
    tocar.textContent=dupla?'▶ Ouvir conversa':'▶ Ouvir fala'
    dica.textContent=dupla?'Na terceira derrota seguida, um pet pede uma segunda opinião. Você também pode clicar na poltrona de um amigo com pet ou escrever “pets, conversem”.':'Escolha outro pet para ouvir a versão dele.'
  }
  atualizar()
  tocar.onclick=()=>{
    parar()
    const v=versao
    let i=0
    function proxima(){
      if(versao!==v)return
      const fala=fila[i++]
      if(!fala)return parar()
      for(const f of fila)f.bloco.classList.toggle('falando',f===fala)
      voz.src=fala.src
      voz.onended=proxima
      voz.play().catch(()=>{if(v===versao){parar();dica.textContent='Não deu para tocar. Tente novamente.'}})
    }
    proxima()
  }
}
laboratorio()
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
    if(cadeiras.includes(id)&&!assentos.includes(id))arte.append(modelo)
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
          voz.src='sounds/pets/'+id+'-'+n+'.mp3?v=2'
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
