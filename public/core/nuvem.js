// A sala de dados continua no Trystero. Só desligamos a cópia direta depois
// de o destinatário confirmar que recebeu a faixa correspondente no LiveKit.
export async function conectarNuvem(acesso, aoReceber, aoCair, aviso, presenca=()=>{}){
  const {Room,RoomEvent,Track,LocalAudioTrack}=await import('../vendor/voz/livekit.js')
  const sala=new Room({dynacast:true,disconnectOnPageLeave:true})
  const fontes=Track.Source
  const recebidos=new Map()
  const publicados=new Map()
  let fechada=false
  function atualizar(id){
    const dados=recebidos.get(id)
    if(!dados)return
    const video=dados.get(fontes.ScreenShare)
    const som=dados.get(fontes.ScreenShareAudio)
    const voz=dados.get(fontes.Microphone)
    aoReceber(id,voz,video,som)
  }
  sala.on(RoomEvent.TrackSubscribed,(track,pub,p)=>{
    if(!recebidos.has(p.identity))recebidos.set(p.identity,new Map())
    recebidos.get(p.identity).set(pub.source,track.mediaStreamTrack)
    atualizar(p.identity)
  })
  sala.on(RoomEvent.TrackUnsubscribed,(track,pub,p)=>{
    const m=recebidos.get(p.identity)
    if(m?.get(pub.source)!==track.mediaStreamTrack)return
    m.delete(pub.source)
    atualizar(p.identity)
    if(!m.size)recebidos.delete(p.identity)
  })
  let online=true
  function pessoas(){
    const lista=new Map()
    if(!online || fechada)return lista
    for(const p of sala.remoteParticipants.values()){
      try{
        const {key}=JSON.parse(p.metadata)
        if(typeof key==='string' && key && key.length<=40)lista.set(key,p.name || key)
      }catch{}
    }
    return lista
  }
  const mudou=()=>{if(!fechada)presenca(pessoas())}
  sala.on(RoomEvent.ParticipantConnected,mudou)
  sala.on(RoomEvent.ParticipantDisconnected,mudou)
  sala.on(RoomEvent.Reconnecting,()=>{online=false;mudou()})
  sala.on(RoomEvent.Reconnected,()=>{online=true;mudou()})
  sala.on(RoomEvent.Disconnected,()=>{if(!fechada)aoCair()})
  try { await sala.connect(acesso.url,acesso.jwt) }
  catch(e){fechada=true;await sala.disconnect();throw e}
  async function limpar(item){
    item.copia.enabled=false
    try {await sala.localParticipant.unpublishTrack(item.local,true)}catch{}
    item.copia.stop()
    await item.filtro?.destroy().catch(()=>{})
  }
  function tirar(chave){
    const atual=publicados.get(chave)
    if(atual){publicados.delete(chave);limpar(atual)}
  }
  async function publicar(chave,faixa,opcoes,krisp=false,ctx){
    if(publicados.get(chave)?.original===faixa)return
    tirar(chave)
    if(!faixa || fechada)return
    const copia=faixa.clone()
    const local=chave==='voz'?new LocalAudioTrack(copia,undefined,true,ctx):copia
    const item={original:faixa,copia,local}
    publicados.set(chave,item)
    try{
      await sala.localParticipant.publishTrack(local,opcoes)
      if(publicados.get(chave)!==item)return limpar(item)
      if(krisp){
        try{
          const {KrispNoiseFilter,isKrispNoiseFilterSupported}=await import('../vendor/voz/krisp.js')
          if(!isKrispNoiseFilterSupported())throw Error()
          item.filtro=KrispNoiseFilter()
          if(publicados.get(chave)!==item)return
          await local.setProcessor(item.filtro)
          await item.filtro.setEnabled(true)
        } catch {aviso('Krisp indisponível neste navegador. Usando a captura local.')}
      }
      if(publicados.get(chave)!==item)return limpar(item)
    } catch {
      if(publicados.get(chave)===item){tirar(chave);aoCair()}
    }
  }
  return {
    id:acesso.id,atualizar,pessoas,get online(){return online},
    voz(mic,krisp){
      publicar('voz',mic?.stream.getAudioTracks()[0],{source:fontes.Microphone,dtx:true,red:true},krisp,mic?.ctx)
    },
    habilitar(on){
      const m=publicados.get('voz')
      if(m)m.copia.enabled=on
    },
    tela(stream,perfil){
      publicar('tela',stream?.getVideoTracks()[0],{source:fontes.ScreenShare,simulcast:true,
        screenShareEncoding:{maxBitrate:perfil.teto,maxFramerate:perfil.fps}})
      publicar('som',stream?.getAudioTracks()[0],{source:fontes.ScreenShareAudio,dtx:false,forceStereo:true})
    },
    fechar(){
      fechada=true
      for(const chave of publicados.keys())tirar(chave)
      recebidos.clear()
      sala.disconnect().catch(()=>{})
    }
  }
}
