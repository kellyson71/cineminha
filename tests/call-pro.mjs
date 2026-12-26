import test from 'node:test'
import assert from 'node:assert/strict'
import {entradaLiveKit} from '../api/_livekit.js'
import {perfisVideo, tetoVideo, camadasTela, metricas, calibrar} from '../public/core/call.js'

test('a calibração exige fala acima do ambiente',()=>{
  const amostras=n=>Array(20).fill(n)
  assert.equal(calibrar(amostras(-42),amostras(-39)),null)
  assert.equal(calibrar(amostras(-60),amostras(-30)).threshold,-50)
})
test('envio direto reparte o orçamento e respeita o perfil',()=>{
  assert.equal(tetoVideo(perfisVideo.cinema,'auto',3,12),3144000)
  assert.equal(tetoVideo(perfisVideo.leve,1080,1,12),1400000)
  assert.equal(tetoVideo(perfisVideo.jogo,'auto',1,12),8000000)
  assert.equal(tetoVideo(perfisVideo.cinema,'720',1,12),3500000)
})
test('a tela no LiveKit tem degrau de 720p e cabe no upload',()=>{
  assert.deepEqual(camadasTela(perfisVideo.cinema,1080,12),{teto:6000000,camadas:[{altura:360,teto:500000},{altura:720,teto:2200000}]})
  assert.deepEqual(camadasTela(perfisVideo.leve,720,12),{teto:1400000,camadas:[{altura:360,teto:350000}]})
  for(const perfil of Object.values(perfisVideo))for(const limite of [4,8,12,25,50]){
    const {teto,camadas}=camadasTela(perfil,perfil.altura,limite)
    assert.ok(camadas.every(c=>c.teto<teto))
    assert.ok(teto+camadas.reduce((s,c)=>s+c.teto,0)<=limite*850000)
  }
})
test('perdas e upload usam só a janela atual',()=>{
  const ler=(n,t,antes)=>metricas([{type:'inbound-rtp',kind:'audio',packetsLost:10+n,packetsReceived:90+19*n},
    {type:'outbound-rtp',bytesSent:1000+n*500}],antes,t)
  const m=ler(1,2000,ler(0,1000))
  assert.equal(m.perda,5)
  assert.equal(m.upload,4000)
  assert.ok(m.ruim)
})
test('credencial de mídia curta, por sala, sem administração',()=>{
  const env={LIVEKIT_URL:'wss://teste.invalid',LIVEKIT_API_KEY:'key',LIVEKIT_API_SECRET:'teste'}
  assert.equal(entradaLiveKit('',{}),null)
  assert.equal(entradaLiveKit('../',env),null)
  const {jwt,id}=entradaLiveKit('abc',env)
  const claims=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url'))
  assert.equal(claims.sub,id)
  assert.equal(claims.video.room,'cineminha-canal-abc')
  assert.equal(claims.video.roomAdmin,undefined)
  assert.equal(claims.exp-claims.nbf,615)
  assert.notEqual(id,entradaLiveKit('abc',env).id)
})
