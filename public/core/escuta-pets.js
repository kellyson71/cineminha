// Usa a faixa da call e exige reconhecimento local. Sem fallback para serviços remotos.
export function escutaPet({faixa,ouviu,indisponivel}){
  let reconhecimento,versao=0,recomeco
  function parar(){
    versao++
    clearTimeout(recomeco)
    const antigo=reconhecimento
    reconhecimento=null
    antigo?.abort()
  }
  async function iniciar(){
    parar()
    const numero=versao,track=faixa()
    if(!track?.enabled||track.readyState!=='live')return
    const R=window.SpeechRecognition||window.webkitSpeechRecognition
    const falhou=()=>{
      if(numero!==versao)return
      parar()
      indisponivel()
    }
    try{
      if(!R?.available||!('processLocally' in R.prototype))return falhou()
      const status=await R.available({langs:['pt-BR'],processLocally:true})
      if(numero!==versao||faixa()!==track)return
      if(status!=='available')return falhou()
      const rec=reconhecimento=new R()
      rec.lang='pt-BR'
      rec.processLocally=true
      rec.continuous=true
      rec.interimResults=false
      rec.onresult=e=>{
        if(numero!==versao||faixa()!==track||!track.enabled)return
        for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)ouviu(e.results[i][0].transcript)
      }
      rec.onerror=e=>{if(e.error!=='no-speech')falhou()}
      rec.onend=()=>{if(numero===versao)recomeco=setTimeout(iniciar,900)}
      rec.start(track)
    }catch{falhou()}
  }
  return {iniciar,parar}
}
