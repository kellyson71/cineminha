// Impostor: todo mundo recebe a mesma palavra secreta, menos o impostor. Em voz, um pergunta para o outro sobre a palavra
// (quem respondeu escolhe a quem perguntar). Quando a maioria pedir, votação secreta. Pegaram o impostor? Ele ainda pode
// chutar a palavra e roubar a vitória. Com dois impostores, uma votação por impostor; um voto errado e eles vencem.
// Mesma estrutura dos outros jogos: o host guarda tudo e manda para cada um só o que pode ver ({ im: ... }).
import { preparar, escolhas } from './core/preparar.js'
import { CATEGORIAS } from './jogos/impostor/palavras.js'
import { GERAIS, PERGUNTAS } from './jogos/impostor/perguntas.js'

const SOM = n => `jogos/coup/sons/${n}.mp3`
const SONS = ['embaralhar', 'desliza1', 'desliza2', 'desliza3', 'poe1', 'poe2', 'leque', 'carimbo', 'papel', 'vez', 'clique', 'tique']
const VOL = { embaralhar: .5, carimbo: .6, papel: .5, vez: .5, clique: .3, tique: .3 }
const SAIU_MS = 12000, HOST_MS = 10000, MIN_JOG = 3
const MODOS = {
  categoria: ['Só o tema', 'O impostor sabe o tema da palavra'],
  nada: ['Nada', 'O impostor não sabe nem o tema'],
  parecida: ['Palavra parecida', 'O impostor recebe outra palavra do mesmo tema e nem sabe que é o impostor'],
}
const PTS = { inocente: 1, impostor: 2, roubo: 3 }
const ADMIN = 'kellyson' // admin logado: um clique no logo mostra a palavra e quem é o impostor (como o mapa no Codnames)

const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n }
const embaralha = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
const sorteio = a => a[rnd(a.length)]
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {} } }
const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(o |a |um |uma |e |eh )+/, '').replace(/[^a-z0-9]+/g, ' ').trim()
function dist(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[m][n]
}
const bate = (chute, certa) => { const p = norm(chute), t = norm(certa); if (p.length < 2) return false; return p === t || p.replace(/ /g, '') === t.replace(/ /g, '') || p.replace(/s$/, '') === t.replace(/s$/, '') || dist(p, t) <= Math.floor(t.length * .2) }
// "palavra" ou "palavra: tema", uma por linha
const leExtras = txt => String(txt || '').split(/\n|;/).map(l => l.split(':')).map(([p, c]) => ({ p: (p || '').replace(/\s+/g, ' ').trim().slice(0, 40), c: (c || '').replace(/\s+/g, ' ').trim().slice(0, 30) })).filter(x => x.p.length > 1).slice(0, 200)

export function criaImpostor(ctx) {
  const { icon, toast, sysMsg, me } = ctx
  const tela = ctx.tela
  const el = (tag, props = {}, ...kids) => {
    const dados = {}, resto = {}
    for (const [k, v] of Object.entries(props)) (k.startsWith('data-') ? dados : resto)[k] = v
    const n = ctx.el(tag, resto, ...kids.flat())
    for (const [k, v] of Object.entries(dados)) n.setAttribute(k, v)
    return n
  }

  /* ================================================================ host: estado completo */
  let G = null, restaurou = false
  const ausDesde = new Map()
  const jog = k => G?.js.find(j => j.key === k)
  const ev = e => { G.ev.push({ ...e, n: ++G.evN }); if (G.ev.length > 30) G.ev.splice(0, G.ev.length - 30) }
  const novoId = () => Math.random().toString(36).slice(2, 9)
  const presentes = () => new Set(ctx.presentes())
  // quem ainda está no jogo da rodada (impostor pego sai das perguntas e da votação)
  const ativos = () => G.js.map(j => j.key).filter(k => !G.r?.pegos.includes(k))
  const soltos = () => G.r.imps.filter(k => jog(k) && !G.r.pegos.includes(k))
  const qtdImps = n => Math.max(1, Math.min(G.op.imps || (n >= 7 ? 2 : 1), Math.floor((n - 1) / 2)))

  function abrir(chamados) {
    const op = ls.get('im.op') || {}
    G = { id: novoId(), host: me.key, hostNome: me.name, fase: 'convite',
      op: { auto: [0, 5, 10, 20].includes(op.auto) ? op.auto : 10, anon: !!op.anon, chance: op.chance ?? 0, todos: op.todos === true, modo: MODOS[op.modo] ? op.modo : 'categoria', imps: [1, 2, 3].includes(op.imps) ? op.imps : 0, cats: (op.cats || []).filter(c => CATEGORIAS[c]), extras: Array.isArray(op.extras) ? op.extras : [] },
      conv: Object.fromEntries(ctx.presentes().map(k => [k, k === me.key || chamados?.includes(k) ? 'sim' : '?'])),
      js: [], r: null, rodada: 0, usadas: [], ev: [], evN: 0, seq: 0, t: Date.now() }
    sysMsg(`${me.name} abriu uma mesa de Impostor`)
    difunde()
  }
  const temaPorNome = nome => Object.keys(CATEGORIAS).find(k => norm(CATEGORIAS[k].nome) === norm(nome))
  // a palavra "parecida" do impostor: outra do mesmo tema
  function outraDoTema(cat, p) {
    const k = temaPorNome(cat)
    let lista = k ? CATEGORIAS[k].itens : G.op.extras.filter(x => norm(x.c) === norm(cat)).map(x => x.p)
    lista = lista.filter(x => norm(x) !== norm(p))
    if (!lista.length) lista = G.op.extras.map(x => x.p).filter(x => norm(x) !== norm(p))
    if (!lista.length) lista = Object.values(CATEGORIAS).flatMap(c => c.itens).filter(x => norm(x) !== norm(p))
    return sorteio(lista)
  }
  // palavras da galera primeiro (sem repetir); depois o banco, nos temas escolhidos
  function sorteiaPalavra() {
    const usadas = new Set(G.usadas)
    const extras = G.op.extras.filter(x => !usadas.has(x.p))
    let w
    if (extras.length) { const x = sorteio(extras); w = { p: x.p, cat: x.c ? (CATEGORIAS[temaPorNome(x.c)]?.nome || x.c) : 'Da galera' } }
    else {
      const cats = G.op.cats.length ? G.op.cats : Object.keys(CATEGORIAS)
      const todas = cats.flatMap(c => CATEGORIAS[c].itens.map(p => ({ p, cat: CATEGORIAS[c].nome })))
      let pool = todas.filter(x => !usadas.has(x.p))
      if (!pool.length) { G.usadas = []; pool = todas }
      w = sorteio(pool)
    }
    G.usadas.push(w.p); if (G.usadas.length > 500) G.usadas.splice(0, 100)
    return { ...w, falsa: outraDoTema(w.cat, w.p) }
  }
  function comecar() {
    if (G?.fase !== 'convite') return
    const pres = presentes()
    const ks = embaralha(Object.keys(G.conv).filter(k => G.conv[k] === 'sim' && pres.has(k)))
    if (ks.length < MIN_JOG) return toast(`Precisa de pelo menos ${MIN_JOG} pessoas.`)
    ls.set('im.op', G.op)
    G.js = ks.map(k => ({ key: k, nome: ctx.nomeDe(k), pontos: 0 }))
    sysMsg(`Impostor começou: ${G.js.map(j => j.nome).join(', ')}`)
    novaRodada()
  }
  function novaRodada() {
    if (G.js.length < MIN_JOG) return toast(`Precisa de pelo menos ${MIN_JOG} pessoas.`)
    const plano = G.plano || {}, ks = G.js.map(j => j.key)
    G.plano = {}
    const w = plano.palavra ? { p: plano.palavra, cat: 'Da sala', falsa: outraDoTema('Da sala', plano.palavra) } : sorteiaPalavra()
    const escolhido = ks.includes(plano.alvo)
    const sem = plano.alvo === 'nenhum' || (!escolhido && rnd(100) < G.op.chance)
    const ordem = embaralha(ks.filter(k => k !== plano.alvo))
    if (escolhido) ordem.unshift(plano.alvo)
    G.rodada++
    G.r = { palavra: w.p, cat: w.cat, falsa: w.falsa, modo: G.op.modo, imps: sem ? [] : ordem.slice(0, qtdImps(ks.length)), pegos: [],
      vistos: {}, perg: null, nPerg: 0, pedidos: {}, votos: {}, votacao: 0, ultVoto: null, chute: null, res: null, ganhos: {}, votosFim: null }
    G.fase = 'espia'
    ev({ t: 'inicio', rodada: G.rodada })
    difunde()
  }
  function viu(key) {
    if (G.fase !== 'espia' || !jog(key)) return
    G.r.vistos[key] = true
    const pres = presentes()
    if (G.js.every(j => G.r.vistos[j.key] || !pres.has(j.key))) return comecaPerguntas()
    difunde()
  }
  function pergunta(de, a) {
    return G.op.todos ? { de, para: null, respostas: [] } : { de, para: sorteio(a.filter(k => k !== de)) }
  }
  // O grupo fala pelo canal que preferir. Só a confirmação circula pela mesa.
  function turnoGrupo(key, d) {
    const r = G.r, p = r?.perg
    if (!G.op.todos || G.fase !== 'perguntas' || !p || d.rodada !== G.rodada || d.turno !== r.nPerg) return
    const a = ativos()
    if (d.op === 'respondi') {
      if (key === p.de || !a.includes(key) || p.respostas.includes(key)) return
      p.respostas.push(key)
      if (!a.every(k => k === p.de || p.respostas.includes(k))) return difunde()
    } else if (key !== p.de && key !== G.host) return
    r.perg = pergunta(a[(a.indexOf(p.de) + 1) % a.length], a)
    r.nPerg++
    ev({ t: 'perg', ...r.perg })
    difunde()
  }
  // A fila e a autoria ficam na mesa do anfitrião. A vista recebe só a pergunta atual.
  function caixa() {
    G.r.caixa = { fila: [], etapa: 'pergunta', textos: {}, abertas: [], historico: [] }
    G.r.nPerg = 0
    difunde()
  }
  function avancaCaixa() {
    const r = G.r, c = r.caixa
    if (c.etapa === 'pergunta') {
      c.fila = embaralha(Object.values(c.textos))
      if (!c.fila.length) return abreVotacao()
    } else if (c.etapa === 'resposta') {
      c.abertas = embaralha(Object.values(c.textos))
      c.textos = {}
      c.etapa = 'leitura'
      c.historico.push({ pergunta: c.fila[r.nPerg - 1], respostas: c.abertas })
      return difunde()
    }
    if (r.nPerg >= c.fila.length) return abreVotacao()
    r.nPerg++
    c.textos = {}; c.abertas = []; c.etapa = 'resposta'
    difunde()
  }
  function bilhete(key, d) {
    const r = G.r, c = r?.caixa
    if (!c || G.fase !== 'perguntas' || G.rodada !== d.rodada || r.nPerg !== d.turno || c.etapa !== d.etapa) return
    if (d.op === 'avancaCaixa') return key === G.host && avancaCaixa()
    const texto = String(d.txt || '').trim().replace(/\s+/g, ' ').slice(0, 140)
    if (c.etapa === 'leitura' || !ativos().includes(key) || c.textos[key] || !texto) return
    c.textos[key] = texto
    if (ativos().every(k => c.textos[k])) return avancaCaixa()
    difunde()
  }
  function comecaPerguntas() {
    G.fase = 'perguntas'
    if (G.op.anon) return caixa()
    const a = ativos(), de = sorteio(a)
    G.r.perg = pergunta(de, a)
    G.r.nPerg = 1
    ev({ t: 'perg', ...G.r.perg })
    difunde()
  }
  // quem acabou de responder escolhe a quem perguntar (não pode devolver para quem perguntou, se houver outra opção)
  const alvosDe = (key, de) => { const a = ativos().filter(k => k !== key); const sem = a.filter(k => k !== de); return sem.length ? sem : a }
  function passa(key, alvo, forca) {
    const p = G.r?.perg
    if (G.op.todos || G.fase !== 'perguntas' || !p || (key !== p.para && !forca)) return
    if (!alvosDe(p.para, p.de).includes(alvo)) return
    G.r.perg = { de: p.para, para: alvo }
    G.r.nPerg++
    ev({ t: 'perg', ...G.r.perg })
    difunde()
  }
  function sorteiaPerg(key) {
    const p = G.r?.perg
    if (G.op.todos || G.fase !== 'perguntas' || !p || (key !== p.para && key !== G.host)) return
    passa(key, sorteio(alvosDe(p.para, p.de)), true)
  }
  // pedir votação: abre quando mais da metade de quem está jogando pede
  function pede(key) {
    if (G.fase !== 'perguntas' || !ativos().includes(key)) return
    if (G.r.pedidos[key]) delete G.r.pedidos[key]; else G.r.pedidos[key] = true
    ev({ t: 'pedido', key, on: !!G.r.pedidos[key] })
    const a = ativos()
    if (a.filter(k => G.r.pedidos[k]).length > a.length / 2) return abreVotacao()
    difunde()
  }
  function abreVotacao() {
    if (G.fase !== 'perguntas') return
    G.r.prazo = null; G.fase = 'votacao'; G.r.votos = {}; G.r.pedidos = {}; G.r.votacao++
    ev({ t: 'votacao' })
    difunde()
  }
  function vota(key, alvo) {
    if (G.fase !== 'votacao' || !ativos().includes(key)) return
    if (alvo !== 'pular' && alvo !== 'nenhum' && (!ativos().includes(alvo) || alvo === key)) return
    G.r.votos[key] = alvo
    ev({ t: 'votou', key })
    const pres = presentes()
    if (ativos().filter(k => pres.has(k)).every(k => G.r.votos[k])) return apura()
    difunde()
  }
  function apura() {
    if (G.fase !== 'votacao') return
    const cont = {}
    for (const a of Object.values(G.r.votos)) cont[a] = (cont[a] || 0) + 1
    const pular = cont.pular || 0; delete cont.pular
    const max = Math.max(0, ...Object.values(cont)), topo = Object.keys(cont).filter(k => cont[k] === max)
    const acusado = max && topo.length === 1 && max > pular ? topo[0] : null
    G.r.ultVoto = { cont, pular, acusado, votos: { ...G.r.votos } }
    G.r.votos = {}
    if (!acusado) {
      G.fase = 'perguntas'
      ev({ t: 'apurou', acusado: null })
      const c = G.r.caixa
      if (c && c.etapa !== 'leitura' && ativos().every(k => c.textos[k])) return avancaCaixa()
      return difunde()
    }
    if (acusado === 'nenhum') return fimRodada(G.r.imps.length ? 'imp' : 'limpa')
    if (!G.r.imps.length) return fimRodada('injustica', acusado)
    if (!G.r.imps.includes(acusado)) return fimRodada('imp', acusado)
    G.r.pegos.push(acusado)
    G.r.chute = { key: acusado, txt: '', certo: false }
    G.fase = 'chute'
    ev({ t: 'pego', key: acusado })
    difunde()
  }
  function chuta(key, txt, desiste) {
    if (G.fase !== 'chute' || G.r.chute?.key !== key) return
    txt = desiste ? '' : String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 40)
    if (!desiste && !txt) return
    const certo = !!txt && bate(txt, G.r.palavra)
    Object.assign(G.r.chute, { txt, certo, feito: true })
    ev({ t: 'chute', key, txt, certo })
    if (certo) return fimRodada('roubou', key)
    segueOuFecha()
  }
  // depois de um impostor pego (e o chute errado): ainda tem impostor solto? Mais perguntas e outra votação
  function segueOuFecha() {
    if (!soltos().length) return fimRodada('grupo')
    G.fase = 'perguntas'
    const a = ativos(), p = G.r.perg
    if (G.op.anon) return caixa()
    if (G.op.todos) {
      G.r.perg = pergunta(a[(a.indexOf(p?.de) + 1) % a.length], a)
      G.r.nPerg++
    } else if (!p || !a.includes(p.de) || !a.includes(p.para)) G.r.perg = pergunta(sorteio(a), a)
    ev({ t: 'segue', resta: soltos().length })
    difunde()
  }
  function fimRodada(res, quem) {
    const r = G.r, g = {}
    if (res === 'grupo' || res === 'limpa') for (const j of G.js) if (!r.imps.includes(j.key)) g[j.key] = PTS.inocente
    if (res === 'imp') for (const k of r.imps) if (jog(k)) g[k] = PTS.impostor
    if (res === 'roubou') { for (const k of r.imps) if (jog(k) && !r.pegos.includes(k)) g[k] = PTS.impostor; g[quem] = PTS.roubo }
    for (const [k, p] of Object.entries(g)) { const j = jog(k); if (j) j.pontos += p }
    r.res = res; r.quem = quem || null; r.ganhos = g
    // Próxima rodada sozinha: o anfitrião pode segurar antes do fim da contagem.
    r.auto = G.op.auto && res !== 'cancelada' && G.js.length >= MIN_JOG ? Date.now() + G.op.auto * 1000 : null
    G.fase = 'resultado'
    ev({ t: 'fim', res, quem: quem || null })
    difunde()
  }
  function revanche() {
    const ant = new Set(G.js.map(j => j.key))
    G.conv = Object.fromEntries(ctx.presentes().map(k => [k, ant.has(k) || k === me.key ? 'sim' : '?']))
    Object.assign(G, { id: novoId(), fase: 'convite', js: [], r: null, rodada: 0, ev: [], evN: 0 })
    difunde()
  }
  function remove(key) {
    if (G.fase === 'convite') { if (key in G.conv) { delete G.conv[key]; difunde() } return }
    const i = G.js.findIndex(j => j.key === key)
    if (i < 0) return
    const j = G.js[i], r = G.r
    G.js.splice(i, 1)
    ausDesde.delete(key)
    ev({ t: 'saiu', key, nome: j.nome }); sysMsg(`${j.nome} saiu do Impostor`)
    if (G.fase === 'resultado' || !r) return difunde()
    delete r.vistos[key]; delete r.pedidos[key]; delete r.votos[key]
    for (const [k, a] of Object.entries(r.votos)) if (a === key) delete r.votos[k]
    if (G.js.length < MIN_JOG) return fimRodada('cancelada')
    if (G.fase === 'chute' && r.chute?.key === key) return segueOuFecha()
    if (r.imps.includes(key) && !r.pegos.includes(key) && !soltos().length) return fimRodada('fugiu', key)
    if (G.fase === 'espia') { const pres = presentes(); if (G.js.every(x => r.vistos[x.key] || !pres.has(x.key))) return comecaPerguntas(); return difunde() }
    if (r.caixa && G.fase === 'perguntas' && r.caixa.etapa !== 'leitura') {
      delete r.caixa.textos[key]
      if (ativos().every(k => r.caixa.textos[k])) return avancaCaixa()
    }
    const a = ativos(), p = r.perg
    if (p?.respostas) {
      p.respostas = p.respostas.filter(k => k !== key)
      if (p.de === key || (G.fase === 'perguntas' && a.every(k => k === p.de || p.respostas.includes(k)))) {
        const de = p.de === key ? [...G.js.slice(i), ...G.js.slice(0, i)].find(j => a.includes(j.key)).key : a[(a.indexOf(p.de) + 1) % a.length]
        r.perg = pergunta(de, a)
        r.nPerg++
        ev({ t: 'perg', ...r.perg })
      }
    } else if (p && (p.de === key || p.para === key)) { const de = a.includes(p.de) ? p.de : sorteio(a); r.perg = pergunta(de, a); ev({ t: 'perg', ...r.perg }) }
    if (G.fase === 'votacao') { const pres = presentes(); if (a.filter(k => pres.has(k)).every(k => r.votos[k])) return apura() }
    difunde()
  }
  function comando(d) {
    const r = G.r
    if (d.rodada !== G.rodada || (d.acao === 'revelar' && d.turno !== r?.nPerg)) return
    const plano = G.plano ||= {}
    if (d.acao === 'alvo' && (['', 'nenhum'].includes(d.valor) || G.conv[d.valor] === 'sim' || jog(d.valor))) plano.alvo = d.valor
    else if (d.acao === 'palavra') plano.palavra = String(d.valor || '').trim().slice(0, 40)
    else if (d.acao === 'pular' && r && G.fase !== 'resultado') return fimRodada('pulada')
    else if (G.fase !== 'perguntas') return
    else if (d.acao === 'tempo' && [0,30,60,120].includes(d.valor)) r.prazo = d.valor ? Date.now() + 1000 * d.valor : null
    else if (d.acao === 'evento') r.evento = sorteio(['Responda com uma palavra só', 'Dê uma pista sem usar a letra A', 'Responda como se fosse uma criança', 'Descreva o oposto da sua resposta'].filter(x => x !== r.evento))
    else if (d.acao === 'normal') r.evento = ''
    else if (d.acao === 'revelar' && r.caixa?.etapa === 'resposta') return avancaCaixa()
    else return
    difunde()
  }
  function hostRecebe(d, key) {
    if (!G || !key || d.id !== G.id) return
    const host = key === G.host
    switch (d.op) {
      case 'admin':
        if (key !== ADMIN) return
        if (host) { if (me.admin && key === me.key) comando(d); return }
        return ctx.validarAdmin?.(d).then(ok => { if (ok && G?.id === d.id && G.host === me.key) comando(d) })
      case 'bilhete': case 'avancaCaixa': bilhete(key, d); break
      case 'resp': if (G.fase === 'convite') { G.conv[key] = d.sim ? 'sim' : 'nao'; difunde() } break
      case 'sai': if (!host) remove(key); break
      case 'viu': viu(key); break
      case 'pulaEspia': if (host && G.fase === 'espia') comecaPerguntas(); break
      case 'respondi': case 'avancaGrupo': turnoGrupo(key, d); break
      case 'passa': passa(key, d.alvo); break
      case 'sorteia': sorteiaPerg(key); break
      case 'pede': pede(key); break
      case 'votar': if (host) abreVotacao(); break
      case 'vota': vota(key, d.alvo); break
      case 'apura': if (host) apura(); break
      case 'chuta': chuta(key, d.txt, d.desiste); break
      case 'proxima': if (host && G.fase === 'resultado') novaRodada(); break
      case 'segura': if (host && G.fase === 'resultado' && G.r) { G.r.auto = null; difunde() } break
      // Reinício rápido: nova palavra e novos impostores sem passar pela tela de convite.
      case 'reinicia': if (host && ['espia', 'perguntas', 'votacao', 'chute'].includes(G.fase)) { ev({ t: 'reiniciou' }); novaRodada() } break
      case 'zerar': if (host && G.fase === 'resultado') { G.js.forEach(j => { j.pontos = 0 }); G.rodada = 0; ev({ t: 'zerou' }); novaRodada() } break
    }
  }
  // o que cada um vê: a própria palavra (ou o aviso de impostor); o resto só no fim da rodada
  function vista(k) {
    const r = G.r, f = G.fase, fim = f === 'resultado', souJ = !!jog(k)
    let minha = null
    if (r && souJ) {
      if (!r.imps.includes(k)) minha = { palavra: r.palavra, cat: r.cat }
      else if (r.modo === 'parecida') minha = { palavra: r.falsa, cat: r.cat, imp: r.pegos.includes(k) || fim }
      else minha = { imp: true, cat: r.modo === 'categoria' ? r.cat : null }
    }
    // quem só assiste vê tudo (é divertido acompanhar), quem joga só no fim
    const aberto = fim || (r && !souJ)
    return {
      id: G.id, seq: G.seq, host: G.host, hostNome: G.hostNome, fase: f, conv: G.conv, rodada: G.rodada,
      op: { auto: G.op.auto || 0, anon: !!G.op.anon, chance: G.op.chance || 0, todos: !!G.op.todos, modo: G.op.modo, imps: G.op.imps, cats: G.op.cats, nExtras: G.op.extras.length },
      js: G.js.map(j => ({ key: j.key, nome: j.nome, pontos: j.pontos })),
      minha, nImps: r && !fim ? qtdImps(G.js.length) : r?.imps.length || 0,
      // a trapaça do admin vai só para ele, à parte (a tela só mostra se ele clicar no logo)
      espia: k === ADMIN ? { plano: G.plano || {}, palavra: r?.palavra, cat: r?.cat, falsa: r?.modo === 'parecida' ? r.falsa : null, imps: r?.imps || [],
        respostas: r?.caixa?.etapa === 'resposta' ? Object.values(r.caixa.textos) : [] } : null,
      r: r && {
        prazo: r.prazo, evento: r.evento, auto: r.auto,
        caixa: r.caixa && { etapa: r.caixa.etapa, total: r.caixa.fila.length, pergunta: r.caixa.fila[r.nPerg - 1],
          enviou: !!r.caixa.textos[k], n: Object.keys(r.caixa.textos).length, abertas: r.caixa.abertas, historico: r.caixa.historico },
        modo: r.modo, pegos: r.pegos, vistos: Object.keys(r.vistos), perg: r.perg, nPerg: r.nPerg, pedidos: Object.keys(r.pedidos),
        votaram: Object.keys(r.votos), meuVoto: r.votos[k] || null, votacao: r.votacao, ultVoto: r.ultVoto, chute: r.chute,
        res: r.res, quem: r.quem, ganhos: r.ganhos,
        palavra: aberto ? r.palavra : null, falsa: aberto && r.imps.length && r.modo === 'parecida' ? r.falsa : null, cat: aberto ? r.cat : null,
        imps: aberto ? r.imps : null,
      },
      ev: G.ev,
    }
  }
  function difunde() {
    if (!G) return
    G.seq++; G.t = Date.now()
    const pres = presentes()
    G.sucessor = G.js.map(j => j.key).find(k => k !== me.key && pres.has(k)) || [...pres].find(k => k !== me.key) || null
    ls.set('im.G', G)
    const ks = new Set([...ctx.presentes(), ...G.js.map(j => j.key), ...Object.keys(G.conv || {})])
    for (const k of ks) if (k !== me.key) ctx.sendTo(k, { im: { v: { ...vista(k), suc: G.sucessor } } })
    if (G.sucessor) ctx.sendTo(G.sucessor, { im: { bk: G } })
    aplica(vista(me.key))
  }
  function encerrar() {
    if (!G) return
    ctx.send({ im: { fim: G.id } })
    ls.set('im.G', null)
    G = null
    aplica(null)
  }
  let backup = null, hostSumiu = 0
  function assumeSePreciso() {
    if (G || !V || !backup || backup.id !== V.id || backup.sucessor !== me.key || souHost()) { hostSumiu = 0; return }
    if (ctx.presentes().includes(V.host)) { hostSumiu = 0; return }
    if (!hostSumiu) hostSumiu = Date.now()
    if (Date.now() - hostSumiu < HOST_MS) return
    const antigo = backup.host, nomeAntigo = backup.hostNome
    G = backup; backup = null; hostSumiu = 0
    G.host = me.key; G.hostNome = me.name; G.seq += 5
    sysMsg(`${nomeAntigo} caiu: ${me.name} assumiu a mesa de Impostor`)
    remove(antigo)
    if (G) difunde()
  }
  setInterval(() => {
    if (!G && !restaurou && me.key) {
      restaurou = true
      const s = ls.get('im.G')
      if (s && s.host === me.key && Date.now() - s.t < 3 * 3600e3) setTimeout(() => { if (G || (V && V.host !== me.key)) return ls.set('im.G', null); G = s; difunde() }, 3000)
    }
    assumeSePreciso()
    if (!G || G.host !== me.key) return
    if (G.fase === 'perguntas' && G.r.prazo && Date.now() >= G.r.prazo) return abreVotacao()
    if (G.fase === 'resultado' && G.r?.auto && Date.now() >= G.r.auto) {
      G.r.auto = null
      if (G.js.length >= MIN_JOG) return novaRodada()
      return difunde()
    }
    const pres = presentes(), agora = Date.now()
    const quem = G.fase === 'convite' ? Object.keys(G.conv).filter(k => k !== me.key) : G.js.map(j => j.key).filter(k => k !== me.key)
    for (const k of quem) { if (pres.has(k)) ausDesde.delete(k); else if (!ausDesde.has(k)) ausDesde.set(k, agora) }
    for (const [k, t] of ausDesde) if (agora - t > SAIU_MS) return remove(k)
  }, 1500)

  /* ================================================================ cliente */
  let V = null, ultEv = 0, dispensado = '', espiaAdmin = false
  const souAdmin = () => me.key === ADMIN && me.admin && V?.espia
  const vistos = new Set()
  const novo = k => vistos.has(k) ? false : (vistos.add(k), true)
  const souHost = () => V && V.host === me.key
  const N = k => k === me.key ? 'Você' : (V?.js.find(j => j.key === k)?.nome || ctx.nomeDe(k))
  const nome = k => k === me.key ? 'você' : N(k)
  function manda(d) {
    if (!V) return
    const m = { id: V.id, ...d }
    if (souHost()) hostRecebe(m, me.key)
    else ctx.sendTo(V.host, { im: { op: m } })
  }
  function got(d, deKey) {
    if (!d) return
    if (d.op) { if (G && G.host === me.key && (d.op.op !== 'admin' || deKey !== me.key)) hostRecebe(d.op, deKey); return }
    if (d.fim) { if (V?.id === d.fim) aplica(null); return }
    if (d.bk) { if (d.bk.host === deKey) backup = d.bk; return }
    if (d.v) {
      if (backup && backup.id === d.v.id && d.v.suc !== me.key) backup = null
      if (G && d.v.id === G.id && d.v.host !== me.key) { G = null; ls.set('im.G', null) }
      if (d.v.id === dispensado) return
      if (V && d.v.id === V.id && d.v.seq <= V.seq) return
      aplica(d.v)
    }
  }
  function aplica(v) {
    const antes = V
    if (!v || antes?.id !== v.id) estado = {}
    if (!v?.espia || antes?.id !== v.id || antes.rodada !== v.rodada) espiaAdmin = false
    if (v && (!antes || antes.id !== v.id)) ultEv = Math.max(0, ...v.ev.map(e => e.n))
    if (v?.rodada !== antes?.rodada) delete estado.palavra
    if (v?.rodada !== antes?.rodada || v?.r?.nPerg !== antes?.r?.nPerg) { delete estado.bilhete; delete estado.ideia }
    if (v?.fase !== antes?.fase) { espiaAdmin = false; rascunho = '' }
    ctx.turnoPet?.(v)
    if (v?.fase === 'fim' || v?.fase === 'resultado') ctx.premiar?.(v)
    V = v
    const evs = v ? v.ev.filter(e => e.n > ultEv) : []
    if (v) ultEv = Math.max(ultEv, ...v.ev.map(e => e.n))
    render()
    anima(evs)
  }

  /* ---------- sons ---------- */
  const buf = new Map()
  let carregando = null
  function carregaSons() {
    if (carregando) return carregando
    let ac; try { ac = ctx.audioCtx() } catch { return Promise.resolve() }
    carregando = Promise.all(SONS.map(n => fetch(SOM(n)).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(d => buf.set(n, d)).catch(() => {})))
    return carregando
  }
  function som(n, atraso = 0, vol = 1) {
    if (n === 'desliza') n = `desliza${1 + rnd(3)}`
    if (n === 'poe') n = `poe${1 + rnd(2)}`
    let ac; try { ac = ctx.audioCtx() } catch { return }
    const b = buf.get(n)
    if (!ac || !b) { carregaSons(); return }
    if (ac.state === 'suspended') ac.resume()
    const s = ac.createBufferSource(); s.buffer = b
    s.playbackRate.value = .95 + Math.random() * .1
    const g = ac.createGain(); g.gain.value = (VOL[n] ?? .55) * vol
    s.connect(g).connect(ctx.saida())
    s.start(ac.currentTime + atraso / 1000)
    s.onended = () => g.disconnect()
  }

  /* ---------- a sala de interrogatório ---------- */
  const botao = (conteudo, fn, cls = '', title = '') => { const b = el('button', { type: 'button', className: `im-btn ${cls}`, title }); b.append(...[conteudo].flat()); b.addEventListener('click', e => { e.stopPropagation(); b.blur(); som('clique'); fn(e) }); return b }
  const retrato = (k, cls = '') => el('span', { className: `im-foto ${cls}`, 'data-key': k }, ctx.pfp(k, 120, N(k)))
  const giro = k => ((([...k].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 7) - 3) * .8).toFixed(1)
  const SETA = '<svg viewBox="0 0 48 24" aria-hidden="true"><path d="M2 12h38m-9-8 9 8-9 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  let espiando = false, rascunho = '', estado = {}

  function logo(className) {
    const props = { className }
    if (souAdmin()) Object.assign(props, { type: 'button', onclick: espiar, ariaLabel: 'Mostrar ou ocultar segredo', ariaPressed: String(espiaAdmin) })
    return el(souAdmin() ? 'button' : 'span', props, el('img', { src: 'jogos/impostor/capa.webp', alt: 'Impostor' }))
  }
  function espiar() {
    if (!souAdmin()) return false
    espiaAdmin = !espiaAdmin
    ctx.logInterno?.(espiaAdmin ? 'Consulta aberta' : 'Consulta fechada')
    tela.querySelector('.prep-segredo')?.remove()
    if (espiaAdmin) tela.append(segredo())
    tela.querySelectorAll('[aria-label="Mostrar ou ocultar segredo"]').forEach(b => b.ariaPressed = String(espiaAdmin))
    return true
  }
  function ocultarSegredo() {
    if (!espiaAdmin) return
    espiaAdmin = false
    tela.querySelector('.prep-segredo')?.remove()
    tela.querySelectorAll('[aria-label="Mostrar ou ocultar segredo"]').forEach(b => b.ariaPressed = 'false')
  }
  function segredo() {
    if (!espiaAdmin || !souAdmin()) return ''
    const { imps, palavra, falsa, cat, plano, respostas } = V.espia
    const painel = el('div', { className: 'prep-segredo im-admin' },
      el('div', { className: 'im-linha' }, el('small', { textContent: 'Admin · privado' }), botao('Fechar', espiar)))
    async function agir(acao, valor = '') {
      const d = { id: V.id, op: 'admin', rodada: V.rodada, turno: V.r?.nPerg, acao, valor }
      if (!souHost()) {
        d.prova = await ctx.provarAdmin(d)
        if (!d.prova || d.id !== V?.id) return toast('Não foi possível validar o admin.')
      }
      manda(d)
    }
    if (palavra) painel.append(el('b', { textContent: imps.length ? 'Impostor · ' + imps.map(N).join(' e ') : 'Sem impostor' }),
      el('span', { textContent: palavra + ' · ' + cat + (falsa && imps.length ? ' / Falsa · ' + falsa : '') }))
    painel.append(el('small', { textContent: 'Próxima rodada' }))
    const alvos = V.js.length ? V.js.map(j => j.key) : Object.keys(V.conv).filter(k => V.conv[k] === 'sim')
    const seletor = el('select', { ariaLabel: 'Próximo impostor' },
      ...[['', 'Sorteio normal'], ['nenhum', 'Sem impostor'], ...alvos.map(k => [k, N(k)])].map(([value, textContent]) => el('option', { value, textContent })))
    seletor.value = plano.alvo || ''
    seletor.onchange = () => agir('alvo', seletor.value)
    const inp = el('input', { className: 'im-personalizar', maxLength: 40, placeholder: 'Palavra secreta', value: estado.palavra ?? plano.palavra ?? '' })
    inp.oninput = () => { estado.palavra = inp.value }
    painel.append(seletor, el('div', { className: 'im-linha' }, inp, botao('Salvar', () => { delete estado.palavra; agir('palavra', inp.value) })))
    if (plano.palavra) painel.append(el('small', { textContent: 'Agendada · ' + plano.palavra }))
    if (V.fase === 'perguntas') {
      painel.append(el('small', { textContent: 'Tempo até a votação' }),
        el('div', { className: 'im-linha' }, ...[30,60,120,0].map(t => botao(t ? t + ' s' : 'Desligar', () => agir('tempo', t)))),
        botao('Evento surpresa', () => agir('evento')))
      if (V.r.evento) painel.append(botao('Encerrar evento', () => agir('normal')))
      if (V.r.caixa?.etapa === 'resposta') painel.append(botao('Revelar respostas à sala', () => agir('revelar')), ...respostas.map(textContent => el('span', { textContent })))
    }
    if (V.r && V.fase !== 'resultado') painel.append(botao('Pular rodada', () => agir('pular'), 'im-btn--red'))
    return painel
  }

  function render() {
    tela.classList.toggle('im--on', !!V)
    ctx.onAtivo?.(!!V)
    if (!V) { tela.replaceChildren(); return }
    const ativo = document.activeElement?.matches?.('.im-chute__in, .im-personalizar, .prep textarea') ? document.activeElement : null
    const qual = ativo?.matches('.im-personalizar') ? '.im-personalizar' : ativo?.matches('textarea') ? '.prep textarea' : '.im-chute__in'
    const sel = ativo && [ativo.selectionStart, ativo.selectionEnd]
    const lateral = tela.querySelector('.im-lista')?.scrollLeft
    const historico = tela.querySelector('.im-historico')?.open
    const posicoes = ['.im-admin','.im-lista','.im-palco'].map(sel => [sel, tela.querySelector(sel)?.scrollTop])
    const scroll = tela.querySelector('.prep-conteudo')?.scrollTop
    const aba = tela.querySelector('.prep nav [aria-pressed=true]')?.textContent
    const topo = el('header', { className: 'im-topo' },
      logo('im-logo'),
      V.rodada && V.fase !== 'convite' ? el('span', { className: 'im-chip', textContent: `Rodada ${V.rodada}` }) : '',
      V.nImps > 1 && V.fase !== 'convite' ? el('span', { className: 'im-chip im-chip--red', textContent: (V.fase === 'resultado' ? '' : 'Até ') + V.nImps + ' impostores' }) : '',
      el('span', { className: 'im-grow' }),
      souHost() && ['espia', 'perguntas', 'votacao', 'chute'].includes(V.fase) ? botao([icon('refresh-cw'), 'Reiniciar'], () => manda({ op: 'reinicia' }), 'im-btn--leve im-btn--reinicia', 'Nova palavra e novos impostores agora, sem pontuar esta rodada') : '',
      souHost() ? botao(icon('x'), encerrar, 'im-btn--ic', 'Encerrar a mesa para todo mundo')
        : botao(icon('x'), () => { dispensado = V.id; aplica(null) }, 'im-btn--ic', 'Sair da mesa (só para você)'))
    let corpo
    if (V.fase === 'convite') corpo = convite()
    else if (V.fase === 'resultado') corpo = resultado()
    else corpo = mesa()
    // As animações contínuas usam o relógio da página, assim o redesenho não as reinicia.
    tela.style.setProperty('--t', (-performance.now() / 1000).toFixed(2) + 's')
    tela.replaceChildren(el('i', { className: 'im-luz' }), topo, corpo, segredo())
    ctx.hydrate(tela)
    const conteudo = tela.querySelector('.prep-conteudo')
    if (conteudo && scroll && aba === estado.aba) conteudo.scrollTop = scroll
    if (lateral && tela.querySelector('.im-lista')) tela.querySelector('.im-lista').scrollLeft = lateral
    if (historico && tela.querySelector('.im-historico')) tela.querySelector('.im-historico').open = true
    for (const [sel, y] of posicoes) if (y && tela.querySelector(sel)) tela.querySelector(sel).scrollTop = y
    const inp = tela.querySelector(qual)
    if (inp && ativo) { inp.focus(); try { inp.setSelectionRange(...sel) } catch {} }
  }

  /* ---- página inicial: tutorial + opções ---- */
  function convite() {
    const host = souHost()
    const n = ctx.presentes().filter(k => V.conv[k] === 'sim').length
    const quadro = (num, cena, rotulo) => el('div', { className: 'im-passo', style: `--d:${num * 160}ms` }, el('div', { className: `im-cena im-cena--${num}` }, ...cena), el('span', { className: 'im-passo__rot', textContent: rotulo }))
    const env = (txt, cls = '') => el('span', { className: `im-mini-env ${cls}` }, el('i', { textContent: txt }))
    const tutorial = el('div', { className: 'im-tutorial' },
      quadro(1, [env('Pizza', 'a'), env('Pizza', 'b'), env('???', 'c imp')], 'Só os inocentes recebem a palavra'),
      quadro(2, [el('span', { className: 'im-mini-rosto a' }), el('span', { className: 'im-mini-seta', innerHTML: SETA }), el('span', { className: 'im-mini-rosto b' }), el('span', { className: 'im-mini-balao', textContent: 'Tem queijo?' })], V.op.anon ? 'Cada um escreve uma pergunta. A mesa sorteia a ordem e todos respondem por escrito.' : V.op.todos ? 'Um pergunta. Todos os outros respondem e marcam “Respondi”.' : 'Perguntem uns aos outros'),
      quadro(3, [el('span', { className: 'im-mini-ficha' }, el('span', { className: 'im-mini-rosto c' })), el('span', { className: 'im-mini-carimbo', textContent: 'Impostor' })], 'Votem. Se for pego, o impostor ainda pode acertar a palavra.'))
    const limite = Math.max(1, Math.floor((n - 1) / 2))
    const efetivo = Math.min(V.op.imps || (n >= 7 ? 2 : 1), limite)
    const opcoes = el('div', {},
      escolhas(el, 'Interrogatório', [['dupla', 'Uma pessoa'], ['todos', 'Todos respondem'], ['anon', 'Anônimo']], V.op.anon ? 'anon' : V.op.todos ? 'todos' : 'dupla',
        host && (m => { G.op.anon = m === 'anon'; G.op.todos = m === 'todos'; difunde() }), V.op.anon ? 'Todos escrevem uma pergunta. A ordem é sorteada e as respostas aparecem juntas, sem nomes.' : V.op.todos ? 'Um pergunta e os demais respondem. A vez gira pela mesa.' : 'Quem responde escolhe a próxima pessoa a interrogar.'),
      escolhas(el, 'Próxima rodada automática', [[0, 'Desligada'], [5, '5 s'], [10, '10 s'], [20, '20 s']], V.op.auto || 0,
        host && (n => { G.op.auto = n; difunde() }), V.op.auto ? `No fim de cada rodada, a próxima começa sozinha em ${V.op.auto} segundos.` : 'O anfitrião começa cada rodada manualmente.'),
      escolhas(el, 'Chance de não haver impostor', [0, 10, 20, 30, 50, 100].map(n => [n, n + '%']), V.op.chance,
        host && (n => { G.op.chance = n; difunde() }), 'Se ninguém estiver blefando, escolham “Sem impostor” na votação para ganhar.'),
      escolhas(el, 'O que o impostor recebe?', Object.entries(MODOS).map(([k, [t]]) => [k, t]), V.op.modo,
        host && (m => { G.op.modo = m; difunde() }), MODOS[V.op.modo][1] + '.'),
      escolhas(el, 'Impostores', [[0, 'Automático'], [1, '1'], [2, '2'], [3, '3']], V.op.imps,
        host && (q => { G.op.imps = q; difunde() }),
        (n >= MIN_JOG ? `Com ${n} jogadores, ${efetivo} ${efetivo === 1 ? 'impostor' : 'impostores'}. ` : '') +
        (V.op.imps ? 'Dois exigem 5 jogadores e três exigem 7.' : 'No automático, são dois a partir de 7 jogadores.')))
    const temas = escolhas(el, 'Temas da partida', [['', 'Todos'], ...Object.entries(CATEGORIAS).map(([k, x]) => [k, x.nome])],
      V.op.cats.length ? V.op.cats : [''], host && (c => {
        const s = new Set(G.op.cats)
        if (!c) s.clear()
        else if (s.has(c)) s.delete(c)
        else s.add(c)
        G.op.cats = [...s]
        difunde()
      }), 'Escolha quantos quiser. Sem seleção, todos entram no sorteio.')
    const extras = host ? G.op.extras.map(x => x.c ? x.p + ': ' + x.c : x.p).join('\n') : ''
    return preparar({ ctx, V, estado, tutorial, opcoes, temas, extras, ler: leExtras, minimo: MIN_JOG,
      salvar: host && (lista => {
        G.op.extras = lista
        clearTimeout(estado.timer)
        const mesa = G
        estado.timer = setTimeout(() => { if (G === mesa && G.fase === 'convite' && souHost()) difunde() }, 600)
      }),
      responder: sim => manda({ op: 'resp', sim }), iniciar: comecar, render })
  }

  /* ---- o envelope: segure para espiar ---- */
  function envelope() {
    const m = V.minha, r = V.r
    let carta
    if (m?.imp && !m.palavra) carta = [el('small', { textContent: 'você é o' }), el('b', { className: 'im-carta__imp', textContent: 'Impostor' }), el('span', { className: 'im-carta__cat', textContent: m.cat ? `Tema: ${m.cat}` : 'Sem pista nenhuma. Blefe!' })]
    else if (m) carta = [el('small', { textContent: 'a palavra é' }), el('b', { textContent: m.palavra }), el('span', { className: 'im-carta__cat', textContent: m.imp ? 'Era a palavra errada: você é o impostor!' : `Tema: ${m.cat}` })]
    else carta = [el('small', { textContent: 'você está assistindo' }), el('b', { textContent: r?.palavra || '—' }), el('span', { className: 'im-carta__cat', textContent: r?.imps ? `Impostor: ${r.imps.map(N).join(' e ')}` : '' })]
    const box = el('div', { className: 'im-env' + (espiando ? ' aberto' : '') + (m?.imp ? ' imp' : ''), tabIndex: 0, role: 'button', title: 'Segure para ver a sua palavra' },
      el('div', { className: 'im-env__carta' }, ...carta),
      el('div', { className: 'im-env__frente' }, el('span', { className: 'im-env__selo', textContent: 'Confidencial' }), el('small', { textContent: espiando ? 'solte para esconder' : 'segure para espiar' })))
    const abre = e => { e.preventDefault(); if (espiando) return; espiando = true; box.classList.add('aberto'); som('papel', 0, .5) }
    box.addEventListener('pointerdown', abre)
    box.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') abre(e) })
    return box
  }
  const fecha = () => { if (!espiando) return; espiando = false; tela.querySelector('.im-env')?.classList.remove('aberto') }
  addEventListener('pointerup', fecha); addEventListener('pointercancel', fecha); addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') fecha() }); addEventListener('blur', fecha)

  /* ---- fichas dos suspeitos ---- */
  function ficha(j, extra = {}) {
    const r = V.r, k = j.key, p = r?.perg
    const pego = r?.pegos.includes(k), imp = extra.revela && r?.imps?.includes(k)
    const cls = ['im-ficha', k === me.key && 'eu', p?.de === k && V.fase === 'perguntas' && 'pergunta', p?.para === k && V.fase === 'perguntas' && 'responde', pego && 'pego', extra.clica && 'clica', extra.alvo && 'alvo', imp && 'imp'].filter(Boolean).join(' ')
    const f = el(extra.clica ? 'button' : 'div', { className: cls, type: 'button', 'data-key': k, style: `--giro:${giro(k)}deg` },
      el('i', { className: 'im-clipe' }),
      retrato(k),
      el('b', { className: 'im-ficha__nome', textContent: k === me.key ? 'Você' : j.nome }),
      el('span', { className: 'im-ficha__pts', textContent: `${j.pontos} pt${j.pontos === 1 ? '' : 's'}` }),
      extra.selo || '',
      pego || imp ? el('span', { className: 'im-carimbo' + (novo(`car:${V.id}:${V.rodada}:${k}:${V.fase}`) ? ' bate' : ''), textContent: 'Impostor' }) : '',
      extra.revela && r?.ganhos?.[k] ? el('span', { className: 'im-ganho', textContent: `+${r.ganhos[k]}` }) : '',
      extra.votos ? el('span', { className: 'im-alfinetes' }, ...Array.from({ length: extra.votos }, (_, i) => el('i', { style: `--i:${i}` }))) : '')
    if (extra.clica) f.addEventListener('click', () => { som('poe', 0, .7); extra.clica() })
    return f
  }
  // Três ideias do tema que a pessoa conhece. Sem tema, vão perguntas que servem para qualquer palavra.
  function ideias(clicar) {
    const k = V.minha?.cat ? temaPorNome(V.minha.cat) : null
    const lista = (k && PERGUNTAS[k]) || GERAIS
    const base = estado.ideia ??= rnd(lista.length)
    const tres = [0, 5, 10].map(i => lista[(base + i) % lista.length])
    return el('div', { className: 'im-ideias' }, el('small', { textContent: 'Ideias de pergunta' }),
      ...tres.map(q => clicar ? el('button', { type: 'button', textContent: q, onclick: () => clicar(q) }) : el('span', { textContent: q })),
      botao(icon('refresh-cw'), () => { estado.ideia = (base + 1) % lista.length; render() }, 'im-btn--ic', 'Outras ideias'))
  }
  function painelAnonimo(ativo) {
    const r = V.r, c = r.caixa, pergunta = c.etapa === 'pergunta', lendo = c.etapa === 'leitura'
    const enviar = (op, txt) => manda({ op, txt, turno: r.nPerg, rodada: V.rodada, etapa: c.etapa })
    const painel = el('div', { className: 'im-painel im-anon' },
      el('h2', { textContent: pergunta ? 'Qual é a sua pergunta?' : c.pergunta }),
      el('p', { className: 'im-painel__dica', textContent: lendo ? 'Respostas em ordem aleatória' : (pergunta ? 'A ordem será sorteada. ' : 'Todos respondem, inclusive quem perguntou. ') + c.n + ' de ' + (V.js.length - r.pegos.length) + ' enviaram' }))
    if (lendo) painel.append(el('div', { className: 'im-bilhetes' }, ...c.abertas.map(textContent => el('span', { textContent }))))
    else if (ativo && !c.enviou) {
      const inp = el('input', { className: 'im-chute__in', placeholder: pergunta ? 'Escreva uma pergunta…' : 'Sua resposta anônima…', maxLength: 140, value: estado.bilhete || '', autocomplete: 'off' })
      inp.oninput = () => { estado.bilhete = inp.value }
      const form = el('form', { className: 'im-linha' }, inp, botao('Enviar', () => form.requestSubmit(), 'im-btn--forte'))
      form.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) enviar('bilhete', inp.value) }
      painel.append(form)
      if (pergunta) painel.append(ideias(q => { estado.bilhete = q; render(); tela.querySelector('.im-anon .im-chute__in')?.focus() }))
    } else if (c.enviou) painel.append(el('b', { textContent: 'Enviado ✓' }))
    const ultima = lendo && r.nPerg === c.total
    painel.append(el('div', { className: 'im-linha' },
      souHost() && (lendo || c.n) ? botao(lendo ? ultima ? 'Abrir votação' : 'Próxima pergunta' : pergunta ? 'Sortear agora' : 'Revelar agora', () => enviar('avancaCaixa'), lendo ? 'im-btn--forte' : '') : '',
      ativo ? botao((r.pedidos.includes(me.key) ? 'Cancelar pedido' : 'Pedir votação') + ' · ' + r.pedidos.length, () => manda({ op: 'pede' })) : '',
      souHost() && !ultima ? botao('Votar agora', () => manda({ op: 'votar' })) : ''))
    return painel
  }
  function tabuleiro(fichas, painel) {
    const r = V.r
    const titulo = { espia: 'Abra seu envelope', perguntas: r.caixa ? (r.nPerg ? 'Anônimo · ' + r.nPerg + ' de ' + r.caixa.total : 'Perguntas anônimas') : 'Interrogatório · ' + r.nPerg, votacao: 'Hora de votar', chute: 'Última chance' }[V.fase]
    return el('div', { className: 'im-mesa' },
      el('aside', { className: 'im-lista' }, el('h3', { textContent: 'Suspeitos · ' + fichas.length }), ...fichas),
      el('section', { className: 'im-palco' },
        el('div', { className: 'im-caso' }, el('strong', { textContent: titulo }),
          r.prazo && V.fase === 'perguntas' ? el('b', { className: 'im-tempo', textContent: Math.max(0, Math.ceil((r.prazo - Date.now()) / 1000)) + ' s' }) : ''),
        r.evento && V.fase === 'perguntas' ? el('b', { className: 'im-evento', textContent: 'Surpresa · ' + r.evento }) : '',
        painel,
        V.fase === 'votacao' && r.caixa?.historico.length ? el('details', { className: 'im-historico' }, el('summary', { textContent: 'Rever respostas' }),
          ...r.caixa.historico.map(h => el('p', {}, el('b', { textContent: h.pergunta }), el('br'), h.respostas.join(' • ')))) : ''),
      el('div', { className: 'im-arquivo' }, envelope()))
  }
  function mesa() {
    const r = V.r, f = V.fase, eu = V.js.find(j => j.key === me.key)
    const ativo = eu && !r.pegos.includes(me.key)
    const p = r.perg
    let painel, fichas
    if (f === 'espia') {
      const viuJa = r.vistos.includes(me.key)
      fichas = V.js.map(j => ficha(j, { selo: el('span', { className: 'im-selo' + (r.vistos.includes(j.key) ? ' ok' : ''), textContent: r.vistos.includes(j.key) ? 'leu' : 'lendo…' }) }))
      painel = el('div', { className: 'im-painel' + (novo(`esp:${V.id}:${V.rodada}`) ? ' entra' : '') },
        el('p', { className: 'im-painel__t', textContent: 'Segure o envelope para ler sua pista em segredo.' }),
        el('div', { className: 'im-linha' },
          eu ? botao(viuJa ? 'Pronto ✓' : 'Já li', () => manda({ op: 'viu' }), viuJa ? 'im-btn--leve' : 'im-btn--forte', '') : '',
          el('span', { className: 'im-espera', textContent: `${r.vistos.length} de ${V.js.length} leram` }),
          souHost() ? botao('Começar assim', () => manda({ op: 'pulaEspia' }), 'im-btn--leve') : ''))
      if (eu && viuJa) painel.querySelector('.im-btn')?.setAttribute('disabled', '')
    } else if (f === 'perguntas') {
      if (r.caixa) return tabuleiro(V.js.map(j => ficha(j)), painelAnonimo(ativo))
      const grupo = !!p?.respostas, escolho = !grupo && p?.para === me.key
      const acaoGrupo = op => manda({ op, rodada: V.rodada, turno: r.nPerg })
      const respondi = p?.respostas?.includes(me.key)
      const seloGrupo = k => {
        if (!grupo || r.pegos.includes(k)) return ''
        const ok = p.respostas.includes(k)
        return el('span', { className: 'im-selo' + (ok ? ' ok' : ''), textContent: k === p.de ? 'Pergunta' : ok ? 'Respondeu ✓' : 'Responde' })
      }
      fichas = V.js.map(j => ficha(j, {
        clica: escolho && j.key !== me.key && !r.pegos.includes(j.key) && (j.key !== p.de || V.js.filter(x => !r.pegos.includes(x.key)).length <= 2) ? () => manda({ op: 'passa', alvo: j.key }) : null,
        selo: r.pedidos.includes(j.key) ? el('span', { className: 'im-selo im-selo--voto', textContent: 'quer votar' }) : seloGrupo(j.key),
      }))
      const pedi = r.pedidos.includes(me.key), nAt = V.js.filter(j => !r.pegos.includes(j.key)).length
      const precisa = Math.floor(nAt / 2) + 1
      const faixa = p ? el('div', { className: 'im-faixa' + (novo(`perg:${V.id}:${V.rodada}:${r.nPerg}`) ? ' entra' : '') },
        retrato(p.de, 'im-foto--faixa'), el('span', { className: 'im-faixa__txt' }, el('b', { textContent: N(p.de) }), el('small', { textContent: p.de === me.key ? 'pergunte para' : 'pergunta para' })),
        el('span', { className: 'im-faixa__seta', innerHTML: SETA }),
        grupo ? el('span', { className: 'im-faixa__txt' }, el('b', { textContent: 'Todos' }),
          el('small', { textContent: `${p.respostas.length} de ${nAt - 1} responderam` })) :
        el('span', { className: 'im-faixa__txt' }, el('b', { textContent: N(p.para) }), el('small', { textContent: p.para === me.key ? 'responda em voz alta' : 'responde' })), grupo ? el('span', { className: 'im-grupo' }, ...V.js.filter(j => j.key !== p.de && !r.pegos.includes(j.key)).slice(0, 3).map(j => retrato(j.key, ''))) : retrato(p.para, 'im-foto--faixa')) : ''
      const dica = grupo && ativo && p.de !== me.key ? (respondi ? 'Aguarde as outras respostas.' : 'Responda em voz alta e toque em “Respondi”.')
        : p?.de === me.key ? 'Faça uma pergunta sobre a palavra, sem entregar demais.'
        : escolho ? 'Responda em voz alta. Depois toque na ficha de quem você vai interrogar.'
        : ativo ? 'Escute com atenção. Quem está blefando?' : 'Assistindo o interrogatório.'
      painel = el('div', { className: 'im-painel' },
        faixa,
        el('p', { className: 'im-painel__dica', textContent: dica }),
        p?.de === me.key && ativo ? ideias() : '',
        el('div', { className: 'im-linha' },
          grupo && ativo && p.de !== me.key && !respondi ? botao('Respondi', () => acaoGrupo('respondi'), 'im-btn--forte') : '',
          grupo ? (p.de === me.key || souHost() ? botao('Próxima pergunta', () => acaoGrupo('avancaGrupo'), 'im-btn--leve') : '') :
          escolho || souHost() ? botao([icon('refresh-cw'), 'Sortear'], () => manda({ op: 'sorteia' }), 'im-btn--leve', 'Sorteia quem será interrogado agora') : '',
          ativo ? botao(pedi ? `Pedi votação · ${r.pedidos.length}/${precisa}` : `Pedir votação · ${r.pedidos.length}/${precisa}`, () => manda({ op: 'pede' }), pedi ? 'im-btn--forte im-btn--red' : 'im-btn--leve', 'A votação abre quando mais da metade pedir') : '',
          souHost() ? botao('Votar agora', () => manda({ op: 'votar' }), 'im-btn--leve') : ''))
    } else if (f === 'votacao') {
      const meu = r.meuVoto
      fichas = V.js.map(j => ficha(j, {
        clica: ativo && j.key !== me.key && !r.pegos.includes(j.key) ? () => manda({ op: 'vota', alvo: j.key }) : null,
        alvo: meu === j.key,
        selo: r.votaram.includes(j.key) ? el('span', { className: 'im-selo ok', textContent: 'votou' }) : '',
      }))
      const nAt = V.js.filter(j => !r.pegos.includes(j.key)).length
      painel = el('div', { className: 'im-painel im-painel--voto' + (novo(`vot:${V.id}:${V.rodada}:${r.votacao}`) ? ' entra' : '') },
        el('p', { className: 'im-painel__t' }, el('b', { textContent: 'Votação secreta.' }), ativo ? (meu ? ` Você votou em ${meu === 'pular' ? 'pular' : meu === 'nenhum' ? 'sem impostor' : N(meu)}. Dá para trocar até todos votarem.` : ' Toque na ficha de quem você acha que é o impostor.') : ' A sala está votando.'),
        el('div', { className: 'im-linha' },
          ativo ? botao('Sem impostor', () => manda({ op: 'vota', alvo: 'nenhum' }), 'im-btn--leve' + (meu === 'nenhum' ? ' im-sel' : '')) : '',
          ativo ? botao('Pular voto', () => manda({ op: 'vota', alvo: 'pular' }), 'im-btn--leve' + (meu === 'pular' ? ' im-sel' : ''), 'Se pular ganhar ou der empate, ninguém é acusado') : '',
          el('span', { className: 'im-espera', textContent: `${r.votaram.length} de ${nAt} votaram` }),
          souHost() && r.votaram.length ? botao('Apurar agora', () => manda({ op: 'apura' }), 'im-btn--leve') : ''))
    } else if (f === 'chute') {
      const c = r.chute, euPego = c?.key === me.key
      fichas = V.js.map(j => ficha(j, { votos: r.ultVoto?.cont?.[j.key] || 0 }))
      if (euPego) {
        const inp = el('input', { className: 'im-chute__in', placeholder: 'Qual é a palavra?', maxLength: 40, autocomplete: 'off', spellcheck: false, value: rascunho })
        inp.addEventListener('input', () => { rascunho = inp.value })
        const form = el('form', { className: 'im-chute' }, inp, botao('Chutar', () => form.requestSubmit(), 'im-btn--forte im-btn--red'))
        form.addEventListener('submit', e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return inp.focus(); rascunho = ''; manda({ op: 'chuta', txt: t }) })
        painel = el('div', { className: 'im-painel im-painel--chute entra' },
          el('p', { className: 'im-painel__t' }, el('b', { textContent: 'Pegaram você!' }), ' Última chance: acerte a palavra e roube a vitória.'),
          el('div', { className: 'im-linha' }, form, botao('Não sei', () => manda({ op: 'chuta', desiste: true }), 'im-btn--leve')))
      } else painel = el('div', { className: 'im-painel im-painel--chute' },
        el('p', { className: 'im-painel__t' }, retrato(c.key, 'im-foto--mini'), el('span', {}, el('b', { textContent: N(c.key) }), ' foi pego! Agora tenta adivinhar a palavra…')))
    }
    return tabuleiro(fichas, painel)
  }

  /* ---- fim da rodada: revelação e placar ---- */
  function resultado() {
    const r = V.r
    const titulo = { pulada: 'Rodada pulada', limpa: 'Todos inocentes! A sala acertou.', injustica: 'Era uma rodada sem impostor!', grupo: 'A sala pegou o impostor!', imp: V.nImps > 1 ? 'Os impostores venceram!' : 'O impostor venceu!', roubou: `${N(r.quem)} roubou a vitória!`, fugiu: 'O impostor fugiu da sala', cancelada: 'Rodada cancelada' }[r.res] || 'Fim da rodada'
    const sub = r.ultVoto?.acusado === 'nenhum' ? 'A sala votou em “Sem impostor”.' : r.res === 'imp' && r.ultVoto?.acusado ? `${r.ultVoto.acusado === me.key ? 'Você era' : `${N(r.ultVoto.acusado)} era`} inocente.`
      : r.res === 'roubou' ? `Pego, mas acertou: “${r.chute?.txt}”.`
      : r.res === 'grupo' && r.chute?.feito ? (r.chute.txt ? `O chute “${r.chute.txt}” não era a palavra.` : 'Pego e sem chute.') : r.res === 'cancelada' ? 'Gente de menos na mesa.' : ''
    const venceu = r.res === 'grupo' ? 'grupo' : ['imp', 'roubou'].includes(r.res) ? 'imp' : ''
    const revela = el('div', { className: 'im-revela' + (novo(`rev:${V.id}:${V.rodada}`) ? ' entra' : '') },
      el('div', { className: 'im-revela__carta' }, el('small', { textContent: 'a palavra era' }), el('b', { textContent: r.palavra }), el('span', { textContent: `Tema: ${r.cat}` })),
      r.falsa ? el('div', { className: 'im-revela__carta im-revela__carta--falsa' }, el('small', { textContent: 'o impostor recebeu' }), el('b', { textContent: r.falsa })) : '')
    const ord = V.js.slice().sort((a, b) => b.pontos - a.pontos)
    const votosFinais = r.ultVoto?.cont || {}
    return el('div', { className: `im-fim im-fim--${venceu || 'nada'}` },
      el('div', { className: 'im-fim__topo' }, el('b', { className: 'im-fim__t', textContent: titulo }), sub ? el('small', { className: 'im-fim__sub', textContent: sub }) : ''),
      revela,
      el('div', { className: 'im-fichas im-fichas--fim' }, ...ord.map(j => ficha(j, { revela: true, votos: votosFinais[j.key] || 0 }))),
      r.auto ? el('div', { className: 'im-auto', style: `--dur:${Math.max(1, (r.auto - Date.now()) / 1000)}s` }, el('span', {}, 'Próxima rodada em ', el('b', { textContent: Math.max(0, Math.ceil((r.auto - Date.now()) / 1000)) }), ' s'), el('i'),
        souHost() ? botao('Segurar', () => manda({ op: 'segura' }), 'im-btn--leve im-btn--mini') : '') : '',
      souHost() ? el('div', { className: 'im-linha' }, (b => { b.disabled = V.js.length < MIN_JOG; return b })(botao(V.js.length < MIN_JOG ? `Precisa de ${MIN_JOG}` : r.auto ? 'Começar já' : 'Próxima rodada', () => manda({ op: 'proxima' }), 'im-btn--forte im-btn--grande', 'Nova palavra e novos impostores')), botao('Zerar placar', () => manda({ op: 'zerar' }), 'im-btn--leve', 'Recomeça do zero com as mesmas pessoas e opções'), botao('Mudar opções', revanche, 'im-btn--leve', 'Volta para a página inicial (zera o placar)'), botao('Fechar', encerrar, 'im-btn--leve'))
        : el('small', { className: 'im-espera', textContent: `${V.hostNome} decide se tem outra rodada` }))
  }

  /* ---- efeitos ---- */
  function anima(evs) {
    for (const e of evs) {
      if (e.t === 'reiniciou') toast('Rodada reiniciada: nova palavra!', 2200)
      else if (e.t === 'zerou') toast('Placar zerado. Valendo!', 2200)
      else if (e.t === 'inicio') { espiando = false; som('embaralhar'); tela.querySelectorAll('.im-ficha').forEach((n, i) => { n.style.animationDelay = `${120 + i * 110}ms`; n.classList.add('distribui') }); tela.querySelector('.im-env')?.classList.add('chega') }
      else if (e.t === 'perg') { if (e.para === me.key || (e.respostas && e.de === me.key)) som('vez', 0, .8); else som('desliza', 0, .5) }
      else if (e.t === 'pedido') som('tique', 0, .6)
      else if (e.t === 'votacao') { som('leque'); toast('Votação aberta: quem é o impostor?', 2600) }
      else if (e.t === 'votou') som('poe', 0, .5)
      else if (e.t === 'apurou') { som('desliza'); toast('Empate ou maioria pulou: ninguém acusado. Mais perguntas!', 3200) }
      else if (e.t === 'pego') som('carimbo')
      else if (e.t === 'chute') { if (!e.certo) toast(e.txt ? `${N(e.key)} chutou “${e.txt}”. Errou!` : `${N(e.key)} não arriscou`, 3000) }
      else if (e.t === 'segue') { som('vez'); toast(`Ainda tem ${e.resta > 1 ? `${e.resta} impostores` : 'um impostor'} na sala!`, 3200) }
      else if (e.t === 'fim') { som('carimbo'); som('leque', 400) }
      else if (e.t === 'saiu') toast(`${e.nome} saiu da mesa`, 3200)
    }
  }
  ;(function loop() {
    if (V) {
      const tempo = tela.querySelector('.im-tempo')
      if (tempo) tempo.textContent = Math.max(0, Math.ceil((V.r.prazo - Date.now()) / 1000)) + ' s'
      const auto = tela.querySelector('.im-auto b')
      if (auto && V.r?.auto) auto.textContent = Math.max(0, Math.ceil((V.r.auto - Date.now()) / 1000))
      const pres = new Set(ctx.presentes())
      for (const s of tela.querySelectorAll('[data-key]')) { s.classList.toggle('caiu', !pres.has(s.dataset.key)); s.classList.toggle('fala', s.classList.contains('im-ficha') && !!ctx.falando(s.dataset.key)) }
    }
    setTimeout(loop, 400)
  })()

  function iniciar(chamados) {
    carregaSons()
    if (V && !souHost()) return toast(`Já tem uma mesa aberta (de ${V.hostNome})`)
    if (G) return toast('A mesa já está aberta')
    abrir(chamados)
  }
  window.__im = () => ({ G, V, difunde })
  return {
    espiar, ocultarSegredo, atualizarAdmin: render,
    got: (d, k) => { carregaSons(); got(d, k) }, iniciar, ativo: () => !!V,
    lider: () => !!V && souHost(),
    encerra: () => { if (G && G.host === me.key) encerrar() },
    sair: () => { if (!V) return; if (G && G.host === me.key) return encerrar(); manda({ op: 'sai' }); dispensado = V.id; aplica(null) },
    jogadores: () => !V ? [] : V.fase === 'convite' || !V.js?.length ? Object.keys(V.conv || {}).filter(k => V.conv[k] === 'sim') : V.js.map(j => j.key),
    entrouAlguem: key => { if (!G || G.host !== me.key) return; if (G.fase === 'convite' && !(key in G.conv)) { G.conv[key] = '?'; return difunde() } ctx.sendTo(key, { im: { v: vista(key) } }) },
  }
}
