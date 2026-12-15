const normal = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function combina(m,termo,tipo,eu){
  if(tipo==='minhas' && m.key!==eu)return false
  if(tipo==='midia' && !(m.gif || /https?:\/\//i.test(m.text) || Number.isFinite(m.mt)))return false
  if(tipo==='enquetes' && !m.poll)return false
  return normal([m.name,m.text,m.re?.text,...(m.poll||[])].join(' ')).includes(normal(termo.trim()))
}

export function conversa({el,icon,me,lista,mensagens,elementos,rascunho,resultado,momento}){
  const chat=document.getElementById('chat')
  const botao=(nome,arte,onclick)=>el('button',{type:'button',title:nome,ariaLabel:nome,onclick},icon(arte))
  const busca=el('input',{type:'search',placeholder:'Buscar por pessoa ou mensagem',ariaLabel:'Buscar nas mensagens carregadas'})
  const tipo=el('select',{ariaLabel:'Filtrar conversa'},...Object.entries({todas:'Tudo',minhas:'Minhas',midia:'Mídia',enquetes:'Enquetes'}).map(([value,textContent])=>el('option',{value,textContent})))
  const total=el('small',{role:'status'})
  const barra=el('div',{className:'conversa-busca',hidden:true},busca,tipo,total)
  const abrir=botao('Buscar na conversa','search',()=>alternar(barra.hidden))
  abrir.className='chat__trocar conversa-lupa'
  chat.querySelector('header').append(abrir)
  lista.before(barra)
  const recentes=el('button',{type:'button',className:'conversa-recentes',hidden:true,textContent:'Ir para as últimas mensagens ↓',onclick:()=>{alternar(false);lista.scrollTop=lista.scrollHeight;recentes.hidden=true}})
  lista.after(recentes)
  function distancia(){recentes.hidden=!barra.hidden || lista.scrollHeight-lista.scrollTop-lista.clientHeight<100}
  lista.addEventListener('scroll',distancia)
  function filtrar(){
    let n=0
    for(const m of mensagens){
      const li=elementos.get(m.id)
      if(!li)continue
      li.hidden=!barra.hidden && !combina(m,busca.value,tipo.value,me.key)
      if(!li.hidden)n++
    }
    total.textContent=n+' de '+elementos.size+' mensagens carregadas'
    distancia()
  }
  function alternar(on){
    barra.hidden=!on
    lista.classList.toggle('filtrando',on)
    abrir.setAttribute('aria-expanded',String(on))
    if(on)busca.focus()
    else {busca.value='';tipo.value='todas'}
    filtrar()
  }
  busca.oninput=tipo.onchange=filtrar
  const opcoes=el('div',{className:'conversa-atalhos',hidden:true})
  const mais=botao('Mais opções de mensagem','plus',()=>menu(opcoes.hidden))
  mais.className='chat__tool'
  const form=chat.querySelector('form')
  form.prepend(mais)
  form.before(opcoes)
  function menu(on){opcoes.hidden=!on;mais.setAttribute('aria-expanded',String(on))}
  for(const [nome,arte,gerar] of [
    ['Criar enquete','message-circle-question',()=>'/enquete Qual vamos jogar? | Impostor | Uma Palavra'],
    ['Compartilhar resultado','trophy',resultado],
    ['Marcar cena','clapperboard',momento],
  ]){
    const b=botao(nome,arte,()=>{menu(false);const texto=gerar();if(texto)rascunho(texto)})
    b.append(el('span',{textContent:nome}))
    opcoes.append(b)
  }
  chat.addEventListener('keydown',e=>{
    if(e.key==='Escape' && (!barra.hidden || !opcoes.hidden)){
      e.stopPropagation();menu(false);alternar(false)
    }
  })
  return {atualizar(){if(!barra.hidden)filtrar();else distancia()},limpar(){menu(false);alternar(false)}}
}
