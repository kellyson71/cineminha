import test from 'node:test'
import assert from 'node:assert/strict'
import {stat} from 'node:fs/promises'
import {cenasPet,indiceCena,cenaPet,PALAVRAO} from '../public/core/repertorio.js'
import {memoriaPet,gatilho,pendencia,sequencia,relogioPet} from '../public/core/interacoes-pets.js'
import {escutaPet} from '../public/core/escuta-pets.js'
import {falas,situacoes,pausas} from '../public/core/falas-pets.js'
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
  const feia={id:'faseRuim',indice:15,linhas:{gato:'Que merda.'}}
  assert.equal(indiceCena(feia,'gato',false),1)
  assert.equal(indiceCena(feia,'gato',true),15)
  assert.equal(indiceCena({...feia,id:'lag'},'gato',false),undefined)
})
test('com o filtro ligado nenhum palavrão escapa, e a pausa cai dentro da frase',()=>{
  for(const id of Object.keys(falas)){
    for(const n of [0,1,4,5,13])assert.doesNotMatch(falas[id][n],PALAVRAO,id+' '+n)
    // Quem responde na conversa em dupla é o pet do amigo: sempre limpo.
    for(const c of ['pergunta','resposta'])assert.doesNotMatch(cenaPet[c].linhas[id],PALAVRAO)
    const todas=[...falas[id],...situacoes[id]]
    assert.equal(todas.length,33)
    todas.forEach((f,i)=>{assert.ok(pausas[id][i]<f.length);assert.doesNotMatch(f,/[[\]]/)})
  }
  assert.equal(new Set(Object.values(falas).flat().concat(Object.values(situacoes).flat())).size,396)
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
