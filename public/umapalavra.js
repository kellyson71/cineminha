// Uma Palavra: jogo cooperativo de dicas. Quem adivinha escolhe um número de 1 a 5 sem ver a carta; os outros veem a
// palavra e escrevem, em segredo, uma dica de uma palavra só (duas cada, com 3 jogadores). Dicas repetidas se anulam
// sozinhas; na revisão qualquer um risca mais alguma. Quem adivinha vê só as que sobraram e chuta ou passa.
// Acertou: a carta fica. Passou: perde a carta. Errou: perde a carta e mais uma do monte. Monte de 13 cartas.
// Mesma estrutura dos outros jogos: o host guarda tudo e manda para cada um só o que pode ver ({ up: ... }).
import { PALAVRAS, NOTAS } from './jogos/umapalavra/cartas.js'

const SOM = n => `jogos/coup/sons/${n}.mp3`
const SONS = ['embaralhar', 'desliza1', 'desliza2', 'desliza3', 'poe1', 'poe2', 'leque', 'carimbo', 'papel', 'vez', 'clique', 'tique']
const VOL = { embaralhar: .5, carimbo: .6, papel: .5, vez: .5, clique: .3, tique: .3 }
const SAIU_MS = 12000, HOST_MS = 10000, MIN_JOG = 3, TOTAL = 13
const ADMIN = 'kellyson' // admin logado: um clique no logo mostra a carta quando é ele quem adivinha (como o mapa no Codnames)
const CORES = ['#ff8f8f', '#ffc46b', '#8fe3a1', '#8fd0ff', '#d6a8ff']

const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n }
const embaralha = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {} } }
// comparar dicas e chutes: sem acento, sem maiúscula, sem plural simples
const plano = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const radical = t => { let w = plano(t); if (w.length > 3) w = w.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ns$/, 'm').replace(/([rzs])es$/, '$1').replace(/s$/, ''); return w }
function dist(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[m][n]
}
const bate = (chute, certa) => { const p = radical(chute), t = radical(certa); return p.length > 1 && (p === t || dist(p, t) <= Math.floor(t.length * .15)) }
const umaPalavra = t => String(t || '').trim().split(/\s+/)[0].slice(0, 24)
const leExtras = txt => String(txt || '').split(/[\n,;]/).map(p => p.replace(/\s+/g, ' ').trim().slice(0, 30)).filter(p => p.length > 1).slice(0, 100)

export function criaUmaPalavra(ctx) {
  const { icon, toast, sysMsg, me } = ctx
  const tela = ctx.tela
  const el = (tag, props = {}, ...kids) => {
    const dados = {}, resto = {}
    for (const [k, v] of Object.entries(props)) (k.startsWith('data-') ? dados : resto)[k] = v
    const n = ctx.el(tag, resto, ...kids.flat())
    for (const [k, v] of Object.entries(dados)) n.setAttribute(k, v)
    return n
  }
  let reforco = []
  import('./jogos/impostor/palavras.js').then(m => { reforco = Object.values(m.CATEGORIAS).flatMap(c => c.itens).filter(p => !p.includes(' ')) }).catch(() => {})

  /* ================================================================ host: estado completo */
  let G = null, restaurou = false
  const ausDesde = new Map()
  const jog = k => G?.js.find(j => j.key === k)
  const ev = e => { G.ev.push({ ...e, n: ++G.evN }); if (G.ev.length > 30) G.ev.splice(0, G.ev.length - 30) }
  const novoId = () => Math.random().toString(36).slice(2, 9)
  const presentes = () => new Set(ctx.presentes())
  const dicadores = () => G.js.map(j => j.key).filter(k => k !== G.cur?.quem)
  const presentesQue = ks => { const p = presentes(); return ks.filter(k => p.has(k)) }

  function abrir(chamados) {
    const op = ls.get('up.op') || {}
    G = { id: novoId(), host: me.key, hostNome: me.name, fase: 'convite', op: { extras: Array.isArray(op.extras) ? op.extras : [] },
      conv: Object.fromEntries(ctx.presentes().map(k => [k, k === me.key || chamados?.includes(k) ? 'sim' : '?'])),
      js: [], vez: 0, monte: [], feitas: [], cur: null, ev: [], evN: 0, seq: 0, t: Date.now() }
    sysMsg(`${me.name} abriu uma mesa de Uma Palavra`)
    difunde()
  }
  // 13 cartas de 5 palavras: as da galera espalhadas uma por carta, o resto do banco
  function montaCartas() {
    const usadas = new Set(), cartas = Array.from({ length: TOTAL }, () => [])
    const extras = embaralha(G.op.extras.slice())
    extras.forEach((p, i) => { const c = cartas[i % TOTAL]; if (c.length < 5 && !usadas.has(plano(p))) { c.push(p); usadas.add(plano(p)) } })
    const banco = embaralha([...PALAVRAS, ...reforco])
    for (const c of cartas) {
      while (c.length < 5) { const p = banco.pop(); if (!usadas.has(plano(p))) { usadas.add(plano(p)); c.push(p) } }
      embaralha(c)
    }
    return cartas.map(c => c.map(p => p[0].toLocaleUpperCase('pt-BR') + p.slice(1)))
  }
  function comecar() {
    if (G?.fase !== 'convite') return
    const pres = presentes()
    const ks = embaralha(Object.keys(G.conv).filter(k => G.conv[k] === 'sim' && pres.has(k)))
    if (ks.length < MIN_JOG) return toast(`Precisa de pelo menos ${MIN_JOG} pessoas.`)
    ls.set('up.op', G.op)
    G.js = ks.map(k => ({ key: k, nome: ctx.nomeDe(k) }))
    G.monte = montaCartas(); G.feitas = []; G.vez = 0
    sysMsg(`Uma Palavra começou: ${G.js.map(j => j.nome).join(', ')}`)
    ev({ t: 'inicio' })
    novaCarta()
  }
  function novaCarta() {
    if (!G.monte.length) return fim()
    const quem = G.js[G.vez % G.js.length].key
    G.cur = { carta: G.monte.shift(), quem, nd: G.js.length === 3 ? 2 : 1, num: null, palavra: null, dicas: {}, auto: {}, risco: {}, prontos: {}, chute: '', res: null, extra: null }
    G.fase = 'escolhe'
    ev({ t: 'carta', quem })
    difunde()
  }
  function escolhe(key, num) {
    num = Math.floor(Number(num))
    if (G.fase !== 'escolhe' || key !== G.cur.quem || !(num >= 1 && num <= 5)) return
    G.cur.num = num; G.cur.palavra = G.cur.carta[num - 1]
    G.fase = 'dicas'
    ev({ t: 'escolheu', num })
    difunde()
  }
  function dica(key, txts) {
    const c = G.cur
    if (G.fase !== 'dicas' || !dicadores().includes(key) || !Array.isArray(txts)) return
    const lista = txts.slice(0, c.nd).map(umaPalavra)
    if (lista.length < c.nd || lista.some(t => !plano(t))) return
    c.dicas[key] = lista
    ev({ t: 'dica', key })
    if (presentesQue(dicadores()).every(k => c.dicas[k])) return revisa()
    difunde()
  }
  // anulação automática: dicas iguais (sem acento/plural) caem todas; a própria palavra também
  function calcAuto() {
    const c = G.cur, grupos = {}, alvo = radical(c.palavra)
    c.auto = {}
    for (const [k, l] of Object.entries(c.dicas)) l.forEach((t, i) => (grupos[radical(t)] ||= []).push(`${k}:${i}`))
    for (const [r, ids] of Object.entries(grupos)) {
      if (r === alvo || (r.length > 3 && alvo.length > 3 && (r.includes(alvo) || alvo.includes(r)))) ids.forEach(id => { c.auto[id] = 'palavra' })
      else if (ids.length > 1) ids.forEach(id => { c.auto[id] = 'repetida' })
    }
  }
  function revisa() {
    const c = G.cur
    calcAuto()
    c.prontos = {}
    G.fase = 'revisao'
    ev({ t: 'revisao', anuladas: Object.keys(c.auto).length })
    difunde()
  }
  function risca(key, alvo) {
    const c = G.cur, [k, i] = String(alvo).split(':')
    if (G.fase !== 'revisao' || !dicadores().includes(key) || !c.dicas[k]?.[+i] || c.auto[alvo]) return
    if (c.risco[alvo]) delete c.risco[alvo]; else c.risco[alvo] = key
    c.prontos = {}
    ev({ t: 'risco', alvo, on: !!c.risco[alvo] })
    difunde()
  }
  function pronto(key) {
    const c = G.cur
    if (G.fase !== 'revisao' || !dicadores().includes(key)) return
    if (c.prontos[key]) delete c.prontos[key]; else c.prontos[key] = true
    if (presentesQue(dicadores()).every(k => c.prontos[k])) return paraChute()
    difunde()
  }
  function paraChute() { G.fase = 'chute'; ev({ t: 'chute' }); difunde() }
  function chuta(key, txt, passa) {
    const c = G.cur
    if (G.fase !== 'chute' || key !== c.quem) return
    txt = passa ? '' : String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 40)
    if (!passa && !txt) return
    c.chute = txt
    c.res = passa ? 'passou' : bate(txt, c.palavra) ? 'acertou' : 'errou'
    if (c.res === 'errou' && G.monte.length) c.extra = G.monte.shift()
    G.fase = 'mostra'
    ev({ t: 'res', res: c.res })
    difunde()
  }
  // erro de digitação, sinônimo, variação: quem deu dica pode aceitar o chute
  function aceita(key) {
    const c = G.cur
    if (G.fase !== 'mostra' || c.res !== 'errou' || !dicadores().includes(key)) return
    c.res = 'acertou'; c.aceito = key
    if (c.extra) { G.monte.unshift(c.extra); c.extra = null }
    ev({ t: 'aceito', key })
    difunde()
  }
  function proxima(key) {
    const c = G.cur
    if (G.fase !== 'mostra' || (key !== c.quem && key !== G.host)) return
    G.feitas.push({ palavra: c.palavra, res: c.res, quem: c.quem })
    if (c.extra) G.feitas.push({ palavra: c.extra[0], res: 'extra', quem: null })
    G.vez = (G.vez + 1) % G.js.length
    G.cur = null
    novaCarta()
  }
  function fim(cancelada) {
    if (G.fase === 'mostra' && G.cur) { const c = G.cur; G.feitas.push({ palavra: c.palavra, res: c.res, quem: c.quem }); if (c.extra) G.feitas.push({ palavra: c.extra[0], res: 'extra', quem: null }) }
    G.fase = 'fim'; G.cancelada = !!cancelada
    ev({ t: 'fim' })
    difunde()
  }
  function revanche() {
    const ant = new Set(G.js.map(j => j.key))
    G.conv = Object.fromEntries(ctx.presentes().map(k => [k, ant.has(k) || k === me.key ? 'sim' : '?']))
    Object.assign(G, { id: novoId(), fase: 'convite', js: [], monte: [], feitas: [], cur: null, cancelada: false, ev: [], evN: 0 })
    difunde()
  }
  function remove(key) {
    if (G.fase === 'convite') { if (key in G.conv) { delete G.conv[key]; difunde() } return }
    const i = G.js.findIndex(j => j.key === key)
    if (i < 0) return
    const j = G.js[i], c = G.cur
    G.js.splice(i, 1)
    ausDesde.delete(key)
    ev({ t: 'saiu', key, nome: j.nome }); sysMsg(`${j.nome} saiu do Uma Palavra`)
    if (G.fase === 'fim') return difunde()
    if (G.js.length < MIN_JOG) return fim(true)
    if (i < G.vez) G.vez--
    G.vez %= G.js.length
    if (c && key === c.quem) {
      // quem adivinhava saiu: a carta volta para o fundo do monte, sem perder nada, e a vez passa
      if (G.fase === 'mostra') return proxima(G.host)
      G.monte.push(c.carta)
      return novaCarta()
    }
    if (c) {
      delete c.dicas[key]; delete c.prontos[key]
      for (const id of Object.keys(c.auto)) if (id.startsWith(key + ':')) delete c.auto[id]
      for (const id of Object.keys(c.risco)) if (id.startsWith(key + ':')) delete c.risco[id]
      if (G.fase === 'dicas' && presentesQue(dicadores()).every(k => c.dicas[k])) return revisa()
      if (G.fase === 'revisao') { calcAuto(); if (presentesQue(dicadores()).every(k => c.prontos[k])) return paraChute() }
    }
    difunde()
  }
  function hostRecebe(d, key) {
    if (!G || !key || d.id !== G.id) return
    const host = key === G.host
    switch (d.op) {
      case 'resp': if (G.fase === 'convite') { G.conv[key] = d.sim ? 'sim' : 'nao'; difunde() } break
      case 'sai': if (!host) remove(key); break
      case 'escolhe': escolhe(key, d.num); break
      case 'dica': dica(key, d.txts); break
      case 'risca': risca(key, d.alvo); break
      case 'pronto': pronto(key); break
      case 'chuta': chuta(key, d.txt, d.passa); break
      case 'aceita': aceita(key); break
      case 'proxima': proxima(key); break
      case 'forca': if (host) { if (G.fase === 'dicas' && Object.keys(G.cur.dicas).length) revisa(); else if (G.fase === 'revisao') paraChute() } break
    }
  }
  // quem adivinha não vê a carta nem as dicas até a hora certa; quem dá dica não vê as dos outros antes da revisão
  function vista(k) {
    const f = G.fase, c = G.cur, souQuem = c && k === c.quem, assiste = !jog(k)
    let cur = null
    if (c) {
      const aberto = f === 'mostra' || f === 'fim'
      const dicas = []
      for (const [dk, l] of Object.entries(c.dicas)) l.forEach((t, i) => {
        const id = `${dk}:${i}`, anulada = !!(c.auto[id] || c.risco[id])
        let ve = assiste || aberto
        if (f === 'dicas') ve ||= dk === k
        else if (f === 'revisao') ve ||= !souQuem
        else if (f === 'chute') ve ||= !souQuem || !anulada
        dicas.push({ id, key: dk, txt: ve ? t : null, auto: c.auto[id] || null, risco: c.risco[id] || null })
      })
      cur = { quem: c.quem, nd: c.nd, num: c.num, carta: souQuem && !aberto ? null : c.carta, palavra: souQuem && !aberto ? null : c.palavra,
        dicas, enviaram: Object.keys(c.dicas), minhas: c.dicas[k] || null, prontos: Object.keys(c.prontos), chute: c.chute, res: c.res, aceito: c.aceito || null, extra: aberto && c.extra ? c.extra[0] : c.extra ? '?' : null }
    }
    return { id: G.id, seq: G.seq, host: G.host, hostNome: G.hostNome, fase: f, conv: G.conv, op: { nExtras: G.op.extras.length },
      // a trapaça do admin vai só para ele, à parte (a tela só mostra se ele clicar no logo)
      espia: k === ADMIN && c && souQuem && f !== 'mostra' && f !== 'fim' ? { carta: c.carta, num: c.num } : null,
      js: G.js.map(j => ({ key: j.key, nome: j.nome })), cur, monte: G.monte.length, feitas: G.feitas, total: TOTAL, cancelada: !!G.cancelada, ev: G.ev }
  }
  function difunde() {
    if (!G) return
    G.seq++; G.t = Date.now()
    const pres = presentes()
    G.sucessor = G.js.map(j => j.key).find(k => k !== me.key && pres.has(k)) || [...pres].find(k => k !== me.key) || null
    ls.set('up.G', G)
    const ks = new Set([...ctx.presentes(), ...G.js.map(j => j.key), ...Object.keys(G.conv || {})])
    for (const k of ks) if (k !== me.key) ctx.sendTo(k, { up: { v: { ...vista(k), suc: G.sucessor } } })
    if (G.sucessor) ctx.sendTo(G.sucessor, { up: { bk: G } })
    aplica(vista(me.key))
  }
  function encerrar() {
    if (!G) return
    ctx.send({ up: { fim: G.id } })
    ls.set('up.G', null)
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
    sysMsg(`${nomeAntigo} caiu: ${me.name} assumiu a mesa de Uma Palavra`)
    remove(antigo)
    if (G) difunde()
  }
  setInterval(() => {
    if (!G && !restaurou && me.key) {
      restaurou = true
      const s = ls.get('up.G')
      if (s && s.host === me.key && s.fase !== 'fim' && Date.now() - s.t < 3 * 3600e3) setTimeout(() => { if (G || (V && V.host !== me.key)) return ls.set('up.G', null); G = s; difunde() }, 3000)
    }
    assumeSePreciso()
    if (!G || G.host !== me.key) return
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
  function manda(d) {
    if (!V) return
    const m = { id: V.id, ...d }
    if (souHost()) hostRecebe(m, me.key)
    else ctx.sendTo(V.host, { up: { op: m } })
  }
  function got(d, deKey) {
    if (!d) return
    if (d.op) { if (G && G.host === me.key) hostRecebe(d.op, deKey); return }
    if (d.fim) { if (V?.id === d.fim) aplica(null); return }
    if (d.bk) { if (d.bk.host === deKey) backup = d.bk; return }
    if (d.v) {
      if (backup && backup.id === d.v.id && d.v.suc !== me.key) backup = null
      if (G && d.v.id === G.id && d.v.host !== me.key) { G = null; ls.set('up.G', null) }
      if (d.v.id === dispensado) return
      if (V && d.v.id === V.id && d.v.seq <= V.seq) return
      aplica(d.v)
    }
  }
  function aplica(v) {
    const antes = V
    if (!v || antes?.id !== v.id) espiaAdmin = false
    if (v && (!antes || antes.id !== v.id)) ultEv = Math.max(0, ...v.ev.map(e => e.n))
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

  /* ---------- a mesa de madeira e as lousinhas ---------- */
  const botao = (conteudo, fn, cls = '', title = '') => { const b = el('button', { type: 'button', className: `up-btn ${cls}`, title }); b.append(...[conteudo].flat()); b.addEventListener('click', e => { e.stopPropagation(); b.blur(); som('clique'); fn(e) }); return b }
  const retrato = (k, cls = '') => el('span', { className: `up-foto ${cls}`, 'data-key': k }, ctx.pfp(k, 96, N(k)))
  const giro = s => ((([...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 7) - 3) * .9).toFixed(1)
  let rascunhos = ['', ''], chuteTxt = '', extrasTxt = null, verExtras = false

  function render() {
    tela.classList.toggle('up--on', !!V)
    ctx.onAtivo?.(!!V)
    if (!V) { tela.replaceChildren(); return }
    const ativo = document.activeElement?.matches?.('.up-in') ? document.activeElement : null
    const qual = ativo ? `.up-in[data-campo="${ativo.dataset.campo}"]` : ''
    const sel = ativo && [ativo.selectionStart, ativo.selectionEnd]
    const topo = el('header', { className: 'up-topo' },
      el('span', { className: 'up-logo', onclick: () => { if (!souAdmin()) return; espiaAdmin = !espiaAdmin; ctx.logInterno?.(`trapaça do admin ${espiaAdmin ? 'aberta' : 'fechada'}`); render() } }, el('b', { textContent: 'Uma Palavra' })),
      V.fase !== 'convite' ? trilha() : '',
      el('span', { className: 'up-grow' }),
      souHost() ? botao(icon('x'), encerrar, 'up-btn--ic', 'Encerrar a mesa para todo mundo')
        : botao(icon('x'), () => { dispensado = V.id; aplica(null) }, 'up-btn--ic', 'Sair da mesa (só para você)'))
    let corpo
    if (V.fase === 'convite') corpo = convite()
    else if (V.fase === 'fim') corpo = fim_()
    else corpo = mesa()
    tela.replaceChildren(topo, corpo, bilhete())
    ctx.hydrate(tela)
    const inp = qual && tela.querySelector(qual)
    if (inp && ativo) { inp.focus(); try { inp.setSelectionRange(...sel) } catch {} }
  }
  // as 13 cartas da partida: acertadas, perdidas, a da vez e as que faltam
  function trilha() {
    const marcas = V.feitas.map(f => f.res === 'acertou' ? 'ok' : 'perdeu')
    if (V.cur && V.fase !== 'fim') marcas.push('agora')
    while (marcas.length < V.total) marcas.push('')
    const ok = V.feitas.filter(f => f.res === 'acertou').length
    return el('span', { className: 'up-trilha', title: `${ok} acertos · ${V.monte} no monte` }, ...marcas.slice(0, V.total).map(m => el('i', { className: m ? `up-trilha--${m}` : '' })), el('b', { textContent: `${ok}` }))
  }

  /* ---- página inicial ---- */
  function convite() {
    const host = souHost()
    const n = Object.entries(V.conv).filter(([k, v]) => v === 'sim' && ctx.presentes().includes(k)).length
    const quadro = (num, cena, rotulo) => el('div', { className: 'up-passo', style: `--d:${num * 160}ms` }, el('div', { className: `up-cena up-cena--${num}` }, ...cena), el('span', { className: 'up-passo__rot', textContent: rotulo }))
    const mini = t => el('span', { className: 'up-mini-placa' }, t)
    const tutorial = el('div', { className: 'up-tutorial' },
      quadro(1, [el('span', { className: 'up-mini-carta' }, ...['Lua', 'Pipa', 'Sapo', 'Trem', 'Bolo'].map((p, i) => el('i', { className: i === 2 ? 'on' : '', textContent: `${i + 1} ${p}` })))], 'Escolha um número, sem ver'),
      quadro(2, [mini('Lagoa'), mini('Pula'), mini('Verde')], 'Cada um escreve uma dica'),
      quadro(3, [el('span', { className: 'up-mini-placa x' }, 'Verde'), el('span', { className: 'up-mini-placa x' }, 'Verde'), mini('Pula')], 'Dicas iguais se anulam'))
    let extras = ''
    if (host && !verExtras) extras = botao(V.op.nExtras ? `Palavras da sala · ${V.op.nExtras}` : '+ Palavras da sala', () => { verExtras = true; render(); tela.querySelector('.up-extras__in')?.focus() }, 'up-btn--leve', 'Palavras da galera entram nas cartas')
    else if (host) {
      if (extrasTxt == null) extrasTxt = G.op.extras.join('\n')
      const ta = el('textarea', { className: 'up-extras__in', rows: 3, placeholder: 'Palavras da galera, uma por linha (ou separadas por vírgula)', value: extrasTxt, spellcheck: false })
      ta.addEventListener('input', () => { extrasTxt = ta.value })
      ta.addEventListener('blur', () => { const x = leExtras(ta.value); if (!x.length) verExtras = false; if (JSON.stringify(x) !== JSON.stringify(G.op.extras)) { G.op.extras = x; difunde() } })
      extras = el('label', { className: 'up-extras' }, ta, el('small', { textContent: 'Uma por carta, misturadas com o banco do jogo.' }))
    } else if (V.op.nExtras) extras = el('small', { className: 'up-espera', textContent: `${V.op.nExtras} palavras da sala nas cartas` })
    const pessoas = el('div', { className: 'up-pessoas' }, ...Object.entries(V.conv).map(([k, v]) => el('span', { className: `up-pessoa up-pessoa--${v}`, title: v === 'sim' ? 'vai jogar' : v === 'nao' ? 'só assiste' : 'decidindo' }, retrato(k), el('small', { textContent: k === me.key ? 'você' : ctx.nomeDe(k) }))))
    const ir = host ? botao(n >= MIN_JOG ? `Embaralhar · ${n}` : `Precisa de ${MIN_JOG}`, comecar, 'up-btn--forte up-btn--grande') : el('small', { className: 'up-espera', textContent: `${V.hostNome} vai começar` })
    if (host && n < MIN_JOG) ir.disabled = true
    return el('div', { className: 'up-inicio' }, tutorial,
      el('p', { className: 'up-regra' }, 'Todos contra o monte de ', el('b', { textContent: '13 cartas' }), '. Passar perde a carta; errar perde ', el('b', { textContent: 'ela e mais uma' }), '.', n === 3 ? ' Com 3, cada um dá 2 dicas.' : ''),
      extras, pessoas,
      el('div', { className: 'up-linha' }, host ? botao(V.conv[me.key] === 'sim' ? 'Eu jogo' : 'Eu só assisto', () => { G.conv[me.key] = G.conv[me.key] === 'sim' ? 'nao' : 'sim'; difunde() }, 'up-btn--leve') : '', ir))
  }
  function bilhete() {
    if (V.fase !== 'convite' || souHost() || V.conv[me.key] !== '?') return ''
    if (novo('conv:' + V.id)) som('papel')
    return el('div', { className: 'up-bilhete' },
      el('div', { className: 'up-linha' }, retrato(V.host), el('span', {}, el('b', { textContent: V.hostNome }), ' chamou você para o Uma Palavra')),
      el('div', { className: 'up-linha' }, botao('Jogar', () => manda({ op: 'resp', sim: true }), 'up-btn--forte'), botao('Só assistir', () => manda({ op: 'resp', sim: false }), 'up-btn--leve')))
  }

  /* ---- a carta ---- */
  function carta() {
    const c = V.cur, souQuem = c.quem === me.key
    if (!c.carta) {
      // quem adivinha: a carta de costas; na hora de escolher, os cinco números
      const escolhendo = V.fase === 'escolhe' && souQuem
      return el('div', { className: 'up-carta up-carta--costas' + (novo(`ct:${V.id}:${V.feitas.length}`) ? ' chega' : '') },
        el('span', { className: 'up-carta__logo', textContent: 'Uma Palavra' }),
        el('div', { className: 'up-carta__nums' }, ...[1, 2, 3, 4, 5].map(n => {
          const b = el(escolhendo ? 'button' : 'span', { type: 'button', className: 'up-num' + (c.num === n ? ' on' : ''), style: `--cor:${CORES[n - 1]}`, textContent: n })
          if (espiaAdmin && souAdmin()) b.append(el('small', { className: 'up-espia', textContent: V.espia.carta[n - 1] }))
          if (escolhendo) b.addEventListener('click', () => { som('poe'); manda({ op: 'escolhe', num: n }) })
          return b
        })))
    }
    return el('div', { className: 'up-carta' + (c.num ? ' escolhida' : '') + (novo(`ct:${V.id}:${V.feitas.length}`) ? ' chega' : '') },
      ...c.carta.map((p, i) => el('div', { className: 'up-carta__linha' + (c.num === i + 1 ? ' on' : ''), style: `--cor:${CORES[i]}` }, el('span', { className: 'up-num', textContent: i + 1 }), el('b', { textContent: p }))))
  }
  /* ---- as lousinhas de dica ---- */
  function placa(d, podeRiscar) {
    const virada = d.txt == null, anulada = !!(d.auto || d.risco)
    const motivo = d.auto === 'repetida' ? 'repetida' : d.auto === 'palavra' ? 'é a palavra' : d.risco ? `riscada por ${d.risco === me.key ? 'você' : N(d.risco)}` : ''
    const p = el(podeRiscar && !d.auto ? 'button' : 'div', { type: 'button', className: 'up-placa' + (virada ? ' virada' : '') + (anulada ? ' anulada' : '') + (podeRiscar && !d.auto ? ' clica' : '') + (novo(`pl:${V.id}:${V.feitas.length}:${d.id}:${virada ? 'v' : 'f'}`) ? ' entra' : ''), style: `--giro:${giro(d.id)}deg`, 'data-key': d.key, title: podeRiscar && !d.auto ? (d.risco ? 'Tirar o risco' : 'Riscar esta dica') : '' },
      el('span', { className: 'up-placa__txt', textContent: virada ? (anulada ? '' : '?') : d.txt }),
      anulada && !virada ? el('i', { className: 'up-risco' }) : '',
      motivo ? el('small', { className: 'up-placa__motivo', textContent: motivo }) : '',
      el('span', { className: 'up-placa__autor' }, retrato(d.key, 'up-foto--mini'), N(d.key)))
    if (podeRiscar && !d.auto) p.addEventListener('click', () => { som('desliza', 0, .6); manda({ op: 'risca', alvo: d.id }) })
    return p
  }
  function mesa() {
    const c = V.cur, f = V.fase, souQuem = c.quem === me.key, jogo = V.js.some(j => j.key === me.key), dou = jogo && !souQuem
    const quemTopo = el('div', { className: 'up-quem' }, retrato(c.quem, 'up-foto--quem'), el('span', {}, el('b', { textContent: souQuem ? 'Você adivinha' : `${N(c.quem)} adivinha` }), el('small', { textContent: `carta ${V.feitas.length + 1} de ${V.total}` })))
    // lousinhas: as enviadas (de costas na fase de dicas) e quem ainda está escrevendo
    let placas
    if (f === 'escolhe') placas = [el('p', { className: 'up-aviso', textContent: souQuem ? 'Escolha um número de 1 a 5. Você não vê a carta!' : `${N(c.quem)} está escolhendo um número…` })]
    else {
      const dicadores = V.js.filter(j => j.key !== c.quem).map(j => j.key)
      placas = c.dicas.map(d => placa(d, f === 'revisao' && dou))
      if (f === 'dicas') for (const k of dicadores) if (!c.enviaram.includes(k)) for (let i = 0; i < c.nd; i++) placas.push(el('div', { className: 'up-placa vazia', 'data-key': k }, el('span', { className: 'up-placa__txt', textContent: '…' }), el('span', { className: 'up-placa__autor' }, retrato(k, 'up-foto--mini'), N(k))))
    }
    let painel
    if (f === 'escolhe') painel = el('p', { className: 'up-painel__t' }, souQuem ? 'Toque num número na carta.' : 'Quando escolher, vocês verão a palavra marcada.')
    else if (f === 'dicas') {
      const enviei = c.enviaram.includes(me.key)
      if (dou) {
        const ins = Array.from({ length: c.nd }, (_, i) => {
          const inp = el('input', { className: 'up-in', 'data-campo': `d${i}`, placeholder: c.nd > 1 ? `Dica ${i + 1}` : 'Sua dica', maxLength: 24, autocomplete: 'off', spellcheck: false, value: rascunhos[i] || (c.minhas?.[i] ?? '') })
          inp.addEventListener('input', () => { inp.value = inp.value.replace(/\s/g, ''); rascunhos[i] = inp.value })
          return inp
        })
        const form = el('form', { className: 'up-form' }, ...ins, botao(enviei ? 'Trocar' : 'Enviar', () => form.requestSubmit(), 'up-btn--forte'))
        form.addEventListener('submit', e => { e.preventDefault(); const t = ins.map(x => x.value.trim()); if (t.some(x => !x)) return ins.find(x => !x.value.trim())?.focus(); rascunhos = ['', '']; manda({ op: 'dica', txts: t }) })
        painel = el('div', {}, el('p', { className: 'up-painel__t' }, enviei ? 'Enviada! Dá para trocar até todos mandarem.' : `Escreva ${c.nd > 1 ? 'duas dicas' : 'uma dica'} de uma palavra só para `, enviei ? '' : el('b', { textContent: c.palavra })), form)
      } else painel = el('p', { className: 'up-painel__t' }, souQuem ? 'A galera está escrevendo as dicas…' : 'Assistindo: a galera escreve as dicas.')
    } else if (f === 'revisao') {
      const pronto = c.prontos.includes(me.key), nd = V.js.length - 1
      painel = dou ? el('div', {},
        el('p', { className: 'up-painel__t' }, 'Confiram: ', el('b', { textContent: 'toque numa dica' }), ' para riscar (mesma família, parte da palavra, inválida).'),
        el('div', { className: 'up-linha' }, botao(pronto ? 'Pronto ✓' : 'Tudo certo', () => manda({ op: 'pronto' }), pronto ? 'up-btn--leve' : 'up-btn--forte'), el('small', { className: 'up-espera', textContent: `${c.prontos.length} de ${nd} prontos` })))
        : el('p', { className: 'up-painel__t' }, souQuem ? 'A galera está conferindo as dicas…' : 'Assistindo a revisão das dicas.')
    } else if (f === 'chute') {
      const validas = c.dicas.filter(d => !d.auto && !d.risco).length
      if (souQuem) {
        const inp = el('input', { className: 'up-in up-in--chute', 'data-campo': 'chute', placeholder: 'A palavra é…', maxLength: 40, autocomplete: 'off', spellcheck: false, value: chuteTxt })
        inp.addEventListener('input', () => { chuteTxt = inp.value })
        const form = el('form', { className: 'up-form' }, inp, botao('Chutar', () => form.requestSubmit(), 'up-btn--forte'), botao('Passar', () => { chuteTxt = ''; manda({ op: 'chuta', passa: true }) }, 'up-btn--leve', 'Perde só esta carta'))
        form.addEventListener('submit', e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return inp.focus(); chuteTxt = ''; manda({ op: 'chuta', txt: t }) })
        painel = el('div', {}, el('p', { className: 'up-painel__t' }, validas ? `Sobraram ${validas} dica${validas > 1 ? 's' : ''}. Qual é a palavra?` : 'Todas as dicas foram anuladas! Chute no escuro ou passe.'), form)
      } else painel = el('p', { className: 'up-painel__t' }, `${N(c.quem)} está pensando…`)
    } else if (f === 'mostra') {
      const txt = { acertou: c.aceito ? `Valeu! ${N(c.aceito)} aceitou o chute.` : 'Acertou!', passou: 'Passou. Perdeu esta carta.', errou: c.extra ? 'Errou! Perdeu esta e mais uma do monte.' : 'Errou! Perdeu esta carta.' }[c.res]
      painel = el('div', { className: `up-res up-res--${c.res}` + (novo(`res:${V.id}:${V.feitas.length}:${c.res}`) ? ' entra' : '') },
        el('p', { className: 'up-painel__t' }, el('b', { className: 'up-res__t', textContent: txt }), c.chute ? el('span', { textContent: ` Chute: “${c.chute}”` }) : ''),
        el('div', { className: 'up-linha' },
          c.res === 'errou' && dou ? botao('Valeu (aceitar)', () => manda({ op: 'aceita' }), 'up-btn--leve', 'Foi erro de digitação ou é a mesma coisa? Conta como acerto') : '',
          souQuem || souHost() ? botao(V.monte ? 'Próxima carta' : 'Ver resultado', () => manda({ op: 'proxima' }), 'up-btn--forte') : el('small', { className: 'up-espera', textContent: `${N(c.quem)} puxa a próxima` })))
    }
    const forca = souHost() && ((f === 'dicas' && c.enviaram.length) || f === 'revisao') ? botao(f === 'dicas' ? 'Seguir sem quem falta' : 'Mostrar as dicas já', () => manda({ op: 'forca' }), 'up-btn--leve up-btn--mini') : ''
    return el('div', { className: 'up-mesa' },
      el('div', { className: 'up-palco' },
        el('div', { className: 'up-lado' }, carta(), f === 'mostra' && souQuem ? el('small', { className: 'up-espera', textContent: `Era: ${c.palavra}` }) : ''),
        el('div', { className: 'up-centro' }, quemTopo, el('div', { className: 'up-placas' }, ...placas))),
      el('div', { className: 'up-painel' }, painel, forca))
  }
  function fim_() {
    const ok = V.feitas.filter(f => f.res === 'acertou').length
    const frase = V.cancelada ? 'Partida interrompida: gente de menos na mesa.' : NOTAS.find(([m]) => ok >= m)[1]
    return el('div', { className: 'up-fim' },
      el('div', { className: 'up-fim__nota' }, el('b', { textContent: ok }), el('span', { textContent: `de ${V.total}` })),
      el('p', { className: 'up-fim__frase', textContent: frase }),
      el('div', { className: 'up-fim__lista' }, ...V.feitas.map((f, i) => el('span', { className: `up-fim__p up-fim__p--${f.res}`, style: `--i:${i}`, title: f.res === 'extra' ? 'perdida no erro' : f.quem ? `${N(f.quem)}: ${f.res}` : '' }, f.palavra))),
      souHost() ? el('div', { className: 'up-linha' }, botao('Jogar de novo', revanche, 'up-btn--forte up-btn--grande'), botao('Fechar', encerrar, 'up-btn--leve')) : el('small', { className: 'up-espera', textContent: `${V.hostNome} decide se tem outra partida` }))
  }

  /* ---- efeitos ---- */
  function anima(evs) {
    for (const e of evs) {
      if (e.t === 'inicio') som('embaralhar')
      else if (e.t === 'carta') { som('desliza'); if (e.quem === me.key) som('vez', 350) }
      else if (e.t === 'escolheu') som('poe')
      else if (e.t === 'dica') som('papel', 0, .5)
      else if (e.t === 'revisao') { som('leque'); if (e.anuladas) setTimeout(() => som('desliza', 0, .7), 500) }
      else if (e.t === 'risco') som('tique', 0, .5)
      else if (e.t === 'chute') som('vez', 0, .6)
      else if (e.t === 'res') { som(e.res === 'acertou' ? 'carimbo' : 'desliza'); if (e.res === 'acertou') som('leque', 300) }
      else if (e.t === 'aceito') som('carimbo')
      else if (e.t === 'fim') som('leque', 200)
      else if (e.t === 'saiu') toast(`${e.nome} saiu da mesa`, 3200)
    }
  }
  ;(function loop() {
    if (V) { const pres = new Set(ctx.presentes()); for (const s of tela.querySelectorAll('[data-key]')) s.classList.toggle('caiu', !pres.has(s.dataset.key)) }
    setTimeout(loop, 600)
  })()

  function iniciar(chamados) {
    carregaSons()
    if (V && !souHost()) return toast(`Já tem uma mesa aberta (de ${V.hostNome})`)
    if (G) return toast('A mesa já está aberta')
    extrasTxt = null; verExtras = false
    abrir(chamados)
  }
  window.__up = () => ({ G, V, difunde })
  return {
    got: (d, k) => { carregaSons(); got(d, k) }, iniciar, ativo: () => !!V,
    lider: () => !!V && souHost(),
    encerra: () => { if (G && G.host === me.key) encerrar() },
    sair: () => { if (!V) return; if (G && G.host === me.key) return encerrar(); manda({ op: 'sai' }); dispensado = V.id; aplica(null) },
    jogadores: () => !V ? [] : V.fase === 'convite' || !V.js?.length ? Object.keys(V.conv || {}).filter(k => V.conv[k] === 'sim') : V.js.map(j => j.key),
    entrouAlguem: key => { if (!G || G.host !== me.key) return; if (G.fase === 'convite' && !(key in G.conv)) { G.conv[key] = '?'; return difunde() } ctx.sendTo(key, { up: { v: vista(key) } }) },
  }
}
