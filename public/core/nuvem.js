import {camadasTela} from './call.js'

// A sala de dados continua no Trystero. Só desligamos a cópia direta depois
// de o destinatário confirmar que recebeu a faixa correspondente no LiveKit.
export async function conectarNuvem(acesso, aoReceber, aoCair, aviso, presenca=()=>{}){
  const {Room,RoomEvent,Track,LocalAudioTrack,VideoPreset}=await import('../vendor/voz/livekit.js')
  const sala=new Room({dynacast:true,disconnectOnPageLeave:true})
  const fontes=Track.Source
  const recebidos=new Map()
  const publicados=new Map()
  const faixas=new Set(), mapa=new WeakMap(), quadros=new WeakMap()
  let bytes=0, segundos=0, ultimo=performance.now(), mes=new Date().getUTCMonth()
  function tempo(){
    const agora=performance.now()
    if(mes!==new Date().getUTCMonth()){
      mes=new Date().getUTCMonth();bytes=0;segundos=0
    } else if(online)segundos+=(agora-ultimo)/1000
    ultimo=agora
  }
  async function ler(track){
    try{
      const stats=await track.getRTCStatsReport()
      if(!stats)return
      let anteriores=mapa.get(track)
      if(!anteriores){anteriores=new Map();mapa.set(track,anteriores)}
      for(const r of stats.values()){
        if(r.type!=='inbound-rtp' || !Number.isFinite(r.bytesReceived))continue
        if(r.kind==='video' && r.frameHeight)quadros.set(track.mediaStreamTrack,{h:r.frameHeight,fps:Math.round(r.framesPerSecond||0)})
        const soma=r.bytesReceived+(r.headerBytesReceived||0)
        const antes=anteriores.get(r.id)||0
        if(soma>antes){bytes+=soma-antes;anteriores.set(r.id,soma)}
      }
    }catch{}
  }
  function medicao(){
    tempo()
    const {id,inicio,assinatura}=acesso
    return {id,inicio,assinatura,bytes,segundos:Math.floor(segundos)}
  }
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
    faixas.add(track)
    if(!recebidos.has(p.identity))recebidos.set(p.identity,new Map())
    recebidos.get(p.identity).set(pub.source,track.mediaStreamTrack)
    atualizar(p.identity)
  })
  sala.on(RoomEvent.TrackUnsubscribed,(track,pub,p)=>{
    faixas.delete(track);ler(track)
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
  sala.on(RoomEvent.Reconnecting,()=>{tempo();online=false;mudou()})
  sala.on(RoomEvent.Reconnected,()=>{tempo();online=true;mudou()})
  sala.on(RoomEvent.Disconnected,()=>{if(!fechada)aoCair()})
  try { await sala.connect(acesso.url,acesso.jwt) }
  catch(e){fechada=true;await sala.disconnect();throw e}
  ultimo=performance.now()
  const timer=setInterval(()=>{tempo();for(const track of faixas)ler(track)},5000)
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
    id:acesso.id,atualizar,pessoas,medicao,get online(){return online},
    voz(mic,krisp){
      publicar('voz',mic?.stream.getAudioTracks()[0],{source:fontes.Microphone,dtx:true,red:true},krisp,mic?.ctx)
    },
    habilitar(on){
      const m=publicados.get('voz')
      if(m)m.copia.enabled=on
    },
    quadro:faixa=>quadros.get(faixa),
    tela(stream,perfil,limite=12){
      const faixa=stream?.getVideoTracks()[0]
      const {teto,camadas}=camadasTela(perfil,faixa?.getSettings().height||perfil.altura,limite)
      publicar('tela',faixa,{source:fontes.ScreenShare,simulcast:true,
        screenShareEncoding:{maxBitrate:teto,maxFramerate:perfil.fps},
        screenShareSimulcastLayers:camadas.map(c=>new VideoPreset(Math.round(c.altura*16/9),c.altura,c.teto,perfil.fps))})
      publicar('som',stream?.getAudioTracks()[0],{source:fontes.ScreenShareAudio,dtx:false,forceStereo:true})
    },
    fechar(){
      if(fechada)return
      clearInterval(timer)
      if(acesso.assinatura)navigator.sendBeacon?.('/api/sala',new Blob([JSON.stringify({op:'consumo-final',medicao:medicao()})],{type:'application/json'}))
      fechada=true
      for(const chave of publicados.keys())tirar(chave)
      recebidos.clear()
      sala.disconnect().catch(()=>{})
    }
  }
}
