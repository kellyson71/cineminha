// Portão mono no relógio de áudio. Mantém o início da palavra mesmo com a aba oculta.
class PortaVoz extends AudioWorkletProcessor {
  constructor({processorOptions:o}) {
    super()
    this.limiar=10**(o.threshold/10)
    this.espera=sampleRate*o.hold/1000
    this.buffer=new Float32Array(Math.round(sampleRate*.018))
    this.pos=0
    this.aberto=0
    this.ganho=0
    this.subir=1-Math.exp(-1/(sampleRate*.003))
    this.descer=1-Math.exp(-1/(sampleRate*.06))
  }
  process(inputs,outputs) {
    const dados=inputs[0][0], saida=outputs[0][0]
    if(!dados || !saida) return true
    let energia=0
    for(let i=0;i<dados.length;i++) energia+=dados[i]*dados[i]
    if(energia/dados.length>this.limiar) this.aberto=this.espera
    const alvo=this.aberto>0?1:0
    this.aberto=Math.max(0,this.aberto-dados.length)
    for(let i=0;i<dados.length;i++){
      this.ganho+=(alvo-this.ganho)*(alvo?this.subir:this.descer)
      saida[i]=this.buffer[this.pos]*this.ganho
      this.buffer[this.pos]=dados[i]
      this.pos=(this.pos+1)%this.buffer.length
    }
    return true
  }
}
registerProcessor('porta-voz',PortaVoz)
