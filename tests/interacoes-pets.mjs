import test from 'node:test'
import assert from 'node:assert/strict'
import {stat} from 'node:fs/promises'
import {cenasPet,indiceCena,cenaPet} from '../public/core/repertorio.js'
import {memoriaPet,gatilho,pendencia,sequencia,relogioPet} from '../public/core/interacoes-pets.js'
import {escutaPet} from '../public/core/escuta-pets.js'
import {falas} from '../public/core/falas-pets.js'
import {JOGOS} from '../public/core/jogos.js'

test('cada situação tem a voz de cada pet, com nomes de arquivo exclusivos',async()=>{
  const arquivos=new Set()
  for(const c of cenasPet)for(const id of Object.keys(falas)){
    assert.ok(c.linhas[id])
    const nome=id+'-'+c.indice+'.mp3'
    assert.ok(c.indice>=falas[id].length&&!arquivos.has(nome))
    arquivos.add(nome)
    assert.ok((await stat(new URL('../public/sounds/pets/'+nome,import.meta.url))).size>5000)
  }
  assert.equal(arquivos.size,cenasPet.length*Object.keys(falas).length)
  assert.equal(Object.keys(falas).length,12)
  assert.equal(indiceCena(cenaPet.faseRuim,'dragao',false),1)
  assert.equal(indiceCena(cenaPet.lag,'dragao',false),undefined)
})
test('expressões exigem palavras inteiras, com ou sem acento',()=>{
  for(const [txt,id] of [['Pets, conversem!','dupla'],['FOI FÁCIL','facil'],['so mais uma','ultima'],['lagou!','lag'],['Foi mal aí','desculpa'],['CONFIA','confia'],['Bora?','equipe']])assert.equal(gatilho(txt),id)
  for(const txt of ['lagosta','desconfia','laboratório','https://site.test/lag',null])assert.equal(gatilho(txt),undefined)
})
test('sequências reiniciam quando muda o vencedor',()=>{
  let n=0
  const acontecimentos=[false,false,false,true,true,true,false].map(v=>{
    const s=sequencia(n,v)
    n=s.n
    return s.cena
  })
  assert.deepEqual(acontecimentos,[null,'faseRuim',null,'virada',null,'embalo',null])
})
const estados={
  coup:{fase:'acao'},dc:{},db:{},nt:{perg:{resp:{}}},pp:{fase:'escolha',solt:'eu'},
  ag:{etapa:'dica',vez:'r',chefe:{r:'eu'},times:{eu:'r'}},
  im:{fase:'perguntas',r:{caixa:{etapa:'resposta'}}},du:{fase:'lance',lei:{vez:'eu'}},
  ab:{fase:'votando',votou:[]},faixa:{fase:'tocando',modo:'ano',jog:{eu:{}}},
  qq:{est:'olhando'},up:{fase:'dicas',cur:{quem:'a',enviaram:[]}}
}
test('as doze mesas reconhecem decisões locais, ignoram visitantes e cancelamentos',()=>{
  for(const id of Object.keys(JOGOS)){
    const v={id:'1',fase:'jogo',vez:'eu',js:[{key:'eu'}],...estados[id]}
    assert.ok(pendencia(id,v,'eu'),id)
    assert.equal(pendencia(id,v,'fora'),'')
    assert.equal(pendencia(id,{...v,cancelada:true},'eu'),'')
    assert.equal(pendencia(id,{...v,fase:'fim'},'eu'),'')
  }
})
test('a mesma vez não reinicia o relógio, jogar e sair cancelam o aviso',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const avisos=[],r=relogioPet(id=>avisos.push(id))
  r.atualizar('up','1')
  t.mock.timers.tick(12000)
  r.atualizar('up','1')
  r.atualizar('dc','1')
  r.atualizar('dc','')
  t.mock.timers.tick(12000)
  r.atualizar('up','1')
  t.mock.timers.tick(30000)
  r.atualizar('up','2')
  r.limpar()
  t.mock.timers.tick(30000)
  assert.deepEqual(avisos,['up'])
})
test('reconhecimento exige pacote local e ignora resultados após mutar',async t=>{
  const track={enabled:true,readyState:'live'}
  let instancia,avisos=0,arquivo='downloadable'
  const textos=[]
  class Rec {
    static async available(op){assert.equal(op.processLocally,true);return arquivo}
    start(f){assert.equal(f,track);assert.equal(this.processLocally,true);instancia=this}
    abort(){}
  }
  Rec.prototype.processLocally=false
  globalThis.window={SpeechRecognition:Rec}
  t.after(()=>delete globalThis.window)
  const e=escutaPet({faixa:()=>track,ouviu:s=>textos.push(s),indisponivel:()=>avisos++})
  await e.iniciar()
  assert.equal(avisos,1)
  assert.equal(instancia,undefined)
  arquivo='available'
  await e.iniciar()
  const falar=()=>instancia.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'bora'}}]})
  falar()
  track.enabled=false
  falar()
  e.parar()
  track.enabled=true
  falar()
  assert.deepEqual(textos,['bora'])
})

test('só lembra uma provocação recente do mesmo pet e da mesma mesa',()=>{
  const m=memoriaPet()
  m.frase('confia','im','gato',0)
  assert.equal(m.resultado('up','gato',false,500),undefined)
  assert.equal(m.resultado('im','gato',false,1000),'confiou')
  assert.equal(m.resultado('im','gato',false,2000),undefined)
  for(const [pet,venceu,hora] of [['gato',true,50],['papagaio',false,10],['gato',false,180000]]){
    m.frase('facil','dc','gato',0)
    assert.equal(m.resultado('dc',pet,venceu,hora),undefined)
  }
  m.frase('facil','im','gato',0)
  assert.equal(m.resultado('im','gato',false,5000),'zicou')
  assert.equal(m.frase('ultima','im','gato',0),'ultima')
  assert.equal(m.frase('ultima','im','gato',30000),'saideira')
  m.limpar()
  assert.equal(m.frase('ultima','im','gato',31000),'ultima')
})

import {pausaDaFala} from '../public/core/palco.js'
test('o balão espera a pausa antes de revelar o resto da frase',()=>{
  const pcm=new Float32Array(3000).fill(.2)
  pcm.fill(0,0,250)
  pcm.fill(0,540,600)
  pcm.fill(0,1050,1350)
  const buffer={duration:3,sampleRate:1000,getChannelData:()=>pcm}
  assert.equal(pausaDaFala(buffer,.4),1350)
  assert.equal(pausaDaFala(buffer,.8),2400)
})
