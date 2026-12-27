import test from 'node:test'
import assert from 'node:assert/strict'
import { ordemJogos, pareceVideo, trazVideo } from '../public/core/inicio.js'

const ids = ['coup', 'uno', 'dobro', 'ag', 'qq'], minimo = { coup: 2, uno: 2, dobro: 2, ag: 4, qq: 1 }
test('mesa aberta vem antes de tudo, mesmo que falte gente', () => {
  assert.equal(ordemJogos(ids, { abertas: ['ag'], recentes: ['uno'], destaque: 'dobro', minimo, gente: 2 })[0], 'ag')
})
test('recentes, sugestão do dia, os que cabem e só então os que precisam de mais gente', () => {
  assert.deepEqual(ordemJogos(ids, { recentes: ['dobro', 'uno'], destaque: 'qq', minimo, gente: 2 }), ['dobro', 'uno', 'qq', 'coup', 'ag'])
  assert.deepEqual(ordemJogos(ids, { recentes: ['uno'], minimo, gente: 1 }), ['qq', 'coup', 'uno', 'dobro', 'ag'])
})
test('nenhum jogo some nem repete', () => {
  assert.deepEqual(ordemJogos(ids, { abertas: ['uno'], recentes: ['uno'], destaque: 'uno', minimo, gente: 9 }).sort(), [...ids].sort())
})
test('aceita vídeo arrastado, inclusive mkv sem tipo, e recusa o resto', () => {
  assert.ok(pareceVideo({ type: '', name: 'Filme.MKV' })); assert.ok(pareceVideo({ type: 'video/mp4', name: 'x' }))
  assert.ok(!pareceVideo({ type: 'image/png', name: 'a.png' })); assert.ok(!pareceVideo({ type: '', name: 'nota.txt' }))
  assert.ok(trazVideo([{ kind: 'file', type: '' }])); assert.ok(!trazVideo([{ kind: 'string', type: 'text/plain' }, { kind: 'file', type: 'image/png' }]))
})
