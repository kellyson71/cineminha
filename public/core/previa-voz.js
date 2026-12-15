import { calibrar } from './call.js'

export function previaVoz({el,prefs,salvar,contexto,perfis}) {
  const botao=(textContent,onclick)=>el('button',{type:'button',textContent,onclick})
  const abrir=botao('Testar voz antes de entrar',()=>{
    const dialog=el('dialog',{className:'previa-voz',ariaLabel:'Teste privado de voz'})
    const texto=el('p',{role:'status',textContent:'O microfone só liga ao iniciar o teste. Ninguém na sala vai ouvir.'})
    const medidor=el('meter',{min:-75,max:0,low:-52,high:-6,optimum:-20,value:-75,ariaLabel:'Nível do microfone'})
    const opcao=(value,textContent)=>el('option',{value,textContent})
    const fonte=el('select',{ariaLabel:'Microfone'},opcao('','Microfone padrão'))
    const perfil=el('select',{ariaLabel:'Perfil de voz'},...Object.entries(perfis).map(([k,p])=>opcao(k,p.label)))
    if(perfis[prefs.voiceProfile]) perfil.value=prefs.voiceProfile
    const mudo=el('input',{type:'checkbox',checked:prefs.entryMuted})
    const calibracao=botao('Aplicar calibração',()=>{
      if(!resultado)return
      prefs.voiceProfile='custom'
      prefs.voiceSettings={...perfis[perfil.value],gate:true,threshold:resultado.threshold,hold:450}
      salvar()
      texto.textContent='Portão ajustado para '+resultado.threshold+' dB. Você pode mudar em Ajustes.'
      calibracao.hidden=true
    })
    calibracao.hidden=true
    let fluxo,tempo,reprodutor,resultado,indice=0
    function parar(){
      indice++
      clearInterval(tempo)
      fluxo?.getTracks().forEach(t=>t.stop())
      fluxo=null
      reprodutor?.stop()
      reprodutor=null
      testar.disabled=fonte.disabled=perfil.disabled=false
    }
    async function listar(){
      const lista=await navigator.mediaDevices?.enumerateDevices().catch(()=>[])||[]
      fonte.replaceChildren(opcao('','Microfone padrão'),...lista.filter(d=>d.kind==='audioinput' && d.deviceId && !['communications','default'].includes(d.deviceId)).map((d,i)=>opcao(d.deviceId,d.label||'Entrada '+(i+1))))
      fonte.value=lista.some(d=>d.deviceId===prefs.mic)?prefs.mic:''
    }
    fonte.onchange=()=>{prefs.mic=fonte.value;salvar();calibracao.hidden=true}
    perfil.onchange=()=>{prefs.voiceProfile=perfil.value;prefs.voiceSettings={...perfis[perfil.value]};salvar();calibracao.hidden=true}
    mudo.onchange=()=>{prefs.entryMuted=mudo.checked;salvar()}
    const testar=botao('Gravar e ouvir',async()=>{
      parar()
      const atual=indice
      const ac=contexto()
      calibracao.hidden=true
      testar.disabled=fonte.disabled=perfil.disabled=true
      texto.textContent='Aguardando microfone…'
      const ajustes=prefs.voiceSettings
      try {
        const stream=await navigator.mediaDevices.getUserMedia({audio:{
          deviceId:prefs.mic?{exact:prefs.mic}:undefined,channelCount:1,
          echoCancellation:ajustes.echo,noiseSuppression:ajustes.engine==='browser',autoGainControl:ajustes.agc
        }})
        if(!dialog.open || atual!==indice){stream.getTracks().forEach(t=>t.stop());return}
        fluxo=stream
        listar()
        const src=ac.createMediaStreamSource(stream),an=ac.createAnalyser()
        an.fftSize=2048
        src.connect(an)
        const buf=new Float32Array(an.fftSize), ruido=[],fala=[],partes=[]
        const grava=new MediaRecorder(stream)
        grava.ondataavailable=e=>{if(e.data.size)partes.push(e.data)}
        grava.onstop=async()=>{
          src.disconnect()
          if(indice!==atual)return
          clearInterval(tempo)
          stream.getTracks().forEach(t=>t.stop())
          testar.disabled=fonte.disabled=perfil.disabled=false
          resultado=calibrar(ruido,fala)
          calibracao.hidden=!resultado
          medidor.value=-75
          texto.textContent=resultado?'Ambiente '+resultado.piso+' dB · Voz '+resultado.voz+' dB · Limiar sugerido '+resultado.threshold+' dB.':'Pouca diferença entre voz e ambiente. Repita mais perto do microfone.'
          try{
            const audio=await ac.decodeAudioData(await new Blob(partes).arrayBuffer())
            if(atual!==indice)return
            reprodutor=ac.createBufferSource()
            reprodutor.buffer=audio
            reprodutor.connect(ac.destination)
            reprodutor.start()
          }catch{if(atual===indice)texto.textContent+=' Não foi possível ouvir a amostra.'}
        }
        grava.onerror=()=>{if(atual===indice){parar();texto.textContent='Falha ao gravar. Tente outra entrada.'}}
        grava.start()
        const inicio=performance.now()
        tempo=setInterval(()=>{
          const t=performance.now()-inicio
          an.getFloatTimeDomainData(buf)
          const db=10*Math.log10(buf.reduce((s,x)=>s+x*x,0)/buf.length+1e-10)
          medidor.value=db
          ;(t<1800?ruido:fala).push(db)
          texto.textContent=t<1800?'Fique em silêncio para medir o ambiente.':db>-4?'Volume alto. Afaste o microfone.':'Fale normalmente · '+Math.ceil((5000-t)/1000)+' s'
          if(t>=5000){clearInterval(tempo);if(grava.state==='recording')grava.stop()}
        },60)
      }catch{if(atual===indice){parar();texto.textContent='Confira a permissão e a entrada de áudio.'}}
    })
    dialog.append(el('small',{textContent:'ANTES DA CALL'}),el('h2',{textContent:'Como está sua voz?'}),
      el('label',{},'Microfone',fonte),el('label',{},'Perfil para a call',perfil),
      el('label',{},mudo,'Entrar com o microfone mudo'),medidor,texto,
      el('small',{textContent:'A amostra usa a captura do navegador antes dos filtros do Cineminha. Fique em silêncio por 2 s e fale por 3 s.'}),
      el('footer',{},botao('Voltar',()=>dialog.close()),calibracao,testar))
    document.body.append(dialog)
    dialog.onclose=()=>{parar();dialog.remove()}
    dialog.showModal()
    listar()
  })
  abrir.className='preparar-voz'
  return abrir
}
