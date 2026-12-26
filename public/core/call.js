// Cálculos compartilhados pela prévia, diagnóstico e envio.
export const perfisVideo = {
  cinema: { nome:'Cinema', fps:30, altura:1080, teto:6000000, dica:'motion' },
  jogo: { nome:'Jogo', fps:60, altura:1080, teto:8000000, dica:'motion' },
  texto: { nome:'Apresentação', fps:12, altura:1080, teto:3200000, dica:'detail' },
  leve: { nome:'Economia', fps:24, altura:720, teto:1400000, dica:'motion' },
}
// Quem reage à rede é o próprio WebRTC. Limitar também pela banda estimada segura a estimativa embaixo.
export function tetoVideo(perfil, qualidade, total, limite) {
  const escolhido = {480:1400000,720:3500000,1080:6000000}[qualidade] || perfil.teto
  // Margem para pacotes de controle, áudio da tela e voz em cada conexão.
  const porPessoa = limite * 1e6 * .85 / Math.max(1,total) - 256000
  return Math.round(Math.max(180000, Math.min(escolhido,perfil.teto,porPessoa)))
}
// Versões que o LiveKit recebe da tela: quem não aguenta a maior cai para 720p, e só depois para 360p.
export function camadasTela(perfil, altura, limite) {
  const total = limite * 1e6 * .85 - 256000
  const baixa = Math.round(Math.min(500000,perfil.teto*.25))
  const media = altura > 720 && total >= 6e6 ? Math.round(Math.min(2200000,perfil.teto*.4)) : 0
  const camadas = [{altura:360,teto:baixa}]
  if (media) camadas.push({altura:720,teto:media})
  return {teto:Math.round(Math.min(perfil.teto,total-baixa-media)),camadas}
}
export function calibrar(silencio, fala) {
  const quantil=(xs,q)=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length*q)]
  const piso=quantil(silencio,.8), voz=quantil(fala,.85)
  if (silencio.length<8 || fala.length<12 || !Number.isFinite(piso+voz) || voz < -65 || voz-piso < 7) return null
  return { piso:Math.round(piso), voz:Math.round(voz), threshold:Math.max(-68,Math.min(-24,Math.round(piso+(voz-piso)*.32))) }
}
export function metricas(stats, antes, agora=performance.now()) {
  const m={t:agora,bytes:0,perdidos:0,recebidos:0,ocultos:0,amostras:0,faltas:0,quadros:0}
  for (const r of stats.values()) {
    if (r.type==='candidate-pair' && r.nominated && r.state==='succeeded') {
      m.rtt=Math.round(r.currentRoundTripTime*1000)
      m.banda=r.availableOutgoingBitrate
    }
    if (r.type==='outbound-rtp') {
      m.bytes+=r.bytesSent||0
      if(r.qualityLimitationReason==='cpu') m.cpu=true
    }
    if (r.type!=='inbound-rtp') continue
    if(r.kind==='audio'){
      m.jitter=Math.max(m.jitter||0,r.jitter*1000||0)
      m.ocultos+=r.concealedSamples||0
      m.amostras+=r.totalSamplesReceived||0
      m.perdidos+=r.packetsLost||0
      m.recebidos+=r.packetsReceived||0
    } else if (r.kind==='video') {
      m.faltas+=r.freezeCount||0
      m.quadros+=r.framesDecoded||0
    }
  }
  if(antes && agora>antes.t){
    const delta=k=>Math.max(0,m[k]-antes[k])
    m.upload=delta('bytes')*8000/(agora-antes.t)
    const total=delta('perdidos')+delta('recebidos')
    if(total) m.perda=100*delta('perdidos')/total
    if(delta('amostras')) m.reconstruido=100*delta('ocultos')/delta('amostras')
    m.travou=delta('faltas')>0
    m.ruim=m.travou || m.rtt>250 || m.perda>3 || m.reconstruido>5 || m.jitter>50
  }
  return m
}
export function nivelIndividual(db) {
  if(!Number.isFinite(db) || db < -54) return 1
  return 10 ** (Math.min(6,Math.max(-8,(-23-db)*.65))/20)
}
export async function detectarFala(mic) {
  const { MicVAD }=await import('../vendor/voz/silero.js')
  const base=new URL('../vendor/voz/',import.meta.url).href
  if (mic.ctx.state==='closed') return
  const detector=await MicVAD.new({
    model:'v5',baseAssetPath:base,onnxWASMBasePath:base,
    ortConfig:ort=>{
      ort.env.wasm.numThreads=1
      ort.env.wasm.wasmPaths={mjs:base+'ort.js',wasm:base+'ort-wasm-simd-threaded.wasm'}
    },
    audioContext:mic.ctx, getStream:async()=>mic.raw, resumeStream:async()=>mic.raw,
    pauseStream:async()=>{},processorType:'AudioWorklet',
    onFrameProcessed:({isSpeech})=>{
      mic.ultimaAnalise=performance.now()
      if(isSpeech>.56) mic.falaIA=mic.ultimaAnalise
    }
  })
  if(mic.ctx.state==='closed' || detector.errored) { await detector.destroy(); return }
  mic.detector=detector
}

// No WebKit, o vídeo pode não oferecer captureStream. O volume do monitor
// local não deve alterar o áudio que o restante da sala recebe.
export function capturarArquivo(v, contexto) {
  const nativo=v.captureStream || v.mozCaptureStream
  if (nativo) return {stream:nativo.call(v)}
  const canvas=document.createElement('canvas')
  const escala=Math.min(1,1920/v.videoWidth,1080/v.videoHeight)
  canvas.width=Math.max(1,Math.round(v.videoWidth*escala))
  canvas.height=Math.max(1,Math.round(v.videoHeight*escala))
  const ctx=canvas.getContext('2d',{alpha:false})
  const desenhar=()=>{if(v.readyState>=2)ctx.drawImage(v,0,0,canvas.width,canvas.height)}
  desenhar()
  const ac=contexto()
  const origem=ac.createMediaElementSource(v)
  const monitor=ac.createGain(), destino=ac.createMediaStreamDestination()
  const stream=canvas.captureStream(30)
  stream.addTrack(destino.stream.getAudioTracks()[0])
  monitor.gain.value=v.volume
  v.volume=1
  origem.connect(destino)
  origem.connect(monitor).connect(ac.destination)
  let quadro, timer
  if(v.requestVideoFrameCallback){
    const pintar=()=>{desenhar();quadro=v.requestVideoFrameCallback(pintar)}
    quadro=v.requestVideoFrameCallback(pintar)
  } else timer=setInterval(()=>{if(!v.paused)desenhar()},1000/30)
  v.addEventListener('seeked',desenhar)
  return {stream,monitor,fechar(){
    clearInterval(timer)
    if(quadro!=null)v.cancelVideoFrameCallback(quadro)
    v.removeEventListener('seeked',desenhar)
    origem.disconnect()
    monitor.disconnect()
    stream.getTracks().forEach(t=>t.stop())
  }}
}
