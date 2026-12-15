import test from 'node:test'
import assert from 'node:assert/strict'
import { audiblePeers, streamHealth, VOICE_PROFILES } from '../public/audio-settings.js'

const stream = track => ({srcObject:{getAudioTracks:()=>[track]}})
test('uma voz por identidade, com troca ao mutar ou desconectar',()=>{
  const peers=new Map([['a',{key:'otavio'}],['b',{key:'otavio'}],['c',{key:'g:kel'}]])
  const b={}
  const sources=new Map([['a',stream({})],['b',stream(b)],['c',stream({})]])
  const saidas=()=>[...audiblePeers(peers,sources,'kellyson')]
  assert.deepEqual(saidas(),['b','c'])
  peers.get('a').speaking=true
  assert.deepEqual(saidas(),['a','c'])
  peers.get('a').muted=true
  assert.deepEqual(saidas(),['b','c'])
  b.muted=true
  assert.deepEqual(saidas(),['c'])
  b.muted=false
  b.readyState='ended'
  assert.deepEqual(saidas(),['c'])
  peers.delete('b')
  peers.get('a').muted=false
  assert.deepEqual(saidas(),['a','c'])
})
test('não toca a própria voz, voz sem apresentação, de saída ou de quem só joga',()=>{
  const peers=new Map([['a',{key:'eu'}],['b',{key:'outro',soJogar:true}],['c',{key:'saiu',saindo:true}]])
  const sources=new Map(['a','b','c','d'].map(id=>[id,stream({})]))
  assert.equal(audiblePeers(peers,sources,'eu').size,0)
})
test('adaptação tolera FPS ausente e telas estáticas, reage a perdas e congelamento',()=>{
  const a={recv:10,lost:0,freeze:0}, b={recv:110,lost:0,freeze:0}
  assert.equal(streamHealth(a,b,true).poor,false)
  assert.equal(streamHealth(a,{...b,fps:3},false).poor,false)
  assert.equal(streamHealth(a,{...b,fps:15},true).poor,true)
  assert.equal(streamHealth(a,{...b,lost:8},false).poor,true)
  assert.equal(streamHealth(a,{...b,freeze:1},false).poor,true)
  assert.equal(streamHealth(a,a,false).good,false)
})
test('o perfil forte evita ganho automático e o nativo usa supressão do navegador',()=>{
  assert.equal(VOICE_PROFILES.strong.agc,false)
  assert.equal(VOICE_PROFILES.native.engine,'browser')
})
