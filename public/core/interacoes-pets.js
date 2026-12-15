const gatilhos=[
  ['dupla',/\b(pets? conversem|conversem pets|fofoca dos pets|ainda da pra ganhar)\b/],
  ['ultima',/\b(so mais uma|ultima partida|a saideira|essa e a ultima)\b/],
  ['lag',/\b(lag|lagou|lagado|lagando|travou|ping alto|minha net caiu)\b/],
  ['confia',/\b(confia|confia em mim|pode confiar)\b/],
  ['facil',/\b(foi facil|ez|gg ez|facil demais|muito facil|easy)\b/],
  ['desculpa',/\b(foi mal|mal ai|vacilei|desculpa galera|culpa minha)\b/],
  ['equipe',/\b(bora|partiu|vamo nessa|vamos jogar)\b/]
]
export function gatilho(texto){
  if(typeof texto!=='string'||texto.length>150||/https?:/.test(texto))return
  const t=texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ')
  return gatilhos.find(([,re])=>re.test(t))?.[0]
}
export function sequencia(anterior,venceu){
  const n=venceu?Math.max(0,anterior)+1:Math.min(0,anterior)-1
  const cena=venceu&&anterior<=-2?'virada':n===3?'embalo':n===-2?'faseRuim':null
  return {n,cena}
}
// Só a decisão pendente do próprio jogador. Não guardar cartas, respostas ou mensagens.
export function pendencia(jogo,v,k){
  if(!v?.id||!k||v.cancelada||['fim','resultado','convite'].includes(v.fase))return ''
  if(!v.js?.some(j=>j.key===k&&!j.fora)&&!v.times?.[k]&&!v.jog?.[k])return ''
  const {fase:f,cur:c,r,vez}=v
  let minha=false
  switch(jogo){
    case 'coup':minha=f==='acao'&&vez===k&&v.fila!==k;break
    case 'dc':case 'db':minha=f==='jogo'&&vez===k;break
    case 'nt':minha=f==='jogo'&&vez===k&&!v.perg?.txt&&!Object.keys(v.perg?.resp||{}).length;break
    case 'du':minha=f==='lance'&&v.lei?.vez===k;break
    case 'ag':minha=f==='jogo'&&v.etapa==='dica'&&v.chefe?.[vez]===k;break
    case 'pp':minha=f==='escolha'&&v.solt===k;break
    case 'ab':minha=f==='votando'&&v.votou&&!v.votou.includes(k);break
    case 'qq':minha=f==='jogo'&&v.est==='olhando'&&!v.acertos?.[k]&&!v.passou?.includes(k);break
    case 'faixa':minha=f==='tocando'&&v.modo==='ano'&&!v.jog[k].trav;break
    case 'up':
      minha=c&&(c.quem===k?['escolhe','chute'].includes(f):f==='dicas'&&!c.enviaram.includes(k))
      break
    case 'im':
      if(!r||r.pegos?.includes(k))break
      if(f==='espia')minha=!r.vistos?.includes(k)
      if(f==='perguntas')minha=r.caixa?['pergunta','resposta'].includes(r.caixa.etapa)&&!r.caixa.enviou:
        r.perg?.respostas?r.perg.de!==k&&!r.perg.respostas.includes(k):r.perg?.para===k
  }
  return minha?[v.id,f,v.rodada,v.i,v.lote,v.perg?.n,v.lei?.hist?.length,v.feitas?.length,r?.nPerg,r?.caixa?.etapa].join(':'):''
}
export function relogioPet(avisar){
  const mesas=new Map()
  function cancelar(id){
    clearTimeout(mesas.get(id)?.timer)
    mesas.delete(id)
  }
  return {
    atualizar(id,chave){
      if(mesas.get(id)?.chave===chave)return
      cancelar(id)
      if(!chave)return
      const tempo=['du','dc','db'].includes(id)?12000:24000
      mesas.set(id,{chave,timer:setTimeout(()=>avisar(id),tempo)})
    },
    limpar(){for(const id of mesas.keys())cancelar(id)}
  }
}

// A lembrança expira na própria aba. Não recebe texto, áudio nem nomes dos amigos.
export function memoriaPet(){
  let promessa,ultima
  const limpar=()=>{promessa=ultima=undefined}
  return {
    limpar,
    frase(tipo,mesa,pet,agora){
      if(tipo==='ultima'){
        const repetiu=ultima?.pet===pet&&agora-ultima.hora<480000
        ultima={pet,hora:agora}
        if(repetiu)return 'saideira'
      }
      if(mesa&&(tipo==='confia'||tipo==='facil'))promessa={tipo,mesa,pet,hora:agora}
      return tipo
    },
    resultado(mesa,pet,venceu,agora){
      if(!promessa||promessa.mesa!==mesa)return
      const anterior=promessa
      promessa=undefined
      if(venceu||pet!==anterior.pet||agora-anterior.hora>=180000)return
      return anterior.tipo==='confia'?'confiou':'zicou'
    }
  }
}
