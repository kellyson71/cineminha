// Apenas totais mensais do navegador, compartilhados pelas abas. Nenhum conteúdo.
const chave='cine.consumo.v1'
export function mes(at=Date.now()){ return new Date(at).toISOString().slice(0,7) }
export function consumo(){
  try{
    const dados=JSON.parse(localStorage.getItem(chave))
    if(dados?.mes===mes())return dados.grupos
  }catch{}
  return {}
}
export function contabilizar(path,body,r){
  try{
    const n=Number(r.headers.get('X-Cine-Redis'))
    if(!Number.isSafeInteger(n)||n<=0)return
    const api=path.split('?')[0]
    const grupo=api==='sala' ? ({aqui:'Presença e diário',canais:'Lista de salas',saiu:'Presença e diário'})[body?.op] || 'Sala'
      : api==='conta' && body?.op==='pipocas' ? 'Clube e jogos'
      : ({chat:'Chat e imagens',conta:'Conta e voz',sessoes:'Sessões',sons:'Sons',prefs:'Preferências'})[api] || 'Outros'
    const grupos=consumo()
    grupos[grupo]=(grupos[grupo]||0)+n
    localStorage.setItem(chave,JSON.stringify({mes:mes(),grupos}))
  }catch{}
}
