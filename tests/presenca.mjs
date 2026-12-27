import test from 'node:test'
import assert from 'node:assert/strict'
import {nivelDe,suaviza,tempoFora,volume} from '../public/core/presenca.js'

test('silêncio não acende a luz e voz normal enche a onda',()=>{
  assert.equal(nivelDe(-70),0)
  assert.equal(nivelDe(-10),1)
  assert.ok(nivelDe(-35)>.4&&nivelDe(-35)<.8)
  const an=amp=>({fftSize:512,getFloatTimeDomainData:b=>b.fill(amp)})
  assert.equal(volume(an(0)),0)
  assert.equal(volume(an(.5)),1)
  assert.equal(volume(undefined),undefined)
})
test('sobe mais rápido do que desce',()=>assert.ok(suaviza(0,1)>1-suaviza(1,0)))
test('tempo fora da aba em minutos e horas',()=>{
  assert.deepEqual([20e3,60e3,59*60e3,60*60e3,150*60e3].map(tempoFora),['','1 min','59 min','1 h','2 h'])
})
