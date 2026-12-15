const rotulos={
  comandos:['Comandos',1,''],trafego:['Tráfego do Redis',1e9,'GB'],
  espaco:['Armazenamento atual',1e6,'MB'],
  segundos:['Conexão WebRTC',60,'min'],bytes:['Dados recebidos',1e9,'GB']
}
const formatar=(v,d=2)=>v.toLocaleString('pt-BR',{maximumFractionDigits:d})
const data=ts=>new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
export function painelCotas({el,api,token,toast}){
  const t=(tag,textContent,props={})=>el(tag,{textContent,...props})
  const btn=(nome,onclick)=>t('button',nome,{type:'button',onclick})
  const janela=el('dialog',{className:'cotas',ariaLabel:'Consumo da turma'})
  const miolo=el('div',{className:'cotas-miolo'})
  const status=t('p','',{role:'status'})
  const atualizar=btn('Atualizar',()=>consultar())
  const fechar=btn('Fechar',()=>janela.close())
  janela.append(el('header',{},el('div',{},t('small','ADMIN  /  PLANO GRATUITO'),t('h2','Consumo da turma')),atualizar,fechar),status,miolo)
  document.body.append(janela)
  let anterior
  function linha(k,{usado,limite,referencia}){
    const [nome,fator,un]=rotulos[k]
    const fmt=n=>formatar(n/fator,un==='GB'?6:2)+' '+un
    const ratio=usado/limite
    const cor=ratio>=.95?'alto':ratio>=.8?'medio':'ok'
    const info=k==='espaco'?'Redis INFO':referencia?'Referência de '+data(referencia)+' + medições':k==='comandos'?'Contagem do site':'Estimativa do site'
    return el('div',{className:'cota-linha '+cor},
      el('div',{},t('strong',nome),t('b',ratio>=1?'Limite atingido':formatar(ratio*100,1)+'%')),
      t('p',fmt(usado)+' de '+fmt(limite)),el('progress',{value:Math.min(1,ratio),max:1,ariaLabel:nome}),
      t('span','Restam '+fmt(Math.max(0,limite-usado))),t('small',info))
  }
  function exibir(r){
    const d=r.dados
    const grupo=(nome,ids,url)=>el('section',{},
      el('div',{className:'cota-topo'},t('h3',nome),t('a','Painel oficial ↗',{href:url,target:'_blank',rel:'noopener noreferrer'})),
      ...ids.filter(k=>d[k]||k==='espaco'&&r.espaco).map(k=>linha(k,d[k]||r.espaco)))
    const form=el('form',{})
    const campos=[]
    for(const k of Object.keys(d)){
      const [nome,fator,un]=rotulos[k]
      const input=el('input',{type:'number',step:'any',min:0,max:2*d[k].limite/fator,placeholder:'Manter'})
      campos.push({k,input,fator})
      form.append(el('label',{},nome+' '+un,input))
    }
    form.append(t('button','Salvar referência',{type:'submit'}))
    form.onsubmit=e=>{
      e.preventDefault()
      const base={mes:r.mes}
      for(const {k,input,fator} of campos)if(input.value!=='')base[k]=Math.round(input.valueAsNumber*fator)
      if(Object.keys(base).length>1)consultar(base)
    }
    const mes=new Date(r.mes+'-01T12:00:00Z').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})
    status.textContent=mes+' · Todas as salas · Atualizado em '+data(r.lido)
    const parcial=r.inicio>Date.parse(r.mes+'-01T00:05:00Z') && Object.values(d).some(v=>!v.referencia)
    miolo.replaceChildren(
      t('p',(parcial?'Mês parcial. ':'')+'Contagem desde '+data(r.inicio)+'. O saldo é estimado. Confira o uso anterior e os arredondamentos nos painéis oficiais.'),
      el('div',{className:'cotas-grade'},grupo('Upstash Redis',['comandos','trafego','espaco'],'https://vercel.com/teste701s-projects/~/stores/integration/store_dQcct32h4RdBJzu4'),grupo('LiveKit',['segundos','bytes'],'https://cloud.livekit.io/')),
      t('p','Avisos em 80% e 95%. Em 100%, a sala usa conexão direta. Sem Redis, o chat da sala fica temporário e a loja fica indisponível. Armazenamento não renova com o mês.'),
      el('details',{},t('summary','Atualizar com os totais oficiais'),t('p','Informe o acumulado do mês, sem somar o valor exibido. Cada campo preenchido passa a ser o ponto de partida para novas medições.'),form))
  }
  async function consultar(base){
    if(!token() || atualizar.disabled)return
    atualizar.disabled=true
    status.textContent='Consultando o consumo da turma…'
    try{
      const r=await api('conta',{method:'POST',body:{op:'cotas',tok:token(),base}})
      if(!janela.open || !token())return
      if(!r?.dados){
        status.textContent='Sem leitura do servidor.'+(anterior?' Última leitura em '+data(anterior.lido):'')
        return
      }
      anterior={...r,lido:Date.now()}
      exibir(anterior)
      if(base)toast('Referência atualizada')
    }finally{atualizar.disabled=false}
  }
  let timer
  janela.addEventListener('close',()=>clearInterval(timer))
  return ()=>{
    if(!token())return
    if(!janela.open){
      janela.showModal()
      timer=setInterval(()=>{
        if(!document.hidden && !miolo.querySelector('details[open]'))consultar()
      },60000)
    }
    consultar()
  }
}
