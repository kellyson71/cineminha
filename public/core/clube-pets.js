// Pets: conhecer, ouvir, adotar e ajustar o quanto falam, tudo na mesma tela.
import {itens} from './pipocas.js'
import {perfilPets} from './catalogo-sala.js'
import {cenasPet} from './repertorio.js'
import {figura} from './poltronas.js'

export function criarPets(pecas,loja){
  const {el,t,icone,moeda,valor,btn,manequim}=pecas
  const {conta,possui,usando,ir}=loja
  const comigo=manequim()
  let junto=false, falas=false
  const todos=itens.filter(i=>i.tipo==='Companhia')
  const ordem=()=>todos.slice().sort((a,b)=>possui(b)-possui(a)||a.preco-b.preco)
  const atual=secao=>todos.find(i=>i.id===secao)||todos.find(usando)||ordem()[0]
  function ficha(i){
    const c=conta(), tem=possui(i), usa=usando(i), falta=i.preco-c.saldo, [jeito,faz]=perfilPets[i.id]
    const cena=el('div',{className:'cena cena--pet',style:'--tinta:'+i.a})
    if(junto){comigo.vestir({...c.usando,Companhia:i.id});cena.append(comigo.no)}
    else {
      const grande=figura(i.id)
      grande.classList.add('pet-grande')
      cena.append(grande)
    }
    const modo=el('div',{className:'segmento cena__modo',role:'group',ariaLabel:'Como ver o pet'},...[['Só o pet',false],['Comigo',true]].map(([nome,v])=>{
      const b=btn(nome,()=>{junto=v;loja.render()})
      b.ariaPressed=String(junto===v)
      return b
    }))
    cena.append(modo)
    const ouvir=(nome,o)=>btn(nome,()=>loja.ouvirPet(i.id,o,cena),{ic:'play'})
    return el('section',{className:'pet'},cena,el('div',{className:'pet__info'},
      el('div',{className:'pet__nome'},t('h2',i.nome),usa?el('span',{className:'selo selo--uso'},icone('check'),'Com você'):tem?t('span','Seu','selo'):''),
      t('p',jeito+'.','pet__jeito'),
      el('p',{className:'pet__faz'},icone('sparkles'),faz+'.'),
      el('div',{className:'ficha__acoes'},!loja.ligado()?btn('Conectando…',null,{desligado:true}):
        usa?btn('Deixar em casa',()=>loja.equipar(i),{classe:'bt--grande'}):
        tem?btn('Levar comigo',()=>loja.equipar(i),{classe:'bt--forte bt--grande'}):
        btn(falta>0?['Faltam ',moeda(),String(falta)]:['Adotar',moeda(),String(i.preco)],e=>{e.currentTarget.disabled=true;loja.comprar(i)},{classe:'bt--forte bt--grande',desligado:falta>0})),
      t('h3','Ouvir antes de escolher'),
      el('div',{className:'pet__falas'},ouvir('Quando você vence',{venceu:true}),ouvir('Quando você perde',{venceu:false}),
        ...(falas?cenasPet.map(x=>ouvir(x.nome,{cena:x.id})):[]),
        btn(falas?'Mostrar menos':'Mais '+cenasPet.length+' situações',()=>{falas=!falas;loja.render()},{classe:'bt--texto',ic:falas?'chevron-left':'chevron-right'}))))
  }
  return {
    miolo(secao){
      const i=atual(secao)
      return [ficha(i),
        el('section',{className:'fileira'},el('header',{},t('h3','Todos os pets'),t('small',todos.filter(possui).length+' de '+todos.length+' adotados','apagado')),
          el('div',{className:'grade grade--pets'},...ordem().map(p=>{
            const b=el('button',{type:'button',className:'cartao-item cartao-pet'+(usando(p)?' em-uso':''),onclick:()=>ir('Pets',p.id)},
              el('div',{className:'arte',style:'--tinta:'+p.a},figura(p.id)),
              el('span',{className:'cartao-item__pe'},t('b',p.nome),usando(p)?el('span',{className:'selo selo--uso'},icone('check'),'Com você'):possui(p)?t('span','Seu','selo'):valor(p.preco,conta().saldo<p.preco?'valor--falta':'')))
            b.ariaPressed=String(p===i)
            return b
          }))),
        loja.ajustesPets?el('section',{className:'fileira ajustes-pets'},t('h3','Como os pets se comportam'),...loja.ajustesPets()):'']
    }
  }
}
