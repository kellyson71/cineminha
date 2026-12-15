import {createHmac,randomBytes} from 'node:crypto'

// Entrada restrita a uma sala. O segredo e o token da conta nunca saem do servidor.
export function entradaLiveKit(canal, env=process.env, perfil) {
  const {LIVEKIT_URL:url,LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret}=env
  if (!url || !key || !secret || !/^wss:\/\//.test(url) || typeof canal!=='string' || !/^[\w-]{0,40}$/.test(canal)) return null
  const agora=Math.floor(Date.now()/1000)
  const id=randomBytes(18).toString('hex')
  const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url')
  const dados=encode({alg:'HS256',typ:'JWT'})+'.'+encode({
    iss:key,sub:id,
    ...(perfil ? {name:String(perfil.nome||perfil.key).slice(0,24),metadata:JSON.stringify({key:perfil.key})} : {}),
    nbf:agora-15,exp:agora+600,
    video:{roomJoin:true,room:'cineminha-'+(canal?'canal-'+canal:'principal'),canSubscribe:true,canPublish:true,canPublishData:false,
      canPublishSources:['microphone','screen_share','screen_share_audio']}
  })
  return {id,url,jwt:dados+'.'+createHmac('sha256',secret).update(dados).digest('base64url')}
}
