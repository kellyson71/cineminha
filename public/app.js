import {memoriaPet,gatilho,pendencia,relogioPet,sequencia} from './core/interacoes-pets.js'
import {escutaPet} from './core/escuta-pets.js'
import {cenaPet,indiceCena} from './core/repertorio.js'
import {brincadeiras,gratis,podeBrincar,nomeItem,entradas,saidas,vitorias,derrotas} from './core/catalogo-sala.js'
import {falas} from './core/falas-pets.js'
import {pararFala,pararPrevia,falar,escolherFala,efeito,somItem,passeio,reagirPet,fotoTurma} from './core/palco.js'
import {brincar,somBrincadeira,somRoleta,aquecer,ritmo,sequencias} from './core/brincadeiras.js'
import {criarRoleta,criarBolha} from './core/roleta.js'
import { criaInicio } from './core/inicio.js'
import {medidorDeVoz,onda,plaquinha,fiosDeSussurro,volume} from './core/presenca.js'
import {basePadrao,encaixe,escolherObjeto,compor} from './core/sprites.js'
import {cadeiraDe, objetos, figura, vestir, gesto, instalarGesto, madrugada } from './core/poltronas.js'
import { cotas } from './core/rede.js'
import { painelCotas } from './core/painel-cotas.js'
import { conversa } from './core/conversa.js'
import { previaVoz } from './core/previa-voz.js'
import { perfisVideo, tetoVideo, nivelIndividual, metricas, detectarFala, capturarArquivo } from './core/call.js'
import { criarSessaoClube } from './core/sessoes-clube.js'
import { criarClube } from './core/clube.js'
import { joinRoom, selfId } from './vendor/trystero.js'
import { FONTES, JOGOS, jogoDaMsg } from './core/jogos.js'
import { defaultLayout as coreDefaultLayout, cleanLayout as coreCleanLayout, canSitIn, seatPlan as coreSeatPlan } from './core/plateia.js'
import { ACOES, sha, roomIdDe, guestKey, api, apiStatus, turnServers, lerHello, helloDe, lerShare, criaFilmPC } from './core/rede.js'
import { audiblePeers, streamHealth, VOICE_PROFILES, DEFAULT_VOICE, cleanVoice, normalizeAudioPrefs, spatialPosition, gateIsOpen, createSpatialVoice, createCenteredPlayback } from './audio-settings.js'
import BASE from './config.js'
import { ICONS } from './icons.js'
import { criaCompanheiro } from './companheiro.js'
import { EMOJI, MEMES } from './reacoes/reacoes.js'
import { loadRnnoise, RnnoiseWorkletNode, loadGtcrn, GtcrnWorkletNode } from './vendor/nsup/index.js'
import { criaRadio, parseRadio } from './radio.js'
let faixa = null // minijogo Faixa a Faixa, ver faixa.js
let coup = null // Coup na mesa, ver coup.js
let descarte = null // Uno (cartas de cor e número), ver descarte.js
let dobradinha = null // Dobro (escalada de cartas no boteco), ver dobradinha.js
let douLheUma = null // Dou-lhe Uma (leilão de listas), ver doulheuma.js
let naTesta = null // Na Testa (quem sou eu?), ver natesta.js
let impostor = null // Impostor (palavra secreta e interrogatório), ver impostor.js
let umaPalavra = null // Uma Palavra (dicas únicas, cooperativo), ver umapalavra.js
let agentes = null // Codnames (dicas em dois times), ver agentes.js
let quadro = null // Quadro a Quadro (adivinhe o filme pelo frame), ver quadro.js
let parPerfeito = null // Red Flags (monte um pretendente), ver parperfeito.js
let amigosDeBosta = null // Amigos de Merda (votação entre amigos), ver amigosdebosta.js
let radio = null // rádio da sala (música de fundo), ver radio.js
// presença pelo servidor (ver heartbeat)
const srvPres = new Map() // key -> nome de quem o servidor vê, mas não está ligado direto
const ghostWarned = new Set()
let presTimer = 0, pollTimer = 0
let canal = '' // canal atual ('' = principal); vira o ?sala= da sala P2P
// assistir junto (ver parseMidia)
let midia = null, midiaEl = null, mplayer = null, mready = false, mquiet = 0, mrecv = 0, mseq = 0, mfim = -1, mbuf = 0, spState = null, spIFrame = null

/* ---------- Configuração + tema ---------- */
const params = new URLSearchParams(location.search)
// tema: ?tema= na URL, senão o tema da sessão do convite (/nome-do-filme), senão o do config
let temaConvite = ''
{
  const s0 = location.pathname.split('/').filter(Boolean)[0] || ''
  if (!params.get('tema') && /^[a-z0-9][a-z0-9-]*$/.test(s0)) {
    try { const r = await fetch('api/convite?s=' + s0 + '&p=x'); if (r.ok) temaConvite = (await r.json())?.convite?.tema || '' } catch {}
  }
}
const TEMA = params.get('tema') ?? (temaConvite || BASE.tema || '')
let THEME = {}
if (TEMA && /^[\w-]+$/.test(TEMA)) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `themes/${TEMA}/theme.css` }))
  document.body.classList.add('tema-' + TEMA)
  try { THEME = (await import(`./themes/${TEMA}/theme.js`)).default || {} } catch {}
}
// o que estiver preenchido no config vale mais que o padrão do tema
const CFG = { ...BASE }
for (const [k, v] of Object.entries(THEME)) if (!CFG[k]) CFG[k] = v
const PEOPLE = CFG.pessoas || []
document.title = CFG.nome + (CFG.subtitulo ? ' · ' + CFG.subtitulo : '')
document.querySelectorAll('[data-cfg]').forEach(e => {
  const v = CFG[e.dataset.cfg]
  if (e.tagName === 'IMG') { if (v) { e.src = v; e.hidden = false } }
  else { e.textContent = v || ''; if (!v) e.hidden = true }
})

/* ---------- Ícones ---------- */
function setIcon(svg, name) {
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.dataset.icon = name
  svg.innerHTML = ICONS[name] || ''
}
const icon = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); setIcon(s, name); return s }
document.querySelectorAll('svg[data-icon]').forEach(s => setIcon(s, s.dataset.icon))
const iconOf = btn => btn.querySelector('svg')

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s)
const theater = $('#theater')
const sleep = ms => new Promise(r => setTimeout(r, ms))
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('cine.' + k)) } catch { return null } },
  set(k, v) { try { localStorage.setItem('cine.' + k, JSON.stringify(v)) } catch {} },
  del(k) { try { localStorage.removeItem('cine.' + k) } catch {} },
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== '' && k != null)); return e }
const pct = v => `${Math.round(v * 100)}%`

// Pessoas: fixas (config) ou convidados ("g:nome")
const GUEST_COLORS = ['#7dd3fc', '#a7f3d0', '#fca5a5', '#fcd34d', '#c4b5fd', '#f9a8d4', '#fdba74', '#86efac']
function person(key, name) {
  const p = PEOPLE.find(x => x.id === key)
  if (p) return p
  const n = name || (key || '').slice(2) || 'Visitante'
  const h = [...n].reduce((a, c) => a + c.charCodeAt(0), 0)
  return { id: key, nome: n, cor: GUEST_COLORS[h % GUEST_COLORS.length], guest: true, ...(CFG.convidado || {}) }
}
function pfpImg(key, size, name) {
  const p = person(key, name)
  const pessoal = key === me.key ? ' clube-eu' : ''
  const txt = () => el('span', { className: 'pfp pfp--txt' + pessoal, textContent: (p.nome || '?')[0].toUpperCase(), style: `background:${p.cor};width:${size}px;height:${size}px;font-size:${Math.round(size * .45)}px` })
  if (!p.foto) return txt()
  const img = el('img', { className: 'pfp' + pessoal, alt: '', width: size, height: size, src: p.foto })
  img.onerror = () => img.replaceWith(txt())
  return img
}

let toastTimer
function toast(msg, ms = 2800, desfazer) {
  const t = $('#toast')
  t._vezes=t.classList.contains('show') && t._msg===msg?t._vezes+1:1
  t._msg=msg
  t.textContent = msg+(t._vezes>1?' ×'+t._vezes:'')
  if(desfazer)t.append(el('button',{type:'button',textContent:'Desfazer',onclick:()=>{t.classList.remove('show');desfazer()}}))
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.classList.remove('show'), ms)
}

/* ---------- Preferências (salvas no navegador e no servidor, por pessoa) ---------- */
const DEFAULT_PREFS = { vol: 1, vvol: 1, pvol: {}, tvol: {}, tmute: {}, nudges: true, spatial: false, spatialVersion: 3, board: .85, master: 1, mvol: .45, sonsRec: [], sfx: .6, vmode: 'open', pttKey: 'KeyV', pttLabel: 'V', mic: '', extra: '', chat: true, subs: true, t: 0, entryMuted: false, duck: false, pmute: {}, boardpvol: {}, boardmute: {}, fxpvol: {}, fxpmute: {}, jogoVol: 1, jogoMudo: false, susVer: true }
const prefs = Object.assign({}, DEFAULT_PREFS, normalizeAudioPrefs(store.get('prefs')))
let prefsTimer
function savePrefs() {
  prefs.t = Date.now()
  store.set('prefs', prefs)
  if (me.key) store.set('prefs:' + me.key, prefs)
  clearTimeout(prefsTimer)
  const k=me.key
  if (k) prefsTimer = setTimeout(() => { if(me.key===k)api('prefs', { method: 'PUT', body: { k, prefs } }) }, 1500)
}
async function loadPrefs() {
  const r = await api('prefs?k=' + encodeURIComponent(me.key))
  if (r?.prefs && r.prefs.t > (prefs.t || 0)) { Object.assign(prefs, normalizeAudioPrefs(r.prefs)); store.set('prefs', prefs); store.set('prefs:' + me.key, prefs) }
  applyPrefs()
}

/* ---------- Mixer de áudio ----------
   Transmissões, vozes e avisos passam pelo Web Audio: até 200% e volume por pessoa. */
// sussurro (ver "Sussurrar" mais abaixo): o meu e os que chegam (peerId de quem sussurra -> key de quem ouve)
let sus = null
const sussurros = new Map()
let inicio // tela inicial da sala (core/inicio.js)
let capsula // o que aparece ao lado do ponteiro enquanto segura
const bordaSussurro=el('div',{className:'sus-borda',ariaHidden:'true'})
const fios=fiosDeSussurro(()=>document.fullscreenElement||document.body,key=>foco&&foco!=='faixa'?[...$('#plateia').querySelectorAll('.pfp')].find(n=>n.dataset.quem===key):avatarSala(key))
const mix = { ac: null, movie: null, voice: null, sfx: null, peer: new Map(), userSounds: new Set() }
let needGesture = false
function audioCtx() {
  if (!mix.ac) {
    mix.ac = new AudioContext({ latencyHint: 'interactive' })
    // volume geral: tudo passa por ele antes da saída
    mix.master = mix.ac.createGain(); mix.master.gain.value = prefs.master ?? 1; mix.master.connect(mix.ac.destination)
    mix.movie = mix.ac.createGain(); mix.movie.connect(mix.master)
    mix.voice = mix.ac.createGain()
    // Só conter picos da soma das vozes. Não comprimir toda a conversa a cada fala.
    mix.voiceLim = new DynamicsCompressorNode(mix.ac, { threshold: -2, knee: 0, ratio: 20, attack: .001, release: .1 })
    mix.voice.connect(mix.voiceLim).connect(mix.master)
    mix.sfx = mix.ac.createGain(); mix.sfx.connect(mix.master)
    mix.jogo = mix.ac.createGain(); mix.jogo.gain.value = somJogo(); mix.jogo.connect(mix.master) // tudo que os jogos tocam passa por aqui
    mix.board = mix.ac.createGain(); mix.board.gain.value = prefs.board
    // limitador do soundboard: nenhum som passa do teto, mesmo dois tocando juntos
    mix.boardLim = new DynamicsCompressorNode(mix.ac, { threshold: -9, knee: 4, ratio: 10, attack: .002, release: .2 })
    mix.board.connect(mix.boardLim).connect(mix.master)
    mix.movieAn = mix.ac.createAnalyser(); mix.movieAn.fftSize = 2048; mix.movie.connect(mix.movieAn)
    mix.movie.gain.value = prefs.vol; mix.voice.gain.value = me.deaf || me.soJogar ? 0 : prefs.vvol; mix.sfx.gain.value = prefs.sfx
    loadSfx()
    applyOutputDevice(prefs.output).catch(() => {})
  }
  if (mix.ac.state === 'suspended') {
    mix.ac.resume().catch(() => {})
    setTimeout(() => { if (mix.ac.state === 'suspended') { needGesture = true; toast('Clique em qualquer lugar para ligar o som', 60000) } }, 800)
  }
  return mix.ac
}
document.addEventListener('pointerdown', () => {
  if (mic?.ctx.state === 'suspended' || mic?.ctx.state === 'interrupted') mic.ctx.resume().catch(() => {})
  if (mix.ac?.state === 'suspended' || mix.ac?.state === 'interrupted') { mix.ac.resume(); $('#toast').classList.remove('show') }
  if (needGesture) { needGesture = false; document.querySelectorAll('video, audio').forEach(v => v.play().catch(() => {})) }
})
function applyPeerVols() {
  const chega = susChegando()
  if (mix.peer.size) {
    const ativos = audiblePeers(peers, voices, me.key)
    mix.peer.forEach(({ g }, id) => {
      g.gain.value = ativos.has(id) ? personGain(peers.get(id).key, 'voice') * (sussurraPraMim(id) ? 1.4 : chega ? .45 : 1) : 0
    })
  }
  mix.userSounds.forEach(({ g, key, kind }) => { g.gain.value = personGain(key, kind) })
}

const AUDIO_CHANNELS = {
  voice: { values: 'pvol', muted: 'pmute', label: 'Voz', icon: 'mic' },
  movie: { values: 'tvol', muted: 'tmute', label: 'Projeção', icon: 'film' },
  board: { values: 'boardpvol', muted: 'boardmute', label: 'Soundboard', icon: 'volume-2' },
  effects: { values: 'fxpvol', muted: 'fxpmute', label: 'Efeitos', icon: 'bell' },
}
function personGain(key, kind) {
  const ch = AUDIO_CHANNELS[kind]
  return prefs[ch.muted]?.[key] ? 0 : prefs[ch.values]?.[key] ?? 1
}
function connectUserSound(src, destination, key, kind) {
  const g = mix.ac.createGain(); g.gain.value = personGain(key, kind)
  src.connect(g).connect(destination)
  const item = { g, key, kind }; mix.userSounds.add(item)
  src.onended = () => { mix.userSounds.delete(item); src.disconnect(); g.disconnect() }
}
let ducking = false
const movieLevel = () => me.deaf ? 0 : prefs.vol * (ducking ? .3 : 1) * (susChegando() ? .35 : 1)
function somJogo() { return me.deaf || prefs.jogoMudo ? 0 : prefs.jogoVol ?? 1 }
function applyAudioLevels() {
  try { setMidiaVol() } catch {}
  try { radio?.vol() } catch {}
  if (mix.ac) {
    mix.movie.gain.cancelScheduledValues(mix.ac.currentTime)
    if (me.deaf) mix.movie.gain.setValueAtTime(0, mix.ac.currentTime)
    else mix.movie.gain.setTargetAtTime(movieLevel(), mix.ac.currentTime, ducking ? .12 : .5)
    mix.voice.gain.value = me.deaf || me.soJogar ? 0 : prefs.vvol
    mix.sfx.gain.value = me.deaf ? 0 : prefs.sfx
    mix.jogo.gain.value = somJogo()
    mix.board.gain.value = me.deaf ? 0 : prefs.board
    mix.master.gain.value = prefs.master ?? 1
  }
  applyTileVols()
}
function updateDucking() {
  const speaking = (me.speaking && !me.muted) || [...peers.values()].some(p => p.speaking && !p.muted && personGain(p.key, 'voice') > 0 && prefs.vvol > 0)
  const want = !!prefs.duck && !me.soJogar && !me.deaf && speaking
  if (want === ducking) return
  ducking = want; applyAudioLevels()
}

/* ---------- Sons de aviso ---------- */
const sfxBuf = {}
async function loadSfx() {
  for (const [name, url] of Object.entries(CFG.sons || {})) {
    if (!url) continue
    fetch(url).then(r => r.arrayBuffer()).then(b => mix.ac.decodeAudioData(b)).then(buf => { sfxBuf[name] = buf }).catch(() => {})
  }
}
let lastSfx = {}
function sfx(name, key) {
  const buf = sfxBuf[name]
  if (!buf || !mix.ac || prefs.sfx <= 0 || me.deaf) return
  const now = performance.now()
  if (now - (lastSfx[name + ':' + (key || '')] ?? -Infinity) < 250) return // evita som empilhado
  lastSfx[name + ':' + (key || '')] = now
  const s = mix.ac.createBufferSource()
  s.buffer = buf
  connectUserSound(s, mix.sfx, key, 'effects')
  s.start()
}

/* ---------- Portão (entrada) ----------
   Tela da sessão: filme, data e cartões de quem pode entrar. Com convite (/nome-do-filme) não pede senha. */
const me = { soJogar: false, key: '', name: '', muted: true, speaking: false, admin: false, deaf: false, away: false, seat: -1, typing: false, hidden: false }
let roomPw = ''
// perfis: foto e cor que cada pessoa escolheu na conta
const ORIG = Object.fromEntries(PEOPLE.map(p => [p.id, { foto: p.foto, cor: p.cor }]))
function applyPerfis(perfis) {
  for (const p of PEOPLE) { const x = perfis?.[p.id] || {}; p.foto = x.foto || ORIG[p.id].foto; p.cor = x.cor || ORIG[p.id].cor }
}
applyPerfis((await api('conta?perfis=1'))?.perfis)
// /nome-do-filme = convite do grupo; /nome-do-filme/<inicial> = link pessoal (entra logado, vale uma vez)
const [slug = '', ini = ''] = location.pathname.split('/').filter(Boolean).map(decodeURIComponent)
let invite = null, inviteMissing = false, linkUsed = false, fromLink = false
let conta = null
const clube = criarClube({ me, el,
  boneco:()=>basePadrao(person(me.key)),
  mao:meuEncaixe,
  amigos:()=>PEOPLE.some(p=>p.id===me.key)?PEOPLE.filter(p=>p.id!==me.key && !p.ausente):[],
  equipou:ids=>{me.aderecos=ids;sendHello();renderSeats();if(escutarFrases)escutaLocal.iniciar()},
  resultadoLocal,testarItem,pararFala:pararPrevia,
 loja:store, toast, rosto:()=>pfpImg(me.key,52,me.name), som:()=>{ const ac = audioCtx(); return [ac, mix.jogo] },
  chamar:pedido=>api('conta',{ method:'POST',body:{ op:'pipocas', t:conta?.token, pedido } }),
  retrato:(key,n)=>pfpImg(key,n), nomeDe:key=>person(key).nome, editarBoneco:()=>abrirAtelier(), ouvirPet, ajustesPets, abrirJogo:id=>abreJogo(id),
  // Com projeção na tela, a conquista aparece pequena e em silêncio.
  discreto:()=>tiles.size>0 })
{
  // login salvo: o token do localStorage ou, se o navegador apagou, o cookie (o servidor lê sozinho).
  // Só esquece o login quando o servidor diz que ele não vale mais (404); erro de rede não desloga ninguém.
  const t = store.get('conta'), salvo = store.get('sess')
  const r = await apiStatus('conta' + (t ? '?t=' + encodeURIComponent(t) : ''))
  if (r.data?.key) { conta = { ...r.data, token: r.data.token || t }; store.set('conta', conta.token) }
  else if (r.status === 404) store.del('conta')
  else if (t && salvo?.pw && salvo.key) conta = { key: salvo.key, nome: salvo.name || person(salvo.key).nome, pw: salvo.pw, token: t }
  const old = store.get('sess')
  if (!conta && old?.pw && old.key) {
    const r = await api('conta', { method: 'POST', body: { op: 'login', pw: old.pw, key: old.key, nome: old.name } })
    if (r?.token) { store.set('conta', r.token); conta = { key: old.key, nome: old.name || person(old.key).nome, pw: old.pw, token: r.token }; store.set('sess', { key: old.key, name: old.name }) }
  }
}
if (/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  const r = await api('convite?s=' + slug + (ini ? '&p=' + encodeURIComponent(ini) : ''))
  if (r?.convite) invite = r.convite
  else inviteMissing = true
  if (ini && !conta) {
    const segredo = new URLSearchParams(location.hash.slice(1)).get('ticket') || ''
    const res = await api('convite', { method: 'POST', body: { op: 'resgatar', s: slug, p: ini, segredo } })
    if (res?.conta?.token) {
      conta = res.conta; invite = res.convite; fromLink = true
      store.set('conta', conta.token); store.set('sess', { key: conta.key, name: conta.nome })
    } else linkUsed = true
  }
  if (ini && conta && invite) {
    invite.pw = conta.pw
    history.replaceState(null, '', '/' + slug + location.search)
  }
}
canal = params.get('sala') || invite?.sala || ''

async function login(pw, key, name) {
  const r = await api('conta', { method: 'POST', body: { op: 'login', pw, key, nome: name } })
  if (r?.token) { store.set('conta', r.token); conta = { key, nome: name, pw, token: r.token } }
  if (r?.token) store.set('sess', { key, name, pw }) // a senha fica junto: se o token sumir, entra de novo sozinho
  else store.set('sess', { key, name })
  return !!r?.token
}
{
  const film = invite?.filme || CFG.subtitulo || ''
  const when = 'É só entrar'
  $('#lobbyWhen').textContent = `Sessão · ${when}`
  $('#lobbyTitle').textContent = film || CFG.nome
  $('#lobbySub').textContent = film ? `no ${CFG.nome}` : (CFG.convidados && !invite ? 'Diga seu nome para entrar' : 'Escolha quem você é para entrar')
  if (invite) $('#pwField').hidden = true
  if (invite) renderTicket(invite, when)
}
// Convite = ingresso: pôster, filme, quando e um canhoto destacável
function renderTicket(inv, when) {
  $('#gate').classList.add('lobby--ticket')
  const n = inv.pessoas.length + (inv.convidados ? 1 : 0)
  const num = String([...(slug || 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7)).padStart(5, '0')
  const poster = inv.poster ? el('img', { className: 'ticket__poster', src: inv.poster, alt: '' }) : el('div', { className: 'ticket__poster ticket__poster--none' }, icon('film'))
  $('.lobby__head').replaceChildren(el('div', { className: 'ticket' },
    poster,
    el('div', { className: 'ticket__main' },
      el('span', { className: 'ticket__kicker', textContent: `${CFG.nome} apresenta` }),
      el('h1', { className: 'ticket__film', textContent: inv.filme || 'Bora pro Cineminha?' }),
      inv.nota != null ? el('p', { className: 'ticket__rating', textContent: `★ ${inv.nota}${inv.fonteNota ? ' · ' + inv.fonteNota : ''}${inv.ano ? ' · ' + inv.ano : ''}` }) : '',
      el('div', { className: 'ticket__meta' },
        el('div', {}, el('small', { textContent: 'Sessão' }), el('b', { textContent: when })),
        el('div', {}, el('small', { textContent: 'Sala' }), el('b', { textContent: CFG.nome })),
        el('div', {}, el('small', { textContent: 'Convidados' }), el('b', { textContent: String(n) })))),
    el('div', { className: 'ticket__stub' }, el('span', { textContent: 'Ingresso' }), el('b', { textContent: 'Nº ' + num }), el('i', {}, icon('ticket')))))
}
const whoEl = $('#who')
const allowed = id => !linkUsed && (!invite || invite.pessoas.includes(id) || id === 'kellyson') // o dono entra em qualquer sessão
const guestsOk = !linkUsed && CFG.convidados && (!invite || invite.convidados)
function whoCard(value, p, disabled, note) {
  const art = el('span', { className: 'whocard__art' })
  if (p.boneco) art.append(el('img', { className: 'whocard__boneco', src: p.boneco, alt: '', draggable: false }))
  art.append(p.foto ? el('img', { className: 'pfp whocard__pfp', src: p.foto, alt: '', width: 44, height: 44 }) : pfpImg(value, 44))
  const lab = el('label', { className: 'whocard' + (disabled ? ' absent' : ''), title: note || '' },
    el('input', { type: 'radio', name: 'who', value, disabled: !!disabled }),
    el('span', { className: 'whocard__in' }, art, el('b', { textContent: p.nome }), note ? el('small', { textContent: note }) : ''))
  lab.style.setProperty('--c', p.cor || 'var(--accent)')
  return lab
}
const ocupado = id => !!invite?.ocupados?.includes(id) && conta?.key !== id
PEOPLE.filter(p => allowed(p.id) && !ocupado(p.id)).forEach(p => whoEl.append(whoCard(p.id, p, p.ausente, p.ausente ? 'não vem hoje' : '')))
// Entrada aberta (sem convite): o principal é dizer o seu nome; "você é algum desses?" vem embaixo, menor
const entradaNome = guestsOk && !invite
if (entradaNome) {
  document.body.classList.add('entrada-nome')
  $('#guestField').hidden = false
  $('#guestField span').textContent = 'Como te chamam?'
  $('#guestName').placeholder = 'Seu nome'
  $('#guestField').after($('.lobby__go'))
  whoEl.before($('#guestField'), $('.lobby__go'), el('p', { className: 'entrada-ou' }, el('span', { textContent: 'ou, você é algum desses?' })))
  whoEl.querySelector('legend')?.remove()
  $('.lobby__go').lastChild.textContent = 'Entrar'
} else if (guestsOk) whoEl.append(whoCard('guest', { nome: 'Convidado', cor: '#a9b6bf', ...(CFG.convidado || {}) }))
if (invite && !whoEl.querySelector('input')) whoEl.append(el('p', { className: 'who__vazio', textContent: 'Todo mundo deste convite já entrou. Se você é um deles em outro aparelho, peça um link pessoal.' }))
whoEl.addEventListener('change', () => {
  const picked = document.querySelector('input[name=who]:checked')?.value
  if (!entradaNome) $('#guestField').hidden = picked !== 'guest'
  if (picked === 'guest') return $('#guestName').focus()
  // com a senha já conhecida (convite ou digitada), clicar no cartão já entra
  if (invite || $('#pw').value.trim() || CFG.senhaAberta) $('#gateForm').requestSubmit()
})
function gateErr(msg) {
  $('#gateErr').textContent = msg
  $('#gateErr').hidden = false
  $('#gate').classList.remove('shake'); void $('#gate').offsetWidth; $('#gate').classList.add('shake')
}
// entrada aberta: sem campo de senha (o site usa a senha pública da config)
if (CFG.senhaAberta && $('#pwField')) $('#pwField').hidden = true
if (inviteMissing) gateErr('Esse convite não existe mais. Entre com a senha da sala.')
const okPw = async pw => crypto.subtle ? await sha(pw) === CFG.senhaHash : true
$('#gateForm').addEventListener('submit', async e => {
  e.preventDefault()
  const pw = invite ? invite.pw : $('#pw').value.trim().toLowerCase() || CFG.senhaAberta || ''
  if (!pw) { $('#pw').focus(); return gateErr('Digite a senha da sala.') }
  if (!await okPw(pw)) return gateErr('Senha errada.')
  // no modo "diga seu nome", digitar o nome e apertar Entrar é entrar como convidado
  const picked = document.querySelector('input[name=who]:checked')?.value || (entradaNome && $('#guestName').value.trim() ? 'guest' : '')
  if (!picked) return entradaNome ? ($('#guestName').focus(), gateErr('Diga seu nome ou escolha quem você é.')) : gateErr('Escolha quem você é.')
  let key, name
  if (picked === 'guest') {
    name = $('#guestName').value.trim().slice(0, 24)
    if (!name) return gateErr('Digite seu nome.')
    key = guestKey(name)
  } else { key = picked; name = person(key).nome }
  // link de grupo: ocupa o lugar (o cartão some para quem abrir depois)
  if (invite && !key.startsWith('g:')) {
    const r = await api('convite', { method: 'POST', body: { op: 'ocupar', s: slug, key, pw } })
    if (r?.ocupado) return gateErr(`${name} já entrou por este convite. Se é você em outro aparelho, peça um link pessoal.`)
  }
  if (!await login(pw, key, name)) {
    if(cotas().redis<100 || !crypto.subtle || invite)return gateErr('Não foi possível entrar. Tente novamente.')
    conta=null
    return enter(pw,guestKey(name),name)
  }
  enter(pw, key, name)
})
async function enter(pw, key, name) {
  if (me.key) return
  turnServers(pw)
  me.key = key; me.name = name; roomPw = pw
  store.set('sess', { key, name, pw }) // entrou: da próxima vez é direto, como esta pessoa
  me.seat = Number.isInteger(store.get('seat')) ? store.get('seat') : -1
  me.since = Date.now()
  Object.assign(prefs, DEFAULT_PREFS, normalizeAudioPrefs(store.get('prefs:' + key)))
  await loadPrefs()
  renderAccountBadge()
  $('#admHeading').hidden = me.key !== 'kellyson'
  $('#admLogin').hidden = me.key !== 'kellyson'
  abreCortinaEntrada()
  setTimeout(ligaLateral, 300)
  $('#gate').hidden = true
  document.body.classList.remove('locked')
  document.documentElement.classList.remove('auto')
  audioCtx()
  me.soJogar = params.get('modo') === 'jogar' || (ESTADO ? !!ESTADO.soJogar : store.get('soJogar:' + key) === true)
  // sem sala no link (e sem ser um F5 dentro de uma sala): a pessoa escolhe em qual sala entrar
  if (!VOLTA && !ESTADO && !params.get('sala') && !invite?.sala) {
    const id = await escolheSala()
    canal = id
    const u = new URL(location.href); id ? u.searchParams.set('sala', id) : u.searchParams.delete('sala'); history.replaceState(null, '', u.pathname + u.search)
  } else if (!ESTADO && params.get('modo') !== 'jogar') {
    voltaFim()
    await escolheModo()
  }
  if (!await reservarSala(canal)) {
    voltaFim()
    $('#kickedTit').textContent = 'Sala aberta em outra aba'
    $('#kickedMsg').textContent = 'Para evitar eco, saia da sala na outra aba antes de entrar aqui.'
    mostrarSaida()
    document.body.classList.add('locked')
    return
  }
  clube.iniciar()
  aplicaModo()
  start(pw)
  avisoCotas()
  if (!me.soJogar) micOn(!ESTADO, ESTADO?.muted)
  if (ESTADO?.deaf) setDeaf(true, true)
  if (ESTADO?.rascunho) $('#chatInput').value = ESTADO.rascunho
  admRestore()
  if (!VOLTA) setTimeout(() => somPresenca('euEntrei',me), 400)
  loadCanais()
}

/* ---------- Escolher a sala ao entrar ----------
   Não existe mais "cair na principal": aparecem as salas com quem está em cada uma, e a pessoa escolhe
   (ou cria uma nova, para jogar ou conversar sem atrapalhar ninguém). */
// "🎮 Jogos" → ['🎮', 'Jogos']: o emoji do começo vira o ícone da sala
const emojiDe = nome => { const m = String(nome || '').match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u); return m ? [m[1], m[2] || nome] : ['', nome] }
// Voz é opcional. Jogos, chat e presença continuam na mesma sala de dados.
function opcoesEntrada(entrar) {
  const box = el('div', { className: 'escolhe__modos' })
  for (const [solo, ic, titulo, desc] of [
    [false, 'headphones', 'Com call', 'Ouça e fale pelo Cineminha'],
    [true, 'gamepad-2', 'Só jogar', 'Jogos e chat, sem voz nem microfone'],
  ]) {
    const b = el('button', { type: 'button', ariaPressed: String(me.soJogar === solo) }, icon(ic),
      el('span', {}, el('b', { textContent: titulo }), el('small', { textContent: desc })))
    b.onclick = () => {
      me.soJogar = solo
      for (const item of box.children) item.ariaPressed = String(b === item)
      entrar?.()
    }
    box.append(b)
  }
  return box
}
function prepararVoz() {
  return previaVoz({el,prefs,salvar:savePrefs,contexto:audioCtx,perfis:VOICE_PROFILES})
}
function escolheModo() {
  return new Promise(ok => {
    const tela = el('div', { className: 'escolhe', role: 'dialog', ariaLabel: 'Como entrar na sala' })
    tela.append(el('div', { className: 'escolhe__box' },
      el('img', { className: 'escolhe__logo', src: 'assets/icon.svg', alt: '' }),
      el('h2', { textContent: 'Como você quer entrar?' }),
      opcoesEntrada(() => { tela.remove(); ok() }),prepararVoz()))
    document.body.append(tela)
  })
}
function aplicaModo() {
  const solo = me.soJogar
  if(nuvem)for(const p of peers.values())if(p.nuvem)nuvem.atualizar(p.nuvem)
  store.set('soJogar:' + me.key, solo)
  document.body.classList.toggle('so-jogar', solo)
  $('#entrarVoz').hidden = !solo
  const sair = $('#btnSairCall')
  sair.title = sair.querySelector('span').textContent = solo ? 'Sair da sala' : 'Sair da call'
  setIcon(iconOf(sair), solo ? 'log-out' : 'phone-off')
  $('.empty__box h2').textContent = solo ? 'Jogos' : 'O que vai passar hoje?'
  if (solo && !$('.galeria-acoes')) {
    const acao = (ic, nome, fn) => el('button', { type: 'button', ariaLabel: nome, onclick: fn }, icon(ic), el('span', { textContent: nome }))
    const chat = acao('message-square', 'Chat', () => setChat(!chatVisible()))
    const voltar = acao('minimize', 'Voltar', () => document.fullscreenElement ? toggleFs() : setPalco(false))
    voltar.className = 'galeria-voltar'
    chat.id = 'galeriaChat'
    chat.ariaExpanded = 'false'
    $('.empty__box').append(el('div', { className: 'galeria-acoes' },
      el('div', { className: 'galeria-rostos' }), chat,
      el('button', { type:'button', className:'clube-saldo', ariaLabel:'Clube da Pipoca', title:'Conquistas e loja', onclick:()=>clube.abrir() }, clube.moeda(), String(clube.saldo())),
      acao('headphones', 'Entrar na call', alternarVoz), voltar, acao('log-out', 'Sair da sala', sairDaCall)),
      gradeJogos(id => abreJogo(id)))
    $('#chat .chat__head').append(el('button', { type: 'button', className: 'galeria-fechar', ariaLabel: 'Fechar chat', onclick: () => setChat(false) }, icon('x')))
    atualizaGrade()
  }
  if ($('#alternarVoz')) $('#alternarVoz').textContent = solo ? 'Entrar na call com o microfone mudo' : 'Sair da call e continuar jogando'
  if (solo) {
    paraSussurro()
    micOff()
    $('#micModal').hidden = true
    me.muted = true
    me.speaking = false
    sussurros.clear()
    for (const id of [...voices.keys()]) dropVoice(id)
    $('.somjogo')?.remove()
  }
  updateDucking()
  applyAudioLevels()
  renderMic()
}
function somDespedida() {
  const ac = audioCtx()
  if (me.deaf || prefs.sfx <= 0) return
  if(me.aderecos?.some(id=>saidas.includes(id)))return somPresenca('euSai',me)
  if (sfxBuf.euSai) return sfx('euSai')
  // Se a saída for antes do download dos efeitos, toque duas notas descendentes.
  for (const [i,f] of [660,440].entries()) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11
    o.frequency.value = f
    g.gain.setValueAtTime(.001,t); g.gain.linearRampToValueAtTime(.18,t+.01); g.gain.exponentialRampToValueAtTime(.001,t+.23)
    o.connect(g).connect(mix.sfx); o.start(t); o.stop(t+.24)
  }
}
function alternarVoz() {
  if (!me.soJogar) somDespedida()
  me.soJogar = !me.soJogar
  atualizarDispositivos()
  if (!me.soJogar && params.get('modo') === 'jogar') {
    const u = new URL(location.href)
    u.searchParams.delete('modo')
    history.replaceState(null, '', u)
  }
  aplicaModo()
  if (me.soJogar) {
    fecharNuvem()
    pessoasNaSala()
    for (const [id,p] of peers) {
      p.vozRemota=p.videoRemoto=null
      rotaMidia(id,'voz',false)
      rotaMidia(id,'tela',false)
    }
  } else if(room) iniciarNuvem(room)
  sendHello()
  renderAll()
  renderLateral()
  closePops()
  toast(me.soJogar ? 'Só jogar · Voz desconectada' : 'Na call · Microfone mudo')
}
$('#entrarVoz').addEventListener('click', alternarVoz)

async function escolheSala() {
  const tela = el('div', { className: 'escolhe', role: 'dialog', ariaLabel: 'Escolha a sala' })
  document.body.append(tela)
  let lista = [], assinatura = '', desvio = 0 // desvio: relógio do servidor - relógio daqui
  const agora = () => Date.now() + desvio
  return new Promise(ok => {
    const entra = id => { clearInterval(t); clearInterval(tk); tela.classList.add('sai'); setTimeout(() => tela.remove(), 300); ok(id) }
    // os tempos ficam em data-desde e só o texto é trocado (sem recriar o cartão, que piscava)
    const tempo = (desde, cls) => { const x = el('i', { className: cls }); x.dataset.desde = desde || ''; return x }
    const tick = () => tela.querySelectorAll('[data-desde]').forEach(x => { const d = +x.dataset.desde; x.textContent = d ? durTxt(agora() - d) : '' })
    const cartao = c => {
      const gente = [...(c.pres || [])].sort((a, b) => (a.desde || 0) - (b.desde || 0))
      const nome = p => p.name || person(p.key).nome
      const b = el('button', { type: 'button', className: 'escolhe__sala' + (gente.length ? ' cheia' : '') },
        el('span', { className: 'escolhe__ic' }, gente.length ? el('span', { className: 'escolhe__rostos' }, ...gente.slice(0, 5).map(p => pfpImg(p.key, 34, p.name))) : emojiDe(c.nome)[0] ? el('span', { className: 'escolhe__emoji', textContent: emojiDe(c.nome)[0] }) : icon('armchair')),
        el('b', { textContent: emojiDe(c.nome)[1] }),
        gente.length
          ? el('span', { className: 'escolhe__gente' },
            ...gente.slice(0, 4).map(p => el('small', { title: `${nome(p)} está na sala há quanto tempo` }, el('span', { textContent: nome(p) }), tempo(p.desde))),
            gente.length > 4 ? el('small', { textContent: `e mais ${gente.length - 4}` }) : '')
          : el('small', { textContent: 'Sala livre' }),
        gente.length && c.callIni ? el('span', { className: 'escolhe__call', title: 'Tempo de sessão da sala' }, el('span', { className: 'escolhe__aovivo' }), 'há ', tempo(c.callIni)) : '',
        el('em', { textContent: 'Entrar' }))
      b.addEventListener('click', () => entra(c.id))
      return b
    }
    const nova = el('form', { className: 'escolhe__nova' }, icon('plus'), el('input', { maxLength: 30, placeholder: 'Nome da nova sala' }), el('button', { type: 'submit', className: 'btn btn--primary', textContent: 'Criar e entrar' }))
    nova.addEventListener('submit', async e => {
      e.preventDefault()
      const nome = nova.querySelector('input').value.trim()
      if (!nome) return nova.querySelector('input').focus()
      const r = await api('sala', { method: 'POST', body: { op: 'canal-novo', pw: roomPw, nome, key: me.key } })
      if (!r?.canal) return toast('Não consegui criar a sala.')
      canais.push({ ...r.canal, pres: [] }); entra(r.canal.id)
    })
    const grade = el('div', { className: 'escolhe__grade' }, ...Array.from({ length: 3 }, () => el('div', { className: 'escolhe__sala esq' })))
    tela.append(el('div', { className: 'escolhe__box' },
      el('img', { className: 'escolhe__logo', src: 'assets/icon.svg', alt: '' }),
      el('h2', { textContent: `Boa sessão, ${me.name}!` }),
      el('h3', { textContent: 'Como quer entrar?' }), opcoesEntrada(), prepararVoz(),
      el('h3', { textContent: 'Escolha uma sala' }), grade, nova))
    let ocupado = false
    const atualiza = async () => {
      if (ocupado || document.hidden) return // rede lenta: não empilha pedidos; aba escondida não gasta (volta em até 6 s)
      ocupado = true
      try {
        const r = await api('sala', { method: 'POST', body: { op: 'canais', pw: roomPw } })
        if (!Array.isArray(r?.canais) || !tela.isConnected) return
        if (r.agora) desvio = r.agora - Date.now()
        canais = r.canais
        // salas com gente primeiro; depois a ordem de cada um
        lista = ordena([...r.canais], prefs.ordemSalas).sort((a, b) => (b.pres?.length || 0) - (a.pres?.length || 0))
        // só redesenha quando algo mudou de verdade (quem está, nome, início da call)
        const ass = JSON.stringify(lista.map(c => [c.id, c.nome, c.callIni, (c.pres || []).map(p => [p.key, p.name, p.desde])]))
        if (ass !== assinatura) {
          const primeira = !assinatura
          assinatura = ass
          grade.classList.toggle('viva', !primeira) // a animação de entrada só na primeira vez
          grade.replaceChildren(...lista.map(cartao))
        }
        tick()
      } finally { ocupado = false }
    }
    atualiza()
    const t = setInterval(atualiza, 12000), tk = setInterval(tick, 15000)
  })
}

/* ---------- WebRTC: Opus estéreo nas transmissões ---------- */
const FilmPC = criaFilmPC({ aoMudar: (pc, estado) => iceReport(pc, estado), evento: (k, t) => evento(k, t) })
async function iceReport(pc, estado) {
  if (pc._rep === estado) return
  pc._rep = estado
  let via = ''
  try {
    const st = await pc.getStats()
    st.forEach(r => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') { const l = st.get(r.localCandidateId), rm = st.get(r.remoteCandidateId); via = `${l?.candidateType}/${l?.protocol} ↔ ${rm?.candidateType}` } })
  } catch {}
  api('sala', { method: 'POST', body: { op: 'diag', pw: roomPw, d: { key: me.key, estado, turn: pc._turn, cands: [...pc._cands], via, ua: navigator.userAgent.slice(0, 180) } } })
}
const pcsOf = () => { const p = room?.getPeers?.() || {}; return p instanceof Map ? p : new Map(Object.entries(p)) }

/* ---------- Recarregar sem cara de recarregar ----------
   Quem recarrega (F5, versão nova, pedido do admin) vê "Reconectando…" por cima até a sala voltar,
   e não ouve de novo o "entrou" de quem já estava lá. Antes de recarregar avisa os outros,
   que tratam como uma queda rápida: o lugar fica apagado e ninguém vê "saiu"/"entrou". */
const VOLTA = (() => {
  try {
    const v = JSON.parse(sessionStorage.getItem('cine.volta') || 'null'); sessionStorage.removeItem('cine.volta')
    if (v && Date.now() - v.t < 60000) return v
    if (performance.getEntriesByType?.('navigation')[0]?.type === 'reload') return { t: Date.now(), m: 'f5' }
  } catch {}
  return null
})()
// o que a pessoa estava fazendo antes de recarregar: microfone, som e o texto meio digitado no chat
const ESTADO = VOLTA ? (() => { try { const e = JSON.parse(sessionStorage.getItem('cine.estado') || 'null'); return e && Date.now() - e.t < 120000 ? e : null } catch { return null } })() : null
function guardaEstado() { try { sessionStorage.setItem('cine.estado', JSON.stringify({ t: Date.now(), soJogar: me.soJogar, muted: !!me.muted, deaf: !!me.deaf, rascunho: chatCh ? '' : $('#chatInput')?.value || '' })) } catch {} }
const voltaAte = VOLTA ? Date.now() + 20000 : 0
const voltandoAgora = () => Date.now() < voltaAte // durante a volta, quem já estava na sala não é anunciado de novo
const voltaTxt = m => m === 'versao' ? 'Atualizando…' : 'Reconectando…'
function voltaTela(m) { const v = $('#volta'); if (!v) return; $('#voltaTxt').textContent = voltaTxt(m); v.classList.remove('sai'); v.classList.add('show') }
function voltaFim() {
  const v = $('#volta'), h = document.documentElement
  if (!v || v.classList.contains('sai') || (!v.classList.contains('show') && !h.classList.contains('voltando'))) return
  v.classList.add('sai')
  setTimeout(() => { v.classList.remove('show', 'sai'); h.classList.remove('voltando') }, 350)
}
if (VOLTA) { $('#voltaTxt').textContent = voltaTxt(VOLTA.m); setTimeout(voltaFim, 10000) }
let recarregando = false
function recarregar(motivo) {
  if (recarregando) return
  recarregando = true
  try { sessionStorage.setItem('cine.volta', JSON.stringify({ t: Date.now(), m: motivo })) } catch {}
  guardaEstado()
  voltaTela(motivo)
  try { actions?.hello.send({ ...helloMsg(), volta: 1 }) } catch {}
  setTimeout(() => location.reload(), 350)
}

/* ---------- Atualização automática ---------- */
let baseVer = null, baseCss = null, cssVer = '', pendingUpdate = false, recargaMarcada = false, avisouJogo = false
// só o visual mudou: troca as folhas de estilo no lugar (a nova carrega antes de a antiga sair, sem piscar)
function trocaCss(c) {
  cssVer = c
  document.querySelectorAll('link[rel=stylesheet]').forEach(old => {
    const u = new URL(old.href, location.href)
    if (u.origin !== location.origin) return
    u.searchParams.set('c', c)
    const novo = old.cloneNode()
    novo.href = u.pathname.replace(/^\//, '') + u.search
    novo.onload = novo.onerror = () => old.remove()
    old.after(novo)
  })
}
async function checkVersion() {
  try {
    const { v, c } = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json()
    if (baseVer === null) { baseVer = v; baseCss = c; return }
    if (v === baseVer) { if (c && c !== baseCss) { baseCss = c; trocaCss(c) } return }
    const jogando = () => ativos().length > 0
    if (myShare) {
      if (!pendingUpdate) toast('Versão nova no ar: atualiza quando você parar de projetar', 6000)
      pendingUpdate = true
    } else if (jogando()) {
      // partida rolando: espera ela acabar (esta checagem roda de novo a cada 20 s)
      if (!avisouJogo) toast('Versão nova no ar: atualiza quando o jogo acabar', 5000)
      avisouJogo = true
    } else if (!recargaMarcada) {
      // cada um recarrega num instante diferente: a sala não cai inteira de uma vez
      recargaMarcada = true
      setTimeout(() => { if (myShare) pendingUpdate = true; else if (jogando()) recargaMarcada = false; else recarregar('versao') }, Math.random() * 5000)
    }
  } catch {}
}
checkVersion()
setInterval(checkVersion, 20000)

/* ---------- Rede (P2P via Trystero) ---------- */
// servidores de sinalização (Nostr) da call: escolhidos a dedo. Os padrões do Trystero para o nosso appId estavam
// 3 fora do ar e 1 bloqueando por excesso de pedidos (21/11/2026). Testados com dois navegadores se achando (≈1 s);
// damus.io e red5d aceitam a conexão mas não repassam. Todo mundo precisa usar a mesma lista.
const RELAYS = ['nos.lol', 'relay.primal.net', 'nostr.mom', 'relay.snort.social', 'cdn.satellite.earth', 'relay.flashapp.me'].map(h => 'wss://' + h)
const peers = new Map() // peerId -> {key, name, speaking, muted, rtt}
const shareInfo = new Map() // peerId -> {kind, game, paused, subs, n}
let actions = null, room = null, roomId = ''
const messages = []
const sumindo = new Map() // key -> {name, seat, timer}: caiu ou recarregou; o "saiu" só aparece se não voltar logo
const avisouVolta = new Map() // key -> até quando esperar (avisou que ia recarregar)
const QUEDA_MS = 12000, RECARGA_MS = 45000
async function avisarSaida() {
  // Dê tempo ao canal de dados para entregar a intenção antes de fechar a conexão.
  if (!actions || !peers.size) return
  try {
    await Promise.race([Promise.resolve(actions.hello.send({ ...helloMsg(), sai: 1 })).then(() => sleep(90)), sleep(300)])
  } catch {}
}
function someDaSala(p) {
  if (p.key === me.key || [...peers.values()].some(x => x.key === p.key)) return
  const avisou = (avisouVolta.get(p.key) || 0) > Date.now()
  clearTimeout(sumindo.get(p.key)?.timer)
  avisouVolta.delete(p.key)
  if (p.saindo) {
    sumindo.delete(p.key)
    const msg = p.name + (p.soJogar ? ' saiu da sala' : ' saiu da call')
    evento('saiu', msg); sysMsg(msg); somPresenca('saiu',p)
    return
  }
  evento('rede', p.name + ' está reconectando')
  if (!avisou) quedaDe(p.key)
  const timer = setTimeout(() => {
    sumindo.delete(p.key)
    if ([...peers.values()].some(x => x.key === p.key)) return
    sysMsg(p.name + ' perdeu a conexão')
    evento('saiu', p.name + ' não reconectou')
    renderAll()
  }, avisou ? RECARGA_MS : QUEDA_MS)
  sumindo.set(p.key, { name: p.name, seat: p.seat, timer })
}
function renderReconexao() {
  let aviso = $('#presencaVolta')
  if (!sumindo.size || !room) return aviso?.remove()
  if (!aviso) {
    aviso = el('div', {id:'presencaVolta',role:'status'})
    ;(document.fullscreenElement || document.body).append(aviso)
  }
  aviso.textContent = [...sumindo.values()].map(p => p.name).join(', ') + ' · Reconectando…'
}
const seen = new Set()
let msgN = 0
let banner = null // último aviso do admin (reenviado a quem chega)

// Uma sessão por canal no mesmo perfil de navegador, inclusive se a outra aba
// entrou como convidado. Não comparar apelidos de pessoas em dispositivos distintos.
let liberarSala
async function reservarSala(id) {
  if (!navigator.locks) return true
  return new Promise(resolve => {
    navigator.locks.request('cineminha:sala:'+id, { ifAvailable:true }, lock => {
      if (!lock) return resolve(false)
      liberarSala?.()
      return new Promise(fim => { liberarSala=fim; resolve(true) })
    }).catch(() => resolve(true))
  })
}

let nuvem=null, tentativaNuvem=0
let presencaLK=new Map(), presencaRedis=[]
function pessoasNaSala(){
  const diretos=new Set([...peers.values()].map(p=>p.key))
  srvPres.clear()
  for(const [key,name] of [...presencaRedis.filter(p=>!p.nuvem || !nuvem?.online).map(p=>[p.key,p.name]),...presencaLK]){
    if(key!==me.key && !diretos.has(key))srvPres.set(key,name)
  }
  renderSeats(); renderNet(); renderLateral()
  if(srvPres.size && !pollTimer){pollChat();pollTimer=setInterval(pollChat,8000)}
  if(!srvPres.size && pollTimer){clearInterval(pollTimer);pollTimer=0}
}
function fecharNuvem(){
  tentativaNuvem++
  presencaLK.clear(); presencaRedis=[]
  const anterior=nuvem
  nuvem=null
  anterior?.fechar()
  $('#perfilKrisp').disabled=true
}
function receberNuvem(identidade,voz,video,som){
  if(!nuvem)return
  const par=[...peers].find(([,p])=>p.nuvem===identidade)
  if(!par)return
  const [id,p]=par
  if(!p.key || p.key===me.key || p.saindo)return
  const confirmar=(tipo,ok)=>actions?.ctl.send({op:'recebendo',tipo,ok},{target:id})
  if(p.cochicho && voz)voz=p.vozRemota
  if(voz && !me.soJogar && !p.soJogar){
    if(p.vozRemota!==voz){
      p.vozRemota=voz
      playVoice(new MediaStream([voz]),id)
      confirmar('voz',true)
    }
  } else if(p.vozRemota){
    if(voices.get(id)?.srcObject?.getAudioTracks()[0]===p.vozRemota)dropVoice(id)
    p.vozRemota=null
    confirmar('voz',false)
  }
  if(video && shareInfo.has(id)){
    if(p.videoRemoto!==video || p.somRemoto!==som){
      p.videoRemoto=video;p.somRemoto=som
      addTile(id,new MediaStream(som?[video,som]:[video]))
      confirmar('tela',true)
    }
  } else if(p.videoRemoto){
    p.videoRemoto=null
    confirmar('tela',false)
  }
}
function rotaMidia(id,tipo,viaServidor){
  const p=peers.get(id)
  if(!p || !['voz','tela'].includes(tipo))return
  const chave=tipo==='voz'?'recebeVoz':'recebeTela'
  const usar=!!(viaServidor && nuvem && p.nuvem)
  if(!!p[chave]===usar)return
  p[chave]=usar
  const s=tipo==='voz'?mic?.stream:myShare?.stream
  if(!s)return
  if(usar)room?.removeStream(s,{target:id})
  else if(tipo==='voz')enviaMicrofone(id)
  else room?.addStream(s,{target:id,metadata:{screen:1}})
}
async function iniciarNuvem(ativa){
  if(me.soJogar || !conta?.token || cotas().livekit>=100 || params.get('rede')==='direta')return
  const tentativa=++tentativaNuvem
  const resposta=await api('conta',{method:'POST',body:{op:'midia',canal,t:conta.token}})
  if(resposta?.esgotado)toast('Cota do LiveKit atingida. Usando a conexão direta.',8000)
  if(!resposta?.acesso || room!==ativa || tentativa!==tentativaNuvem)return
  let atual
  function direta(cota=false){
    if(!atual || atual!==nuvem || room!==ativa)return
    fecharNuvem()
    pessoasNaSala()
    for(const [id,p] of peers){
      p.vozRemota=p.videoRemoto=null
      rotaMidia(id,'voz',false);rotaMidia(id,'tela',false)
    }
    sendHello()
    if(!cota)toast('LiveKit desconectou. Retomando a conexão direta.')
  }
  try {
    const {conectarNuvem}=await import('./core/nuvem.js')
    atual=await conectarNuvem(resposta.acesso,(...args)=>{if(atual && atual===nuvem)receberNuvem(...args)},direta,toast,lista=>{
      if(!atual || atual!==nuvem || room!==ativa)return
      presencaLK=lista
      pessoasNaSala()
    })
    if(room!==ativa || tentativa!==tentativaNuvem || cotas().livekit>=100 || cotas().redis>=100){atual.fechar();return}
    atual.direta=direta
    nuvem=atual
    presencaLK=nuvem.pessoas(); pessoasNaSala()
    $('#perfilKrisp').disabled=!resposta.krisp
    sendHello()
    for(const p of peers.values())if(p.nuvem)nuvem.atualizar(p.nuvem)
    if(mic)nuvem.voz(mic,mic.effectiveEngine==='krisp')
    if(myShare)nuvem.tela(myShare.stream,perfisVideo[myShare.perfil]||perfisVideo.cinema,+limiteUpload.value||12)
  } catch {if(room===ativa)toast('LiveKit indisponível. A sala segue em conexão direta.')}
}
async function start(pw) {
  const extra = canal
  roomId = await roomIdDe(pw, extra)
  const ice = await Promise.race([turnServers(pw), new Promise(r => setTimeout(() => r([]), 8000))])
  if (!ice.length) console.warn('Sem ponte TURN: conexão só direta')
  room = joinRoom({ appId: CFG.appId, password: pw, rtcPolyfill: FilmPC, turnConfig: ice, relayConfig: { urls: RELAYS } }, roomId)
  const mk = n => room.makeAction(n)
  actions = Object.fromEntries(ACOES.map(n => [n, mk(n)]))
  actions.cena.onMessage = (d, { peerId }) => companheiro.recebe(d, peerId)

  const salaAtiva = room
  room.onPeerJoin = id => {
    if (room !== salaAtiva) return
    peers.set(id, { key: '', name: '', speaking: false })
    companheiro.onPeerJoin(id)
    actions.hello.send(helloMsg(), { target: id })
    if (!chatCh && messages.some(m => !m.sys)) actions.hist.send(messages.filter(m => !m.sys).slice(-80), { target: id })
    if (!chatCh && msgReacts.size) actions.mre.send({ all: reactsDump() }, { target: id })
    if (midia) actions.mid.send(midiaSnap(), { target: id })
    radio?.onPeerJoin(id)
    faixa?.onPeerJoin(id)
    // A apresentação do participante informa se ele quer receber voz.
    if (sus) { setTimeout(cortaOutros, 300); if (prefs.susVer !== false) actions.sus.send({ on: true, para: sus.key, id:sus.id }, { target: id }) }
    if (myShare) {
      room.addStream(myShare.stream, { target: id, metadata: { screen: 1 } })
      actions.share.send(shareMsg(), { target: id })
      if (myShare.subs) actions.leg.send({ t: tiles.get(selfId)?.sub.dataset.raw || '' }, { target: id })
      setTimeout(tuneSenders, 2000)
    }
    if (banner) actions.adm.send(banner, { target: id })
    renderAll()
    pingLoop(id)
  }
  room.onPeerLeave = id => {
    if (room !== salaAtiva) return
    const p = peers.get(id)
    peers.delete(id)
    if(p && presencaLK.has(p.key) && !p.saindo)pessoasNaSala()
    atualizarDispositivos()
    companheiro.onPeerLeave(id)
    if (p?.name) someDaSala(p)
    if (shareInfo.has(id)) { shareInfo.delete(id); removeTile(id) }
    dropVoice(id)
    if (sussurros.delete(id)) { atualizaOuvir(); renderSussurro() }
    if (sus && !peersDaKey(sus.key).length) setTimeout(() => { if (sus && !peersDaKey(sus.key).length) { toast(`${sus.nome} saiu da call: o sussurro acabou`); paraSussurro() } }, QUEDA_MS)
    renderAll()
  }

  actions.hello.onMessage = (d, { peerId }) => {
    if (room !== salaAtiva || !peers.has(peerId)) return
    const h = lerHello(d, PEOPLE)
    if (!h) return
    if (h.volta) avisouVolta.set(h.key, Date.now() + RECARGA_MS)
    if (d.perfilAtualizado) api('conta?perfis=1').then(r => { if (r?.perfis) { applyPerfis(r.perfis); refreshProfileUI() } })
    const p = peers.get(peerId) || {}
    const isNew = !p.name
    const repetido = h.key === me.key || [...peers].some(([id, outro]) => id !== peerId && outro.key === h.key && !outro.saindo)
    if (h.sai) { if (p.key === h.key) { gesto(seatNodes.get(h.key),'saiu'); p.saindo = true; dropVoice(peerId) }; return }
    if (p.saindo) return
    const name = h.name
    const mudouVoz = isNew || p.soJogar !== h.soJogar
    Object.assign(p, { key: h.key, name, soJogar: h.soJogar, speaking: h.speaking, muted: h.muted, deaf: h.deaf, away: h.away, seat: h.seat, typing: h.typing, hidden: h.hidden, mesa: h.mesa })
    peers.set(peerId, p)
    if(srvPres.has(h.key))pessoasNaSala()
    p.mao=encaixe(h.key,d.mao)
    p.aderecos=objetos.filter(id=>Array.isArray(d.aderecos) && d.aderecos.slice(0,objetos.length).includes(id))
    p.nuvem=typeof d.nuvem==='string'?d.nuvem:null
    if(!p.nuvem){
      rotaMidia(peerId,'voz',false);rotaMidia(peerId,'tela',false)
      p.vozRemota=p.videoRemoto=null
    }
    if (d.key === me.key || h.soJogar) dropVoice(peerId)
    if(p.nuvem)nuvem?.atualizar(p.nuvem)
    if (h.key===me.key && !h.soJogar && (isNew || mudouVoz)) {
      p.dispositivo=String(d.dispositivo||'Outro dispositivo').slice(0,48)
      if(!me.soJogar && Number.isFinite(d.entrada) && d.entrada < me.since) alternarVoz()
      atualizarDispositivos()
    } else if(h.key===me.key) atualizarDispositivos()
    if (mic && mudouVoz) {
      if (!h.soJogar) enviaMicrofone(peerId)
      else if (!isNew) room.removeStream(mic.stream, { target: peerId })
    }
    if(sus?.enviados.has(peerId) && (h.key!==sus.key || h.soJogar))paraSussurro()
    if (sus) { cortaOutros(); if (h.key === sus?.key) actions.sus.send({ on: true, para: sus.key, id:sus.id }, { target: peerId }) }
    const voltou = sumindo.has(d.key)
    if (voltou) { clearTimeout(sumindo.get(d.key).timer); sumindo.delete(d.key); avisouVolta.delete(d.key) }
    if (voltou) {toast(name + ' reconectou', 1800);cenaLocal('volta')}
    if (isNew) voltaFim()
    else if (mudouVoz && h.key !== me.key) {
      sysMsg(name + (h.soJogar ? ' saiu da call e continua na sala' : ' entrou na call'))
      somPresenca(h.soJogar ? 'saiu' : 'entrou',p)
    }
    if (isNew) { if (!repetido && !voltou && !voltandoAgora()) { sysMsg(`${name} entrou`); somPresenca('entrou',p) }; evento('entrou', voltou ? `${name} voltou` : `conectou com ${name}`); conectadoDesde.set(peerId, Date.now()); faixa?.entrouAlguem(d.key, name); coup?.entrouAlguem(d.key); descarte?.entrouAlguem(d.key); parPerfeito?.entrouAlguem(d.key); amigosDeBosta?.entrouAlguem(d.key); dobradinha?.entrouAlguem(d.key); douLheUma?.entrouAlguem(d.key); naTesta?.entrouAlguem(d.key); quadro?.entrouAlguem(d.key); agentes?.entrouAlguem(d.key); impostor?.entrouAlguem(d.key); umaPalavra?.entrouAlguem(d.key) }
    applyPeerVols(); applyTileVols()
    renderAll()
  }

  room.onPeerStream = (stream, peerId, meta) => {
    if (room !== salaAtiva || !peers.has(peerId)) return
    const par=peers.get(peerId)
    if(meta?.voice){
      if(meta.privada){
        par.privada={id:meta.privada,stream}
        if(par.cochicho!==meta.privada)return
      }else{
        par.direta=stream
        if(par.vozRemota || par.cochicho)return
      }
    }
    if(!meta?.voice && par.videoRemoto)return
    if (meta?.voice) return me.soJogar || peers.get(peerId)?.soJogar || peers.get(peerId)?.key === me.key ? undefined : playVoice(stream, peerId)
    addTile(peerId, stream)
  }
  actions.share.onMessage = (d, { peerId }) => {
    const was = shareInfo.get(peerId)
    if (d?.on) {
      shareInfo.set(peerId, { ...lerShare(d), n: peers.get(peerId)?.name })
      if(peers.get(peerId)?.nuvem)nuvem?.atualizar(peers.get(peerId).nuvem)
      if (!was) { toast(`${peers.get(peerId)?.name || 'Alguém'} começou a projetar`); sfx('telaOn', peers.get(peerId)?.key) }
      tiles.get(peerId) && renderTile(peerId)
    } else if (was) {
      shareInfo.delete(peerId)
      const p=peers.get(peerId)
      if(p)p.videoRemoto=null
      removeTile(peerId)
      toast(`${peers.get(peerId)?.name || 'Alguém'} parou de projetar`); sfx('telaOff', peers.get(peerId)?.key)
    }
    layout()
  }
  actions.need.onMessage = (_, { peerId }) => {
    if (!myShare) return
    const s = myShare.stream
    try { room.removeStream(s, { target: peerId }) } catch {}
    setTimeout(() => { if (myShare?.stream === s) { room.addStream(s, { target: peerId, metadata: { screen: 1 } }); setTimeout(tuneSenders, 1500) } }, 500)
  }
  actions.react.onMessage = (d, { peerId }) => gotReact(d, peerId)
  actions.mre.onMessage = (d, { peerId }) => gotMsgReact(d, peerId)
  actions.mid.onMessage = d => gotMidia(d)
  actions.rad.onMessage = d => radio?.got(d)
  actions.jogo.onMessage = (d, { peerId }) => {
    const [id, x] = jogoDaMsg(d)
    const k = peers.get(peerId)?.key
    if (jogos[id]) return jogos[id].got(x, k)
    carregaJogo(id).then(j => j?.got(x, k))
  }
  actions.chat.onMessage = (m, { peerId }) => chatChegou({ ...m, from: peerId })
  actions.hist.onMessage = list => Array.isArray(list) && list.forEach(m => m && !m.sys && (m.ch||'')===chatCh && addMsg(m, true))
  actions.spk.onMessage = (d, { peerId }) => { const p = peers.get(peerId); if (p) { p.speaking = !!d; if (sussurros.has(peerId)) atualizaOuvir(); else applyPeerVols(); renderSeats() } }
  actions.sus.onMessage = (d, { peerId }) => gotSussurro(d, peerId)
  actions.pausa.onMessage = (_, { peerId }) => gotPause(peers.get(peerId)?.name || 'Alguém')
  actions.leg.onMessage = (d, { peerId }) => showSub(peerId, typeof d?.t === 'string' ? d.t.slice(0, 400) : '')
  actions.adm.onMessage = (d, { peerId }) => onAdmin(d, peerId)
  actions.ctl.onMessage = (d, { peerId }) => {
    if(room!==salaAtiva)return
    if(d?.op==='recebendo')return rotaMidia(peerId,d.tipo,d.ok===true)
    if(d?.op==='transferir')return transferirCall(peerId,d)
    gotCtl(d, peers.get(peerId)?.name || 'Alguém', peerId)
  }

  iniciarNuvem(salaAtiva)
  if (mic) setTimeout(tuneSenders, 2000)
  loadLayout()
  renderAll()
  // o chat é da sessão: primeiro descobre quando ela começou, depois carrega só o que veio desde então
  clearInterval(presTimer)
  let pendente=false, ultima=0
  const renovar=async()=>{
    if(pendente || room!==salaAtiva || Date.now()-ultima<(nuvem?.online?29000:14000))return
    pendente=true; ultima=Date.now()
    try{await heartbeat()}finally{pendente=false}
  }
  renovar().finally(()=>{if(room===salaAtiva)loadHistory()})
  presTimer=setInterval(renovar,15000)
}

/* ---------- Presença pelo servidor ----------
   Reserva para quando a conexão direta (P2P) não fecha: a pessoa aparece sentada
   (meio apagada) e o chat passa a ser buscado no servidor a cada 4 s. */
/* ---------- Diagnóstico: estado de cada conexão, eventos e tempo de call ---------- */
const evBuf = [] // eventos ainda não enviados ao servidor
function evento(k, t) { evBuf.push({ ts: Date.now(), k, t: String(t).slice(0, 200) }); if (evBuf.length > 60) evBuf.splice(0, evBuf.length - 60) }
const quedas = new Map() // key -> horários em que a conexão caiu
function quedaDe(key) { if (!key) return; const l = (quedas.get(key) || []).filter(t => Date.now() - t < 10 * 60e3); l.push(Date.now()); quedas.set(key, l) }
const conectadoDesde = new Map() // peerId -> quando conectou
const desdeSrv = new Map() // key -> online desde (servidor)
let callIni = 0
const entrouEm = Date.now()
// erros que o Trystero só joga no console também vão para o diário
{ const ce = console.error.bind(console); console.error = (...a) => { try { const t = a.map(String).join(' '); if (/Trystero|RTCPeerConnection|setRemoteDescription/.test(t)) evento('erro', t.slice(0, 200)) } catch {} ; ce(...a) } }
document.addEventListener('visibilitychange', () => evento('aba', document.hidden ? 'aba em segundo plano' : 'voltou para a aba'))
// a lista de salas não é atualizada com a aba escondida: ao voltar, pega na hora
document.addEventListener('visibilitychange', () => { if (!document.hidden && room && document.body.classList.contains('com-lateral')) loadCanais() })
const navegador = () => { const u = navigator.userAgent; const b = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Outro'; const so = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac OS/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : ''; return `${b}${so ? ' · ' + so : ''}` }
const statsAntes = new Map() // peerId -> { t, ain, aout }
async function coletaEstado() {
  const out = { nav: navegador(), mic: !mic ? 'sem' : me.muted ? 'mudo' : 'aberto', surdo: !!me.deaf, proj: myShare?.kind || '', oculta: document.hidden, entrou: entrouEm, peers: {} }
  for (const [id, pc] of pcsOf()) {
    const key = peers.get(id)?.key || ('?' + String(id).slice(0, 5))
    const d = { st: pc.connectionState || pc.iceConnectionState, quedas: (quedas.get(key) || []).filter(t => Date.now() - t < 10 * 60e3).length }
    try {
      const st = await pc.getStats()
      let ain = 0, aout = 0, perdidos = 0, recebidos = 0, vin = 0
      st.forEach(r => {
        if (r.type === 'inbound-rtp' && r.kind === 'audio') { ain += r.bytesReceived || 0; perdidos += r.packetsLost || 0; recebidos += r.packetsReceived || 0 }
        if (r.type === 'inbound-rtp' && r.kind === 'video') vin += r.bytesReceived || 0
        if (r.type === 'outbound-rtp' && r.kind === 'audio') aout += r.bytesSent || 0
        if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') {
          const l = st.get(r.localCandidateId), rm = st.get(r.remoteCandidateId)
          d.via = l?.candidateType === 'relay' || rm?.candidateType === 'relay' ? 'ponte' : 'direto'
          if (r.currentRoundTripTime != null) d.rtt = Math.round(r.currentRoundTripTime * 1000)
        }
      })
      const a = statsAntes.get(id), t = performance.now()
      if (a) { const dt = (t - a.t) / 1000; d.ain = Math.max(0, Math.round((ain - a.ain) * 8 / dt / 100) / 10); d.aout = Math.max(0, Math.round((aout - a.aout) * 8 / dt / 100) / 10); d.vin = Math.max(0, Math.round((vin - a.vin) * 8 / dt / 1000)) }
      statsAntes.set(id, { t, ain, aout, vin })
      if (recebidos) d.perda = Math.round(perdidos / (perdidos + recebidos) * 1000) / 10
    } catch {}
    if (peers.get(id)?.rtt != null && d.rtt == null) d.rtt = Math.round(peers.get(id).rtt)
    if (conectadoDesde.has(id)) d.desde = conectadoDesde.get(id)
    out.peers[key] = d
  }
  return out
}
let reconectando = false
function reconectarPorAdmin(por) {
  if (reconectando) return
  reconectando = true
  evento('admin', `reconectado a pedido de ${por || 'admin'}`)
  try { sessionStorage.setItem('cine.reconectado', por || 'admin') } catch {}
  toast(`${por || 'O admin'} reconectou você`, 2000)
  // manda o evento antes de recarregar
  api('sala', { method: 'POST', body: { op: 'aqui', r: roomId, pw: roomPw, key: me.key, name: me.name, ev: evBuf.splice(0) } }).finally(() => setTimeout(() => recarregar('admin'), 600))
}
try { const por = sessionStorage.getItem('cine.reconectado'); if (por) { sessionStorage.removeItem('cine.reconectado'); setTimeout(() => toast(`Reconectado a pedido de ${por}`, 3000), 3000) } } catch {}

let beats = 0
async function heartbeat() {
  if (!room || !me.key || !roomPw || cotas().redis>=100) return
  const ativa = room
  // A barra lateral tem seu próprio intervalo para consultar outros canais.
  if (++beats % 2 === 0 && $('#canalPop').hidden && !document.body.classList.contains('com-lateral') && !document.hidden) loadCanais()
  const est = await coletaEstado().catch(() => null)
  if (ativa !== room) return
  ultimoEst = est
  const ev = evBuf.splice(0)
  const md = myShare?.midia
  const proj = myShare ? { t: myShare.titulo || '', k: myShare.kind, ...(md ? { m: { ti: md.titulo, pl: md.plat, s: md.s, e: md.e, ep: md.epNome, n: md.nota, en: md.epNota, p: md.poster, i: md.imdb, tp: md.tipo, a: md.ano } } : {}) } : null
  // em que mesa estou jogando (para o diário saber quanto tempo a call ficou em cada jogo); jogo sem lista de jogadores vale pela mesa em foco
  const jogando = ativos().filter(id => jogos[id]?.jogadores ? joga(id) : id === foco)
  const r = await api('sala', { method: 'POST', body: { op: 'aqui', r: roomId, pw: roomPw, key: me.key, name: me.name, nuvem:!!nuvem?.online, medicao:nuvem?.medicao(), slug, filme: invite?.filme || CFG.subtitulo || '', est, ev, proj, jogos: jogando, registra: !/^teste/i.test(canal || '') } })
  if (ativa !== room) return
  if (!Array.isArray(r?.pres)) { evBuf.unshift(...ev.slice(-20)); evBuf.length=Math.min(evBuf.length,30); return }
  if (!r.pres.some(x => x.key !== me.key)) voltaFim() // ninguém mais na sala: não há o que esperar
  if (r.callIni) callIni = r.callIni
  desdeSrv.clear(); r.pres.forEach(x => desdeSrv.set(x.key, x.desde))
  if (r.cmd?.op === 'reset') return reconectarPorAdmin(r.cmd.por)
  if (r.cmd?.op === 'mover' && typeof r.cmd.canal === 'string' && r.cmd.canal !== canal) { toast(`${r.cmd.por || 'O admin'} te levou para ${canalNome(r.cmd.canal)}`, 4000); setTimeout(() => switchCanal(r.cmd.canal, true), 600) }
  renderCallbar()
  const before=new Set(srvPres.keys())
  presencaRedis=r.pres
  pessoasNaSala()
  srvPres.forEach((name,key)=>{
    if(ghostWarned.has(key) || !before.has(key))return
    ghostWarned.add(key)
    sysMsg(`${name || person(key).nome} está na sala. Aguardando conexão direta.`)
  })
}
async function pollChat() {
  if (chatCh || document.hidden || !srvPres.size) return
  const origem=roomId
  const r = await api(`chat?n=20&novas=1&r=${roomId}&desde=${Math.max(0, ...messages.map(m => m.ts || 0)) - 60e3}`)
  if (!chatCh && roomId===origem && Array.isArray(r?.list)) r.list.forEach(m => addMsg(m))
}
addEventListener('pagehide', () => {
  if (room && me.key) guardaEstado() // se for F5, a volta restaura daqui
  if (room && roomId && me.key) navigator.sendBeacon('/api/sala', new Blob([JSON.stringify({ op: 'saiu', r: roomId, key: me.key, medicao:nuvem?.medicao() })], { type: 'application/json' }))
})
async function pingLoop(id) {
  while (peers.has(id)) {
    try { peers.get(id).rtt = await room.ping(id); renderNet() } catch {}
    await sleep(5000)
  }
}
const helloMsg = () => ({...helloDe(me),mao:meuEncaixe(),speaking:!sus && me.speaking,aderecos:me.aderecos,nuvem:nuvem?.id,entrada:me.since,dispositivo:navegador()})
let pedidoCall=null
function atualizarDispositivos(){
  const outro=[...peers].find(([,p])=>p.key===me.key && !p.soJogar && !p.saindo)
  const btn=$('#transferirCall')
  if(!outro || !me.soJogar) {btn?.remove();return}
  const [id,p]=outro
  const b=btn||el('button',{id:'transferirCall',type:'button'})
  b.textContent='Trazer call de '+(p.dispositivo||'outro dispositivo')
  b.onclick=()=>{
    pedidoCall={id,nonce:crypto.randomUUID(),ate:Date.now()+45000}
    actions.ctl.send({op:'transferir',nonce:pedidoCall.nonce},{target:id})
    toast('Confirme no outro dispositivo em até 45 segundos.')
  }
  if(!btn)document.body.append(b)
}
function transferirCall(id,d){
  const p=peers.get(id)
  if(!p || p.key!==me.key || typeof d.nonce!=='string' || d.nonce.length!==36)return
  if(d.ok){
    if(!me.soJogar || pedidoCall?.id!==id || pedidoCall.nonce!==d.nonce || pedidoCall.ate<Date.now())return
    pedidoCall=null
    alternarVoz()
    atualizarDispositivos()
    return
  }
  if(me.soJogar || !p.soJogar || p.ultimoPedido>Date.now()-45000)return
  p.ultimoPedido=Date.now()
  if(!confirm('Transferir a call para o outro dispositivo da mesma identidade? Aqui você ficará no modo Só jogar.'))return
  if(Date.now()-p.ultimoPedido>42000)return
  alternarVoz()
  actions?.ctl.send({op:'transferir',nonce:d.nonce,ok:true},{target:id})
}
const sendHello = () => actions?.hello.send(helloMsg())

// Mesma pessoa fixa duas vezes: pergunta quem é quem
function askSeat(msg) {
  $('#seatMsg').textContent = msg + ' Quem é você?'
  const opts = PEOPLE.filter(p => !p.ausente).map(p => {
    const b = el('button', { type: 'button', className: 'seatpick' }, pfpImg(p.id, 56), el('span', { textContent: p.nome }))
    b.addEventListener('click', () => pickSeat(p.id, p.nome))
    return b
  })
  if (CFG.convidados) {
    const b = el('button', { type: 'button', className: 'seatpick' }, (CFG.convidado?.foto ? el('img', { className: 'pfp', alt: '', width: 56, height: 56, src: CFG.convidado.foto }) : el('i', { className: 'pfp pfp--guest', style: 'width:56px;height:56px' }, icon('users'))), el('span', { textContent: 'Convidado' }))
    b.addEventListener('click', () => { const n = prompt('Seu nome:'); if (n?.trim()) pickSeat(guestKey(n), n.trim().slice(0, 24)) })
    opts.push(b)
  }
  $('#seatChoices').replaceChildren(...opts)
  $('#seatModal').hidden = false
}
function pickSeat(key, name) {
  me.key = key; me.name = name
  login(roomPw, key, name).then(() => clube.iniciar())
  $('#seatModal').hidden = true
  renderAccountBadge(); sendHello(); renderSeats(); loadPrefs()
}

/* ---------- Telas (várias pessoas podem transmitir ao mesmo tempo) ---------- */
const tilesEl = $('#tiles')
const tiles = new Map() // peerId -> {el, video, stream, src, label, sub}
let focusId = null
let myShare = null // {stream, kind, game, video?, cleanup, subs?}

/* ---------- Controles sobre o vídeo ---------- */
const peerQuality = new Map()
function playerInfo(id) { return id === selfId ? myShare : shareInfo.get(id) }
const sessaoClube = criarSessaoClube(me, clube.sessao)
setInterval(() => {
  const id = focusId || (tiles.size === 1 ? tiles.keys().next().value : null)
  const video = tiles.get(id)?.video, info = id && playerInfo(id)
  const pausado = id === selfId ? nfxDe(myShare)?.paused || myShare?.video?.paused : info?.paused
  const ativa = room && !document.hidden && !foco && video && !video.paused && video.readyState >= 2 && !pausado
  sessaoClube.observar(ativa ? info?.midia : null, id === selfId, performance.now())
}, 5000)
function playerTime(id) {
  const info = playerInfo(id)
  const n = id === selfId && nfxDe(myShare)
  if (n) return Math.min(n.d || Infinity, n.t + (n.paused ? 0 : (Date.now() - n.at) / 1000))
  if (id === selfId) return myShare?.video?.currentTime || 0
  const at = Number.isFinite(info?.t) ? info.t : 0
  return Math.min(info?.duration || Infinity, at + (info?.paused ? 0 : (Date.now() - (info?.tAt || Date.now())) / 1000 * (info?.rate || 1)))
}
function playerCommand(id, op, value) {
  feedbackPlayer(id, op, value)
  if (id === selfId) gotCtl({ op, d: value }, 'Você')
  else ctl(id, op, value)
}
// Retorno na hora do clique (como nos players de streaming): ↺ 5 s à esquerda, ↻ 5 s à direita,
// play/pausa grande no meio. O ícone da barra troca já, sem esperar a confirmação de quem projeta.
function feedbackPlayer(id, op, d) {
  const t = tiles.get(id)
  if (!t || !['seek', 'toggle', 'at'].includes(op)) return
  let f
  if (op === 'seek') {
    const lado = d < 0 ? 'esq' : 'dir'
    t.el.querySelector(`.pfb--${lado}`)?.remove()
    f = el('div', { className: `pfb pfb--${lado}` }, el('span', {}, icon(d < 0 ? 'rotate-ccw' : 'rotate-cw'), el('b', { textContent: `${Math.abs(d)} s` })))
  } else if (op === 'toggle') {
    const ia = t.player?.play.firstChild?.dataset.icon === 'play' // mostrava play = estava pausado → vai tocar
    if (t.player) setIcon(t.player.play.firstChild, ia ? 'pause' : 'play')
    t.el.querySelector('.pfb--meio')?.remove()
    f = el('div', { className: 'pfb pfb--meio' }, el('span', {}, icon(ia ? 'play' : 'pause')))
  } else f = el('div', { className: 'pfb pfb--meio' }, el('span', {}, el('b', { textContent: fmtMt(+d) })))
  t.el.append(f)
  setTimeout(() => f.remove(), 750)
}
function updatePlayer(id) {
  const tile = tiles.get(id), info = playerInfo(id)
  if (!tile?.player) return
  const p = tile.player, arq = info?.kind === 'arquivo'
  const nf = id === selfId ? !!nfxDe(myShare) : !!info?.nfx, file = arq || nf
  const pode = !nf || id === selfId || info?.nfx?.ctl !== 'eu'
  // pausado: na própria Netflix vem da extensão; num arquivo meu, do <video>; o resto, da mensagem de quem projeta
  const pausado = id === selfId ? (nfxDe(myShare)?.paused ?? myShare?.video?.paused ?? !!info?.paused) : !!info?.paused
  p.play.hidden = !file; p.seek.hidden = !file; p.time.hidden = !file; p.back.hidden = p.fwd.hidden = !file
  p.back.disabled = p.fwd.disabled = !pode
  if (p.root.classList.contains('sem-linha') !== !file) { p.root.classList.toggle('sem-linha', !file); arrumaPlayer() }
  nfxAcoes(id, tile, nf ? (id === selfId ? shareMsg().nfx : info.nfx) : null, pode)
  const md = info?.midia
  p.title.innerHTML = ''
  if (md) p.title.append(el('b', { textContent: md.titulo }), md.s ? el('span', { textContent: ` T${md.s}:E${md.e}${md.epNome ? ' ' + md.epNome : ''}` }) : '')
  p.center.hidden = !file || !pausado || !pode
  p.play.disabled = !pode; p.seek.disabled = !pode
  p.rateLabel.hidden = !arq; p.upload.hidden = !(arq && id === selfId)
  p.subs.hidden = !info?.subs
  p.cenaBox.hidden = !companheiro.disponivel(id)
  p.subs.setAttribute('aria-pressed', String(!!prefs.subs))
  if (p.play.firstChild.dataset.icon !== (pausado ? 'play' : 'pause')) setIcon(p.play.firstChild, pausado ? 'play' : 'pause')
  p.play.title = !pode ? 'Só quem projeta controla a Netflix' : pausado ? 'Reproduzir para todos' : 'Pausar para todos'
  const duration = (id === selfId && nfxDe(myShare)?.d) || info?.duration || (id === selfId ? myShare?.video?.duration : 0) || 0
  const at = playerTime(id)
  if (document.activeElement !== p.seek) { p.seek.max = duration || 1; p.seek.value = at; p.seek.style.setProperty('--p', pct(duration ? at / duration : 0)) }
  p.seek.disabled = !duration || !pode
  p.time.textContent = `${fmtMt(at)} / ${fmtMt(duration)}`
  p.rate.value = String(info?.rate || 1)
  const value = id === selfId ? Math.min(1, tileVol(id)) : tileVol(id)
  p.volume.max = id === selfId ? 1 : 2
  p.volume.title = `Volume: ${Math.round(value * 100)}%`
  p.volume.value = value; p.volume.style.setProperty('--p', pct(value / +p.volume.max)); p.mute.title = value ? 'Silenciar projeção' : 'Ativar som da projeção'
  setIcon(p.mute.firstChild, value ? 'volume-2' : 'volume-x')
  const hasSound = id === selfId ? arq || !!tile.gain : !!tile.gain
  p.volume.disabled = !hasSound; p.mute.disabled = !hasSound
  tile.el.classList.toggle('file-session', file)
  if (info?.preview && tile.preview.getAttribute('src') !== info.preview) tile.preview.src = info.preview
  tile.preview.hidden = id === selfId || !arq || !pausado || !info?.preview
}
// Estrelas (1 a 5) com legenda: passa o mouse para ver o que cada uma quer dizer, toca para dar a nota
const ROTULO_NOTA = ['', 'Ruim', 'Fraco', 'Bom', 'Muito bom', 'Obra-prima']
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.8 6.3.7-4.7 4.3 1.3 6.3L12 16.7l-5.6 3.2 1.3-6.3L3 9.3l6.3-.7z"/></svg>'
function linhaEstrelas(atual, aoDar, rotulo, peq) {
  const box = el('div', { className: 'estrelas' + (peq ? ' estrelas--peq' : ''), role: 'radiogroup', ariaLabel: 'Sua nota' })
  const pinta = n => [...box.children].forEach((b, i) => b.classList.toggle('on', i < n))
  for (let i = 1; i <= 5; i++) {
    const b = el('button', { type: 'button', innerHTML: ESTRELA, title: ROTULO_NOTA[i], ariaLabel: `${i} estrela${i > 1 ? 's' : ''}: ${ROTULO_NOTA[i]}`, style: `--i:${i}` })
    b.addEventListener('mouseenter', () => { pinta(i); if (rotulo) rotulo.textContent = ROTULO_NOTA[i] })
    b.addEventListener('click', e => { e.stopPropagation(); const n = i === atual && peq ? 0 : i; atual = n; pinta(n); b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); if (rotulo) rotulo.textContent = ROTULO_NOTA[n] || 'Sem nota'; aoDar(n) })
    box.append(b)
  }
  box.addEventListener('mouseleave', () => { pinta(atual); if (rotulo) rotulo.textContent = ROTULO_NOTA[atual] || (peq ? '' : 'Toque para dar a sua') })
  pinta(atual)
  return box
}
// a nota que cada um deu aparece em cima do bonequinho enquanto a votação do fim do episódio está aberta
const notaBoneco = new Map() // id do tile -> { chave: nota }
function notasNosBonecos(tileId, v) {
  const antes = notaBoneco.get(tileId) || {}, agora = v?.nk || {}
  if (JSON.stringify(antes) === JSON.stringify(agora)) return
  if (Object.keys(agora).length) notaBoneco.set(tileId, agora); else notaBoneco.delete(tileId)
  const todas = Object.assign({}, ...notaBoneco.values())
  seatNodes.forEach((node, key) => {
    const n = todas[key]
    let selo = node.querySelector('.seat__nota')
    if (!n) { if (selo) { selo.classList.add('sai'); setTimeout(() => selo.remove(), 300) } return }
    if (!selo || selo.classList.contains('sai')) { selo?.remove(); selo = el('span', { className: 'seat__nota', ariaLabel: `deu ${n} estrela${n > 1 ? 's' : ''}` }); node.append(selo) }
    if (selo.dataset.n === String(n)) return
    selo.dataset.n = n
    selo.replaceChildren(...[1, 2, 3, 4, 5].map(i => el('i', { className: i <= n ? 'on' : '', innerHTML: ESTRELA, style: `--i:${i}` })))
    selo.classList.remove('salta'); void selo.offsetWidth; selo.classList.add('salta')
  })
}
// Por cima do vídeo da Netflix: "Pular abertura" e a votação do próximo episódio
function nfxAcoes(id, tile, n, pode) {
  let box = tile.nfxBox
  if (!box) { box = tile.nfxBox = el('div', { className: 'nfx-acoes' }); box.addEventListener('click', e => e.stopPropagation()); tile.el.append(box) }
  notasNosBonecos(id, n?.voto)
  const k = JSON.stringify([n?.pular, n?.voto?.id, n?.voto?.s, n?.voto?.n, n?.voto?.fim, n?.voto?.nq, n?.voto?.nk, pode, tile.meuVoto?.[n?.voto?.id], tile.minhaNota?.[n?.voto?.id]])
  if (box.dataset.k === k) return
  box.dataset.k = k
  const itens = []
  if (n?.pular && pode && !n?.voto) {
    const b = el('button', { type: 'button', className: 'nfx-pular' }, icon('skip-forward'), el('span', { textContent: n.pular === 'resumo' ? 'Pular resumo' : 'Pular abertura' }))
    b.addEventListener('click', () => playerCommand(id, 'pular'))
    itens.push(b)
  }
  const v = n?.voto
  if (v) {
    const meu = (tile.meuVoto ||= {})[v.id]
    const vota = val => { tile.meuVoto[v.id] = val; playerCommand(id, 'voto', { id: v.id, v: val }); box.dataset.k = ''; updatePlayer(id) }
    const bt = (val, emo, txt, c) => { const b = el('button', { type: 'button', className: 'nfx-voto__b ' + c + (meu === val ? ' on' : ''), disabled: !!v.fim }, el('i', { textContent: emo }), el('span', { textContent: txt }), el('b', { textContent: val > 0 ? v.s : v.n })); b.addEventListener('click', () => vota(val)); return b }
    const res = v.fim === 'sim' ? 'Mais um, então!' : v.fim === 'nao' ? 'Paramos por aqui' : v.fim ? 'A Netflix seguiu' : ''
    // fim do episódio: capa, o que vocês viram e a nota da sala (1 a 5 estrelas, cada um dá a sua)
    const md = playerInfo(id)?.midia, minha = (tile.minhaNota ||= {})[v.id] || 0
    const rotulo = el('span', { className: 'nota-rotulo', textContent: minha ? ROTULO_NOTA[minha] : 'Toque para dar a sua' })
    const estrelas = linhaEstrelas(minha, n => { tile.minhaNota[v.id] = n; sessaoClube.avaliar(md); playerCommand(id, 'estrela', { id: v.id, v: n }); box.dataset.k = ''; updatePlayer(id) }, rotulo)
    const quem = Object.entries(v.nk || {})
    const visto = md ? el('div', { className: 'nfx-visto' },
      md.poster ? el('img', { src: md.poster.replace('/poster/small/', '/poster/medium/'), alt: '' }) : '',
      el('div', {}, el('small', { textContent: 'Vocês viram' }), el('b', { textContent: md.titulo }), md.s || md.e ? el('span', { textContent: `${md.s ? `T${md.s} · ` : ''}E${md.e}${md.epNome ? ' · ' + md.epNome : ''}` }) : ''),
      md.epNota ? el('span', { className: 'nfx-visto__imdb', innerHTML: `<em>IMDb</em>${(+md.epNota).toFixed(1)}` }) : '') : ''
    const sala = el('div', { className: 'nfx-nota' },
      el('div', { className: 'nfx-nota__eu' }, el('small', { textContent: 'Sua nota' }), estrelas, rotulo),
      el('div', { className: 'nfx-nota__sala' + (quem.length ? '' : ' vazio') },
        el('ul', { className: 'nfx-nota__quem' }, ...quem.map(([k, n], i) => el('li', { style: `--i:${i}`, title: `${person(k).nome}: ${n} estrela${n > 1 ? 's' : ''}` }, pfpImg(k, 26), el('b', { textContent: n })))),
        el('div', { className: 'nfx-nota__media' }, el('small', { textContent: 'Sala' }), el('b', { textContent: v.nq ? v.nm.toFixed(1).replace('.', ',') : '–' }), el('i', { textContent: '★' }))),
      md?.titulo && md.tipo === 'serie' ? (() => { const b = el('button', { type: 'button', className: 'nfx-nota__hist' }, icon('book-open'), el('span', { textContent: 'Notas da série' })); b.addEventListener('click', () => abreSerie(md.titulo)); return b })() : '')
    const card = el('div', { className: 'nfx-voto' + (v.fim ? ' fim' : '') },
      visto, sala,
      el('div', { className: 'nfx-voto__t' }, el('b', { textContent: res || 'Mais um episódio?' }), el('small', { textContent: v.fim ? `${v.s} × ${v.n}` : `${v.s + v.n} de ${v.tot} votaram` })),
      el('div', { className: 'nfx-voto__bs' }, bt(1, '👍', 'Mais um', 'sim'), bt(-1, '👎', 'Parar', 'nao')),
      v.fim ? '' : el('i', { className: 'nfx-voto__tempo', style: `animation-duration:${Math.max(0, v.ate)}ms` }))
    itens.push(card)
  }
  box.replaceChildren(...itens)
}
function buildPlayer(id, tile) {
  const button = (name, title, fn) => {
    const b = el('button', { type: 'button', className: 'player-button', title, ariaLabel: title }, icon(name))
    b.addEventListener('click', fn); return b
  }
  const play = button('play', 'Reproduzir para todos', () => playerCommand(id, 'toggle'))
  const center = button('play', 'Reproduzir para todos', () => playerCommand(id, 'toggle')); center.classList.add('player-center')
  const seek = el('input', { type: 'range', min: 0, max: 1, step: .1, value: 0, className: 'player-seek', ariaLabel: 'Posição no filme' })
  seek.addEventListener('input', () => { time.textContent = `${fmtMt(+seek.value)} / ${fmtMt(+seek.max)}`; seek.style.setProperty('--p', pct(+seek.value / (+seek.max || 1))) })
  seek.addEventListener('change', () => playerCommand(id, 'at', +seek.value))
  const time = el('span', { className: 'player-time' })
  const volume = el('input', { type: 'range', min: 0, max: 2, step: .01, value: 1, className: 'player-volume', ariaLabel: 'Volume da projeção' })
  volume.addEventListener('input', () => { const key = keyOf(id); prefs.tvol[key] = +volume.value; delete prefs.tmute[key]; applyTileVols(); savePrefs(); updatePlayer(id) })
  const mute = button('volume-2', 'Silenciar projeção', () => { const key = keyOf(id); prefs.tmute[key] = !prefs.tmute[key]; applyTileVols(); savePrefs(); updatePlayer(id) })
  const subs = button('captions', 'Ativar ou desativar legendas', () => { $('#btnSubs').click(); tiles.forEach((_, key) => updatePlayer(key)) })
  // acompanhante de série (Cena no PC de alguém da sala): no canto do vídeo, aparece junto com os controles
  const cenaBotao = (nome, txt, title, fn) => { const b = el('button', { type: 'button', title, ariaLabel: title }, icon(nome), el('span', { textContent: txt })); b.addEventListener('click', e => { e.stopPropagation(); fn() }); return b }
  const cenaRx = cenaBotao('scan-face', 'Raio-X', 'Raio-X: quem está na tela (X)', () => companheiro.raiox(id))
  const cenaPerg = cenaBotao('message-circle-question', 'Perguntar', 'Perguntar sobre a cena (Q)', () => companheiro.abre(id))
  const cenaBox = el('div', { className: 'cena-acoes', hidden: true }, cenaRx, cenaPerg)
  const gear = button('settings', 'Opções do vídeo', () => {
    const open = settings.hidden
    document.querySelectorAll('.player-settings').forEach(node => node.hidden = true)
    settings.hidden = !open; gear.setAttribute('aria-expanded', String(open))
    settings.style.maxHeight = Math.max(75, tile.el.clientHeight - 90) + 'px'
    reveal()
  })
  gear.setAttribute('aria-expanded', 'false')
  const quality = el('select', { ariaLabel: 'Qualidade da projeção' }, ...[['auto','Automática'],['1080','Até 1080p'],['720','Até 720p'],['480','Até 480p']].map(([value, textContent]) => el('option', { value, textContent })))
  quality.addEventListener('change', () => { tile.aqNivel = 0; tile.aqRuim = tile.aqBom = 0; playerCommand(id, 'quality', quality.value) })
  const rate = el('select', { ariaLabel: 'Velocidade do filme' }, ...[.5,1,1.25,1.5,2].map(value => el('option', { value: String(value), textContent: value + '×' })))
  rate.value = '1'; rate.addEventListener('change', () => playerCommand(id, 'rate', +rate.value))
  const rateLabel = el('label', {}, el('span', { textContent: 'Velocidade' }), rate)
  const subtitleFile = el('input', { type: 'file', accept: '.srt,.vtt', hidden: true })
  subtitleFile.addEventListener('change', () => { const file = subtitleFile.files[0]; subtitleFile.value = ''; if (file) loadSubs(file) })
  const upload = button('captions', 'Carregar legenda SRT ou VTT', () => subtitleFile.click())
  upload.append(el('span', { textContent: 'Carregar legenda' })); upload.classList.add('player-upload')
  const settings = el('div', { className: 'player-settings', hidden: true }, el('label', {}, el('span', { textContent: 'Qualidade' }), quality), rateLabel, upload, subtitleFile)
  const full = button('maximize', 'Tela cheia', toggleFs); full.classList.add('player-full')
  const back = button('rotate-ccw', 'Voltar 5 s (←)', () => playerCommand(id, 'seek', -5)); back.classList.add('player-10')
  const fwd = button('rotate-cw', 'Avançar 5 s (→)', () => playerCommand(id, 'seek', 5)); fwd.classList.add('player-10')
  const title = el('span', { className: 'player-title' })
  const vol = el('span', { className: 'player-vol' }, mute, volume)
  const bar = el('div', { className: 'player-bar' }, play, back, fwd, vol, title, subs, gear, full)
  const linha = el('div', { className: 'player-linha' }, seek, time)
  const root = el('div', { className: 'player-controls' }, linha, bar, settings)
  root._tile = tile
  tile.el.append(center, root, cenaBox)
  root.addEventListener('keydown', e => {
    e.stopPropagation()
    if (e.key === 'Escape') { settings.hidden = true; gear.setAttribute('aria-expanded', 'false'); gear.focus() }
  })
  let timer
  function reveal() {
    tile.el.classList.add('player-visible'); clearTimeout(timer)
    timer = setTimeout(() => {
      if (!settings.hidden || root.querySelector(':focus-visible')) return reveal()
      tile.el.classList.remove('player-visible')
    }, 2500)
  }
  tile.el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (!imersivo() || naZonaDaBarra(e))) reveal() })
  tile.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !imersivo()) reveal() })
  tile.el.addEventListener('focusin', reveal)
  tile.el.addEventListener('pointerleave', () => { if (settings.hidden && !root.querySelector(':focus-visible')) { clearTimeout(timer); tile.el.classList.remove('player-visible') } })
  tile.el.addEventListener('keydown', e => { if (e.target === tile.el && ['Space','Enter'].includes(e.code) && playerInfo(id)?.kind === 'arquivo') { e.preventDefault(); playerCommand(id, 'toggle'); reveal() } })
  tile.reveal = reveal
  tile.player = { root, play, center, seek, time, volume, mute, subs, gear, quality, rate, rateLabel, upload, settings, back, fwd, title, cenaBox }
  tile.playerCleanup = () => clearTimeout(timer)
}
/* Bordas pretas dentro da transmissão (ex.: player com tarjas): mede numa miniatura, uma vez por segundo.
   Só é borda o que é preto liso de verdade e fica parado; na Netflix a tarja é preto 100% e o corte é automático.
   Achado o corte, ele fica fixo (só muda pelo botão direito). Antes disso, cada linha/coluna guarda a última vez em que teve imagem, e o corte mostra tudo o que teve imagem nos
   últimos 90 s: cena escura não corta nada (aquela faixa teve imagem há pouco) e o corte só aperta depois
   de muito tempo sem nada na faixa. Abre na hora (2 leituras seguidas com imagem fora do corte).
   Tarjas de vídeo são simétricas: usa o menor dos dois lados, então a imagem nunca anda para um lado.
   Fora da Netflix não corta sozinho: avisa uma vez por sessão. */
const ss = { get: k => { try { return sessionStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch {} } }
const bordasAuto = () => ss.get('cine.bordas') === 'on'
function setBordas(t, on) {
  t.cropOn = on
  t.cropLocked = on && !!t.cropFound
  ss.set('cine.bordas', on ? 'on' : 'off')
  t.crop = on ? t.cropFound || null : null
  t.fit?.()
}
function avisoBordas(t) {
  if (ss.get('cine.bordas') || t.cropOn || prefs.avisoBordas === false) return
  nudge('bordas', 'Essa tela tem bordas pretas.', 'Remover bordas', () => setBordas(t, true), () => ss.set('cine.bordas', 'off'))
}
const barCanvas = document.createElement('canvas')
const JANELA_BORDA = 90000
// Depois de cortar, o corte fica fixo: não anda mais sozinho. Errou? Botão direito → "Cortar as bordas de novo"
// (mede do zero e fixa de novo) ou "Mostrar a imagem inteira".
function recortaBordas(t) {
  Object.assign(t, { barKey: '', cropLocked: false, crop: null, cropFound: null, cropNext: undefined })
  t.fit?.()
}
function detectBars(t) {
  const v = t.video, vw = v.videoWidth, vh = v.videoHeight
  if (t.cropOn && t.cropLocked) return
  if (!vw || !vh || v.readyState < 2 || document.hidden) return
  const info = t.id === selfId ? myShare : shareInfo.get(t.id)
  const nf = info?.midia?.plat === 'netflix' || (t.id === selfId ? !!nfxDe(myShare) : !!info?.nfx)
  const cw = 240, ch = Math.max(2, Math.round(240 * vh / vw))
  barCanvas.width = cw; barCanvas.height = ch
  const g = barCanvas.getContext('2d', { willReadFrequently: true })
  let d
  try { g.drawImage(v, 0, 0, cw, ch); d = g.getImageData(0, 0, cw, ch).data } catch { return }
  const L = new Uint8Array(cw * ch)
  for (let k = 0, p = 0; k < L.length; k++, p += 4) L[k] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8
  const key = `${vw}x${vh}`
  if (t.barKey !== key) Object.assign(t, { barKey: key, rowSeen: new Float64Array(ch), colSeen: new Float64Array(cw), rowHit: new Uint8Array(ch), colHit: new Uint8Array(cw), barReads: 0, cropNext: undefined })
  // preto da borda: cantos escuros e lisos (Netflix: preto puro, só ruído da compressão)
  const canto = (x0, y0) => { let s = 0, s2 = 0, n = 0; for (let y = y0; y < y0 + 4; y++) for (let x = x0; x < x0 + 4; x++) { const l = L[y * cw + x]; s += l; s2 += l * l; n++ } const m = s / n; return { m, dp: Math.sqrt(Math.max(0, s2 / n - m * m)) } }
  const cs = [canto(0, 0), canto(cw - 4, 0), canto(0, ch - 4), canto(cw - 4, ch - 4)].filter(c => c.dp < (nf ? 2.5 : 4) && c.m < (nf ? 14 : 28))
  const base = cs.length ? Math.min(...cs.map(c => c.m)) : -1, lim = base + (nf ? 10 : 14)
  const liso = (s1, s2, n) => Math.sqrt(Math.max(0, s2 / n - (s1 / n) ** 2)) < (nf ? 2.5 : 3.5)
  const rows = new Uint8Array(ch), cols = new Uint8Array(cw)
  let acesos = 0
  for (let y = 0; y < ch; y++) { let n = 0, s1 = 0, s2 = 0; for (let x = 0; x < cw; x++) { const l = L[y * cw + x]; n += l > lim; s1 += l; s2 += l * l } rows[y] = base < 0 || n > cw * .01 || !liso(s1, s2, cw); acesos += n }
  if (base >= 0 && acesos < cw * ch * .05) return // quadro escuro (fade, cena noturna): não diz nada
  for (let x = 0; x < cw; x++) { let n = 0, s1 = 0, s2 = 0; for (let y = 0; y < ch; y++) { const l = L[y * cw + x]; n += l > lim; s1 += l; s2 += l * l } cols[x] = base < 0 || n > ch * .01 || !liso(s1, s2, ch) }
  const now = Date.now()
  t.barReads++
  for (let y = 0; y < ch; y++) { t.rowHit[y] = rows[y] ? Math.min(9, t.rowHit[y] + 1) : 0; if (t.rowHit[y] >= 2) t.rowSeen[y] = now }
  for (let x = 0; x < cw; x++) { t.colHit[x] = cols[x] ? Math.min(9, t.colHit[x] + 1) : 0; if (t.colHit[x] >= 2) t.colSeen[x] = now }
  if (t.barReads < (nf ? 4 : 8)) return
  const viu = s => s > 0 && now - s < JANELA_BORDA
  let top = 0, bot = ch - 1, lef = 0, rig = cw - 1
  while (top < ch && !viu(t.rowSeen[top])) top++
  while (bot > top && !viu(t.rowSeen[bot])) bot--
  while (lef < cw && !viu(t.colSeen[lef])) lef++
  while (rig > lef && !viu(t.colSeen[rig])) rig--
  if (top >= ch || lef >= cw) return
  // simétrico: a menor das duas tarjas vale para os dois lados
  const gy = Math.min(top, ch - 1 - bot), gx = Math.min(lef, cw - 1 - rig)
  top = gy < ch * .025 ? 0 : gy; bot = ch - 1 - top
  lef = gx < cw * .025 ? 0 : gx; rig = cw - 1 - lef
  const sx = vw / cw, sy = vh / ch
  let box = { x: lef * sx, y: top * sy, w: (rig + 1 - lef) * sx, h: (bot + 1 - top) * sy }
  const area = box.w * box.h / (vw * vh)
  if (area < .3) return // estranho demais: mantém como está
  if (area > .96) box = null // quase sem borda: sem corte
  const cur = t.cropOn ? t.crop : t.cropFound
  const same = (a, b) => (!a && !b) || (a && b && Math.abs(a.x - b.x) < vw * .025 && Math.abs(a.y - b.y) < vh * .025 && Math.abs(a.w - b.w) < vw * .025 && Math.abs(a.h - b.h) < vh * .025)
  if (same(box, cur)) { t.cropNext = undefined; return }
  // muda só com duas leituras seguidas propondo o mesmo corte
  if (t.cropNext === undefined || !same(box, t.cropNext)) { t.cropNext = box; return }
  t.cropNext = undefined; t.cropFound = box
  if (nf && box && !t.cropOn && ss.get('cine.bordas') !== 'off') t.cropOn = true
  if (t.cropOn) { t.crop = box; t.cropLocked = !!box; t.fit() } else if (box) avisoBordas(t)
}
function framePreview(video) {
  if (!video.videoWidth) return ''
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(960, video.videoWidth); canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth)
  try { canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height); const image = canvas.toDataURL('image/jpeg', .7); return image.length < 180000 ? image : canvas.toDataURL('image/jpeg', .45) } catch { return '' }
}

function addTile(id, stream, localVideo) {
  removeTile(id, true)
  const video = localVideo || el('video', { playsInline: true, autoplay: true, controls: false, disablePictureInPicture: true })
  if (!localVideo) { video.srcObject = stream; video.muted = true }
  const label = el('div', { className: 'tile__label' })
  const sub = el('div', { className: 'tile__sub' })
  const badge = el('div', { className: 'tile__paused' }, icon('pause'), el('span', { textContent: 'Pausado' }))
  const preview = el('img', { className: 'tile__preview', alt: '', hidden: true })
  const node = el('div', { className: 'tile' + (localVideo ? ' tile--file' : ''), tabIndex: 0 }, video, preview, sub, badge, label)
  node.addEventListener('pointerdown', e => { node._ptr = e.pointerType })
  node.addEventListener('click', e => {
    if (e.target.closest('button, input, select, label, .player-controls')) return
    // toque: primeiro mostra os controles; com eles à mostra, tocar no vídeo esconde (não pausa para todos)
    if (node._ptr && node._ptr !== 'mouse' && t.reveal) {
      if (!node.classList.contains('player-visible')) { t.reveal(); return }
      if (playerInfo(id)?.kind === 'arquivo') { node.classList.remove('player-visible'); return }
    }
    if (playerInfo(id)?.kind === 'arquivo') { playerCommand(id, 'toggle'); return }
    focusId = focusId === id ? null : id
    layout()
  })
  const t = { id, el: node, video, stream, label, sub, preview, src: null, gain: null, cropOn: bordasAuto() }
  // Encaixe: a parte com imagem (sem as bordas pretas que já vêm na transmissão) preenche o quadro
  const fit = () => {
    const W = node.clientWidth, H = node.clientHeight, vw = video.videoWidth, vh = video.videoHeight
    if (!W || !H || !vw || !vh) return
    const c = t.crop || { x: 0, y: 0, w: vw, h: vh }
    const k = Math.min(W / c.w, H / c.h), x = (W - c.w * k) / 2, y = (H - c.h * k) / 2
    if (t.crop) Object.assign(video.style, { inset: 'auto', objectFit: 'fill', width: vw * k + 'px', height: vh * k + 'px', left: x - c.x * k + 'px', top: y - c.y * k + 'px' })
    else Object.assign(video.style, { inset: '', objectFit: '', width: '', height: '', left: '', top: '' })
    node.style.setProperty('--vx', x + 'px'); node.style.setProperty('--vy', y + 'px')
  }
  t.fit = fit
  video.addEventListener('loadedmetadata', fit)
  // A resolução muda sozinha na transmissão (qualidade automática sobe e desce: 1080p ↔ 720p). Antes isso
  // apagava o corte e media tudo de novo: a imagem expandia e cortava de novo "do nada". Agora, com a mesma
  // proporção, o corte é só reescalado e continua fixo; só mede de novo se a proporção mudar (outra janela/aba).
  video.addEventListener('resize', () => {
    const vw = video.videoWidth, vh = video.videoHeight, a = t.dims
    t.dims = vw && vh ? { vw, vh } : null
    if (a && vw && vh && Math.abs(vw / vh - a.vw / a.vh) < .02) {
      const esc = b => b && { x: b.x * vw / a.vw, y: b.y * vh / a.vh, w: b.w * vw / a.vw, h: b.h * vh / a.vh }
      t.crop = esc(t.crop); t.cropFound = esc(t.cropFound); t.cropNext = undefined
      t.barKey = '' // as leituras recomeçam na escala nova, mas o corte travado não mexe
    } else { t.crop = null; t.cropFound = null; t.barKey = ''; t.cropLocked = false }
    fit()
  })
  t.cropTimer = setInterval(() => detectBars(t), 1000)
  t.fitObs = new ResizeObserver(fit); t.fitObs.observe(node)
  ligaSomDaTile(t, id, stream)
  if (localVideo && prefs.output && localVideo.setSinkId) localVideo.setSinkId(prefs.output).catch(() => {})
  tiles.set(id, t)
  buildPlayer(id, t)
  tilesEl.append(node)
  if (!localVideo) video.play().catch(() => { needGesture = true; toast('Clique em qualquer lugar para ligar o som') })
  renderTile(id)
  applyTileVols()
  layout()
}
// O som de quem transmite vai para o mixer. Quem projeta uma aba também: o Chrome para de tocar a aba
// no próprio PC (suppressLocalAudioPlayback) e o som volta por aqui, com volume e "baixar durante falas".
// Janela/tela inteira não suprime (o som já sai do PC): aí não toca de novo.
function ligaSomDaTile(t, id, stream) {
  try { t.src?.disconnect(); t.gain?.disconnect() } catch {}
  t.src = t.gain = null
  const [at] = stream.getAudioTracks()
  // aba pela extensão: o Chrome tira o som da aba e manda só para o stream, então toca aqui
  if (!at || (id === selfId && at._somNaAba !== false && at.getSettings?.().suppressLocalAudioPlayback !== true)) return
  const ac = audioCtx()
  t.src = ac.createMediaStreamSource(new MediaStream([at]))
  t.gain = ac.createGain()
  t.src.connect(t.gain).connect(mix.movie)
}
function removeTile(id, quiet) {
  const t = tiles.get(id)
  if (!t) return
  t.playerCleanup?.(); t.fitObs?.disconnect(); clearInterval(t.cropTimer)
  t.src?.disconnect(); t.gain?.disconnect()
  if (!t.el.classList.contains('tile--file')) t.video.srcObject = null
  t.el.remove()
  tiles.delete(id)
  agoraPassando()
  if (focusId === id) focusId = null
  if (!quiet) layout()
}
const ICONE_PLAT = { netflix: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e50914" d="M6 2h4l4 11V2h4v20h-4l-4-11v11H6z"/></svg>' }
const NOME_PLAT = { netflix: 'Netflix' }
function cartaoMidia(m, fixo) {
  const ep = m.s || m.e ? `${m.s ? `T${m.s} · ` : ''}E${m.e}${m.epNome ? ' · ' + m.epNome : ''}` : m.ano
  const c = el('div', { className: 'midia-card aberto' + (fixo ? ' midia-card--fixo' : '') },
    m.fundo ? el('div', { className: 'midia-card__fundo', style: `background-image:url("${encodeURI(m.fundo)}")` }) : '',
    m.poster ? el('img', { className: 'midia-card__poster', src: m.poster.replace('/poster/small/', '/poster/medium/'), alt: '' }) : '',
    el('div', { className: 'midia-card__txt' },
      el('span', { className: 'midia-card__plat', innerHTML: (ICONE_PLAT[m.plat] || '') + `<span>${NOME_PLAT[m.plat] || ''}</span>` }),
      el('b', { textContent: m.titulo, title: m.original && m.original !== m.titulo ? m.original : '' }),
      ep ? el('small', { textContent: ep }) : '',
      m.nota || m.epNota ? el('span', { className: 'midia-card__nota' },
        m.epNota ? el('span', { title: 'Nota deste episódio no IMDb', innerHTML: `<i>★</i>${(+m.epNota).toFixed(1)}<small>episódio</small>` }) : '',
        m.nota ? el('span', { title: 'Nota da série/filme no IMDb', innerHTML: `<i>★</i>${(+m.nota).toFixed(1)}<small>${m.epNota ? 'série' : ''}</small>` }) : '',
        el('em', { textContent: 'IMDb' })) : ''))
  // a ilha: passando o mouse (ou tocando) o cartão cresce e mostra as notas da temporada e da série
  const ilha = ilhaSerie(m)
  let preso = false, timer = 0
  if (ilha) { c.append(el('div', { className: 'midia-card__topo' }, ...[...c.children].filter(x => !x.classList.contains('midia-card__fundo'))), ilha); c.classList.add('tem-ilha') }
  c.addEventListener('mouseenter', () => { c.classList.add('aberto'); clearTimeout(timer); if (ilha) timer = setTimeout(() => c.classList.add('ilha'), 180) })
  c.addEventListener('mouseleave', () => { clearTimeout(timer); if (!preso) c.classList.remove('ilha'); if (!fixo && !preso) c.classList.remove('aberto') })
  c.addEventListener('click', e => { e.stopPropagation(); if (ilha) { preso = !c.classList.contains('ilha') || !preso; c.classList.toggle('ilha', preso); c.classList.toggle('aberto', fixo || preso || c.matches(':hover')) } })
  return c
}
function ilhaSerie(m) {
  const t = m.temporada, sr = m.serie
  if (m.tipo !== 'serie' || (!t?.eps?.length && !sr?.melhor)) return null
  const n1 = v => (+v).toFixed(1)
  const notas = (t?.eps || []).filter(x => x.nota != null).map(x => x.nota)
  const lo = Math.max(0, Math.min(10, ...notas) - .5)
  const altura = v => v == null ? 8 : Math.round(16 + (v - lo) / Math.max(.1, 10 - lo) * 84)
  // linha de leitura: mostra o episódio atual e troca para o que estiver sob o dedo/mouse
  const leitura = el('div', { className: 'midia-ilha__ler' })
  const ler = x => leitura.replaceChildren(el('b', { textContent: `E${x.e}` }), el('span', { textContent: x.nome || 'Episódio ' + x.e }), x.nota != null ? el('em', { innerHTML: `<i>★</i>${n1(x.nota)}` }) : el('em', { textContent: 'sem nota' }))
  const atual = t?.eps?.find(x => x.e === m.e) || t?.eps?.[0]
  if (atual) ler(atual)
  const barras = t?.eps?.length ? el('div', { className: 'midia-ilha__barras' + (t.eps.length > 16 ? ' muitas' : '') }, ...t.eps.map((x, i) => {
    const b = el('i', { className: (x.e === m.e && t.s === m.s ? 'atual' : '') + (t.melhor?.e === x.e ? ' melhor' : '') + (x.nota == null ? ' sem' : ''), style: `--h:${altura(x.nota)}%;--i:${i}` }, el('span', { textContent: x.e }))
    b.addEventListener('mouseenter', () => ler(x))
    b.addEventListener('mouseleave', () => atual && ler(atual))
    return b
  })) : ''
  const melhor = (rot, x, serie) => x ? el('div', { className: 'midia-ilha__melhor' + (serie ? ' serie' : '') },
    el('small', { textContent: rot }), el('b', { textContent: `${serie ? `T${x.s}·` : ''}E${x.e}` }), el('span', { textContent: x.nome || '' }), x.nota != null ? el('em', { innerHTML: `<i>★</i>${n1(x.nota)}` }) : '') : ''
  const ts = sr?.temporadas?.filter(x => x.media != null) || []
  const tMax = Math.max(...ts.map(x => x.media), 0), tMin = Math.min(...ts.map(x => x.media), 10)
  return el('div', { className: 'midia-ilha' }, el('div', { className: 'midia-ilha__in' },
    t?.eps?.length ? el('div', { className: 'midia-ilha__cab' }, el('b', { textContent: `Temporada ${t.s}` }), t.media != null ? el('span', { innerHTML: `média <i>★</i>${n1(t.media)}` }) : '') : '',
    barras, t?.eps?.length ? leitura : '',
    el('div', { className: 'midia-ilha__melhores' }, melhor('Melhor da temporada', t?.melhor), melhor('Melhor da série', sr?.melhor, true)),
    (() => { const b = el('button', { type: 'button', className: 'midia-ilha__hist' }, el('span', { innerHTML: ESTRELA }), el('b', { textContent: 'Notas da sala' }), el('small', { textContent: 'cada episódio, de cada um' }), icon('chevron-right')); b.addEventListener('click', e => { e.stopPropagation(); abreSerie(m.titulo) }); return b })(),
    ts.length > 1 ? el('div', { className: 'midia-ilha__temps', title: 'Média de cada temporada no IMDb' }, ...ts.map((x, i) => el('span', {
      className: (x.s === m.s ? 'atual' : '') + (x.media === tMax ? ' topo' : ''), style: `--f:${tMax > tMin ? ((x.media - tMin) / (tMax - tMin)).toFixed(2) : 1};--i:${i}`,
    }, el('small', { textContent: 'T' + x.s }), n1(x.media)))) : ''))
}
// faixa "passando agora" acima das telas (fora da tela cheia)
const agoraEl = el('div', { className: 'agora', hidden: true })
$('.screen').before(agoraEl)
function agoraPassando() {
  const ids = [...tiles.keys()], id = (focusId && tiles.get(focusId)?.midiaKey ? focusId : ids.find(k => tiles.get(k).midiaKey))
  const info = id && playerInfo(id), md = info?.midia
  const k = md ? id + '|' + tiles.get(id).midiaKey : ''
  if (k === agoraEl.dataset.k) return
  agoraEl.dataset.k = k
  agoraEl.hidden = !md
  agoraEl.replaceChildren(...(md ? [cartaoMidia(md, true)] : []))
  if (md) requestAnimationFrame(() => requestAnimationFrame(() => agoraEl.firstChild?.classList.add('in')))
}
function renderTile(id) {
  const t = tiles.get(id)
  if (!t) return
  const info = id === selfId ? myShare : shareInfo.get(id)
  const who = id === selfId ? 'Você' : peers.get(id)?.name || '…'
  const kind = info?.kind === 'arquivo' ? 'arquivo' : info?.game ? 'jogo' : 'tela'
  t.label.replaceChildren(el('i'), document.createTextNode(who))
  t.label.title = t.q || kind
  if (t.player) t.player.quality.title = t.q || 'Limite da qualidade recebida'
  t.el.classList.toggle('paused', !!info?.paused)
  const md = info?.midia, mk = md ? `${md.titulo}|${md.s}|${md.e}|${md.nota}|${md.temporada?.eps?.length || 0}` : ''
  if (mk !== t.midiaKey) {
    t.midiaKey = mk; t.midiaCard?.remove(); t.midiaCard = null
    if (md) {
      const c = t.midiaCard = cartaoMidia(md)
      t.el.append(c); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('in')))
      setTimeout(() => c.classList.remove('aberto'), 9000)
    }
    t.el.classList.toggle('has-midia', !!md)
    agoraPassando()
  }
  t.el.classList.toggle('remote-file', id !== selfId && info?.kind === 'arquivo')
  updateStage()
  updatePlayer(id)
}
function layout() {
  agoraPassando()
  setTimeout(() => arrumaBarra?.(), 0)
  const n = tiles.size + (midiaEl ? 1 : 0)
  if (midiaEl) { const thumb = n > 1 && !!focusId; midiaEl.classList.toggle('thumb', thumb); midiaEl.style.setProperty('--i', thumb ? tiles.size - 1 : 0) }
  if (focusId && !tiles.has(focusId)) focusId = null
  tilesEl.dataset.n = n
  tilesEl.classList.toggle('has-focus', n > 1 && !!focusId)
  let i = 0
  tiles.forEach((t, id) => {
    const thumb = n > 1 && !!focusId && id !== focusId
    t.el.classList.toggle('focus', n > 1 && id === focusId)
    t.el.classList.toggle('thumb', thumb)
    t.el.style.setProperty('--i', thumb ? i++ : 0)
  })
  $('#empty').hidden = n > 0
  const remote = [...tiles.keys()].filter(id => id !== selfId)
  $('#btnPause').hidden = !remote.length
  $('#btnReload').hidden = !remote.length
  $('#btnSubs').hidden = ![...shareInfo.values()].some(s => s.subs) && !myShare?.subs
  const names = [...tiles.keys()].map(id => id === selfId ? 'você' : peers.get(id)?.name || '…')
  if (midia) names.push(midia.kind === 'yt' ? 'YouTube' : 'Spotify')
  $('#sharer').hidden = !n
  $('#sharer').textContent = n ? `projetando · ${names.join(', ')}` : ''
  const b = $('#btnShare')
  setIcon(iconOf(b), myShare ? 'monitor-off' : 'projector')
  b.querySelector('span').textContent = myShare ? 'Parar' : 'Projetar'
  b.classList.toggle('on-air', !!myShare)
  b.classList.remove('btn--primary')
  $('#btnTrocar').hidden = myShare?.kind !== 'tela'
  renderSeats()
  updateStage()
}

/* ---------- Sala: sem contagem; a imagem aparece assim que está pronta ---------- */
function updateStage() {
  const on = tiles.size > 0 || !!midiaEl
  theater.classList.toggle('curtain-open', on)
  theater.classList.toggle('has-file', [...tiles.keys()].some(id => playerInfo(id)?.kind === 'arquivo'))
  const playing = [...tiles.keys()].some(id => !playerInfo(id)?.paused)
  document.body.classList.toggle('lights-off', on && playing)
}

/* ---------- Assistir junto: YouTube e Spotify ----------
   Ninguém transmite: cada um carrega o player no próprio navegador e o site sincroniza
   play, pausa e posição. Qualquer um controla; vale a última ação (seq maior). */
function parseMidia(url) {
  url = String(url || '').trim()
  if (/\s/.test(url)) return null
  let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  if (m) { const t = url.match(/[?&#]t=(\d+)/); return { kind: 'yt', id: m[1], pos: t ? +t[1] : 0 } }
  m = url.match(/open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode|show)\/([A-Za-z0-9]{22})/) || url.match(/^spotify:(track|album|playlist|episode|show):([A-Za-z0-9]{22})$/)
  if (m) return { kind: 'sp', id: `spotify:${m[1]}:${m[2]}`, pos: 0 }
  return null
}
const midiaNow = () => !midia ? 0 : midia.playing ? midia.pos + (performance.now() - mrecv) / 1000 : midia.pos
const midiaSnap = () => ({ kind: midia.kind, id: midia.id, pos: midiaNow(), playing: midia.playing, seq: midia.seq, by: midia.by, title: midia.title || '' })
function startMidia(url) {
  const md = parseMidia(url)
  if (!md) return toast('Esse link não é do YouTube nem do Spotify.')
  if (md.kind === 'sp') { radio?.add(url); return toggleRadio(true) }
  midia = { ...md, playing: true, seq: ++mseq, by: me.name, title: '' }
  mrecv = performance.now()
  renderMidia(true)
  actions?.mid.send(midiaSnap())
  sysMsg(`${me.name} abriu ${md.kind === 'yt' ? 'um vídeo do YouTube' : 'uma música do Spotify'} para todos`)
}
// mudança feita aqui (play, pausa, pulo): vira a nova verdade da sala
function localMidia(changes) {
  if (!midia) return
  const pos = changes.pos ?? curMidiaPos() ?? midiaNow()
  midia = { ...midia, ...changes, pos, seq: ++mseq, by: me.name }
  mrecv = performance.now()
  actions?.mid.send(midiaSnap())
}
function endMidia(send) {
  if (!midia && !midiaEl) return
  if (send) { mfim = ++mseq; actions?.mid.send({ fim: 1, seq: mfim, by: me.name }) }
  midia = null; mready = false; spState = null
  try { mplayer?.destroy?.() } catch {}
  mplayer = null
  midiaEl?.remove(); midiaEl = null
  layout()
}
function gotMidia(d) {
  if (!d || typeof d !== 'object' || !Number.isFinite(d.seq)) return
  mseq = Math.max(mseq, d.seq)
  if (d.fim) { if (!midia || d.seq >= midia.seq) { mfim = d.seq; if (midia) sysMsg(`${String(d.by || 'Alguém').slice(0, 24)} fechou o vídeo`); endMidia(false) } return }
  if (d.seq <= mfim) return
  if (midia && (d.seq < midia.seq || (d.seq === midia.seq && String(d.by) <= String(midia.by)))) return
  const md = d.kind === 'yt' ? (/^[\w-]{11}$/.test(d.id) && d) : d.kind === 'sp' ? (/^spotify:(track|album|playlist|episode|show):[A-Za-z0-9]{22}$/.test(d.id) && d) : null
  if (!md) return
  const novo = !midia || midia.id !== d.id || midia.kind !== d.kind
  midia = { kind: d.kind, id: d.id, pos: Math.max(0, +d.pos || 0), playing: !!d.playing, seq: d.seq, by: String(d.by || '').slice(0, 24), title: String(d.title || '').slice(0, 120) }
  mrecv = performance.now()
  if (novo) { renderMidia(true); sysMsg(`${midia.by || 'Alguém'} abriu ${midia.kind === 'yt' ? 'um vídeo do YouTube' : 'uma música do Spotify'} para todos`) }
  else { applyMidia(); renderMidiaBar() }
}
function loadScript(src) {
  return new Promise((ok, no) => {
    const old = document.querySelector(`script[src="${src}"]`)
    if (old) return old.dataset.ok ? ok() : old.addEventListener('load', ok)
    const sc = el('script', { src }); sc.onload = () => { sc.dataset.ok = 1; ok() }; sc.onerror = no; document.head.append(sc)
  })
}
function ytApi() {
  if (window.YT?.Player) return Promise.resolve()
  return new Promise(ok => { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); ok() }; loadScript('https://www.youtube.com/iframe_api') })
}
function spApi() {
  return spIFrame ||= new Promise(ok => { window.onSpotifyIframeApiReady = api => ok(api); loadScript('https://open.spotify.com/embed/iframe-api/v1') })
}
function renderMidiaBar() {
  if (!midiaEl || !midia) return
  midiaEl.querySelector('.midia__title').textContent = midia.title || (midia.kind === 'yt' ? 'Vídeo' : 'Ouvindo junto')
  midiaEl.querySelector('.midia__by').textContent = midia.by ? `· ${midia.by}` : ''
}
async function renderMidia() {
  try { mplayer?.destroy?.() } catch {}
  mplayer = null; mready = false; spState = null
  midiaEl?.remove()
  const host = el('div', { className: 'midia__host' })
  const x = el('button', { type: 'button', className: 'midia__x', title: 'Fechar para todos' }, icon('x'))
  x.addEventListener('click', () => endMidia(true))
  // volume do vídeo (só para você), direto na barra
  const mv = el('input', { type: 'range', min: 0, max: 1, step: .01, value: prefs.mvol ?? .45, className: 'midia__vol', title: 'Volume do vídeo (só para você)', ariaLabel: 'Volume do vídeo' })
  const mvOut = el('output', { className: 'midia__volout', textContent: pct(prefs.mvol ?? .45) })
  mv.addEventListener('input', () => { prefs.mvol = +mv.value; mvOut.textContent = pct(prefs.mvol); setMidiaVol(); savePrefs() })
  const mvBox = el('label', { className: 'midia__volbox' }, icon('volume-2'), mv, mvOut)
  const bar = el('div', { className: 'midia__bar' }, el('span', { className: 'midia__src', textContent: midia.kind === 'yt' ? 'YouTube' : 'Spotify' }), el('b', { className: 'midia__title' }), el('span', { className: 'midia__by' }), el('span', { className: 'midia__grow' }), mvBox, x)
  midiaEl = el('div', { className: `tile tile--midia midia--${midia.kind}` }, host, bar)
  tilesEl.append(midiaEl)
  renderMidiaBar(); layout()
  const want = midia
  if (midia.kind === 'yt') {
    await ytApi()
    if (midia !== want && midia?.id !== want.id) return
    mplayer = new YT.Player(host, {
      videoId: midia.id, width: '100%', height: '100%',
      playerVars: { autoplay: midia.playing ? 1 : 0, playsinline: 1, rel: 0, start: Math.floor(midiaNow()) },
      events: {
        onReady: () => { mready = true; setMidiaVol(); applyMidia(); const t = mplayer.getVideoData?.().title; if (t && midia && !midia.title) { midia.title = t; renderMidiaBar() } },
        onStateChange: e => {
          if (e.data === YT.PlayerState.BUFFERING) mbuf = performance.now()
          if (!midia || performance.now() < mquiet) return
          if (e.data === YT.PlayerState.PLAYING && !midia.playing) localMidia({ playing: true })
          else if (e.data === YT.PlayerState.PAUSED && midia.playing) localMidia({ playing: false })
          else if (e.data === YT.PlayerState.ENDED && midia.playing) localMidia({ playing: false })
        },
      },
    })
  } else {
    const api = await spApi()
    if (midia?.id !== want.id) return
    api.createController(host, { uri: midia.id, width: '100%', height: 352 }, ctrl => {
      mplayer = ctrl
      ctrl.addListener('ready', () => { mready = true; applyMidia() })
      ctrl.addListener('playback_update', e => {
        const was = spState; spState = e.data
        if (spState?.isBuffering) mbuf = performance.now()
        if (!midia || !was || performance.now() < mquiet) return
        if (was.isPaused !== spState.isPaused && spState.isPaused === midia.playing) localMidia({ playing: !spState.isPaused })
      })
    })
  }
}
function curMidiaPos() {
  if (!mready || !mplayer) return null
  if (midia?.kind === 'yt') return mplayer.getCurrentTime?.() ?? null
  return spState ? spState.position / 1000 : null
}
// leva o player local até o estado da sala (sem disparar eventos de volta)
function applyMidia() {
  if (!mready || !mplayer || !midia) return
  mquiet = performance.now() + 1200
  const want = midiaNow(), cur = curMidiaPos()
  if (midia.kind === 'yt') {
    const st = mplayer.getPlayerState?.()
    if (cur != null && Math.abs(cur - want) > 1.5) mplayer.seekTo(want, true)
    if (midia.playing && st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) mplayer.playVideo()
    if (!midia.playing && st === YT.PlayerState.PLAYING) mplayer.pauseVideo()
  } else {
    if (cur != null && Math.abs(cur - want) > 2) mplayer.seek(want)
    if (midia.playing && (!spState || spState.isPaused)) (spState && spState.position > 0 ? mplayer.resume() : mplayer.play())
    if (!midia.playing && spState && !spState.isPaused) mplayer.pause()
  }
}
// a cada segundo: corrige atraso e percebe quando alguém pulou o vídeo pelo próprio player
setInterval(() => {
  if (!midia || !mready || performance.now() < mquiet) return
  const cur = curMidiaPos(), want = midiaNow()
  if (cur == null) return
  const off = cur - want
  if (Math.abs(off) < 2.5) return
  const buffering = performance.now() - mbuf < 3000
  if (!buffering && (Math.abs(off) > 4 || !midia.playing)) localMidia({ pos: cur }) // pulou aqui: vale para todos
  else applyMidia() // ficou para trás (rede/carregamento): alcança a sala
}, 1000)
function setMidiaVol() {
  if (midia?.kind !== 'yt' || !mready || !mplayer?.setVolume) return
  // curva parecida com a do ouvido: o YouTube é linear e soa bem mais alto que a call
  const v = (prefs.mvol ?? .45) * (prefs.master ?? 1)
  if (me.deaf || !v) mplayer.mute?.(); else { mplayer.unMute?.(); mplayer.setVolume(Math.max(1, Math.round(v * v * 100))) }
  midiaEl?.querySelector('.midia__vol')?.setAttribute('value', prefs.mvol ?? .45)
}
$('#midiaForm').addEventListener('submit', e => {
  e.preventDefault()
  const url = $('#midiaUrl').value.trim()
  if (!url) return
  if (!parseMidia(url)) return toast('Cole um link do YouTube ou do Spotify.')
  $('#midiaUrl').value = ''
  openShareMenu(false)
  startMidia(url)
})

/* ---------- Rádio da sala ---------- */
radio = criaRadio({
  $, el, icon, toast, sysMsg, api, ytApi, spApi, me,
  hydrate: root => root.querySelectorAll('svg[data-icon]').forEach(s => setIcon(s, s.dataset.icon)),
  send: (d, target) => actions?.rad.send(d, target ? { target } : undefined),
  deaf: () => me.deaf, vol: () => prefs.master ?? 1,
  tela: (() => { const t = el('div', { className: 'radiotela', id: 'radioTela' }); $('#screenInner').append(t); return t })(),
  abrir: () => toggleRadio(true),
  onVol: () => { try { syncRadioVol() } catch {} },
})
// volume da rádio (só para você): botão direito no botão da rádio ou na tela
function radioVolControl() {
  const slider = el('input', { type: 'range', min: 0, max: 1, step: .01, value: radio.getVol(), ariaLabel: 'Volume da rádio' })
  const output = el('output', { textContent: pct(radio.getVol()) })
  slider.addEventListener('input', () => { radio.setVol(+slider.value); output.textContent = pct(+slider.value); if (radio.mudo() && +slider.value > 0) radio.setMudo(false) })
  return el('label', { className: 'ctxmenu__vol' }, icon('music'), el('span', { textContent: 'Rádio' }), slider, output)
}
// volume dos jogos (só para você): botão direito em cima do jogo
function jogoVolControl() {
  const v = () => prefs.jogoMudo ? 0 : prefs.jogoVol ?? 1
  const slider = el('input', { type: 'range', min: 0, max: 1.5, step: .01, value: v(), ariaLabel: 'Volume do jogo' })
  const output = el('output', { textContent: pct(v()) })
  slider.addEventListener('input', () => { prefs.jogoVol = +slider.value; prefs.jogoMudo = false; output.textContent = pct(+slider.value); applyAudioLevels(); savePrefs() })
  slider.addEventListener('dblclick', () => { slider.value = 1; slider.dispatchEvent(new Event('input')) })
  return el('label', { className: 'ctxmenu__vol' }, icon('gamepad-2'), el('span', { textContent: 'Jogo' }), slider, output)
}
function jogoMuteItem() {
  return ctxItem(prefs.jogoMudo ? 'volume-2' : 'volume-x', prefs.jogoMudo ? 'Voltar a ouvir o jogo' : 'Silenciar o jogo só para mim', () => { prefs.jogoMudo = !prefs.jogoMudo; applyAudioLevels(); savePrefs() })
}
function radioMuteItem() {
  return ctxItem(radio.mudo() ? 'volume-2' : 'volume-x', radio.mudo() ? 'Voltar a ouvir a rádio' : 'Silenciar a rádio só para mim', () => radio.setMudo(!radio.mudo()))
}
$('#btnRadio').addEventListener('contextmenu', e => {
  if (!radio.ativo()) return
  e.preventDefault()
  positionContext([el('div', { className: 'ctxmenu__title', textContent: 'Rádio da sala' }), radioVolControl(), radioMuteItem()], e.clientX, e.clientY)
})
function toggleRadio(open = $('#radio').hidden) {
  closePops(open ? $('#radio') : null)
  $('#radio').hidden = !open
  $('#btnRadio').setAttribute('aria-expanded', String(open))
  if (open) { $('#radio .radio__fila .radio__item--agora')?.scrollIntoView({ block: 'nearest' }); if (!radio.ativo()) $('#radio .radio__add input').focus() }
}
$('#btnRadio').addEventListener('click', () => toggleRadio())
const syncRadioVol = () => { $('#radioVol').value = radio.getVol(); $('#radioOut').textContent = pct(radio.getVol()) }
$('#radioVol').addEventListener('input', e => { radio.setVol(+e.target.value); $('#radioOut').textContent = pct(+e.target.value); if (radio.mudo() && +e.target.value > 0) radio.setMudo(false) })
$('#btnMixer').addEventListener('click', syncRadioVol)
syncRadioVol()

/* ---------- Jogos: cada um é um módulo à parte, baixado só quando alguém abre ou quando chega a primeira mensagem dele.
   Assim o principal (projetar, voz, chat) não carrega o peso dos jogos. ---------- */
const jogos = {} // id -> jogo já carregado
const carregando = {} // id -> promessa enquanto baixa
// botão de jogos aceso enquanto qualquer jogo estiver aberto
const jogoNoAr = () => $('#btnJogo')?.classList.toggle('on-air', Object.values(jogos).some(j => j?.ativo?.()))
const outroJogoAtivo = id => Object.entries(jogos).some(([k, j]) => k !== id && j?.ativo?.())
function ctxJogo(id) {
  const J = JOGOS[id]
  const tela = el('div', { className: J.tela, id: J.tela + 'Tela' }); $('#screenInner').append(tela)
  return {
    $, el, icon, toast, sysMsg, me, tela,
    turnoPet:v=>vezPet.atualizar(id,pendencia(id,v,me.key)),
    premiar: v => clube.premiar(id, v),
    provarAdmin: async d => me.admin && (await api('conta', { method: 'POST', body: { op: 'autorizarMesa', d, t: conta?.token, senha: admTok } }))?.prova,
    validarAdmin: async d => (await api('conta', { method: 'POST', body: { op: 'validarMesa', d } }))?.ok,
    // registro interno (diário da sala, só no diagnóstico do admin): nada aparece para quem joga
    logInterno: t => evento('jogo', `${J.nome}: ${t}`),
    send: (d, target) => actions?.jogo.send(d, target ? { target } : undefined),
    sendTo: (key, d) => { const ids = [...peers].filter(([, p]) => p.key === key).map(([pid]) => pid); if (ids.length) actions?.jogo.send(d, { target: ids }) },
    audioCtx: () => audioCtx(), saida: () => { audioCtx(); return mix.jogo },
    presentes: () => [...new Set([me.key, ...[...peers.values()].map(p => p.key)].filter(Boolean))],
    nomeDe: k => k === me.key ? me.name : [...peers.values()].find(p => p.key === k)?.name || person(k).nome,
    pfp: (k, s, n) => {
      const img=pfpImg(k,s,n)
      if(k)img.dataset.quem=k
      if(k && k!==me.key && !me.soJogar) {
        img.dataset.cochicho=k
        img.draggable=false
        img.removeAttribute('title') // a dica do navegador cobria a cápsula do sussurro
      }
      return img
    },
    boneco: k => person(k).boneco || '',
    poseCartas: k => person(k).cartas || '', // pasta das poses de carta (cadeira de bar), se a pessoa tiver
    falando: k => k === me.key ? (me.speaking && !me.muted) : [...peers.values()].some(p => p.key === k && p.speaking && !p.muted),
    mudo: () => me.muted || me.deaf,
    outroJogo: () => false, faixaAtiva: () => false, // mesas paralelas: cada jogo segue o seu; o app mostra uma por vez
    hydrate: root => root.querySelectorAll('svg[data-icon]').forEach(s => setIcon(s, s.dataset.icon)),
    digitando: () => document.activeElement?.id === 'chatInput',
    onAtivo: on => { theater.classList.toggle(J.on, on); jogoNoAr(); mesaMudou(id, on) },
    // Faixa a Faixa
    salvaRes: r => api('sala', { method: 'POST', body: { op: 'faixa-res', pw: roomPw, key: me.key, nome: me.name, ...r } }),
    verDias: async datas => (await api('sala', { method: 'POST', body: { op: 'faixa-ver', pw: roomPw, datas } }))?.res || {},
    // alguém digitando um palpite: três pontinhos em cima do boneco (somem sozinhos)
    // no cooperativo vem o texto que a pessoa está digitando (em vez dos pontinhos)
    digitandoFaixa: (key, on, txt) => {
      const node = seatNodes.get(key)
      if (!node) return
      clearTimeout(node._digT)
      const velho = node.querySelector('.seat__dig')
      if (!on) return velho?.remove()
      if (txt && velho?.classList.contains('seat__dig--txt')) velho.querySelector('span').textContent = txt
      else { velho?.remove(); node.append(txt ? el('div', { className: 'seat__dig seat__dig--txt' }, el('span', { textContent: txt }), el('u')) : el('div', { className: 'seat__dig' }, el('i'), el('i'), el('i'))) }
      node._digT = setTimeout(() => node.querySelector('.seat__dig')?.remove(), 6000)
    },
    balao: (key, text) => showBubble({ key, text }),
  }
}
function carregaJogo(id) {
  if (jogos[id]) return Promise.resolve(jogos[id])
  if (carregando[id]) return carregando[id]
  const J = JOGOS[id]
  const capa = el('img', { src: J.capa, alt: J.nome })
  const legenda = id === 'im' ? 'Abrindo o dossiê' : id === 'up' ? 'Embaralhando as cartas' : 'Preparando ' + J.nome
  const aviso = el('div', { className: 'jogo-carregando carregando--' + id, role: 'status', ariaLabel: legenda, style: '--brilho:' + ({ im: '#ff4d3a', up: '#ffd34d' }[id] || '#ffe3a3') },
    el('i', { className: 'carregando__feixe' }),
    id === 'up' ? el('div', { className: 'carregando__baralho' }, el('i'), el('i'), el('i')) : '',
    el('div', { className: 'carregando__arte' }, capa, el('i', { className: 'carregando__brilho' })),
    id === 'im' ? el('b', { textContent: 'Confidencial' }) : '',
    el('span', {}, ...[...legenda].map((c, i) => el('i', { textContent: c === ' ' ? ' ' : c, style: `--i:${i}` }))),
    el('div', { className: 'carregando__trilho' }))
  const inicio = performance.now()
  $('#screenInner').append(aviso)
  carregando[id] = (async () => {
    try {
      if (J.fontes) document.head.append(el('link', { rel: 'stylesheet', href: `${FONTES}${J.fontes}&display=swap` }))
      await Promise.all(J.css.map(h => document.querySelector(`link[href="${h}"], link[href^="${h}?"]`) ? null : new Promise(ok => { const l = el('link', { rel: 'stylesheet', href: cssVer ? `${h}?c=${cssVer}` : h }); l.onload = l.onerror = ok; document.head.append(l) })))
      const m = await import(J.mod)
      await Promise.race([capa.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 1200))])
      const j = m[J.cria](ctxJogo(id))
      jogos[id] = j
      if (id === 'faixa') faixa = j; else if (id === 'coup') coup = j; else if (id === 'dc') descarte = j; else if (id === 'pp') parPerfeito = j; else if (id === 'db') dobradinha = j; else if (id === 'du') douLheUma = j; else if (id === 'nt') naTesta = j; else if (id === 'qq') quadro = j; else if (id === 'ag') agentes = j; else if (id === 'im') impostor = j; else if (id === 'up') umaPalavra = j; else amigosDeBosta = j
      return j
    } catch (e) { console.error(e); toast(`Não consegui abrir ${J.nome}. Tente de novo.`) ; return null }
    finally {
      delete carregando[id]
      // A entrada é visual. As mensagens da mesa continuam chegando durante a transição.
      const espera = jogos[id] && !matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.max(0, (id === 'im' || id === 'up' ? 1200 : 650) - (performance.now() - inicio)) : 0
      setTimeout(() => {
        aviso.classList.add('pronto')
        setTimeout(() => aviso.remove(), 250)
      }, espera)
    }
  })()
  return carregando[id]
}
async function abreJogo(id, chamados) {
  if (jogos[id]?.ativo?.()) return setFoco(id) // já tem mesa desse jogo: vai para ela
  const outro = Object.keys(jogos).find(k => k !== id && jogos[k]?.ativo?.())
  if (outro && !chamados) return trocaJogo(outro, id)
  const j = await carregaJogo(id)
  j?.iniciar(chamados)
  setFoco(id)
}

/* ---------- Mesas: mais de um jogo ao mesmo tempo ----------
   Cada jogo é uma mesa. A tela mostra uma por vez (a mesa em foco); as outras seguem rodando por trás.
   Com duas ou mais, aparecem as abas em cima da tela e cada poltrona mostra em que mesa a pessoa está. */
var foco = '' // var: renderSeats pode rodar antes desta linha
function mesasNaSala() { return new Set([foco, ...[...peers.values()].map(p => p.mesa)].filter(Boolean)).size }
const ativos = () => Object.keys(jogos).filter(k => jogos[k]?.ativo?.())
function setFoco(id) {
  foco = id && jogos[id]?.ativo?.() ? id : melhorMesa()
  for (const [k, J] of Object.entries(JOGOS)) $('#' + J.tela + 'Tela')?.classList.toggle('mesa-oculta', !!foco && k !== foco)
  // a classe do jogo no teatro (esconde a fileira etc.) vale só para a mesa em foco
  for (const [k, J] of Object.entries(JOGOS)) theater.classList.toggle(J.on, k === foco)
  $('#empty').inert = !!foco
  if (me.mesa !== foco) { jogos[me.mesa]?.ocultarSegredo?.(); me.mesa = foco; sendHello() }
  desenhaMesas(); renderSeats()
}
// a mesa em que eu jogo vem antes da que só estou olhando
const joga = id => !!jogos[id]?.jogadores?.().includes(me.key)
function melhorMesa(sem) {
  const ids = ativos().filter(k => k !== sem)
  return ids.find(joga) || ids[0] || ''
}
function mesaMudou(id, on) {
  if (on && (!foco || !jogos[foco]?.ativo?.())) return setFoco(id)
  if (!on && foco === id) return setFoco(melhorMesa(id))
  if (on && foco !== id) {
    if (joga(id) && !joga(foco)) return setFoco(id) // fui colocado nessa mesa e não jogo na que estou olhando
    $('#' + JOGOS[id].tela + 'Tela')?.classList.add('mesa-oculta'); theater.classList.remove(JOGOS[id].on)
  }
  desenhaMesas()
}
function iconeMesa(id) { return ({ coup: 'jogos/coup/cartas/duque.webp', dc: 'jogos/uno/logo.svg', pp: 'jogos/parperfeito/verso-vermelho.png', ab: 'jogos/amigosdebosta/verso-preto.png', db: 'jogos/dobro/capa.webp' })[id] }
function desenhaMesas() {
  atualizaGrade()
  let box = $('#mesas')
  const ids = ativos()
  if (ids.length < 2) { box?.remove(); return }
  if (!box) { box = el('nav', { id: 'mesas', className: 'mesas', 'aria-label': 'Mesas de jogo' }); $('#screenInner').append(box) }
  const pessoas = [{ key: me.key, mesa: foco }, ...[...peers.values()]]
  box.replaceChildren(el('small', { className: 'mesas__k', textContent: 'mesas' }), ...ids.map(id => {
    const js = jogos[id].jogadores?.() || [], aqui = pessoas.filter(p => p.mesa === id).length
    const b = el('button', { type: 'button', className: 'mesas__it' + (id === foco ? ' on' : '') + (js.includes(me.key) ? ' minha' : ''), title: `${JOGOS[id].nome}: ${js.length} jogando · ${aqui} olhando` },
      iconeMesa(id) ? el('img', { src: iconeMesa(id), alt: '' }) : el('span', { className: 'mesas__ic', innerHTML: ICONES_JOGO[id] || '' }),
      el('b', { textContent: JOGOS[id].nome }), el('small', { textContent: `${js.length} jogando` }))
    b.addEventListener('click', () => setFoco(id))
    return b
  }))
}
setInterval(() => { if (ativos().length > 1) desenhaMesas() }, 4000)

// tentou abrir um jogo com outro rolando: quem abriu a mesa (líder) escolhe levar todo mundo, abrir ao lado ou encerrar;
// quem só está jogando sai da mesa atual (ou abre ao lado, deixando a outra continuar)
function trocaJogo(atual, novoId) {
  document.querySelector('.trocajogo')?.remove()
  const A = JOGOS[atual], N = JOGOS[novoId], ja = jogos[atual], lider = !!ja?.lider?.()
  const fecha = () => m.remove()
  const op = (titulo, sub, fn, cls = '') => { const b = el('button', { type: 'button', className: 'trocajogo__op ' + cls }, el('b', { textContent: titulo }), el('small', { textContent: sub })); b.addEventListener('click', () => { fecha(); fn() }); return b }
  const ops = lider ? [
    op(`Levar todo mundo para ${N.nome}`, `Fecha ${A.nome} e já coloca quem estava jogando na mesa nova`, () => { const quem = ja.jogadores?.() || []; ja.encerra?.(); setTimeout(() => abreJogo(novoId, quem), 250) }, 'forte'),
    op(`Abrir ${N.nome} numa mesa ao lado`, `${A.nome} continua rodando; cada um escolhe em qual mesa fica`, async () => { const j = await carregaJogo(novoId); j?.iniciar(); setFoco(novoId) }),
    op(`Encerrar ${A.nome} para todos`, 'Fecha a mesa atual e não abre nada', () => ja.encerra?.(), 'perigo'),
  ] : [
    op(`Sair de ${A.nome} e abrir ${N.nome}`, `Só você sai; quem está em ${A.nome} continua jogando`, async () => { ja.sair?.(); const j = await carregaJogo(novoId); j?.iniciar(); setFoco(novoId) }, 'forte'),
  ]
  const m = el('div', { className: 'trocajogo', role: 'dialog', 'aria-modal': 'true' },
    el('div', { className: 'trocajogo__box' },
      el('div', { className: 'trocajogo__topo' }, iconeMesa(atual) ? el('img', { src: iconeMesa(atual), alt: '' }) : '', el('i', { textContent: '→' }), iconeMesa(novoId) ? el('img', { src: iconeMesa(novoId), alt: '' }) : el('span', { className: 'mesas__ic', innerHTML: ICONES_JOGO[novoId] || '' })),
      el('h3', { textContent: lider ? `${A.nome} está rolando` : `Você está em ${A.nome}` }),
      el('p', { textContent: lider ? `Você abriu essa mesa. O que fazer com ela?` : `Quem abriu a mesa de ${A.nome} é quem decide fechá-la para todos.` }),
      ...ops, op('Cancelar', '', () => {}, 'leve')))
  m.addEventListener('click', e => { if (e.target === m) fecha() })
  m.addEventListener('keydown', e => { if (e.key === 'Escape') fecha() })
  ;(theater.classList.contains('palco') || document.fullscreenElement ? theater : document.body).append(m)
  m.querySelector('.trocajogo__op')?.focus()
}
// quem abriu uma mesa e recarregou a página: o jogo volta sozinho (o módulo confere se ainda é o host)
for (const [id, k] of [['faixa', 'faixa.S'], ['coup', 'coup.G'], ['dc', 'dc.G'], ['pp', 'pp.G'], ['ab', 'ab.G'], ['db', 'db.G'], ['du', 'du.G'], ['nt', 'nt.G'], ['qq', 'qq.G'], ['ag', 'ag.G'], ['im', 'im.G'], ['up', 'up.G']]) { try { if (localStorage.getItem(k)) carregaJogo(id) } catch {} }

/* ---------- Botão de jogos: escolher o jogo ---------- */
// ícones do menu: desenhados no centro de um quadrado de 24, para ficarem alinhados
const ICONES_JOGO = {
  up: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="1" fill="#253a32" stroke="#b7834f" stroke-width="1.8"/><path d="M10 16l-2 5m6-5 2 5" stroke="#b7834f" stroke-width="1.6" stroke-linecap="round"/><text x="12" y="13.4" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="8.5" fill="#f3f1e7">1</text></svg>',
  im: '<svg viewBox="0 0 24 24"><path d="M3 7h18v13H3z" fill="#e3cb98"/><path d="M3 7l9 6 9-6" fill="none" stroke="#8a6d3b" stroke-width="1.4"/><rect x="5.5" y="14.5" width="13" height="4" rx=".6" fill="none" stroke="#c8322b" stroke-width="1.3" transform="rotate(-8 12 16.5)"/><text x="12" y="5.6" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="6.5" fill="#c8322b">?</text></svg>',
  ag: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="13" height="9" rx="1.5" fill="#d85b49"/><rect x="9" y="11" width="13" height="9" rx="1.5" fill="#3289b0"/><circle cx="14" cy="15" r="1.8" fill="none" stroke="#fff" stroke-width="1.2"/><path d="m15.3 16.2 3 2m-1.5-1 1-1" fill="none" stroke="#fff" stroke-width="1.2"/></svg>',
  qq: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="1.6" fill="#050404"/><g fill="#f4ecdf" opacity=".55"><rect x="3.5" y="6.2" width="1.6" height="1.1" rx=".3"/><rect x="7.5" y="6.2" width="1.6" height="1.1" rx=".3"/><rect x="11.5" y="6.2" width="1.6" height="1.1" rx=".3"/><rect x="15.5" y="6.2" width="1.6" height="1.1" rx=".3"/><rect x="19" y="6.2" width="1.6" height="1.1" rx=".3"/><rect x="3.5" y="16.7" width="1.6" height="1.1" rx=".3"/><rect x="7.5" y="16.7" width="1.6" height="1.1" rx=".3"/><rect x="11.5" y="16.7" width="1.6" height="1.1" rx=".3"/><rect x="15.5" y="16.7" width="1.6" height="1.1" rx=".3"/><rect x="19" y="16.7" width="1.6" height="1.1" rx=".3"/></g><rect x="3.6" y="8.4" width="7.6" height="7.2" rx=".6" fill="#f5b841"/><rect x="12.8" y="8.4" width="7.6" height="7.2" rx=".6" fill="#f5b841" opacity=".35"/></svg>',
  faixa: '<svg viewBox="0 0 24 24" fill="#fff"><rect x="4" y="9" width="3" height="6" rx="1.5"/><rect x="8.5" y="5" width="3" height="14" rx="1.5"/><rect x="13" y="7.5" width="3" height="9" rx="1.5"/><rect x="17.5" y="10" width="3" height="4" rx="1.5"/></svg>',
  du: '<svg viewBox="0 0 24 24" fill="none" stroke="#14231b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 12.5-8 8a2.12 2.12 0 1 1-3-3l8-8"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/></svg>',
  nt: '<svg viewBox="0 0 24 24"><path d="M5 4h14v12.5L15.5 20H5z" fill="#ffe066" transform="rotate(-6 12 12)"/><text x="12" y="15.6" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="11" fill="#22170e" transform="rotate(-6 12 12)">?</text></svg>',
  db: '<svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="9" height="13" rx="1.4" fill="#f5f7f6" transform="rotate(-10 8 12.5)"/><rect x="11" y="4" width="9" height="13" rx="1.4" fill="#f5f7f6" transform="rotate(8 15.5 10.5)"/><text x="15.6" y="13.6" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="7.4" fill="#c2362c" transform="rotate(8 15.5 10.5)">7</text><text x="8" y="15.4" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="7" fill="#1d4c9b" transform="rotate(-10 8 12.5)">4</text></svg>',
}
// A sala e o catálogo ampliado compartilham as capas e a ordem das mesas.
const LISTA_JOGOS = [
  ['coup', '2–10'], ['dc', '2–10'], ['db', '2–6'], ['du', '2+'],
  ['nt', '2+'], ['up', '3+'], ['im', '3+'], ['ag', '4+'],
  ['pp', '3+'], ['ab', '3+'], ['qq', '1+'], ['faixa', 'Diário'],
]
const DESC_JOGO = { up: 'Adivinhe pela dica de uma palavra só', im: 'Descubra quem está blefando', ag: 'Ache os agentes do seu time', faixa: 'Adivinhe a música do dia', coup: 'Blefe e intriga na corte', dc: 'Combine cor ou número', pp: 'Monte o pretendente ideal', ab: 'Votem em quem merece', db: 'Empate e dobre o valor', du: 'Quem consegue citar mais?', nt: 'Descubra quem está na sua testa', qq: 'Adivinhe o filme pelo quadro' }
const FILTROS_JOGO = { Todos: null, 'Dá para jogar agora': null, Blefe: ['coup', 'im'], Cartas: ['dc', 'db', 'coup'], Palavras: ['up', 'ag', 'du', 'im', 'nt'], Humor: ['ab', 'pp', 'du'], 'Cinema e música': ['qq', 'faixa'] }
const minimoJogo = Object.fromEntries(LISTA_JOGOS.map(([id, limite]) => [id, parseInt(limite) || 1]))
const naMesa = id => [me, ...peers.values()].filter(p => p.mesa === id)
const genteAqui = () => new Set([me, ...peers.values()].filter(p => p.key && !p.saindo).map(p => p.key)).size
// Mesa aberta primeiro. Sem mesa, sugere um jogo que caiba na turma de agora e muda a cada dia.
function jogoDestaque() {
  const ids = LISTA_JOGOS.map(([id]) => id)
  const aberta = ids.filter(id => jogos[id]?.ativo?.() || naMesa(id).length).sort((a, b) => naMesa(b).length - naMesa(a).length)[0]
  if (aberta) return [aberta, true]
  const n = genteAqui(), cabem = ids.filter(id => minimoJogo[id] <= n), melhores = n > 1 ? cabem.filter(id => minimoJogo[id] > 1) : cabem
  return [melhores[Math.floor(Date.now() / 864e5) % melhores.length], false]
}
function gradeJogos(abrir) {
  let filtro = 'Todos'
  const raiz = el('div', { className: 'jogos' })
  const destaque = el('button', { type: 'button', className: 'jogos-destaque', onclick: () => abrir(destaque.dataset.jogo) })
  const filtros = el('div', { className: 'jogos-filtros', role: 'group', ariaLabel: 'Filtrar jogos' }, ...Object.keys(FILTROS_JOGO).map(nome => {
    const b = el('button', { type: 'button', textContent: nome, onclick: () => { filtro = nome; raiz._filtra() } })
    b.dataset.filtro = nome
    return b
  }))
  const grade = el('div', { className: 'jogos-grade' }, ...LISTA_JOGOS.map(([id, limite]) => {
    const jogo = JOGOS[id]
    const progresso = el('span', { textContent: clube.progresso(id) })
    progresso.dataset.progresso = id
    const b = el('button', { type: 'button', className: 'jogo-carta', onclick: () => abrir(id) },
      el('span', { className: 'jogo-carta__capa' }, el('img', { src: jogo.capa, alt: '', draggable: false }), el('span', { className: 'jogo-carta__aberta', hidden: true })),
      el('b', { textContent: jogo.nome }), el('p', { textContent: DESC_JOGO[id] }),
      el('span', { className: 'jogo-carta__pe' },
        el('span', { className: 'jogo-carta__gente' }, icon(id === 'faixa' ? 'clock' : 'users'), el('span', { textContent: limite })),
        el('span', { title: 'Conquistas' }, icon('trophy'), progresso)))
    b.dataset.jogo = id
    b.dataset.limite = limite
    return b
  }))
  raiz._filtra = () => {
    const n = genteAqui()
    for (const b of filtros.children) b.ariaPressed = String(b.dataset.filtro === filtro)
    for (const b of grade.children) b.hidden = filtro === 'Dá para jogar agora' ? minimoJogo[b.dataset.jogo] > n : !!FILTROS_JOGO[filtro] && !FILTROS_JOGO[filtro].includes(b.dataset.jogo)
  }
  raiz.append(destaque, filtros, grade)
  atualizaGrade(raiz)
  return raiz
}
function atualizaGrade(root = document) {
  if (root === document) inicio?.atualiza()
  const rostos = root.querySelector('.galeria-rostos')
  if (rostos) {
    const grupo = [me, ...peers.values()].filter(p => p.key)
    const assinatura = grupo.map(p => p.key + p.name).join('|')
    if (rostos.dataset.grupo !== assinatura) {
      rostos.dataset.grupo = assinatura
      rostos.title = grupo.map(p => p.name).join(', ')
      rostos.replaceChildren(...grupo.slice(0,5).map(p => pfpImg(p.key, 32, p.name)),
        grupo.length > 5 ? el('b', { textContent: '+' + (grupo.length - 5) }) : '')
    }
  }
  const n = genteAqui()
  for (const raiz of root.matches?.('.jogos') ? [root] : root.querySelectorAll('.jogos')) {
    const [id, aberta] = jogoDestaque(), destaque = raiz.querySelector('.jogos-destaque'), quem = naMesa(id)
    const sinal = id + aberta + quem.map(p => p.name) + n
    if (destaque.dataset.sinal !== sinal) {
      destaque.dataset.sinal = sinal; destaque.dataset.jogo = id
      destaque.classList.toggle('aberta', aberta)
      destaque.replaceChildren(el('img', { src: JOGOS[id].capa, alt: '', draggable: false }), el('span', { className: 'jogos-destaque__texto' },
        el('small', { textContent: aberta ? (quem.length ? quem.map(p => p.key === me.key ? 'Você' : p.name).join(', ') + (quem.length > 1 ? ' estão jogando' : quem[0].key === me.key ? ' está nesta mesa' : ' está na mesa') : 'Mesa aberta') : n > 1 ? 'Bom para ' + n + ' pessoas' : 'Dá para jogar enquanto a turma não chega' }),
        el('b', { textContent: JOGOS[id].nome }), el('p', { textContent: DESC_JOGO[id] }), el('em', {}, icon('play'), aberta ? 'Entrar na mesa' : 'Jogar')))
    }
    for (const b of raiz.querySelectorAll('.jogo-carta')) {
      const j = b.dataset.jogo, mesa = naMesa(j), on = !!jogos[j]?.ativo?.() || mesa.length > 0, falta = minimoJogo[j] - n
      const selo = b.querySelector('.jogo-carta__aberta'), texto = mesa.length ? mesa.length + ' jogando' : 'Mesa aberta'
      selo.hidden = !on
      if (selo.textContent !== texto) selo.textContent = texto
      b.classList.toggle('aberta', on)
      b.classList.toggle('falta', !on && falta > 0)
      const gente = b.querySelector('.jogo-carta__gente'), rotulo = falta > 0 && !on ? (falta === 1 ? 'Falta 1 pessoa' : 'Faltam ' + falta + ' pessoas') : j === 'faixa' ? 'Um por dia' : b.dataset.limite.replace('–', ' a ').replace(/^(\d+)\+$/, '$1 ou mais')
      gente.classList.toggle('pouca', falta > 0 && !on)
      if (gente.lastChild.textContent !== rotulo) gente.lastChild.textContent = rotulo
    }
    raiz._filtra?.()
  }
}
function menuJogos(btn) {
  const aberto = document.querySelector('.jogosmenu')
  if (aberto) return aberto.close()
  const m = el('dialog', { className: 'jogosmenu', ariaLabel: 'Jogos' },
    el('header', {}, el('h2', { textContent: 'O que vamos jogar?' }),
      el('button', { type: 'button', ariaLabel: 'Fechar', onclick: () => m.close() }, icon('x'))),
    el('div', { className: 'jogosmenu__lista' }, gradeJogos(id => { m.close(); abreJogo(id) })))
  ;(imersivo() ? theater : document.body).append(m)
  m.addEventListener('close', () => { m.remove(); btn.focus({ preventScroll: true }) })
  m.addEventListener('click', e => {
    if (e.target === m) {
      const r = m.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) m.close()
    }
  })
  m.addEventListener('keydown', e => e.stopPropagation())
  m.showModal()
}
$('#btnJogo').addEventListener('click', e => { closePops(); menuJogos(e.currentTarget) })
// Tela inicial: link, aba, arquivo ou jogo, tudo a um passo
inicio = criaInicio({
  el, icon, toast, jogos: LISTA_JOGOS,
  capa: id => JOGOS[id].capa, nome: id => JOGOS[id].nome, sobre: id => DESC_JOGO[id],
  recentes: () => store.get('jogosRecentes') || [], guardaRecentes: v => store.set('jogosRecentes', v),
  lerLink: parseMidia, abrirLink: startMidia,
  projetar: () => shareScreen(), escolherArquivo: () => $('#fileInput').click(), abrirArquivo: shareFile,
  abrirJogo: id => abreJogo(id), verJogos: b => { closePops(); menuJogos(b) }, convidar: () => quickInvite(),
  livre: () => !!room && !me.soJogar && !$('#empty').hidden && !foco && !document.querySelector('dialog[open]'),
  estado: () => ({ gente: genteAqui(), destaque: jogoDestaque()[0], abertas: Object.fromEntries(LISTA_JOGOS.map(([id]) => [id, naMesa(id).length]).filter(([id, n]) => n || jogos[id]?.ativo?.())) }),
})
$('.empty__box').append(inicio.convite, inicio.raiz)
document.body.append(inicio.alvo)
inicio.atualiza()
// Dicas estilizadas (no lugar do title do navegador, que demora e é feio) nos botões das barras
const dica = el('div', { className: 'dica', role: 'tooltip', hidden: true })
let dicaDe = null, dicaT = 0
document.addEventListener('pointerover', e => {
  const b = e.target.closest?.('.toolbar [title], .toolbar--voz [title], .player-controls [title], .nfx-acoes [title], .lat-rail [title]')
  if (!b || e.pointerType !== 'mouse' || b === dicaDe || b.id === 'btnReact') return
  escondeDica()
  dicaDe = b; b.dataset.dica = b.title; b.removeAttribute('title')
  clearTimeout(dicaT)
  dicaT = setTimeout(() => {
    if (dicaDe !== b) return
    dica.textContent = b.dataset.dica; (imersivo() ? theater : document.body).append(dica); dica.hidden = false
    const r = b.getBoundingClientRect(), w = dica.offsetWidth, h = dica.offsetHeight
    const cima = r.top - h - 10 > 4
    dica.classList.toggle('dica--lado', !!b.closest('.lat-rail'))
    if (b.closest('.lat-rail')) { dica.style.left = r.right + 12 + 'px'; dica.style.top = r.top + r.height / 2 - h / 2 + 'px' } // no trilho, à direita (como no Discord)
    else {
      dica.style.left = Math.max(6, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 6)) + 'px'
      dica.style.top = (cima ? r.top - h - 8 : r.bottom + 8) + 'px'
    }
  }, 350)
})
function escondeDica() {
  clearTimeout(dicaT); dica.hidden = true
  if (dicaDe) { if (!dicaDe.hasAttribute('title') && dicaDe.dataset.dica) dicaDe.title = dicaDe.dataset.dica; dicaDe = null }
}
document.addEventListener('pointerout', e => { if (dicaDe && !dicaDe.contains(e.relatedTarget)) escondeDica() })
document.addEventListener('pointerdown', escondeDica, true)
// Barra mais limpa: o que se usa pouco (rádio, áudio da sala, teatro, palco) fica atrás do "⋯".
// Aparece sozinho se estiver em uso (rádio tocando, painel aberto).
for (const sel of ['#btnRadio', '#btnMixer']) $(sel)?.closest('.popwrap')?.classList.add('toolbar__rara')
for (const sel of ['#btnTeatro', '#btnPalco']) $(sel)?.classList.add('toolbar__rara')
$('#btnMais').addEventListener('click', e => {
  const tb = e.currentTarget.closest('.toolbar'), on = !tb.classList.contains('mais')
  tb.classList.toggle('mais', on); e.currentTarget.setAttribute('aria-expanded', String(on))
  setTimeout(() => arrumaBarra?.(), 0)
})

/* ---------- Transmitir: menu ---------- */
const shareMenu = $('#shareMenu')
function openShareMenu(open = shareMenu.hidden) {
  closePops(open ? shareMenu : null)
  shareMenu.hidden = !open
  $('#btnShare').setAttribute('aria-expanded', String(open))
  if (open) listDevices()
}
const onShareBtn = () => (myShare ? stopShare() : openShareMenu())
$('#btnShare').addEventListener('click', onShareBtn)
$('#shareScreen').addEventListener('click', () => { openShareMenu(false); shareScreen() })
$('#btnTrocar').addEventListener('click', trocarTela)
$('#shareFile').addEventListener('click', () => $('#fileInput').click())
$('#fileInput').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; openShareMenu(false); if (f) shareFile(f) })
const escolhaVideo = $('#perfilTela')
escolhaVideo.value = store.get('perfilTela') || (store.get('game')?'jogo':'cinema')
escolhaVideo.onchange = () => store.set('perfilTela',escolhaVideo.value)
const limiteUpload = $('#limiteUpload')
limiteUpload.value = store.get('limiteUpload') || '12'
limiteUpload.onchange = () => store.set('limiteUpload',limiteUpload.value)
$('#extraAudio').addEventListener('change', e => { prefs.extra = e.target.value; savePrefs() })

async function listDevices() {
  const devices = await navigator.mediaDevices?.enumerateDevices?.().catch(() => []) || []
  const inputs = devices.filter(d => d.kind === 'audioinput' && d.deviceId && !['default','communications'].includes(d.deviceId))
  const outputs = devices.filter(d => d.kind === 'audiooutput' && d.deviceId && !['default','communications'].includes(d.deviceId))
  const fill = (select, list, first, value) => {
    if (!select) return
    select.replaceChildren(el('option', { value: '', textContent: first }), ...list.map((d, i) => el('option', { value: d.deviceId, textContent: d.label || `Dispositivo ${i + 1}` })))
    select.value = list.some(d => d.deviceId === value) ? value : ''
  }
  fill($('#extraAudio'), inputs, 'Nenhum', prefs.extra)
  fill($('#micDevice'), inputs.filter(d => !/monitor/i.test(d.label)), 'Microfone padrão', prefs.mic)
  fill($('#audioInput'), inputs.filter(d => !/monitor/i.test(d.label)), 'Microfone padrão', prefs.mic)
  const supported = typeof AudioContext.prototype.setSinkId === 'function'
  fill($('#audioOutput'), outputs, 'Saída padrão do sistema', prefs.output)
  if ($('#audioOutput')) $('#audioOutput').disabled = !supported
  if ($('#audioOutput')) $('#audioOutput').title = supported ? 'Todo o áudio da sala usa esta saída' : 'Neste navegador, altere a saída nas configurações do sistema'
}
let recuperandoMic='', esperaDispositivo
async function recuperarAudio(){
  await listDevices()
  const devices=await navigator.mediaDevices?.enumerateDevices?.().catch(()=>[]) || []
  if (prefs.output && mix.ac?.setSinkId) {
    const saida=devices.some(d=>d.kind==='audiooutput' && d.deviceId===prefs.output)?prefs.output:''
    if(mix.ac.sinkId!==saida) await applyOutputDevice(saida).catch(()=>{})
  }
  if (!room || me.soJogar || mic || !recuperandoMic || prefs.mic!==recuperandoMic) return
  if(devices.some(d=>d.kind==='audioinput' && d.deviceId===recuperandoMic)){
    recuperandoMic=''
    await micOn(false,true)
    if(mic) toast('Microfone reconectado e mudo. Aperte M para falar.')
  }
}
navigator.mediaDevices?.addEventListener?.('devicechange',()=>{
  clearTimeout(esperaDispositivo)
  esperaDispositivo=setTimeout(recuperarAudio,800)
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden || !room)return
  for(const ac of [mix.ac,mic?.ctx]) if(ac && ac.state!=='running') ac.resume().catch(()=>{needGesture=true})
  recuperarAudio()
})

function shareMsg() {
  const n = nfxDe(myShare)
  const t = myShare.kind === 'arquivo' && myShare.video ? myShare.video.currentTime : n ? n.t : undefined
  if (n) return { on: true, kind: myShare.kind, midia: myShare.midia || null, game: false, paused: n.paused, subs: false, t, duration: n.d, rate: 1, preview: '', quality: myShare.quality || 'auto', nfx: { ctl: prefs.nfxTodos === false ? 'eu' : 'todos', pular: n.pular, fim: n.fim, voto: myShare.voto ? { id: myShare.voto.id, s: myShare.voto.sim.size, n: myShare.voto.nao.size, ate: myShare.voto.ate - Date.now(), fim: myShare.voto.fim, tot: peers.size + 1, nq: myShare.voto.notas.size, nm: myShare.voto.notas.size ? [...myShare.voto.notas.values()].reduce((a, v) => a + v, 0) / myShare.voto.notas.size : 0, nk: notasPorPessoa(myShare.voto) } : null } }
  return { on: true, kind: myShare.kind, midia: myShare.midia || null, game: myShare.game, paused: !!myShare.paused, subs: !!myShare.subs, t, duration: myShare.video?.duration || 0, rate: myShare.video?.playbackRate || 1, preview: myShare.preview || '', quality: myShare.quality || 'auto' }
}
// quem transmite arquivo avisa o tempo do filme de vez em quando (para marcar mensagens)
setInterval(() => { if (myShare?.kind === 'arquivo' || myShare?.nfxEnviado) actions?.share.send(shareMsg()) }, 5000)
// nome do que está sendo projetado, para o diário: arquivo sem extensão e sem etiquetas técnicas; tela pelo nome da janela/aba quando o navegador conta
function nomeDoArquivo(n) {
  let t = String(n || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[._]+/g, ' ')
  t = t.replace(/\b(2160p|1080p|720p|480p|4k|uhd|hdr|x26[45]|h ?26[45]|hevc|web[- ]?(dl|rip)?|blu[- ]?ray|bdrip|brrip|dvdrip|aac|ac3|dts|ddp?5 1|5 1|dual|dublado|legendado|nacional|repack|proper|yify|rarbg)\b.*$/i, '')
  return t.replace(/\s+/g, ' ').replace(/[\s(\[-]+$/, '').trim() || String(n || '').slice(0, 80)
}
const nomeDaTela = vt => { const l = vt?.label || ''; return l && !/^(screen|window|web-contents-media-stream|tab|monitor)[:\s]/i.test(l) && !/^[\w-]+:\/\//.test(l) ? l.slice(0, 120) : '' }
function publish(stream, opts, localVideo, cleanup) {
  if (myShare) stopShare(true)
  myShare = { stream, ...opts, video: localVideo, cleanup }
  for(const p of peers.values())p.recebeTela=false
  room?.addStream(stream, { metadata: { screen: 1 } })
  nuvem?.tela(stream,perfisVideo[opts.perfil]||perfisVideo.cinema,+limiteUpload.value||12)
  actions?.share.send(shareMsg())
  addTile(selfId, stream, localVideo)
  if (opts.kind === 'tela' && !opts.game && opts.vt) detectaMidia(opts.vt)
  sfx('telaOn')
  setTimeout(tuneSenders, 1500)
}
function stopShare(silent) {
  if (!myShare) return
  const s = myShare
  myShare = null
  nuvem?.tela(null,perfisVideo.cinema)
  try { room?.removeStream(s.stream) } catch {}
  s.stream.getTracks().forEach(t => t.stop())
  s.detector?.parar()
  s.cleanup?.()
  peerQuality.clear()
  actions?.share.send({ on: false })
  removeTile(selfId)
  if (!silent) sfx('telaOff')
  showSub(selfId, '')
  if (pendingUpdate) setTimeout(() => recarregar('versao'), 1500)
}

// Tela/janela/aba, com som da aba e/ou de uma entrada extra (ex.: monitor do PipeWire = som do PC)
// captura tela/janela/aba (+ som extra); devolve as trilhas e como parar tudo
async function captureScreen(perfil) {
  if (!navigator.mediaDevices?.getDisplayMedia) { toast('Este navegador não projeta a tela. Use Chrome ou Edge no computador.'); return null }
  const {fps,altura,dica}=perfisVideo[perfil] || perfisVideo.cinema
  let ds
  try {
    ds = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: fps, max: fps }, width: { max: Math.round(altura*16/9) }, height: { max: altura } },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: true },
      systemAudio: 'include', selfBrowserSurface: 'exclude', surfaceSwitching: 'include', preferCurrentTab: false,
    })
  } catch (e) {
    if (e.name !== 'NotAllowedError') toast('Não deu para projetar: ' + e.message)
    return null
  }
  const [vt] = ds.getVideoTracks()
  if ('contentHint' in vt) vt.contentHint = dica
  let audio = ds.getAudioTracks()
  const extras = []
  let ctx = null
  if (prefs.extra) {
    try {
      const ex = await navigator.mediaDevices.getUserMedia({ audio: {
        deviceId: { exact: prefs.extra }, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2,
      } })
      extras.push(...ex.getTracks())
      if (audio.length) { // som da aba + som extra: junta os dois numa trilha só
        ctx = new AudioContext({ sampleRate: 48000 })
        const dest = ctx.createMediaStreamDestination()
        ;[...audio, ...extras].forEach(t => ctx.createMediaStreamSource(new MediaStream([t])).connect(dest))
        audio = dest.stream.getAudioTracks()
      } else audio = extras
    } catch { toast('Não consegui abrir o som extra escolhido') }
  }
  audio.forEach(t => { if ('contentHint' in t) t.contentHint = 'music' })
  if (!audio.length) toast('Sem som: compartilhe uma ABA com “Compartilhar áudio”, ou escolha um “Som extra” no menu', 6000)
  return { vt, at: audio[0] || null, stop: () => { ds.getTracks().forEach(t => t.stop()); extras.forEach(t => t.stop()); ctx?.close() } }
}
async function shareScreen() {
  const perfil=escolhaVideo.value, game=perfil==='jogo'
  const cap = await captureScreen(perfil)
  if (!cap) return
  const stream = new MediaStream([cap.vt, ...(cap.at ? [cap.at] : [])])
  const share = { stop: cap.stop }
  cap.vt.addEventListener('ended', () => { if (myShare?.stream === stream && myShare.vt === cap.vt) stopShare() })
  publish(stream, { kind: 'tela', perfil, game, vt: cap.vt, at: cap.at, share, titulo: nomeDaTela(cap.vt) || `Tela de ${me.name}` }, null, () => share.stop())
}
// O que está passando (Netflix por enquanto): lê o texto da tela e busca capa, nota e episódio
async function detectaMidia(vt) {
  const share = myShare
  let mod
  try { mod = await import('./midia.js') } catch { return }
  if (myShare !== share) return
  share.detector = mod.criaDetector(vt, r => { if (!nfxDe(share)) aplicaMidia(share, r, true) })
}
// a extensão (exata) ou o OCR acharam o que está passando: busca capa/nota e avisa todo mundo
async function aplicaMidia(share, r, ocr) {
  const k = `${r.titulo}|${r.s}|${r.e}`
  if (share.midiaK === k) return
  share.midiaK = k
  const mod = await import('./midia.js').catch(() => null)
  const m = mod ? await mod.buscaMidia(r) : null
  if (myShare !== share || share.midiaK !== k) return
  // leitura da tela só vale se o título existir no catálogo (OCR às vezes lê lixo, ex.: "Você db")
  if (ocr && !m) { share.midiaK = ''; return }
  share.midia = {
      plat: r.plat, titulo: r.titulo, s: r.s, e: r.e, epNome: r.epNome || m?.ep?.nome || '', tipo: m?.tipo || (r.s ? 'serie' : 'filme'),
      original: m?.filme || '', ano: m?.ano || '', nota: m?.nota ?? null, epNota: m?.ep?.nota ?? null, epImdb: m?.ep?.imdb || '', poster: m?.poster || '', fundo: m?.ep?.still || m?.background || '', imdb: m?.id || '',
      temporada: m?.temporada || null, serie: m?.serie || null,
    }
  share.titulo = r.titulo + (r.s ? ` · T${r.s}E${r.e}` : '')
  actions?.share.send(shareMsg()); renderTile(selfId)
  if (r.plat === 'netflix' && !nfx.ext && !nfx.avisou && /Chrome|Edg/.test(navigator.userAgent)) {
    nfx.avisou = true
    nudge('netflix', 'Com a extensão do Cineminha, a sala pausa e pula a sua Netflix.', 'Baixar extensão', () => {
      open('baixar#extensao', '_blank')
    }, () => {})
  }
}

// "Tela de Fulano" no diário não diz nada: quem projeta pode dizer o que está passando (busca capa e nota)
function nomearProjecao() {
  const sh = myShare
  if (!sh) return
  document.querySelector('.nomear')?.remove()
  const inp = el('input', { maxlength: 100, placeholder: 'Ex.: O Conto da Aia T1E8, Duna, jogo de Minecraft…', value: sh.midia?.titulo || '' })
  const box = el('form', { className: 'nomear' }, el('b', { textContent: 'O que está passando?' }), inp,
    el('div', {}, el('button', { type: 'button', className: 'btn btn--ghost', textContent: 'Cancelar' }), el('button', { type: 'submit', className: 'btn btn--primary', textContent: 'Salvar' })))
  box.querySelector('[type=button]').addEventListener('click', () => box.remove())
  box.addEventListener('submit', e => {
    e.preventDefault(); box.remove()
    const t = inp.value.trim()
    if (!t || myShare !== sh) return
    const m = t.match(/^(.*?)\s*[TS](\d{1,2})\s*[:.]?\s*E(\d{1,3})\b/i)
    sh.midiaK = ''
    sh.titulo = t
    aplicaMidia(sh, { plat: sh.midia?.plat || '', titulo: (m ? m[1] : t).trim(), s: m ? +m[2] : 0, e: m ? +m[3] : 0, epNome: '' })
    toast('Anotado no diário')
  })
  ;(imersivo() ? theater : document.body).append(box)
  inp.focus(); inp.select()
}
/* ---------- Extensão Cineminha · Netflix ----------
   Com a extensão (pasta extensao/netflix), quem projeta a Netflix recebe dela o tempo, a pausa e o título
   exatos, e a sala controla o player: play/pausa, pular e voltar. Quem pode controlar: todos ou só quem projeta. */
const nfx = { ext: false, avisou: false }
const nfxDe = sh => sh?.kind === 'tela' && !sh.game && sh.nfx && Date.now() - sh.nfx.at < 8000 ? sh.nfx : null
addEventListener('message', e => {
  if (e.source !== window || e.data?.cineExt !== 'netflix') return
  const d = e.data
  if (d.tipo === 'ola') { if (!nfx.ext) console.info('[Cineminha] extensão da Netflix encontrada', d.versao || ''); nfx.ext = true }
  else if (d.tipo === 'estado') nfxEstado(d)
  else if (d.tipo === 'captura' && typeof d.id === 'string') projetarDaExtensao(d.id, String(d.titulo || ''))
})
// Projeção pela extensão (chrome.tabCapture): a aba vem sem a faixa "Compartilhando…" do Chrome.
// O som da aba deixa de tocar nela e vem para cá; quem projeta ouve pelo mixer (com volume).
async function projetarDaExtensao(id, titulo) {
  if (!me.key) return
  const src = { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: id } }
  let ds
  try {
    ds = await navigator.mediaDevices.getUserMedia({ audio: src, video: { mandatory: { ...src.mandatory, maxWidth: 1920, maxHeight: 1080, maxFrameRate: 30 } } })
  } catch (e) { toast('Não deu para projetar pela extensão: ' + (e.message || e.name)); return }
  const [vt] = ds.getVideoTracks(), [at] = ds.getAudioTracks()
  if ('contentHint' in vt) vt.contentHint = dica
  if (at) { at._somNaAba = false; if ('contentHint' in at) at.contentHint = 'music' }
  if (myShare) stopShare(true)
  const stream = new MediaStream([vt, ...(at ? [at] : [])])
  const share = { stop: () => ds.getTracks().forEach(t => t.stop()) }
  vt.addEventListener('ended', () => { if (myShare?.stream === stream && myShare.vt === vt) stopShare() })
  publish(stream, { kind: 'tela', game: false, vt, at, share, titulo: titulo.replace(/\s*[-|–]\s*Netflix\s*$/i, '').trim() || `Tela de ${me.name}` }, null, () => share.stop())
  toast('Projetando pela extensão', 2500)
}
postMessage({ cineExt: 'netflix', tipo: 'quem' }, location.origin)
const companheiro = criaCompanheiro({
  selfId, el, icon, toast, sysMsg: t => sysMsg(t),
  acao: () => actions?.cena, peers: () => peers, info: playerInfo, tempo: playerTime,
  tile: id => tiles.get(id), tilesIds: () => tiles.keys(), meuShare: () => myShare,
  aoMudar: () => tiles.forEach((_, id) => updatePlayer(id)),
})
function nfxEstado(d) {
  const sh = myShare
  if (sh?.kind !== 'tela' || sh.game) return
  const ant = nfxDe(sh), agora = Date.now()
  if (!sh.nfx) console.info('[Cineminha] Netflix conectada pela extensão')
  sh.nfx = { paused: !!d.paused, t: Math.max(0, +d.t || 0), d: Math.max(0, +d.d || 0), at: agora, pular: ['abertura', 'resumo'].includes(d.pular) ? d.pular : '', fim: !!d.fim }
  // abertura/resumo: pula sozinho se quem projeta quiser; senão aparece o botão para a sala
  if (sh.nfx.pular && !ant?.pular && prefs.nfxPular) setTimeout(() => { if (nfxDe(sh)?.pular) { nfxCmd('pular'); sysMsg(`Pulei ${sh.nfx.pular === 'resumo' ? 'o resumo' : 'a abertura'}`) } }, 700)
  // fim do episódio (a Netflix mostra "Próximo episódio"): a sala vota se vê mais um
  if (sh.nfx.fim && !ant?.fim && !sh.voto) iniciaVoto(sh)
  if (!sh.nfx.fim && sh.voto && !sh.voto.fim) encerraVoto(sh, 'seguiu')
  if (d.midia?.titulo) {
    // extensão antiga: às vezes vem sem os números e com o nome "Episódio 10" (ou "T5:E10"); tira de lá
    let s = +d.midia.s || 0, e = +d.midia.e || 0, epNome = String(d.midia.epNome || '').slice(0, 100)
    const nm = !e && epNome.match(/^(?:[TS]\s*(\d{1,2})\s*[:.]?\s*)?(?:E|Ep\.?|Epis[óo]dio|Episode)\s*(\d{1,3})$/i)
    if (nm) { s = +nm[1] || s; e = +nm[2]; epNome = '' }
    aplicaMidia(sh, { plat: 'netflix', titulo: String(d.midia.titulo).slice(0, 100), s, e, epNome })
  }
  const previsto = ant ? ant.t + (ant.paused ? 0 : (agora - ant.at) / 1000) : 0
  if (!ant || ant.paused !== sh.nfx.paused || ant.pular !== sh.nfx.pular || ant.fim !== sh.nfx.fim || Math.abs(previsto - sh.nfx.t) > 3 || agora - (sh.nfxEnviado || 0) > 5000) {
    sh.nfxEnviado = agora; actions?.share.send(shareMsg()); renderTile(selfId)
  }
}
/* Votação "mais um episódio?": quem projeta conta os votos. Maioria da sala decide na hora;
   senão, em 12 s vale o que tiver mais votos (empate ou ninguém votou: a Netflix segue sozinha). */
const VOTO_MS = 12000
function iniciaVoto(sh) {
  sh.voto = { id: Date.now().toString(36), sim: new Set(), nao: new Set(), notas: new Map(), ate: Date.now() + VOTO_MS, fim: '', md: sh.midia }
  sh.voto.timer = setTimeout(() => encerraVoto(sh), VOTO_MS)
  sfx('chat'); actions?.share.send(shareMsg()); renderTile(selfId)
}
function votou(sh, quem, v, id) {
  const vt = sh?.voto
  if (!vt || vt.fim || vt.id !== id) return
  vt.sim.delete(quem); vt.nao.delete(quem)
  ;(v > 0 ? vt.sim : vt.nao).add(quem)
  const total = peers.size + 1
  if (vt.sim.size > total / 2 || vt.nao.size > total / 2) encerraVoto(sh)
  else { actions?.share.send(shareMsg()); renderTile(selfId) }
}
function deuNota(sh, quem, v, id) {
  const vt = sh?.voto
  if (!vt || vt.id !== id || !(v >= 1 && v <= 5)) return
  vt.notas.set(quem, Math.round(v))
  actions?.share.send(shareMsg()); renderTile(selfId)
}
const notasPorPessoa = vt => Object.fromEntries([...vt.notas].map(([quem, v]) => [quem === selfId ? me.key : peers.get(quem)?.key || quem, v]))
// guarda a nota da sala no diário (só a de quem projetou manda, uma vez por episódio)
function salvaNotas(vt) {
  if (!vt?.notas.size || !vt.md?.titulo || vt.salvo) return
  vt.salvo = true
  const notas = notasPorPessoa(vt)
  api('sala', { method: 'POST', body: { op: 'nota', r: roomId, pw: roomPw, registra: !/^teste/i.test(canal || ''), ti: vt.md.titulo, s: vt.md.s, e: vt.md.e, notas } })
}
function encerraVoto(sh, motivo) {
  const vt = sh.voto
  if (!vt || vt.fim) return
  clearTimeout(vt.timer)
  const placar = `${vt.sim.size} × ${vt.nao.size}`
  if (motivo === 'seguiu') vt.fim = 'seguiu'
  else if (vt.sim.size > vt.nao.size) { vt.fim = 'sim'; nfxCmd('proximo'); sysMsg(`A sala votou: mais um episódio! (${placar})`) }
  else if (vt.nao.size > vt.sim.size) { vt.fim = 'nao'; nfxCmd('creditos'); sysMsg(`A sala votou: paramos por aqui (${placar})`) }
  else vt.fim = 'seguiu'
  actions?.share.send(shareMsg()); renderTile(selfId)
  setTimeout(() => { salvaNotas(vt); if (sh.voto === vt) { sh.voto = null; if (myShare === sh) { actions?.share.send(shareMsg()); renderTile(selfId) } } }, 12000)
}
function nfxCmd(op, d) { postMessage({ cineExt: 'netflix', tipo: 'cmd', op, d, id: Date.now() + '' + Math.random() }, location.origin) }
// Trocar o que está sendo projetado sem parar a transmissão: troca as trilhas na mesma conexão
async function trocarTela() {
  if (myShare?.kind !== 'tela') return shareScreen()
  const cap = await captureScreen(myShare.perfil)
  if (!cap) return
  const s = myShare
  if (!s || s.kind !== 'tela') { cap.stop(); return }
  const { stream } = s, oldV = s.vt, oldA = s.at
  try {
    room?.replaceTrack(oldV, cap.vt)
    if (oldA && cap.at) room?.replaceTrack(oldA, cap.at)
    else if (oldA && !cap.at) room?.removeTrack(oldA)
    else if (!oldA && cap.at) room?.addTrack(cap.at, stream, { metadata: { screen: 1 } })
  } catch (e) { console.warn('troca de tela', e) }
  stream.removeTrack(oldV); stream.addTrack(cap.vt)
  if (oldA) stream.removeTrack(oldA)
  if (cap.at) stream.addTrack(cap.at)
  const oldStop = s.share.stop
  s.share.stop = cap.stop
  s.vt = cap.vt; s.at = cap.at
  nuvem?.tela(stream,perfisVideo[s.perfil]||perfisVideo.cinema,+limiteUpload.value||12)
  oldStop()
  // outra aba/janela: esquece o que estava passando e volta a procurar
  s.detector?.parar(); s.midia = null; s.midiaK = ''
  if (!s.game) detectaMidia(cap.vt)
  cap.vt.addEventListener('ended', () => { if (myShare === s && s.vt === cap.vt) stopShare() })
  const t = tiles.get(selfId)
  if (t) { t.crop = null; t.cropFound = null; t.barKey = ''; t.cropLocked = false; t.video.srcObject = stream; t.video.play().catch(() => {}); t.fit?.(); ligaSomDaTile(t, selfId, stream); applyTileVols() }
  actions?.share.send(shareMsg())
  setTimeout(tuneSenders, 1500)
  sfx('telaOn')
  toast('Tela trocada', 1600)
}

// Arquivo de vídeo: toca aqui e vai direto para os outros, sem captura de tela
async function shareFile(file) {
  const url = URL.createObjectURL(file)
  const v = el('video', { playsInline: true, controls: false, muted: true, preload: 'auto', src: url, className: 'filevideo' })
  v.volume = Math.min(1, (prefs.master ?? 1) * prefs.vol * (prefs.tmute[me.key] ? 0 : prefs.tvol[me.key] ?? 1))
  try { await v.play() } catch (e) { URL.revokeObjectURL(url); return fileProblem(file, { video: false, audio: false }) }
  // testa se o navegador decodifica vídeo e som de verdade (HEVC, AC3, DTS e alguns MKV não tocam no Chrome)
  if ('webkitVideoDecodedByteCount' in v) {
    await sleep(1500)
    const okVideo = v.videoWidth > 0 && v.webkitVideoDecodedByteCount > 0
    const okAudio = v.webkitAudioDecodedByteCount > 0
    if (!okVideo || !okAudio) {
      v.pause()
      const go = await fileProblem(file, { video: okVideo, audio: okAudio })
      if (!go) { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); return }
      v.currentTime = 0
      try { await v.play() } catch {}
    } else v.currentTime = 0
  }
  let captura
  try { captura = capturarArquivo(v,audioCtx) }
  catch { v.pause(); URL.revokeObjectURL(url); return toast('Este navegador não conseguiu projetar o arquivo') }
  const cap = captura.stream
  for (let i = 0; i < 30 && !cap.getVideoTracks().length; i++) await sleep(100)
  if (!cap.getVideoTracks().length) { captura.fechar?.(); v.pause(); URL.revokeObjectURL(url); return toast('Não consegui ler o vídeo desse arquivo') }
  cap.getVideoTracks().forEach(t => { if ('contentHint' in t) t.contentHint = 'motion' })
  cap.getAudioTracks().forEach(t => { if ('contentHint' in t) t.contentHint = 'music' })
  v.pause()
  if (v.currentTime > 0) {
    await new Promise(resolve => {
      const done = () => { clearTimeout(timer); v.removeEventListener('seeked', done); resolve() }
      const timer = setTimeout(done, 2000)
      v.addEventListener('seeked', done, { once: true }); v.currentTime = 0
    })
  }
  v.muted = false
  const preview = framePreview(v)
  const onState = () => {
    if (myShare?.video !== v) return
    myShare.paused = v.paused
    if (v.paused) myShare.preview = framePreview(v) || myShare.preview
    actions?.share.send(shareMsg()); renderTile(selfId)
  }
  ;['pause','play','seeked','ratechange','ended'].forEach(event => v.addEventListener(event, onState))
  publish(cap, { monitor: captura.monitor, kind: 'arquivo', game: false, paused: true, preview, quality: 'auto', titulo: nomeDoArquivo(file.name) }, v, () => { v.pause(); captura.fechar?.(); clearInterval(subTimer); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url) })
  toast(`Projetando ${file.name}`)
  // o nome do arquivo diz o que é ("Severance S01E03", "Duna (2021)"): busca capa e nota e liga o acompanhante
  const nm = nomeDoArquivo(file.name), se = nm.match(/^(.*?)[\s._-]*S(\d{1,2})\s*E(\d{1,3})\b/i) || nm.match(/^(.*?)\s+(\d{1,2})x(\d{1,3})\b/)
  const tituloArq = (se ? se[1] : nm.replace(/\s*[([]?\b(19|20)\d{2}\b[)\]]?\s*$/, '')).trim()
  if (tituloArq) aplicaMidia(myShare, { plat: '', titulo: tituloArq, s: se ? +se[2] : 0, e: se ? +se[3] : 0, epNome: '' }, true)
  offerSessionSubs()
}
// Se a sessão de hoje tem legenda cadastrada (pelo MCP), oferece usar
async function offerSessionSubs() {
  if (!invite?.sessao) return
  const s = await currentSession()
  if (!s?.temLegenda || myShare?.kind !== 'arquivo') return
  nudge('leg:' + s.id, `Usar a legenda cadastrada de "${s.filme}"?`, 'Usar legenda', async () => {
    const r = await api('sessoes?legenda=' + encodeURIComponent(s.id))
    if (r?.legenda) loadSubs(new File([r.legenda], s.id + (/^WEBVTT/.test(r.legenda) ? '.vtt' : '.srt')))
  })
}

// Arquivo que o navegador não toca direito: explica e deixa escolher outro
function fileProblem(file, { video, audio }) {
  const gb = file.size / 1e9
  $('#fileName').textContent = `${file.name} · ${gb >= 1 ? gb.toFixed(1) + ' GB' : Math.round(file.size / 1e6) + ' MB'}`
  $('#fileVideo').className = video ? 'ok' : 'bad'
  $('#fileVideo').querySelector('span').textContent = video ? 'Imagem: ok' : 'Imagem: o navegador não abre (vídeo HEVC/H.265?)'
  $('#fileAudio').className = audio ? 'ok' : 'bad'
  $('#fileAudio').querySelector('span').textContent = audio ? 'Som: ok' : 'Som: o navegador não toca (áudio AC3, DTS ou E-AC3?)'
  $('#fileGo').hidden = !video
  $('#fileModal').hidden = false
  return new Promise(resolve => {
    const done = go => { $('#fileModal').hidden = true; $('#fileGo').onclick = $('#fileOther').onclick = $('#fileCancel').onclick = null; resolve(go) }
    $('#fileGo').onclick = () => done(true)
    $('#fileCancel').onclick = () => done(false)
    $('#fileOther').onclick = () => { done(false); $('#fileInput').click() }
  })
}

/* ---------- Legendas (de quem transmite arquivo; cada um liga/desliga) ---------- */
let subTimer = null
function parseSubs(text) {
  const t = s => { const m = s.trim().match(/(?:(\d+):)?(\d+):(\d+)[,.](\d+)/); return m ? (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : 0 }
  return text.replace(/\r/g, '').split(/\n\n+/).map(b => {
    const lines = b.split('\n'), i = lines.findIndex(l => l.includes('-->'))
    if (i < 0) return null
    const [a, z] = lines[i].split('-->')
    return { s: t(a), e: t(z), text: lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim() }
  }).filter(c => c && c.text)
}
async function loadSubs(file) {
  if (!myShare?.video) return
  const raw = await file.arrayBuffer()
  let text = new TextDecoder('utf-8').decode(raw)
  if (text.includes('�')) text = new TextDecoder('windows-1252').decode(raw) // legendas antigas em latin1
  const cues = parseSubs(text)
  if (!cues.length) return toast('Não entendi essa legenda')
  const v = myShare.video
  myShare.subs = true
  myShare.cues = cues
  actions?.share.send(shareMsg())
  layout()
  let last = null
  clearInterval(subTimer)
  subTimer = setInterval(() => {
    const now = v.currentTime
    const c = cues.find(c => now >= c.s && now <= c.e)
    const txt = c ? c.text : ''
    if (txt !== last) { last = txt; actions?.leg.send({ t: txt }); showSub(selfId, txt) }
  }, 100)
  toast(`Legenda carregada (${cues.length} falas)`)
}
function showSub(id, text) {
  const t = tiles.get(id)
  if (!t) return
  // um pouquinho de atraso para casar com o vídeo, que chega com buffer
  setTimeout(() => { t.sub.textContent = prefs.subs ? text : ''; t.sub.dataset.raw = text }, id === selfId ? 0 : 200)
}
$('#btnSubs').addEventListener('click', () => {
  prefs.subs = !prefs.subs; savePrefs(); renderSubsBtn()
  tiles.forEach(t => { t.sub.textContent = prefs.subs ? t.sub.dataset.raw || '' : '' })
})
function renderSubsBtn() { $('#btnSubs').setAttribute('aria-pressed', String(prefs.subs)) }

/* ---------- Pedir pausa ---------- */
function askPause() {
  if (![...tiles.keys()].some(id => id !== selfId)) return
  actions?.pausa.send(1)
  toast('Você pediu pausa')
}
function gotPause(name) {
  sfx('chat')
  if (myShare?.kind === 'arquivo' && !myShare.video.paused) { myShare.video.pause(); toast(`${name} pediu pausa · pausei o vídeo`, 5000) }
  else if (nfxDe(myShare) && !nfxDe(myShare).paused && prefs.nfxTodos !== false) { nfxCmd('pause'); toast(`${name} pediu pausa · pausei a Netflix`, 5000) }
  else toast(`${name} pediu pausa`, 5000)
  sysMsg(`${name} pediu pausa`)
}
$('#btnPause').addEventListener('click', askPause)

/* ---------- Controle remoto do arquivo (qualquer um pausa/volta/avança) ---------- */
function ctl(id, op, d) {
  actions?.ctl.send({ op, d }, { target: id })
  if (['quality','rate','voto','pular','estrela'].includes(op)) return
  toast(op === 'toggle' ? (shareInfo.get(id)?.paused ? 'Continuando…' : 'Pausando…') : op === 'at' ? `Pulando para ${fmtMt(d)}` : d < 0 ? `Voltando ${-d} s` : `Avançando ${d} s`, 1500)
}
function gotCtl(d, name, peerId) {
  if (d?.op === 'quality' && myShare && ['auto','1080','720','480'].includes(String(d.d))) {
    if (peerId) peerQuality.set(peerId, String(d.d)); else myShare.quality = String(d.d)
    tuneSenders(); if (!peerId) { actions?.share.send(shareMsg()); updatePlayer(selfId) }; return
  }
  const n = nfxDe(myShare)
  if (n && d?.op === 'voto' && d.d && typeof d.d.id === 'string') { votou(myShare, peerId || selfId, +d.d.v, d.d.id); return }
  if (myShare?.voto && d?.op === 'estrela' && d.d && typeof d.d.id === 'string') { deuNota(myShare, peerId || selfId, +d.d.v, d.d.id); return }
  if (n && d?.op === 'pular') {
    if (peerId && prefs.nfxTodos === false) return
    nfxCmd('pular'); sysMsg(`${name} pulou ${n.pular === 'resumo' ? 'o resumo' : 'a abertura'}`); return
  }
  if (n && d && ['toggle', 'at', 'seek'].includes(d.op)) {
    if (peerId && prefs.nfxTodos === false) return
    nfxCmd(d.op, d.d)
    if (d.op === 'toggle') toast(`${name} ${n.paused ? 'deu play' : 'pausou'} na Netflix`)
    else if (d.op === 'at' && Number.isFinite(+d.d)) toast(`${name} pulou para ${fmtMt(+d.d)}`)
    else if (Number.isFinite(+d.d)) toast(`${name} ${d.d < 0 ? 'voltou' : 'avançou'} ${Math.abs(d.d)} s`)
    return
  }
  const v = myShare?.kind === 'arquivo' && myShare.video
  if (!v || !d) return
  if (d.op === 'rate' && [.5,1,1.25,1.5,2].includes(+d.d)) { v.playbackRate = +d.d; return }
  if (d.op === 'toggle') { if (v.paused) v.play().catch(() => {}); else v.pause(); toast(`${name} ${v.paused ? 'pausou' : 'deu play'}`) }
  else if (d.op === 'at' && Number.isFinite(+d.d)) { v.currentTime = Math.max(0, Math.min(v.duration || 1e9, +d.d)); toast(`${name} pulou para ${fmtMt(+d.d)}`) }
  else if (d.op === 'seek' && Number.isFinite(+d.d)) { v.currentTime = Math.max(0, Math.min(v.duration || 1e9, v.currentTime + Math.max(-60, Math.min(60, +d.d)))); toast(`${name} ${d.d < 0 ? 'voltou' : 'avançou'} ${Math.abs(d.d)} s`) }
}

/* ---------- Recarregar a transmissão ---------- */
function reloadStream(auto, only) {
  const ids = only ? [only] : [...tiles.keys()].filter(id => id !== selfId)
  ids.forEach(id => {
    const t = tiles.get(id)
    if (!t) return
    const s = t.video.srcObject
    t.video.srcObject = null; t.video.srcObject = s; t.video.play().catch(() => {})
    actions?.need.send(1, { target: id })
  })
  if (ids.length) toast(auto ? 'A imagem parou: reconectando…' : 'Pedindo a projeção de novo…')
}
$('#btnReload').addEventListener('click', () => reloadStream())

/* ---------- Volumes ---------- */
// volume de cada tela (por pessoa que transmite), ajustado no botão direito
const keyOf = id => id === selfId ? me.key : peers.get(id)?.key
const tileVol = id => personGain(keyOf(id), 'movie')
function applyTileVols() {
  tiles.forEach((t, id) => { if (t.gain) t.gain.gain.value = tileVol(id) })
  if (myShare?.video) {
    const volume = Math.min(1, (prefs.master ?? 1) * movieLevel() * tileVol(selfId))
    if (myShare.monitor) myShare.monitor.gain.value = volume
    else myShare.video.volume = volume
  }
}
function iluminar(){
  document.body.classList.toggle('madrugada',prefs.noite!==false && madrugada(new Date()))
  document.body.classList.toggle('plateia-quieta',prefs.movimento===false)
  document.body.classList.toggle('cenario-ativo',prefs.cenario!==false)
}
setInterval(iluminar,30000)
iluminar()
function applyPrefs() {
  iluminar()
  try { setChatFixo(!!prefs.chatFixo, true) } catch {}
  $('#masterVol').value = prefs.master ?? 1; $('#masterOut').textContent = pct(prefs.master ?? 1)
  $('#vol').value = prefs.vol; $('#volOut').textContent = pct(prefs.vol)
  $('#vvol').value = prefs.vvol; $('#vvolOut').textContent = pct(prefs.vvol)
  $('#sfxVol').value = prefs.sfx; $('#sfxOut').textContent = pct(prefs.sfx)
  applyAudioLevels()
  $('#boardVol').value = prefs.board; $('#boardOut').textContent = pct(prefs.board)
  applyTileVols()
  $('#duckOpt').checked = !!prefs.duck
  $('#nudgeOpt').checked = !!prefs.nudges
  $('#spatialOpt').checked = !!prefs.spatial
  if ($('#audioSpatial')) $('#audioSpatial').checked = !!prefs.spatial
  if (mix.ac) updatePans()
  document.querySelectorAll(`input[name=vmode]`).forEach(r => { r.checked = r.value === prefs.vmode })
  $('#pttKey').textContent = prefs.pttLabel
  $('#pttRow').hidden = prefs.vmode !== 'ptt'
  if (!!theater.classList.contains('no-chat') === !!prefs.chat) setChat(prefs.chat, true)
  renderSubsBtn(); renderMic(); applyPeerVols()

}
for (const [id, k] of [['#masterVol', 'master'], ['#vol', 'vol'], ['#vvol', 'vvol'], ['#sfxVol', 'sfx'], ['#boardVol', 'board']]) {
  $(id).addEventListener('input', e => { prefs[k] = +e.target.value; applyPrefs(); savePrefs() })
  if (k === 'vol' || k === 'vvol' || k === 'master') $(id).addEventListener('dblclick', e => { e.target.value = 1; e.target.dispatchEvent(new Event('input')) })
}
$('#sfxVol').addEventListener('change', () => sfx('chat'))

$('#duckOpt').addEventListener('change', e => { prefs.duck = e.target.checked; updateDucking(); savePrefs() })
$('#nudgeOpt').addEventListener('change', e => { prefs.nudges = e.target.checked; savePrefs() })
$('#spatialOpt').addEventListener('change', e => { prefs.spatial = e.target.checked; prefs.spatialVersion = 3; savePrefs(); updatePans() })

/* ---------- Mesa de som (filme, vozes, efeitos e cada pessoa) ---------- */
function personAudioRow(key, kind) {
  const ch = AUDIO_CHANNELS[kind]
  const range = el('input', { type: 'range', min: 0, max: 2, step: .01, value: personGain(key, kind), ariaLabel: ch.label + ' de ' + person(key).nome })
  range.dataset.channel = kind; range.dataset.person = key
  const out = el('output', { textContent: pct(+range.value) })
  const mute = el('button', { type: 'button', className: 'person-audio__mute', title: 'Mutar ' + ch.label.toLowerCase(), ariaLabel: 'Mutar ' + ch.label.toLowerCase() + ' de ' + person(key).nome }, icon(prefs[ch.muted][key] ? 'volume-x' : ch.icon))
  const refresh = () => { applyPrefs(); savePrefs(); out.textContent = pct(personGain(key, kind)); range.value = personGain(key, kind); setIcon(mute.firstChild, prefs[ch.muted][key] ? 'volume-x' : ch.icon); mute.setAttribute('aria-pressed', String(!!prefs[ch.muted][key])) }
  range.addEventListener('input', () => { prefs[ch.values][key] = +range.value; delete prefs[ch.muted][key]; refresh() })
  range.addEventListener('dblclick', () => { prefs[ch.values][key] = 1; delete prefs[ch.muted][key]; refresh() })
  mute.setAttribute('aria-pressed', String(!!prefs[ch.muted][key]))
  mute.addEventListener('click', () => { prefs[ch.muted][key] = !prefs[ch.muted][key]; refresh() })
  return el('div', { className: 'person-audio__row' }, mute, el('span', { textContent: ch.label }), range, out)
}
function renderMixPeople() {
  const list = [...new Map([...peers.values()].filter(p => p.key).map(p => [p.key, p])).values()]
  $('#mixPeopleH').hidden = !list.length
  $('#mixPeople').replaceChildren(...list.map(p => {
    const box = el('details', { className: 'person-audio person-audio--mix' })
    box.append(el('summary', {}, pfpImg(p.key, 24, p.name), el('span', { textContent: p.name })), ...Object.keys(AUDIO_CHANNELS).map(kind => personAudioRow(p.key, kind)))
    return box
  }))
}
$('#btnMixer').addEventListener('click', () => {
  const p = $('#mixer'), open = p.hidden
  closePops(open ? p : null)
  p.hidden = !open
  $('#btnMixer').setAttribute('aria-expanded', String(open))
  if (open) renderMixPeople()
})

/* ---------- Cartão da pessoa ----------
   Um só para a sala inteira: poltrona, lista lateral e retratos dentro dos jogos. Silenciar vem primeiro. */
const cartao = el('div', { className: 'cartao', hidden: true, role: 'dialog' })
let cartaoDe = '', cartaoAncora = null
function mudaPessoa() { applyPrefs(); savePrefs(); applyPeerVols(); renderSeats(); renderLateral() }
function cartaoPessoa(key, ancora, manter) {
  if (!key) return
  if (!manter && !cartao.hidden && cartaoDe === key && cartaoAncora === ancora) return closePops()
  closePops(cartao)
  cartaoDe = key; cartaoAncora = ancora
  const casa = imersivo() ? theater : document.body
  if (cartao.parentNode !== casa) casa.append(cartao)
  cartao.hidden = false
  pintaCartao()
  cartao.querySelector('button')?.focus({ preventScroll: true })
}
function posicionaCartao() {
  const r = cartaoAncora?.isConnected ? cartaoAncora.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2, width: 0 }
  const w = cartao.offsetWidth, h = cartao.offsetHeight, folga = 10
  // Ao lado quando a âncora é uma linha da lista; senão em cima ou embaixo, onde couber.
  const lado = cartaoAncora?.matches?.('li') && r.right + w + folga < innerWidth
  const x = lado ? r.right + folga : r.left + r.width / 2 - w / 2
  const y = lado ? r.top : r.top - h - folga > 8 ? r.top - h - folga : r.bottom + folga
  cartao.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'
  cartao.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px'
}
function pintaCartao() {
  const key = cartaoDe, meu = key === me.key, nome = nomeDe(key), st = estadoDe(key)
  cartao.ariaLabel = nome
  const mesa = meu ? foco : [...peers.values()].find(p => p.key === key)?.mesa
  const pet = meu ? clube.pet() : null
  const situacao = [st.proj && 'Projetando', JOGOS[mesa] && 'Jogando ' + JOGOS[mesa].nome, st.away && 'Ausente', st.deaf ? 'Sem ouvir a sala' : st.muted && 'Microfone desligado'].filter(Boolean)[0] || 'Na sala'
  const linha = (ic, txt, fn, extra) => el('button', { type: 'button', onclick: () => { closePops(); fn() } }, icon(ic), el('span', { textContent: txt }), extra ? el('em', { textContent: extra }) : '')
  const partes = [el('header', {}, pfpImg(key, 48, nome), el('div', {}, el('b', { textContent: nome }), el('small', { textContent: situacao })))]
  if (meu) {
    const mover = (dir, ic, dica) => el('button', { type: 'button', title: dica, ariaLabel: dica, onclick: () => { moveStep(dir); requestAnimationFrame(posicionaCartao) } }, icon(ic))
    partes.push(el('div', { className: 'cartao__lista' },
      linha('shirt', 'Meu visual', () => clube.abrir('Visual')), linha('paw-print', 'Pet', () => clube.abrir('Pets'), pet ? pet.nome : 'Nenhum'),
      linha('pencil', 'Editar boneco', abrirAtelier), linha('trophy', 'Conquistas', () => clube.abrir('Conquistas')), linha('settings', 'Minha conta', openAccount)),
    el('div', { className: 'cartao__lugar' }, el('span', {}, el('b', { textContent: 'Trocar de lugar' }), el('small', { textContent: 'ou clique numa poltrona vazia' })),
      mover(-1, 'chevron-left', 'Um lugar para a esquerda'), mover(1, 'chevron-right', 'Um lugar para a direita')))
  } else {
    const calado = !!prefs.pmute[key]
    const saida = el('output', { textContent: pct(calado ? 0 : prefs.pvol[key] ?? 1) })
    const volume = el('input', { type: 'range', min: 0, max: 2, step: .01, value: prefs.pvol[key] ?? 1, ariaLabel: 'Volume da voz de ' + nome })
    volume.dataset.channel = 'voice'
    volume.addEventListener('input', () => {
      const estava = !!prefs.pmute[key]
      prefs.pvol[key] = +volume.value; delete prefs.pmute[key]
      saida.textContent = pct(+volume.value); applyPrefs(); applyPeerVols(); savePrefs()
      if (estava) { renderSeats(); renderLateral(); pintaBotao() }
    })
    volume.addEventListener('dblclick', () => { volume.value = 1; volume.dispatchEvent(new Event('input')) })
    const silenciar = el('button', { type: 'button', className: 'cartao__silenciar', onclick: () => {
      prefs.pmute[key] = !prefs.pmute[key]
      if (!prefs.pmute[key]) delete prefs.pmute[key]
      mudaPessoa(); pintaBotao(); saida.textContent = pct(prefs.pmute[key] ? 0 : prefs.pvol[key] ?? 1)
    } })
    const mudoTotal = () => Object.values(AUDIO_CHANNELS).every(ch => prefs[ch.muted][key])
    const tudo = el('button', { type: 'button', onclick: () => {
      const voltar = mudoTotal()
      for (const ch of Object.values(AUDIO_CHANNELS)) { if (voltar) delete prefs[ch.muted][key]; else prefs[ch.muted][key] = true }
      mudaPessoa(); pintaCartao(); cartao.querySelector('details').open = true
    } })
    const pintaTudo = () => { tudo.textContent = mudoTotal() ? 'Voltar a ouvir tudo' : 'Silenciar tudo de ' + nome }
    const pintaBotao = () => {
      pintaTudo()
      const on = !!prefs.pmute[key]
      silenciar.ariaPressed = String(on)
      silenciar.replaceChildren(icon(on ? 'volume-x' : 'volume-2'), el('span', { textContent: on ? 'Voltar a ouvir' : 'Silenciar' }))
    }
    pintaBotao()
    partes.push(el('div', { className: 'cartao__voz' }, silenciar, el('label', { className: 'cartao__volume' }, el('small', { textContent: 'Volume' }), volume, saida),
      el('small', { textContent: 'Só muda para você.' })))
    const direto = peersDaKey(key).length > 0
    if (direto) {
      const acao = (ic, txt, fn, dica) => el('button', { type: 'button', title: dica || '', onclick: fn }, icon(ic), txt)
      partes.push(el('div', { className: 'cartao__acoes' },
        me.soJogar || st.soJogar ? '' : acao('ear', sus?.key === key ? 'Parar' : 'Sussurrar', () => { closePops(); sus?.key === key ? paraSussurro() : sussurrar(key, 'fixo') }, 'Só essa pessoa ouve'),
        acao('party-popper', 'Brincar', () => { const r = cartaoAncora.getBoundingClientRect(); closePops(); roleta.abrir(key, r.left + r.width / 2, r.top + r.height / 2, { titulo: nome }) }, 'Dica: segure na pessoa e arraste')))
    }
    const outros = Object.keys(AUDIO_CHANNELS).filter(k => k !== 'voice')
    const detalhes = el('details', {}, el('summary', { textContent: 'Outros sons de ' + nome }), ...outros.map(kind => personAudioRow(key, kind)), tudo)
    // O rótulo acompanha qualquer mudança feita no cartão.
    detalhes.addEventListener('click', () => setTimeout(pintaTudo))
    detalhes.addEventListener('input', pintaTudo)
    partes.push(detalhes)
    if (me.admin) { const adm = el('div', { className: 'cartao__lista' }, el('small', { textContent: 'Administrar, vale para todos' })); renderAdmButtons(key, adm); partes.push(adm) }
  }
  cartao.replaceChildren(...partes)
  posicionaCartao()
}
cartao.addEventListener('toggle', () => requestAnimationFrame(posicionaCartao), true)
cartao.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closePops(); cartaoAncora?.focus?.({ preventScroll: true }) } })
// Botão direito em um retrato dentro dos jogos abre o mesmo cartão.
document.addEventListener('contextmenu', e => {
  const alvo = e.target.closest?.('[data-cochicho]')
  if (!alvo || e.defaultPrevented || alvo.classList.contains('seat__avatar')) return
  e.preventDefault()
  cartaoPessoa(alvo.dataset.cochicho, alvo, true)
})

/* ---------- Botão direito numa tela: som e opções só dela ---------- */
const ctxEl = el('div', { className: 'pop ctxmenu', hidden: true, role: 'menu' })
theater.append(ctxEl)
function ctxItem(ic, text, fn) {
  const b = el('button', { type: 'button', className: 'ctxmenu__item', role: 'menuitem' }, icon(ic), el('span', { textContent: text }))
  b.addEventListener('click', () => { closePops(); fn() })
  return b
}
function openCtx(id, x, y) {
  if (id == null) return openRoomAudio(x, y)
  const mine = id === selfId
  const key = keyOf(id)
  const info = mine ? myShare : shareInfo.get(id)
  const hasSound = mine ? info?.kind === 'arquivo' : !!tiles.get(id)?.gain
  const items = [el('div', { className: 'ctxmenu__title', textContent: mine ? 'Sua projeção' : `Projeção de ${peers.get(id)?.name || '…'}` })]
  if (hasSound && key) {
    const muted = !!prefs.tmute[key]
    const v = prefs.tvol[key] ?? 1
    const range = el('input', { type: 'range', min: 0, max: 2, step: 0.01, value: muted ? 0 : v })
    range.setAttribute('aria-label', 'Volume desta tela')
    const out = el('output', { textContent: pct(muted ? 0 : v) })
    const mb = el('button', { type: 'button', className: 'ctxmenu__mute', title: muted ? 'Desmutar' : 'Mutar' }, icon(muted ? 'volume-x' : 'volume-2'))
    range.addEventListener('input', () => {
      prefs.tvol[key] = +range.value; delete prefs.tmute[key]
      out.textContent = pct(+range.value); setIcon(mb.firstChild, +range.value ? 'volume-2' : 'volume-x')
      applyTileVols(); savePrefs()
    })
    range.addEventListener('dblclick', () => { range.value = 1; range.dispatchEvent(new Event('input')) })
    mb.addEventListener('click', () => {
      const m = !prefs.tmute[key]
      if (m) prefs.tmute[key] = true; else delete prefs.tmute[key]
      range.value = m ? 0 : prefs.tvol[key] ?? 1; out.textContent = pct(+range.value); setIcon(mb.firstChild, m ? 'volume-x' : 'volume-2')
      applyTileVols(); savePrefs()
    })
    items.push(el('div', { className: 'ctxmenu__vol' }, mb, range, out))
  } else if (!mine) items.push(el('p', { className: 'ctxmenu__note', textContent: 'Essa tela está sem som.' }))
  if (!mine) {
    if (info?.kind === 'arquivo') items.push(ctxItem(info.paused ? 'play' : 'pause', info.paused ? 'Continuar para todos' : 'Pausar para todos', () => ctl(id, 'toggle')))
    else items.push(ctxItem('pause', 'Pedir pausa', askPause))
    items.push(ctxItem('refresh-cw', 'Recarregar esta tela', () => reloadStream(false, id)))
  }
  if (info?.subs) items.push(ctxItem('captions', prefs.subs ? 'Esconder legendas' : 'Mostrar legendas', () => $('#btnSubs').click()))
  const tt = tiles.get(id)
  if (tt) items.push(ctxItem('rectangle-horizontal', tt.cropOn ? 'Mostrar a imagem inteira' : 'Remover bordas pretas', () => setBordas(tt, !tt.cropOn)))
  if (mine && myShare?.kind === 'tela' && !myShare.game) items.push(ctxItem('clapperboard', myShare.midia ? 'Corrigir o que está passando' : 'Dizer o que está passando', nomearProjecao))
  if (tt?.cropOn) items.push(ctxItem('refresh-cw', 'Cortar as bordas de novo', () => { recortaBordas(tt); toast('Medindo as bordas de novo…', 2000) }))
  if (tiles.size > 1) items.push(ctxItem('maximize-2', focusId === id ? 'Ver todas as telas' : 'Deixar esta em destaque', () => { focusId = focusId === id ? null : id; layout() }))
  items.push(duckToggle())
  items.push(ctxItem(document.fullscreenElement ? 'minimize' : 'maximize', document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia', toggleFs))
  if (mine && myShare?.kind === 'tela') items.push(ctxItem('monitor-up', 'Trocar a tela projetada', trocarTela))
  if (mine) items.push(ctxItem('monitor-off', 'Parar de projetar', () => stopShare()))
  ctxEl.replaceChildren(...items)
  closePops(ctxEl)
  ctxEl.hidden = false
  const w = ctxEl.offsetWidth, h = ctxEl.offsetHeight
  ctxEl.style.left = Math.min(x, innerWidth - w - 8) + 'px'
  ctxEl.style.top = Math.min(y, innerHeight - h - 8) + 'px'
}
function positionContext(items, x, y) {
  ctxEl.replaceChildren(...items); closePops(ctxEl); ctxEl.hidden = false
  ctxEl.style.left = Math.max(8, Math.min(x, innerWidth - ctxEl.offsetWidth - 8)) + 'px'
  ctxEl.style.top = Math.max(8, Math.min(y, innerHeight - ctxEl.offsetHeight - 8)) + 'px'
}
function duckToggle() {
  const checkbox = el('input', { type: 'checkbox', checked: !!prefs.duck })
  checkbox.addEventListener('change', () => { prefs.duck = checkbox.checked; $('#duckOpt').checked = prefs.duck; updateDucking(); savePrefs() })
  return el('label', { className: 'check audio-duck', title: 'Baixa o filme enquanto alguém fala e restaura o volume depois' }, checkbox, el('span', {}, el('b', { textContent: 'Baixar durante falas' }), ''))
}
function globalMovieControl() {
  const slider = el('input', { type: 'range', min: 0, max: 2, step: .01, value: prefs.vol, ariaLabel: 'Volume da projeção' })
  const output = el('output', { textContent: pct(prefs.vol) })
  slider.addEventListener('input', () => { prefs.vol = +slider.value; output.textContent = pct(prefs.vol); applyPrefs(); savePrefs() })
  return el('label', { className: 'ctxmenu__vol' }, icon('film'), el('span', { textContent: 'Projeção' }), slider, output)
}
function midiaVolControl() {
  const slider = el('input', { type: 'range', min: 0, max: 1, step: .01, value: prefs.mvol ?? .45, ariaLabel: 'Volume do vídeo' })
  const output = el('output', { textContent: pct(prefs.mvol ?? .45) })
  slider.addEventListener('input', () => { prefs.mvol = +slider.value; output.textContent = pct(prefs.mvol); setMidiaVol(); savePrefs(); const b = midiaEl?.querySelector('.midia__vol'); if (b) { b.value = prefs.mvol; b.nextSibling.textContent = pct(prefs.mvol) } })
  return el('label', { className: 'ctxmenu__vol' }, icon('play'), el('span', { textContent: 'YouTube' }), slider, output)
}
function openRoomAudio(x, y, jogo) {
  positionContext([...(jogo ? [el('div', { className: 'ctxmenu__title', textContent: JOGOS[jogo].nome }), jogoVolControl(), jogoMuteItem()] : []), ...(midia?.kind === 'yt' ? [midiaVolControl()] : []), ...(radio?.ativo() ? [radioVolControl(), radioMuteItem()] : []), globalMovieControl(), duckToggle(), ctxItem('sliders-horizontal', 'Mixer', () => $('#btnMixer').click()), ctxItem('maximize', 'Tela cheia', toggleFs)], x, y)
}
$('#screenInner').addEventListener('contextmenu', e => {
  if (e.target.closest('input, textarea')) return // no campo de texto fica o menu do navegador (colar etc.)
  e.preventDefault()
  // em cima de um jogo: volume do jogo primeiro
  const jogo = Object.keys(JOGOS).find(k => e.target.closest('#' + JOGOS[k].tela + 'Tela'))
  if (jogo) return openRoomAudio(e.clientX, e.clientY, jogo)
  const node = e.target.closest('.tile')
  const id = node && [...tiles].find(([, t]) => t.el === node)?.[0]
  openCtx(id ?? null, e.clientX, e.clientY)
})

/* ---------- Avisos de volume ----------
   Compara o volume do filme com o das vozes enquanto alguém fala, e cada voz com as outras.
   Sugere o ajuste num cartãozinho; nunca muda sozinho. */
const nudgeEl = $('#nudges')
function nudge(id, text, actionText, action, ignorar) {
  if (nudgeEl.querySelector(`[data-id="${id}"]`)) return
  const card = el('div', { className: 'nudge' }, icon('sliders-horizontal'), el('span', { textContent: text }))
  card.dataset.id = id
  const close = () => { card.classList.add('out'); setTimeout(() => card.remove(), 300) }
  const yes = el('button', { type: 'button', className: 'nudge__yes', textContent: actionText })
  const no = el('button', { type: 'button', className: 'nudge__no', textContent: 'Agora não' })
  let feito = false
  yes.addEventListener('click', () => { feito = true; action(); close() })
  no.addEventListener('click', () => { feito = true; snooze.set(id, Date.now() + 30 * 60e3); ignorar?.(); close() })
  card.append(yes, no)
  nudgeEl.append(card)
  setTimeout(() => { if (!feito) ignorar?.(); close() }, 20000)
}
const snooze = new Map() // aviso -> não repetir antes de (ms)
const voiceDb = new Map() // peerId -> níveis (dB) enquanto a pessoa fala
let movieLoud = []
const dbOf = an => {
  const buf = new Float32Array(an.fftSize)
  an.getFloatTimeDomainData(buf)
  let s = 0
  for (const v of buf) s += v * v
  return 20 * Math.log10(Math.max(Math.sqrt(s / buf.length), 1e-6))
}
const median = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] }
setInterval(() => {
  if ((!prefs.nudges && !prefs.nivelar) || !mix.ac || mix.ac.state !== 'running') return
  const now = Date.now()
  const movie = tiles.size && prefs.vol > 0 ? dbOf(mix.movieAn) : -120
  const voiceGain = 20 * Math.log10(Math.max(prefs.vvol, 1e-3))
  for (const [id, p] of peers) {
    const an = mix.peer.get(id)?.an
    if (!an || !p.speaking) continue
    const d = dbOf(an)
    if (d < -65) continue
    const arr = voiceDb.get(id) || []
    arr.push(d); if (arr.length > 300) arr.shift()
    voiceDb.set(id, arr)
    if (prefs.nivelar && arr.length>=6) {
      const ganho=personGain(p.key,'voice')
      const nivel=median(arr.slice(-32))-20*Math.log10(Math.max(.001,ganho))
      mix.peer.get(id).normal.gain.setTargetAtTime(nivelIndividual(nivel),mix.ac.currentTime,.45)
    }
    // filme x voz: o filme está bem mais alto do que quem fala agora?
    if (movie > -60) { movieLoud.push(movie - (d + voiceGain) > 8); if (movieLoud.length > 60) movieLoud.shift() }
  }
  if (!prefs.nudges) return
  if (movieLoud.length >= 40 && movieLoud.filter(Boolean).length / movieLoud.length > .7 && (snooze.get('movie') || 0) < now) {
    movieLoud = []
    snooze.set('movie', now + 5 * 60e3)
    nudge('movie', 'O filme está abafando a conversa. Baixar o filme um pouco?', 'Baixar filme', () => { prefs.vol = Math.max(.1, +(prefs.vol * .7).toFixed(2)); applyPrefs(); savePrefs(); toast(`Filme em ${pct(prefs.vol)}`) })
  }
  // cada voz x as outras: alguém fala bem mais baixo que o resto?
  if(prefs.nivelar) return
  const meds = [...voiceDb].filter(([id, a]) => a.length >= 50 && peers.has(id)).map(([id, a]) => [id, median(a)])
  if (meds.length < 2) return
  for (const [id, m] of meds) {
    const others = median(meds.filter(([x]) => x !== id).map(([, v]) => v))
    const p = peers.get(id), sid = 'voz:' + p?.key
    if (!p?.key || others - m < 7 || (snooze.get(sid) || 0) > now) continue
    snooze.set(sid, now + 10 * 60e3)
    const want = Math.min(2, (prefs.pvol[p.key] ?? 1) * 10 ** ((others - m - 2) / 20))
    nudge(sid, `${p.name} está falando mais baixo que o resto. Aumentar?`, `Aumentar para ${pct(want)}`, () => { prefs.pvol[p.key] = +want.toFixed(2); voiceDb.delete(id); applyPeerVols(); applyPrefs(); savePrefs() })
    break
  }
}, 250)

/* ---------- Qualidade e estabilidade ---------- */
const conexoes = new Map()
async function tuneSenders() {
  const voiceTrack = mic?.stream.getAudioTracks()[0]
  const mine = [...(myShare?.stream.getTracks() || []), ...(voiceTrack ? [voiceTrack] : [])]
  if (!mine.length) return
  const game = !!myShare?.game
  const perfil=perfisVideo[myShare?.perfil] || (game?perfisVideo.jogo:perfisVideo.cinema)
  const pcs=pcsOf()
  const total=[...pcs.values()].filter(pc=>pc.getSenders().some(s=>s.track?.kind==='video' && mine.includes(s.track))).length
  for (const [peerId, pc] of pcs) for (const s of pc.getSenders()) {
    if (!s.track || !mine.includes(s.track)) continue
    const p = s.getParameters()
    if (!p.encodings?.length) continue
    const video = s.track.kind === 'video'
    const quality = peerQuality.get(peerId) || myShare?.quality || 'auto'
    const height = s.track.getSettings().height || myShare?.video?.videoHeight || 1080
    const rede=conexoes.get(peerId)
    const want = video ? tetoVideo(perfil,quality,total,+limiteUpload.value||12) : s.track === voiceTrack ? 64000 : 192000
    const alvo = Math.min(perfil.altura, Number(quality)||1080, want<900000?480:want<2200000?720:1080)
    const scale = video ? Math.max(1,height/alvo) : 1
    const fps = rede?.cpu ? Math.min(perfil.fps,24) : perfil.fps
    const priority = video ? 'medium' : 'high'
    if (p.encodings[0].maxBitrate === want && (!video || p.encodings[0].maxFramerate === fps && p.encodings[0].scaleResolutionDownBy === scale)) continue
    Object.assign(p.encodings[0], { maxBitrate: want, priority, networkPriority: priority }, video ? { maxFramerate: fps, scaleResolutionDownBy: scale } : {})
    if (video) p.degradationPreference = game ? 'maintain-framerate' : perfil.dica==='detail'?'maintain-resolution':'balanced'
    try { await s.setParameters(p) } catch {
      try {
        const minimo=s.getParameters()
        minimo.encodings[0].maxBitrate=want
        await s.setParameters(minimo)
      } catch {}
    }
  }
}
const voiceTrackIds = () => new Set([...voices.values()].flatMap(a => a.srcObject?.getTracks().map(t => t.id) || []))
// Quem assiste: filme ganha um pouco de buffer (mais liso); jogo e voz, o mínimo de atraso
function tuneReceivers() {
  const vids = voiceTrackIds()
  for (const [id, pc] of pcsOf()) for (const r of pc.getReceivers()) {
    if (!('jitterBufferTarget' in r) || !r.track || vids.has(r.track.id)) continue
    const want = shareInfo.get(id)?.game ? 0 : 150
    if (r.jitterBufferTarget !== want) try { r.jitterBufferTarget = want } catch {}
  }
}
const lastBytes = new Map(), stalled = new Map()
let lastAutoReload = 0
/* Qualidade automática (quem assiste decide a sua): perda de pacotes, travadas ou fps baixo por ~6 s
   → pede a quem projeta uma resolução menor só para si (1080 → 720 → 480). Rede boa por 30 s → sobe um degrau.
   Só no "Automática"; escolher uma qualidade à mão desliga. */
const AQ = ['auto', '720', '480']
function qualidadeAuto(id, t, info) {
  const info2 = shareInfo.get(id)
  if (!t.player || t.player.quality.value !== 'auto' || info2?.paused) { t.aqAnt = info; return }
  const a = t.aqAnt; t.aqAnt = info
  if (!a) return
  const { poor:ruim, good:bom } = streamHealth(a, info, info2?.game)
  t.aqRuim = ruim ? (t.aqRuim || 0) + 1 : 0
  t.aqBom = bom ? (t.aqBom || 0) + 1 : 0
  t.aqNivel ||= 0
  let novo = t.aqNivel
  if (t.aqRuim >= 3 && t.aqNivel < AQ.length - 1) novo++
  else if (t.aqBom >= 15 && t.aqNivel > 0) novo--
  if (novo === t.aqNivel) return
  t.aqNivel = novo; t.aqRuim = t.aqBom = 0
  actions?.ctl.send({ op: 'quality', d: AQ[novo] }, { target: id })
  if (novo > 0) toast(`Sua rede oscilou: recebendo em ${AQ[novo]}p por enquanto`, 3500)
}
async function checkStreams() {
  if (!room) return
  tuneReceivers(); tuneSenders()
  const pcs = pcsOf(), vids = voiceTrackIds()
  const atual=room
  const leituras=new Map()
  await Promise.all([...pcs].map(async ([id,pc])=>{
    const st=await pc.getStats().catch(()=>null)
    if(!st || room!==atual || !peers.has(id)) return
    leituras.set(pc,st)
    const ant=conexoes.get(id)
    const m=metricas(st,ant)
    if(m.banda && ant?.banda) m.banda=ant.banda*.7+m.banda*.3
    conexoes.set(id,m)
  }))
  if(room!==atual) return
  for(const id of conexoes.keys()) if(!pcs.has(id)) conexoes.delete(id)
  renderRede()
  for (const id of tiles.keys()) {
    const t = tiles.get(id)
    let info = null, bytes = 0, have = false
    const list = id === selfId ? [...pcs.values()] : [pcs.get(id)].filter(Boolean)
    for (const pc of list) {
      const stats = leituras.get(pc)
      stats?.forEach(s => {
        if (id === selfId && s.type === 'outbound-rtp' && s.kind === 'video' && myShare?.stream.getVideoTracks().length) {
          have = true; bytes += s.bytesSent
          info ||= { h: s.frameHeight, fps: s.framesPerSecond, lim: s.qualityLimitationReason }
        }
        if (id !== selfId && s.type === 'inbound-rtp' && !(s.kind === 'audio' && vids.has(s.trackIdentifier))) {
          have = true; bytes += s.bytesReceived
          if (s.kind === 'video') info = { h: s.frameHeight, fps: s.framesPerSecond, lost: s.packetsLost || 0, recv: s.packetsReceived || 0, freeze: s.freezeCount || 0 }
        }
      })
    }
    const prev = lastBytes.get(id)
    lastBytes.set(id, bytes)
    const mbps = prev != null ? Math.max(0, (bytes - prev) * 8 / 2 / 1e6) : 0
    t.q = have && info?.h ? `${info.h}p · ${Math.round(info.fps || 0)} fps · ${mbps.toFixed(1).replace('.', ',')} Mbps${info.lim === 'bandwidth' ? ' · rede limitando' : info.lim === 'cpu' ? ' · CPU limitando' : ''}` : ''
    if(id!==selfId && peers.get(id)?.videoRemoto){
      const q=nuvem?.quadro(peers.get(id).videoRemoto)
      t.q=q?`LiveKit · ${q.h}p · ${q.fps} fps`:'LiveKit · adaptativo'; renderTile(id); continue
    }
    if (id !== selfId && info) qualidadeAuto(id, t, info)
    if (t.aqNivel) t.q += ` · automático ${AQ[t.aqNivel]}p`
    renderTile(id)
    // nada chegou por ~8 s (e não está pausado) → pede a transmissão de novo
    if (id !== selfId && prev != null && !shareInfo.get(id)?.paused) {
      const st = bytes === prev ? (stalled.get(id) || 0) + 2 : 0
      stalled.set(id, st)
      if (st >= 8 && Date.now() - lastAutoReload > 20000) { lastAutoReload = Date.now(); stalled.set(id, 0); reloadStream(true, id) }
    }
  }
}
setInterval(() => checkStreams().catch(() => {}), 2000)

/* ---------- Fileiras (só quem está online; lugares vêm da arrumação da sala) ---------- */
const seatsEl = $('#seats')
const POSES = ['base', 'palmas1', 'palmas2', 'dormindo']
function meuEncaixe(){
  return encaixe(me.key,prefs.boneco?.key===me.key?prefs.boneco:person(me.key).mao)
}
async function abrirAtelier(){
  closePops()
  const eu=me.key
  const modelos=PEOPLE.filter(p=>p.boneco && !p.ausente)
  if(!me.key.startsWith('g:') && CFG.convidado?.boneco)modelos.push({...CFG.convidado,id:'convidado',nome:'Convidado'})
  if(!modelos.some(p=>p.id===eu))modelos.push({...person(eu),id:eu,nome:me.name})
  try{
    const {atelier}=await import('./core/atelier.js')
    await atelier({el,eu,pessoas:modelos,config:meuEncaixe(),salvar:d=>{
      if(eu!==me.key)return
      prefs.boneco={key:eu,...d}
      savePrefs();sendHello();renderSeats()
      toast('Boneco atualizado')
    }})
  }catch{toast('Não consegui abrir o estúdio. Tente de novo.')}
}
const seatNodes = new Map()
function seatNode(key) {
  if (seatNodes.has(key)) return seatNodes.get(key)
  const p = person(key)
  const art = p.boneco ? el('img', { src: basePadrao(p), alt: '' }) : pfpImg(key, 64)
  const name = el('span', { className: 'seat__name' }, el('span', { className: 'seat__nm', textContent: p.nome }), icon('mic-off'), icon('headphone-off'), icon('volume-x'), onda(el))
  name.children[1].classList.add('seat__muted')
  name.children[2].classList.add('seat__deaf')
  name.children[3].classList.add('seat__calado')
  const zzz = el('span', { className: 'seat__zzz', 'aria-hidden': 'true' }, el('i', { textContent: 'z' }), el('i', { textContent: 'z' }), el('i', { textContent: 'Z' }))
  const node = el('div', { className: 'seat' + (p.boneco ? '' : ' seat--pfp') + (p.guest ? ' seat--guest' : '') }, el('div', { className: 'seat__avatar' }, art), zzz, name)
  node.dataset.key = key
  if (p.poses && p.boneco) {
    node._poses = p.poses
    node.classList.add('has-poses')
  }
  node.querySelector('.seat__avatar').addEventListener('wheel',e=>{
    if(!e.shiftKey || !key || key===me.key || !e.deltaY)return
    e.preventDefault()
    prefs.pvol[key]=Math.min(2,Math.max(0,(prefs.pvol[key]??1)-Math.sign(e.deltaY)*.05))
    delete prefs.pmute[key]
    applyPeerVols();savePrefs()
    toast(nomeDe(key)+' · '+pct(prefs.pvol[key]),950)
  },{passive:false})
  const rosto = node.querySelector('.seat__avatar')
  rosto.addEventListener('click', () => { if (node.classList.contains('online')) cartaoPessoa(key, rosto) })
  node.addEventListener('contextmenu', e => { e.preventDefault(); if (node._segurou || !node.classList.contains('online')) return; cartaoPessoa(key, rosto, true) })
  node.querySelector('.seat__avatar').dataset.cochicho=key
  seatNodes.set(key, node)
  return node
}
PEOPLE.forEach(p => { if (!p.ausente) seatNode(p.id) })

// Arrumação: lista de poltronas ('' livre, 'guest' para convidados, ou o id de quem tem lugar reservado)
const defaultLayout = () => coreDefaultLayout(PEOPLE)
let salaLayout = defaultLayout()
const cleanLayout = l => coreCleanLayout(l, PEOPLE)
// Todo mundo calcula a mesma planta (public/core/plateia.js)
const seatPlan = people => coreSeatPlan(salaLayout, people)
let plan = { slots: [], taken: new Map(), placed: new Map() }
const emptyEls = []
function emptySeat(i, owner) {
  const e = emptyEls[i] || (emptyEls[i] = el('div', { className: 'seat-empty' }, el('img', { src: CFG.poltronaVazia || 'assets/poltrona-vazia.png', alt: '' }), el('span', { className: 'seat-empty__tag' })))
  e.dataset.slot = i
  const who = owner === 'guest' ? 'Convidados' : owner ? person(owner).nome : ''
  e.title = who ? `Reservada · ${who}` : 'Livre · clique para sentar aqui'
  e.querySelector('.seat-empty__tag').textContent = who
  e.classList.toggle('reserved', !!owner && owner !== me.key && !(owner === 'guest' && me.key.startsWith('g:')))
  return e
}
seatsEl.addEventListener('click', e => { const s = e.target.closest('.seat-empty'); if (s) moveTo(+s.dataset.slot) })
function moveTo(i) {
  if (!me.key) return
  const owner = plan.slots[i]
  if (plan.taken.has(i) && plan.taken.get(i) !== me.key) return toast('Esse lugar já está ocupado')
  if (!canSitIn(plan.slots, new Map([...plan.taken].filter(([, k]) => k !== me.key)), i, me.key)) return toast(owner === 'guest' ? 'Esse lugar é dos convidados' : `Esse lugar é de ${person(owner).nome}`)
  const antes=me.seat,onde=roomId,quem=me.key
  me.seat = i
  store.set('seat', i)
  sendHello(); renderSeats(); closePops()
  toast('Lugar alterado',5000,()=>{if(onde!==roomId || quem!==me.key)return;me.seat=antes;store.set('seat',antes);sendHello();renderSeats()})
}
function moveStep(d) {
  const cur = plan.placed.get(me.key) ?? 0
  const others = new Map([...plan.taken].filter(([, k]) => k !== me.key))
  for (let i = cur + d; i >= 0 && i < plan.slots.length; i += d) if (canSitIn(plan.slots, others, i, me.key)) return moveTo(i)
  toast('Não tem lugar livre para esse lado')
}
const lineEls = []
const sameKids = (p, kids) => p.children.length === kids.length && kids.every((k, i) => p.children[i] === k)
// quem fala acende na lateral (sem redesenhar a lista toda)
function falaLateral() {
  lateral.querySelectorAll('.lat-gente li[data-key]').forEach(li => li.classList.toggle('fala', !!estadoDe(li.dataset.key).speaking))
  lateral.querySelector('.lat-eu .lat-rosto')?.classList.toggle('fala', !!me.speaking)
}
function renderSeats() {
  desenhaPlateia()
  try { falaLateral() } catch {}
  const people = [{ ...me, id: selfId }, ...[...peers].map(([id, p]) => ({ ...p, id })), ...[...srvPres].map(([key, name]) => ({ key, name, id: 'srv:' + key, ghost: true })), ...[...sumindo].filter(([key]) => !srvPres.has(key) && ![...peers.values()].some(p => p.key === key)).map(([key, s]) => ({ key, name: s.name, seat: s.seat, id: 'volta:' + key, ghost: true, volta: true }))].filter(x => x.key)
  // convidados entram e saem da fileira
  const guests = new Set(people.filter(x => !PEOPLE.some(p => p.id === x.key)).map(x => x.key))
  seatNodes.forEach((n, k) => { if (!PEOPLE.some(p => p.id === k) && !guests.has(k) && !n.classList.contains('leaving')) { n.remove(); seatNodes.delete(k) } })
  guests.forEach(k => seatNode(k))
  seatNodes.forEach((node, key) => {
    const here = people.filter(x => x.key === key)
    const was = node.classList.contains('online')
    const roupa=(here.find(x=>x.aderecos)?.aderecos || []).filter(id=>key===me.key || prefs.petsAmigos!==false || !Object.hasOwn(falas,id))
    const chegando=!was && here.length && !here[0].ghost
    if(here.length || !was)vestir(node.querySelector('.seat__avatar'),roupa,chegando)
    if(chegando && node._poses && !node._pronto){
      node._pronto=true
      for(const n of POSES.slice(1))new Image().src=node._poses+n+'.webp'
    }
    if(chegando && roupa.includes('direcao') && intervaloToque('entrada:'+key,15000))toque(key)
    node.classList.toggle('digitando',here.some(x=>x.typing))
    node.classList.toggle('assistindo',!!tiles.size && !here.some(x=>tiles.has(x.id)))
    // animação de sentar (entrou) e levantar (saiu)
    if (!was && here.length) { node.classList.remove('leaving'); node.classList.add('arriving'); setTimeout(() => node.classList.remove('arriving'), 700) }
    if (was && !here.length && node.isConnected) { node.classList.add('leaving'); setTimeout(() => { node.classList.remove('leaving'); renderSeats() }, 600) }
    node.classList.toggle('online', here.length > 0)
    node.classList.toggle('mine', here.some(x => x.id === selfId))
    node.classList.toggle('speaking', here.some(x => x.speaking))
    node.classList.toggle('muted', here.length > 0 && here.every(x => x.muted))
    node.classList.toggle('deaf', here.length > 0 && here.every(x => x.deaf))
    node.classList.toggle('away', here.length > 0 && here.every(x => x.away) && !here.some(x => x.speaking))
    node.classList.toggle('sharing', here.some(x => tiles.has(x.id)))
    node.classList.toggle('calado', here.length > 0 && key !== me.key && !!prefs.pmute[key])
    node.classList.toggle('ghost', here.length > 0 && here.every(x => x.ghost))
    const volta = here.length > 0 && here.every(x => x.volta)
    if (volta && !node.querySelector('.seat__volta')) node.append(el('div', { className: 'seat__volta' }, el('i'), el('i'), el('i')))
    else if (!volta) node.querySelector('.seat__volta')?.remove()
    const nm = here[0]?.name || person(key).nome
    node.querySelector('.seat__nm').textContent = nm
    const situacao=situacaoDe(here,node)
    node.classList.toggle('fora',situacao==='fora')
    plaquinha(node,situacao,{el,icon,nome:nm,chamar:key!==me.key&&!me.soJogar?()=>chamarDeVolta(key):null})
    node._mao=key===me.key?meuEncaixe():here.find(x=>x.mao)?.mao || encaixe(key,person(key).mao)
    node._st = { jogando:here.some(x=>x.mesa),roupa, away: node.classList.contains('away'), typing: here.some(x => x.typing), hidden: here.length > 0 && here.every(x => x.hidden),
      // alguém está projetando e a pessoa só assiste: o boneco come pipoca
      assistindo: here.length > 0 && tiles.size > 0 && !here.some(x => tiles.has(x.id)) && !node.classList.contains('speaking') }
    // mesas paralelas: o selo do jogo em que a pessoa está (só quando há mais de uma mesa)
    const mesa = here.find(x => x.id === selfId) ? foco : here[0]?.mesa || ''
    let selo = node.querySelector('.seat__mesa')
    if (mesasNaSala() > 1 && mesa && JOGOS[mesa]) {
      if (!selo) { selo = el('span', { className: 'seat__mesa' }); node.append(selo) }
      if (selo.dataset.mesa !== mesa) { selo.dataset.mesa = mesa; selo.replaceChildren(iconeMesa(mesa) ? el('img', { src: iconeMesa(mesa), alt: '' }) : el('span', { className: 'mesas__ic', innerHTML: ICONES_JOGO[mesa] || '' }), el('b', { textContent: JOGOS[mesa].nome })) }
      selo.classList.toggle('outra', mesa !== foco)
    } else selo?.remove()
    applyPose(node)
    node.title = !here.length ? `${nm} · fora` : here.every(x => x.volta) ? `${nm} · reconectando…` : node.classList.contains('ghost') ? `${nm} · sem conexão direta (só chat)` : here.some(x => tiles.has(x.id)) ? `${nm} · projetando` : node.classList.contains('away') ? `${nm} · ausente` : node.classList.contains('deaf') ? `${nm} · som cortado` : nm
    if(here.length && key!==me.key)node.title+=(prefs.pmute[key]?' · silenciado por você':'')+' · Segure para sussurrar · Arraste para brincar · Clique para opções'
  })
  // planta da sala
  const uniq = new Map()
  people.forEach(x => { if (!uniq.has(x.key)) uniq.set(x.key, { key: x.key, seat: x.id === selfId ? me.seat : x.seat }) })
  plan = seatPlan([...uniq.values()])
  const falante=people.find(x=>x.speaking)
  for(const [k,i] of plan.placed){
    const av=seatNodes.get(k)?.querySelector('.seat__avatar')
    if(av)av.style.setProperty('--olhar',falante && falante.key!==k?(plan.placed.get(falante.key)>i?'4deg':'-4deg'):'0deg')
  }
  const cells = []
  plan.placed.forEach((i, key) => { const n = seatNodes.get(key); if (n) { n.dataset.slot = i; cells[i] = n } })
  seatNodes.forEach(n => { if (n.classList.contains('leaving') && n.dataset.slot && !cells[+n.dataset.slot]) cells[+n.dataset.slot] = n })
  const list = []
  for (let i = 0; i < plan.slots.length; i++) {
    if (cells[i]) list.push(cells[i])
    else if (salaLayout.vazias) list.push(emptySeat(i, plan.slots[i]))
  }
  // fileiras: a primeira é a da frente (mais perto da tela), desenhada em cima e um pouco menor
  const per = salaLayout.porFileira
  const lines = []
  for (let i = 0; i < list.length; i += per) lines.push(list.slice(i, i + per))
  const lineNodes = lines.map((l, r) => {
    const d = lineEls[r] || (lineEls[r] = el('div', { className: 'row__line' }))
    d.style.setProperty('--n', l.length)
    d.style.setProperty('--depth', lines.length - 1 - r)
    if (!sameKids(d, l)) d.replaceChildren(...l)
    return d
  })
  if (!sameKids(seatsEl, lineNodes)) seatsEl.replaceChildren(...lineNodes)
  updatePans()
  pintaSussurros()
  medirVozes()
}
// O que a plaquinha mostra. O celular na mão e o boneco dormindo continuam contando a mesma história.
function situacaoDe(here,node){
  if(!here.length||here.every(x=>x.ghost||x.saindo))return ''
  if(node.classList.contains('speaking'))return here.some(x=>tiles.has(x.id))?'projetando':''
  if(here.every(x=>x.hidden))return 'fora'
  if(node.classList.contains('away'))return 'dormindo'
  if(here.some(x=>x.typing))return 'digitando'
  return here.some(x=>tiles.has(x.id))?'projetando':''
}
setInterval(()=>{if(room&&!document.hidden&&[...seatNodes.values()].some(n=>n._situacao))renderSeats()},20000)
// Quem está falando agora e o analisador da voz de cada um (o mesmo do volume).
const analisadorDe=key=>key===me.key?mic?.analyser:mix.peer.get([...peers].find(([id,p])=>p.key===key&&mix.peer.has(id))?.[0])?.an
const medirVozes=medidorDeVoz(()=>{
  const lista=[...seatNodes].filter(([,n])=>n.classList.contains('speaking')).map(([key,no])=>({no,an:analisadorDe(key)}))
  const de=[...sussurros].find(([id,k])=>k===me.key&&peers.get(id)?.speaking)
  if(de)lista.push({no:bordaSussurro,an:mix.peer.get(de[0])?.an})
  if(capsula?.isConnected)lista.push({no:capsula,an:mic?.analyser})
  return lista
})
// Chamar quem saiu da aba: toca o sino lá e o título da aba dela pisca.
function chamarDeVolta(key){
  if(!intervaloToque('chamar:'+key,4000))return toast('Já chamei, dá um tempinho',1400)
  brincarNaSala(me,'cutucao',key)
  toast('Chamou '+nomeDe(key)+' de volta',1600)
}
let tituloChama=0
function piscaTitulo(nome){
  if(!document.hidden||tituloChama)return
  const orig=document.title
  tituloChama=setInterval(()=>{document.title=document.title===orig?'👉 '+nome+' está te chamando':orig},1100)
  document.addEventListener('visibilitychange',()=>{clearInterval(tituloChama);tituloChama=0;document.title=orig},{once:true})
}

/* ---------- Poses dos bonecos (assets em assets/poses/<pessoa>/) ----------
   dormindo (ausente) > palmas/pipoca (reação, por alguns segundos) > celular (digitando) > celular no colo (aba escondida) > normal */
const tempPose = new Map() // key -> { name, until }
function setPose(key, name, ms) {
  const node = seatNodes.get(key)
  if (!node || !person(key).boneco) return
  tempPose.set(key, { name, until: Date.now() + ms })
  clearInterval(node._poseTimer)
  node._poseTimer = setInterval(() => { applyPose(node); if (!tempPose.has(key)) clearInterval(node._poseTimer) }, 110)
  applyPose(node)
}
function applyPose(node) {
  const key = node.dataset.key, st = node._st || {}
  if(!node._mao || !person(key).boneco)return
  let t=tempPose.get(key)
  if(t && t.until<Date.now()){tempPose.delete(key);t=null}
  const pose=st.away?'dormindo':t?.name==='palmas'?(Math.floor(Date.now()/220)%2?'palmas2':'palmas1'):'base'
  const av=node.querySelector('.seat__avatar'),img=av.querySelector('img')
  const src=node._poses?node._poses+pose+'.webp':person(key).boneco
  if(img && img.getAttribute('src')!==src)img.setAttribute('src',src)
  const item=node.classList.contains('online')?escolherObjeto(node._mao,st,st.roupa,t?.name):''
  compor(av,src,item,node._mao,node.classList.contains('online')?cadeiraDe(st.roupa):'')
}

/* ---------- Voz pelo lugar: quem senta à sua esquerda soa mais à esquerda ---------- */
function updatePans() {
  if (!mix.ac) return
  const mine = plan.placed.get(me.key)
  mix.peer.forEach(({ spatialGraph }, id) => {
    if (!spatialGraph) return
    const { pan, direct, spatial } = spatialGraph
    const pos = spatialPosition(mine, plan.placed.get(peers.get(id)?.key), salaLayout.porFileira)
    const now = mix.ac.currentTime
    const ouvido = sussurraPraMim(id)
    direct.gain.setTargetAtTime(prefs.spatial && !ouvido ? .3 : 1, now, .1)
    spatial.gain.setTargetAtTime(prefs.spatial && !ouvido ? .7 : 0, now, .1)
    pan.positionX.setTargetAtTime(pos.x, now, .15)
    pan.positionY.setTargetAtTime(0, now, .15)
    pan.positionZ.setTargetAtTime(pos.z, now, .15)
  })
}
addEventListener('resize', () => updatePans())

/* ---------- Arrumar a sala (admin) ---------- */
async function loadLayout() {
  const r = await api('sala?r=' + roomId)
  if (r?.layout) { salaLayout = cleanLayout(r.layout); renderSeats() }
}
function layoutForm() {
  const per = +$('#salaPer').value || 8
  const total = Math.max(1, Math.min(60, +$('#salaTotal').value || 1))
  const cur = [...$('#salaGrid').querySelectorAll('select')].map(s => s.value)
  const opts = [['', 'Livre'], ['guest', 'Convidados'], ...PEOPLE.filter(p => !p.ausente).map(p => [p.id, p.nome])]
  const sels = Array.from({ length: total }, (_, i) => {
    const s = el('select', { 'aria-label': `Poltrona ${i + 1}` }, ...opts.map(([v, t]) => el('option', { value: v, textContent: t })))
    s.value = cur[i] ?? ''
    s.addEventListener('change', () => { if (s.value && s.value !== 'guest') $('#salaGrid').querySelectorAll('select').forEach(o => { if (o !== s && o.value === s.value) o.value = '' }) })
    const alca=el('button',{type:'button',draggable:true,title:'Arraste para trocar de lugar',textContent:'⠿'})
    const casa=el('div',{className:'cine-lugar'},alca,s)
    alca.ondragstart=e=>e.dataTransfer.setData('application/x-poltrona',String(i))
    casa.ondragover=e=>e.preventDefault()
    casa.ondrop=e=>{
      e.preventDefault()
      const n=e.dataTransfer.getData('application/x-poltrona')
      const outro=n!=='' && sels[Number(n)]?.querySelector('select')
      if(!outro)return
      const antes=s.value
      s.value=outro.value
      outro.value=antes
    }
    return casa
  })
  const rows = []
  for (let i = 0; i < sels.length; i += per) rows.push(el('div', { className: 'salagrid__row' }, el('span', { textContent: `Fileira ${rows.length + 1}${rows.length ? '' : ' · frente'}` }), el('div', { className: 'salagrid__seats' }, ...sels.slice(i, i + per))))
  $('#salaGrid').replaceChildren(...rows)
}
$('#admSala').addEventListener('click', () => {
  closePops()
  $('#salaPer').value = salaLayout.porFileira
  $('#salaTotal').value = salaLayout.poltronas.length
  $('#salaVazias').checked = salaLayout.vazias
  $('#salaGrid').replaceChildren()
  layoutForm()
  $('#salaGrid').querySelectorAll('select').forEach((s, i) => { s.value = salaLayout.poltronas[i] ?? '' })
  $('#salaModal').hidden = false
})
;['#salaPer', '#salaTotal'].forEach(id => $(id).addEventListener('input', layoutForm))
$('#salaClose').addEventListener('click', () => { $('#salaModal').hidden = true })
$('#salaForm').addEventListener('submit', async e => {
  e.preventDefault()
  const layout = cleanLayout({ porFileira: +$('#salaPer').value, vazias: $('#salaVazias').checked, poltronas: [...$('#salaGrid').querySelectorAll('select')].map(s => s.value) })
  salaLayout = layout
  renderSeats()
  admSend('sala', { layout })
  $('#salaModal').hidden = true
  const r = await api('sala', { method: 'PUT', body: { r: roomId, tok: admTok, layout } })
  toast(r?.ok ? 'Sala arrumada' : 'Arrumei aqui, mas não deu para salvar no servidor')
})

function renderNet() {
  const n = new Set([me.key, ...[...peers.values()].map(p => p.key), ...srvPres.keys()].filter(Boolean)).size || 1
  const st = $('#netStatus')
  st.querySelector('b').textContent = n === 1 ? 'Só você na sala' : `${n} na sala`
  st.classList.toggle('ok', n > 1)
  // rostos de quem está (até 5) no lugar da bolinha
  const keys = [...new Set([me.key, ...[...peers.values()].map(p => p.key), ...srvPres.keys()].filter(Boolean))]
  let rostos = st.querySelector('.status__rostos')
  if (!rostos) { rostos = el('span', { className: 'status__rostos' }); st.prepend(rostos) }
  const k = keys.slice(0, 5).join(',')
  if (rostos.dataset.k !== k) { rostos.dataset.k = k; rostos.replaceChildren(...keys.slice(0, 5).map(x => pfpImg(x, 22))) }
  st.title = keys.map(x => person(x).nome).join(', ')
}
function renderAll() { renderReconexao(); atualizaGrade(); renderSeats(); renderNet(); try { renderCallbar() } catch {}; renderLateral() }

/* ---------- Faixa da call: tempo de call, tempo online e conexão de cada um ---------- */
const durTxt = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return m < 1 ? 'agora' : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` }
let ultimoEst = null
function qualidadeDe(key) {
  const ids = [...peers].filter(([, p]) => p.key === key).map(([id]) => id)
  if (!ids.length) return srvPres.has(key) ? { c: 'ruim', t: 'Sem conexão direta: chat funciona, voz e tela não' } : { c: 'ruim', t: 'Sem conexão' }
  const d = ultimoEst?.peers?.[key]
  const q = (quedas.get(key) || []).filter(t => Date.now() - t < 10 * 60e3).length
  const partes = [d?.via === 'ponte' ? 'pela ponte' : d?.via === 'direto' ? 'direto' : 'conectando', d?.rtt != null ? `${d.rtt} ms` : '', d?.ain != null ? (d.ain > 1 ? `áudio chegando (${d.ain} kbps)` : 'áudio não está chegando') : '', q ? `caiu ${q}× em 10 min` : '']
  const c = q >= 3 || (d?.rtt > 400) ? 'ruim' : d?.via === 'ponte' || q || d?.rtt > 200 ? 'media' : 'boa'
  return { c, t: partes.filter(Boolean).join(' · ') }
}
function renderCallbar() {
  const bar = $('#callbar')
  if (!bar || !room) return
  bar.hidden = true
  sessTempo()
  return
  const keys = [...new Set([me.key, ...[...peers.values()].map(p => p.key), ...srvPres.keys()].filter(Boolean))]
  bar.hidden = false
  const ini = callIni || entrouEm
  const chips = keys.map(key => {
    const q = key === me.key ? { c: 'eu', t: 'Você' } : qualidadeDe(key)
    const desde = desdeSrv.get(key) || (key === me.key ? entrouEm : 0)
    const tempo = el('span', { className: 'callbar__t' }); tempo.dataset.desde = desde || ''
    const chip = el('span', { className: `callbar__p callbar__p--${q.c}`, title: `${person(key).nome}: ${q.t}${desde ? ` · online há ${durTxt(Date.now() - desde)}` : ''}` },
      el('i', { className: 'callbar__dot' }), pfpImg(key, 20), el('b', { textContent: key === me.key ? 'Você' : person(key).nome }), tempo)
    return chip
  })
  const total = el('span', { className: 'callbar__total' }, icon('clock'), el('span', { textContent: 'Na call há ' }), el('b', { className: 'callbar__t' }))
  total.querySelector('b').dataset.desde = ini
  bar.replaceChildren(total, el('span', { className: 'callbar__sep' }), ...chips)
  tickCallbar()
}
// tempo da sessão: no topo (quando aparece) e na barra de baixo; quem está na call fica no hover
const tempoVivo = (desde, cls = '') => { const x = el('i', { className: 'tempo-vivo ' + cls }); x.dataset.desde = desde || ''; x.textContent = desde ? durTxt(Date.now() - desde) : ''; return x }
function sessTempo() {
  const ini = callIni || entrouEm
  const d = durTxt(Date.now() - ini)
  const keys = [...new Set([me.key, ...[...peers.values()].map(p => p.key), ...srvPres.keys()].filter(Boolean))]
  const dica = `Tempo de sessão: ${d}\nComeçou às ${new Date(ini).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\nNa sala: ${keys.map(k => k === me.key ? 'você' : person(k).nome).join(', ')}`
  for (const t of [$('#sessTempo'), $('#sessTempoBaixo')]) {
    if (!t) continue
    t.hidden = !room
    t.querySelector('b').textContent = t.id === 'sessTempoBaixo' ? d : d === 'agora' ? 'começou agora' : `há ${d}` // embaixo: só o número, para ocupar pouco
    t.title = dica
  }
  // tempos da lateral (há quanto tempo cada sala e cada pessoa está na call)
  document.querySelectorAll('.tempo-vivo').forEach(x => { const v = +x.dataset.desde; x.textContent = v ? durTxt(Date.now() - v) : '' })
}
setInterval(sessTempo, 15000)
function tickCallbar() { document.querySelectorAll('#callbar .callbar__t').forEach(x => { const d = +x.dataset.desde; x.textContent = d ? durTxt(Date.now() - d) : '' }) }
setInterval(tickCallbar, 20000)

/* ---------- Admin: diagnóstico da sala (quem ouve quem, eventos, reconectar) ---------- */
let diagTimer = 0
const diagEl = el('div', { className: 'diagm', hidden: true, role: 'dialog', ariaLabel: 'Diagnóstico da conexão' })
document.body.append(diagEl)
function abrirDiag() {
  diagEl.hidden = false
  diagEl.replaceChildren(el('div', { className: 'diagm__box' }, el('p', { className: 'diagm__vazio', textContent: 'Carregando…' })))
  carregaDiag(); clearInterval(diagTimer); diagTimer = setInterval(carregaDiag, 5000)
}
function fechaDiag() { diagEl.hidden = true; clearInterval(diagTimer) }
diagEl.addEventListener('click', e => { if (e.target === diagEl) fechaDiag() })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !diagEl.hidden) fechaDiag() })
async function pedirReset(key) {
  const r = await api('sala', { method: 'POST', body: { op: 'cmd', r: roomId, pw: roomPw, tok: admTok, cmd: 'reset', key, por: me.name, quem: me.key, nomeAlvo: key === '*' ? 'todo mundo' : person(key).nome } })
  actions?.adm.send({ tok: admTok, op: 'reset', key })
  toast(r?.ok ? (key === '*' ? 'Pedido enviado para todos (até 15 s)' : `Pedido enviado para ${person(key).nome} (até 15 s)`) : 'Não consegui enviar o pedido', 2600)
  if (key === '*') setTimeout(() => recarregar('admin'), 1500)
}
async function carregaDiag() {
  if (diagEl.hidden) return
  const r = await api('sala', { method: 'POST', body: { op: 'diag-sala', r: roomId, pw: roomPw, tok: admTok } })
  if (!r?.pres) return
  const pres = r.pres.sort((a, b) => a.key.localeCompare(b.key))
  const nome = k => person(k).nome
  const fechar = el('button', { type: 'button', className: 'diagm__x', title: 'Fechar' }, icon('x'))
  fechar.addEventListener('click', fechaDiag)
  const todos = el('button', { type: 'button', className: 'btn btn--ghost diagm__todos' }, icon('refresh-cw'), el('span', { textContent: 'Reconectar todos' }))
  todos.addEventListener('click', () => pedirReset('*'))
  const head = el('div', { className: 'diagm__head' }, el('div', {}, el('h2', { textContent: 'Diagnóstico da conexão' }), el('p', { textContent: `${pres.length} na sala${r.callIni ? ` · call há ${durTxt(Date.now() - r.callIni)}` : ''} · atualiza a cada 5 s` })), todos, fechar)
  // quem ouve quem: linha = quem recebe, coluna = quem fala
  const celula = (rx, tx) => {
    if (rx.key === tx.key) return el('td', { className: 'diagm__eu', textContent: '—' })
    const d = rx.est?.peers?.[tx.key], micTx = tx.est?.mic
    let c = 'ruim', t = 'sem conexão'
    if (!rx.est) { c = 'cinza'; t = 'sem dados (versão antiga?)' }
    else if (d && d.st === 'connected') {
      if (micTx === 'sem' || micTx === 'mudo') { c = 'cinza'; t = micTx === 'sem' ? 'mic desligado' : 'mutado' }
      else if (d.ain == null) { c = 'cinza'; t = 'medindo…' }
      else if (d.ain > 1) { c = 'boa'; t = `ouvindo · ${d.ain} kbps` }
      else { c = 'media'; t = 'conectado, mas o áudio não chega' }
    } else if (d) t = d.st || 'conectando'
    const det = d ? [d.via, d.rtt != null ? d.rtt + ' ms' : '', d.perda ? `perda ${d.perda}%` : '', d.quedas ? `caiu ${d.quedas}× em 10 min` : '', d.vin ? `vídeo ${d.vin} kbps` : ''].filter(Boolean).join(' · ') : ''
    return el('td', { className: `diagm__c diagm__c--${c}`, title: `${nome(rx.key)} ouvindo ${nome(tx.key)}: ${t}${det ? ' · ' + det : ''}` }, el('b', { textContent: t }), det ? el('small', { textContent: det }) : '')
  }
  const tabela = el('table', { className: 'diagm__mat' },
    el('thead', {}, el('tr', {}, el('th', { textContent: 'ouve ↓ / fala →' }), ...pres.map(p => el('th', {}, pfpImg(p.key, 22), el('span', { textContent: nome(p.key) }))))),
    el('tbody', {}, ...pres.map(rx => el('tr', {}, el('th', {}, pfpImg(rx.key, 22), el('span', { textContent: nome(rx.key) })), ...pres.map(tx => celula(rx, tx))))))
  const pessoas = el('div', { className: 'diagm__pessoas' }, ...pres.map(p => {
    const e = p.est || {}
    const b = el('button', { type: 'button', className: 'btn btn--ghost diagm__reset' }, icon('refresh-cw'), el('span', { textContent: 'Reconectar' }))
    b.addEventListener('click', () => pedirReset(p.key))
    const q = Object.values(e.peers || {}).reduce((n, x) => n + (x.quedas || 0), 0)
    const atraso = Math.round((Date.now() - p.ts) / 1000)
    return el('div', { className: 'diagm__p' }, pfpImg(p.key, 34),
      el('div', { className: 'diagm__pinfo' }, el('b', { textContent: nome(p.key) }),
        el('span', { textContent: [e.nav, `online há ${durTxt(Date.now() - p.desde)}`, e.mic ? `mic ${e.mic}` : '', e.surdo ? 'som desligado' : '', e.proj ? `projetando (${e.proj})` : '', e.oculta ? 'aba em segundo plano' : '', q ? `${q} queda(s) em 10 min` : '', atraso > 20 ? `último sinal há ${atraso} s` : ''].filter(Boolean).join(' · ') })),
      b)
  }))
  const evs = el('ol', { className: 'diagm__ev' }, ...r.ev.slice(0, 80).map(x => el('li', { className: `diagm__ev--${x.k || 'x'}` },
    el('time', { textContent: new Date(x.ts).toLocaleTimeString('pt-BR') }), el('b', { textContent: nome(x.key) }), el('span', { textContent: x.t }))))
  diagEl.replaceChildren(el('div', { className: 'diagm__box' }, head,
    el('h3', { textContent: 'Quem ouve quem' }), el('div', { className: 'diagm__matwrap' }, tabela),
    el('h3', { textContent: 'Pessoas' }), pessoas,
    el('h3', { textContent: 'Eventos recentes' }), r.ev.length ? evs : el('p', { className: 'diagm__vazio', textContent: 'Nada ainda.' })))
}

renderAll()

/* ---------- Admin ---------- */
let admTok = null
const okTok = new Map()
async function validTok(tok) {
  if (typeof tok !== 'string' || !crypto.subtle) return false
  if (!okTok.has(tok)) okTok.set(tok, await sha('admin:' + tok) === CFG.adminHash)
  return okTok.get(tok)
}
async function admLogin(pw, quiet) {
  if (me.key !== 'kellyson') return
  if (!await validTok(pw)) { if (!quiet) toast('Senha de admin errada'); return }
  admTok = pw; me.admin = true
  avisoCotas()
  store.set('adm', pw)
  $('#admLogin').hidden = true; $('#admTools').hidden = false
  $('#bannerX').hidden = false
  $('#btnInvite').hidden = false
  jogos[foco]?.atualizarAdmin?.()
  if (!quiet) toast('Você é admin')
}
function admRestore() { const t = store.get('adm'); if (t) admLogin(t, true) }
$('#admGo').addEventListener('click', () => admLogin($('#admPw').value))
const abrirConsumo=painelCotas({el,api,token:()=>admTok,toast})
$('#admCotas').onclick=()=>{closePops();abrirConsumo()}
function avisoCotas(){
  const {redis,livekit}=cotas()
  if(livekit>=100 || redis>=100){
    nuvem?.direta(true)
    if(redis>=100){
      presencaRedis=[];pessoasNaSala()
      if(chatCh)abreChat('')
    }
  }
  const aviso=$('#avisoCotas')
  const critico=Math.max(redis,livekit)>=100
  aviso.hidden=!critico && !(me.admin && Math.max(redis,livekit)>=80)
  const nomes=[redis>=80?'Redis '+redis+'%':'',livekit>=80?'LiveKit '+livekit+'%':''].filter(Boolean)
  aviso.textContent=redis>=100?'Limite do Redis · Modo direto, sem salvar na nuvem':livekit>=100?'Limite do LiveKit · Voz e tela em conexão direta':nomes.join(' · ')+' ou mais · Ver consumo'
  aviso.onclick=()=>me.admin?abrirConsumo():toast('A sala continua pela conexão direta entre participantes.',5000)
  $('#admCotas').classList.toggle('alerta',Math.max(redis,livekit)>=80)
}
addEventListener('cine-cotas',avisoCotas)
$('#admDiag').addEventListener('click', () => { closePops(); abrirDiag() })
$('#admPw').addEventListener('keydown', e => { if (e.key === 'Enter') admLogin($('#admPw').value) })
const idsOf = key => [...peers].filter(([, p]) => p.key === key).map(([id]) => id)
function admSend(op, extra = {}, target) {
  if (!admTok) return
  actions?.adm.send({ tok: admTok, op, ...extra }, target ? { target } : undefined)
}
function renderAdmButtons(key, box) {
  if (!me.admin) return
  const ids = idsOf(key)
  const mk = (ic, txt, fn) => { const b = el('button', { type: 'button' }, icon(ic), el('span', { textContent: txt })); b.addEventListener('click', () => { fn(); closePops() }); return b }
  box.append(mk('mic-off', 'Mutar na sala', () => ids.forEach(id => admSend('mute', {}, id))))
  if (ids.some(id => tiles.has(id))) box.append(mk('monitor-x', 'Parar tela', () => ids.forEach(id => admSend('stop', {}, id))))
  box.append(mk('user-x', 'Tirar da sala', () => ids.forEach(id => admSend('kick', {}, id))))
}
$('#admSend').addEventListener('click', () => {
  const text = $('#admMsg').value.trim().slice(0, 140)
  if (!text) return
  banner = { tok: admTok, op: 'aviso', text }
  admSend('aviso', { text }); showBanner(text)
  $('#admMsg').value = ''
})
$('#bannerX').addEventListener('click', () => { banner = null; admSend('aviso', { text: '' }); showBanner('') })
// Convite rápido no botão principal; personalização fica na pílula ao lado.
let inviteSession = null, inviteMovie = null, inviteCopiedLink = '', inviteRevision = 0
let movieTimer, movieRequest = 0, movieResults = [], movieActive = -1
const generalPeople = () => PEOPLE.filter(p => !p.ausente).map(p => p.id)
const invButton = text => { $('#invGo').replaceChildren(icon('ticket'), el('span', { textContent: text })) }
function invalidateInvite() {
  inviteRevision++; inviteCopiedLink = ''; $('#invOut').hidden = true
  invButton('Gerar ingresso')
}
async function quickInvite() {
  if (!roomPw) return
  const btn = $('#btnInvite'); btn.disabled = true
  const r = await api('convite', { method: 'POST', body: {
    pw: roomPw, filme: invite?.filme || '', poster: invite?.poster || '',
    pessoas: generalPeople(), convidados: !!CFG.convidados, diretos: false,
    sessao: invite?.sessao || '', sala: canal,
  } })
  btn.disabled = false
  if (!r?.slug) return toast('Não consegui gerar o convite. Tente novamente.')
  const link = `${location.origin}/${r.slug}`
  if (!await copyLink(link)) {
    await openInvite(); showInviteLinks(link, {}, false)
  }
}
async function openInvite(session) {
  clearTimeout(movieTimer); movieRequest++
  closePops(); $('#diaryModal').hidden = true
  inviteSession = session || null
  inviteMovie = session ? { ...session, fonteNota: session.fonteNota || '' } : null
  $('#invFilme').value = session?.filme || ''
  $('#invMovies').hidden = true; $('#invSearchHint').hidden = true
  const chosen = session?.pessoas || []
  const options = [...PEOPLE.filter(p => !p.ausente), ...(CFG.convidados ? [{ id: 'guest', nome: 'Convidados sem perfil', foto: CFG.convidado?.foto, cor: '#a9b6bf' }] : [])]
  $('#invWho').replaceChildren(...options.map(p => {
    const input = el('input', { type: 'checkbox', value: p.id, checked: chosen.includes(p.id), ariaLabel: p.nome })
    const label = el('label', { className: 'invite-avatar', title: p.nome }, input, p.foto ? el('img', { className: 'pfp', src: p.foto, alt: '', width: 40, height: 40 }) : el('span', { textContent: p.nome[0] }), el('i', { className: 'invite-avatar__check' }, icon('check')))
    input.addEventListener('change', () => { invalidateInvite(); renderInviteCount() })
    return label
  }))
  invalidateInvite(); renderInviteCount(); renderInvitePreview()
  $('#inviteModal').hidden = false; $('#invFilme').focus()
}
function renderInviteCount() {
  const selected = [...$('#invWho').querySelectorAll('input:checked')].map(x => x.value)
  const only = selected.length === 1 && selected[0] !== 'guest'
  $('#invCount').textContent = !selected.length ? 'Todo mundo' : only ? person(selected[0]).nome : `${selected.length} selecionados`
  $('#invMode').textContent = !selected.length ? 'Sem selecionar ninguém, o convite é para todo mundo.' : only ? `O link entra direto como ${person(selected[0]).nome}. Vale uma vez.` : 'Um link para o grupo escolher entre essas pessoas.'
}
function renderInvitePreview() {
  const m = inviteMovie
  $('#invPreview').hidden = !m?.filme
  if (!m?.filme) return $('#invPreview').replaceChildren()
  const detail = [m.ano, m.nota != null ? `★ ${m.nota}${m.fonteNota ? ' · ' + m.fonteNota : ''}` : ''].filter(Boolean).join('  ·  ')
  const poster = m.poster ? el('img', { src: m.poster, alt: 'Capa de ' + m.filme }) : el('span', { className: 'invite-preview__placeholder' }, icon('film'))
  if (m.poster) poster.onerror = () => { poster.replaceWith(el('span', { className: 'invite-preview__placeholder' }, icon('film'))) }
  $('#invPreview').replaceChildren(poster, el('div', {}, el('small', { textContent: 'HOJE TEM CINEMINHA' }), el('h3', { textContent: m.filme }), el('p', { textContent: detail }), el('span', { textContent: 'Entra aí pra assistir com a gente.' })))
}
function closeMovieResults() {
  $('#invMovies').hidden = true; $('#invFilme').setAttribute('aria-expanded', 'false'); $('#invFilme').removeAttribute('aria-activedescendant'); movieActive = -1
}
function showMovieResults(list) {
  movieResults = list; movieActive = -1
  $('#invMovies').replaceChildren(...list.map((m, index) => {
    const button = el('button', { type: 'button', id: 'movie-option-' + index, role: 'option', className: 'movie-result', ariaSelected: 'false' }, m.poster ? el('img', { src: m.poster, alt: '', width: 28, height: 42 }) : icon('film'), el('span', {}, el('b', { textContent: m.filme }), el('small', { textContent: [m.ano, m.id ? 'Filme' : 'Sua sessão'].filter(Boolean).join(' · ') })))
    button.addEventListener('click', () => chooseMovie(m))
    return button
  }))
  $('#invMovies').hidden = !list.length; $('#invFilme').setAttribute('aria-expanded', String(!!list.length))
}
async function chooseMovie(m) {
  clearTimeout(movieTimer); const req = ++movieRequest
  closeMovieResults(); $('#invSearchHint').hidden = true
  inviteMovie = m; inviteSession = m.session || null
  $('#invFilme').value = m.filme
  invalidateInvite(); renderInvitePreview()
  if (m.id?.startsWith('tt')) {
    const r = await api('filmes?id=' + encodeURIComponent(m.id))
    if (req !== movieRequest) return
    if (r?.filme) { inviteMovie = r.filme; renderInvitePreview() }
  }
}
$('#invFilme').addEventListener('input', () => {
  const query = $('#invFilme').value.trim(), req = ++movieRequest
  clearTimeout(movieTimer); inviteMovie = null; inviteSession = null
  invalidateInvite(); renderInvitePreview(); closeMovieResults(); $('#invSearchHint').hidden = true
  if (query.length < 2) return
  movieTimer = setTimeout(async () => {
    const local = (await sessionsList()).filter(s => !s.resumo && s.filme?.toLocaleLowerCase().includes(query.toLocaleLowerCase())).slice(0, 2).map(s => ({ ...s, id: undefined, session: s }))
    const r = await api('filmes?q=' + encodeURIComponent(query))
    if (req !== movieRequest) return
    showMovieResults([...local, ...(r?.list || [])].slice(0, 6))
    $('#invSearchHint').textContent = r ? (movieResults.length ? '' : 'Pode usar esse título mesmo assim.') : 'A busca não respondeu. Você pode usar esse título mesmo assim.'
    $('#invSearchHint').hidden = !!movieResults.length
  }, 280)
})
$('#invFilme').addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.stopPropagation(); closeMovieResults(); return }
  if ($('#invMovies').hidden || !movieResults.length) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); movieActive = (movieActive + (e.key === 'ArrowDown' ? 1 : -1) + movieResults.length) % movieResults.length
    $('#invFilme').setAttribute('aria-activedescendant', 'movie-option-' + movieActive)
    $('#invMovies').querySelectorAll('[role=option]').forEach((b, i) => b.setAttribute('aria-selected', String(i === movieActive)))
  } else if (e.key === 'Enter' && movieActive >= 0) { e.preventDefault(); chooseMovie(movieResults[movieActive]) }
})
$('#admInvite').addEventListener('click', () => openInvite())
$('#btnInvite').addEventListener('click', quickInvite)
$('#btnInviteDetails').addEventListener('click', () => openInvite())
$('#invClose').addEventListener('click', () => { clearTimeout(movieTimer); movieRequest++; $('#inviteModal').hidden = true })
async function copyLink(link) {
  try { await navigator.clipboard.writeText(link); toast('Convite copiado. É só mandar!'); return true }
  catch { toast('Toque em Copiar para copiar o convite'); return false }
}
function inviteLinkRow(label, url) {
  const copy = el('button', { type: 'button', className: 'btn btn--ghost', title: 'Copiar link de ' + label }, icon('copy'), el('span', { textContent: 'Copiar' }))
  copy.addEventListener('click', () => copyLink(url))
  const field = el('input', { value: url, readOnly: true, ariaLabel: 'Link de ' + label })
  field.addEventListener('focus', () => field.select())
  return el('div', { className: 'invite-link' }, el('b', { textContent: label }), el('div', {}, field, copy))
}
function showInviteLinks(link, directs, single) {
  const rows = [inviteLinkRow(single ? 'Seu ingresso pessoal está pronto' : 'Convite pronto', link)]
  if (!single && Object.keys(directs).length) rows.push(el('details', { className: 'invite-personals' }, el('summary', { textContent: 'Links individuais' }), ...Object.entries(directs).map(([key, suffix]) => inviteLinkRow(person(key).nome, `${link}/${suffix}`))))
  $('#invOut').replaceChildren(...rows); $('#invOut').hidden = false
  inviteCopiedLink = link; invButton('Copiar convite')
}
$('#inviteForm').addEventListener('submit', async e => {
  e.preventDefault()
  if (inviteCopiedLink) return copyLink(inviteCopiedLink)
  const picked = [...$('#invWho').querySelectorAll('input:checked')].map(i => i.value)
  const pessoas = picked.length ? picked.filter(v => v !== 'guest') : generalPeople()
  const convidados = picked.length ? picked.includes('guest') : !!CFG.convidados
  const single = pessoas.length === 1 && !convidados
  const revision = inviteRevision, btn = $('#invGo'); btn.disabled = true
  const movie = inviteMovie || {}
  const r = await api('convite', { method: 'POST', body: { pw: roomPw, filme: $('#invFilme').value.trim(), pessoas, convidados, diretos: !!picked.length, sessao: inviteSession?.id || '', poster: movie.poster || '', ano: movie.ano || '', nota: movie.nota ?? null, fonteNota: movie.fonteNota || '', sinopse: movie.sinopse || '', sala: canal } })
  btn.disabled = false
  if (revision !== inviteRevision) return
  if (!r?.slug) return toast('Não deu para criar o convite. Tente novamente.')
  const group = `${location.origin}/${r.slug}`
  const link = single ? `${group}/${r.diretos[pessoas[0]]}` : group
  showInviteLinks(link, r.diretos || {}, single)
  await copyLink(link)
})
$('#admFim').addEventListener('click', () => { closePops(); admSend('fim'); showCredits(); saveSummary() })

/* ---------- Diário de sessões ---------- */
let sessCache = null
async function sessionsList(force) {
  if (!sessCache || force) sessCache = (await api('sessoes'))?.list || []
  return sessCache
}
// sessão "de agora": a do convite, ou a última cadastrada nos últimos 3 dias que ainda não terminou
async function currentSession() {
  const list = await sessionsList()
  if (invite?.sessao) return list.find(s => s.id === invite.sessao) || null
  return list.find(s => !s.resumo && Date.now() - (s.criado || 0) < 3 * 86400e3) || null
}
// Ao finalizar, o admin grava quem foi, duração, mensagens, reações e a mensagem mais reagida
async function saveSummary() {
  if (!admTok) return
  const presentes = new Map()
  ;[me, ...peers.values()].forEach(p => { if (p.key && !presentes.has(p.key)) presentes.set(p.key, p.name || person(p.key).nome) })
  let destaque = null
  msgReacts.forEach((map, id) => {
    const n = [...map.values()].reduce((a, set) => a + set.size, 0)
    const m = messages.find(x => x.id === id)
    if (m?.text && n > (destaque?.n || 0)) destaque = { nome: person(m.key, m.name).nome, texto: m.text, n }
  })
  const cur = await currentSession()
  const sessao = {
    ...(cur ? { id: cur.id } : { filme: invite?.filme || CFG.subtitulo || `Sessão de ${new Date().toLocaleDateString('pt-BR')}`, quando: new Date().toLocaleDateString('pt-BR') }),
    resumo: { presentes: [...presentes].map(([key, nome]) => ({ key, nome })), duracao: Math.round((Date.now() - (me.since || Date.now())) / 60000), mensagens: messages.filter(m => !m.sys && m.ts >= (me.since || 0)).length, reacoes: reactCount, destaque },
  }
  const r = await api('sessoes', { method: 'POST', body: { tok: admTok, sessao } })
  if (r?.ok) { sessCache = null; toast('Sessão guardada no diário') }
}
let chamCache = []
// Esqueleto de carregamento (capa + linhas brilhando) no lugar de "Carregando…"
// diário em linha do tempo: um separador por mês ("Novembro de 2026"; o ano só se não for o atual)
function porMes(itens) {
  const out = []; let ant = ''
  for (const x of itens) {
    const d = new Date(x.t), k = `${d.getFullYear()}-${d.getMonth()}`
    if (k !== ant) {
      ant = k
      const mes = d.toLocaleDateString('pt-BR', { month: 'long' }), ano = d.getFullYear()
      out.push(el('li', { className: 'diary__sec diary__mes', textContent: mes[0].toUpperCase() + mes.slice(1) + (ano !== new Date().getFullYear() ? ` de ${ano}` : '') }))
    }
    out.push(x.node)
  }
  return out
}
// No que a call foi gasta: assistindo, cada jogo e o resto (conversa), numa barra com a legenda
function tempoDaCall(c, jg, msVendo, m) {
  const dur = Math.max(0, c.fim - c.ini)
  if (!jg.length || dur < 60e3) return ''
  const partes = [
    msVendo >= 60e3 ? { k: 'ver', nome: m?.ti ? 'Assistindo' : 'Na tela', ms: msVendo, ic: icon('clapperboard') } : null,
    ...jg.map(x => ({ k: x.j, nome: JOGOS[x.j].nome, ms: x.ms, ic: iconeMesa(x.j) ? el('img', { className: 'diary__tempo-ic', src: iconeMesa(x.j), alt: '' }) : el('span', { className: 'diary__tempo-ic', innerHTML: ICONES_JOGO[x.j] || '' }), quem: x.quem })),
  ].filter(Boolean)
  const conversa = dur - partes.reduce((a, x) => a + x.ms, 0)
  if (conversa >= 5 * 60e3) partes.push({ k: 'papo', nome: 'Conversa', ms: conversa, ic: icon('message-square') })
  const total = partes.reduce((a, x) => a + x.ms, 0) || 1
  return el('div', { className: 'diary__tempo' },
    el('div', { className: 'diary__tempo-barra', role: 'img', ariaLabel: partes.map(x => `${x.nome} ${durTxt(x.ms)}`).join(', ') },
      ...partes.map((x, i) => el('i', { className: `diary__tempo-seg diary__tempo-seg--${x.k}`, style: `--w:${(x.ms / total * 100).toFixed(2)}%;--i:${i}`, title: `${x.nome} · ${durTxt(x.ms)}` }))),
    el('ul', { className: 'diary__tempo-leg' }, ...partes.map(x => el('li', { className: `diary__tempo-it diary__tempo-it--${x.k}`, title: x.quem?.length ? `Jogaram: ${x.quem.join(', ')}` : '' }, x.ic, el('b', { textContent: x.nome }), el('span', { textContent: durTxt(x.ms) })))))
}
function capaJogo(id) {
  const img = iconeMesa(id)
  return el('div', { className: `diary__poster diary__poster--jogo diary__poster--${id}` }, img ? el('img', { src: img, alt: '', loading: 'lazy' }) : el('span', { innerHTML: ICONES_JOGO[id] || '' }))
}
// estrelas que a sala deu naquela call: do episódio pedido (ep = { s, e }) ou do filme
function notaSala(c, ti, ep) {
  const ns = (c.notas || []).filter(n => n.ti?.toLowerCase() === String(ti).toLowerCase() && (!ep || (+n.s === +ep.s && +n.e === +ep.e)))
  if (!ns.length) return ''
  const m = ns.reduce((a, n) => a + n.media, 0) / ns.length
  return el('span', { className: 'diary__nota diary__nota--sala', textContent: `★ ${m.toFixed(1).replace('.', ',')} da sala` })
}
const esqueleto = (n, tag = 'li') => Array.from({ length: n }, () => el(tag, { className: 'esq-item', ariaHidden: 'true' }, el('i', { className: 'esq esq--capa' }), el('div', {}, el('i', { className: 'esq esq--l1' }), el('i', { className: 'esq esq--l2' }), el('i', { className: 'esq esq--l3' }))))
/* ---------- Retrospectiva: o ano do Cineminha em números ---------- */
const retroEl = el('div', { className: 'retro', hidden: true })
$('#diaryList').after(retroEl)
const retroBtn = el('button', { type: 'button', className: 'diary-card__retro', title: 'O ano do Cineminha em números' }, icon('party-popper'), el('span', { textContent: 'Retrospectiva' }))
$('#diaryX').before(retroBtn)
retroBtn.addEventListener('click', () => mostraRetro(retroEl.hidden))
function mostraRetro(on, ano) {
  vistaDiario(on ? 'retro' : 'lista')
  if (on) carregaRetro(ano || new Date().getFullYear())
}
/* ---------- Séries: o histórico de notas da turma, episódio por episódio ---------- */
const seriesEl = el('div', { className: 'series', hidden: true })
retroEl.after(seriesEl)
const seriesBtn = el('button', { type: 'button', className: 'diary-card__retro', title: 'As notas que vocês deram em cada episódio' }, icon('book-open'), el('span', { textContent: 'Séries' }))
retroBtn.before(seriesBtn)
seriesBtn.addEventListener('click', () => mostraSeries(seriesEl.hidden))
function vistaDiario(v) {
  retroEl.hidden = v !== 'retro'; seriesEl.hidden = v !== 'series'; $('#diaryList').hidden = v !== 'lista'
  retroBtn.setAttribute('aria-pressed', String(v === 'retro')); seriesBtn.setAttribute('aria-pressed', String(v === 'series'))
  $('#diaryTitle').textContent = v === 'retro' ? 'Retrospectiva' : v === 'series' ? 'Séries' : 'Diário de sessões'
}
function mostraSeries(on, titulo) {
  vistaDiario(on ? 'series' : 'lista')
  if (on) titulo ? carregaSerie(titulo) : carregaSeries()
}
async function abreSerie(titulo) {
  if ($('#diaryModal').hidden) openDiary()
  mostraSeries(true, titulo)
}
const nota1 = v => v == null ? '–' : (+v).toFixed(1).replace('.', ',')
const diaCurto = t => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')
async function carregaSeries() {
  seriesEl.replaceChildren(...esqueleto(3, 'div'))
  const r = await api('sessoes?series=1')
  if (!r?.series) return seriesEl.replaceChildren(el('p', { className: 'diary__empty', textContent: 'Não deu para carregar agora.' }))
  if (!r.series.length) return seriesEl.replaceChildren(el('p', { className: 'diary__empty', textContent: 'Nenhuma série ainda. Quando vocês virem uma série pela Netflix, os episódios e as notas aparecem aqui.' }))
  seriesEl.replaceChildren(el('ul', { className: 'series__lista' }, ...r.series.map((x, i) => {
    const b = el('button', { type: 'button', className: 'series__item', style: `--i:${i}` },
      x.poster ? el('img', { src: x.poster.replace('/poster/small/', '/poster/medium/'), alt: '', loading: 'lazy' }) : el('span', { className: 'series__semcapa' }, icon('film')),
      el('div', {}, el('b', { textContent: x.titulo }),
        el('small', { textContent: [x.eps ? `${x.eps} episódio${x.eps > 1 ? 's' : ''}` : '', x.notas ? `${x.notas} com nota` : 'sem notas ainda', x.ult ? 'visto ' + diaCurto(x.ult) : ''].filter(Boolean).join(' · ') })),
      x.media != null ? el('span', { className: 'series__media' }, el('i', { innerHTML: ESTRELA }), nota1(x.media)) : '')
    b.addEventListener('click', () => carregaSerie(x.titulo))
    return el('li', {}, b)
  })))
}
let serieAtual = null
async function carregaSerie(titulo, temp) {
  if (!temp) seriesEl.replaceChildren(el('div', { className: 'esq esq--hero' }), ...esqueleto(4, 'div'))
  const r = temp ? serieAtual : await api('sessoes?serie=' + encodeURIComponent(titulo))
  if (!r?.eps) return seriesEl.replaceChildren(el('p', { className: 'diary__empty', textContent: 'Não deu para carregar agora.' }))
  serieAtual = r
  const nome = k => person(k, r.nomes?.[k]).nome
  const comNota = r.eps.filter(x => x.media != null)
  // a média de cada pessoa na série
  const gente = Object.keys(r.nomes || {}).map(k => { const vs = r.eps.map(x => x.notas[k]).filter(Boolean); return { k, n: vs.length, m: vs.length ? vs.reduce((a, v) => a + v, 0) / vs.length : null } }).filter(x => x.n).sort((a, b) => b.n - a.n)
  const fav = comNota.slice().sort((a, b) => b.media - a.media || (b.imdb || 0) - (a.imdb || 0))[0]
  const temps = [...new Set(r.eps.map(x => x.s))].sort((a, b) => (a || 999) - (b || 999))
  // abre na temporada vista por último (a "sem temporada" só se não houver outra)
  const ultimaVista = [...r.eps].filter(x => x.s && x.vistos.length).sort((a, b) => Math.max(...a.vistos) - Math.max(...b.vistos)).pop()?.s ?? r.eps.filter(x => x.s && x.media != null).pop()?.s
  const t = temp ?? (temps.includes(ultimaVista) ? ultimaVista : temps[0])
  const eps = r.eps.filter(x => x.s === t)
  const voltar = el('button', { type: 'button', className: 'series__voltar' }, icon('chevron-left'), el('span', { textContent: 'Séries' }))
  voltar.addEventListener('click', carregaSeries)
  const hero = el('div', { className: 'serie__hero' },
    r.poster ? el('div', { className: 'serie__fundo', style: `background-image:url("${encodeURI(r.poster.replace('/poster/small/', '/poster/large/'))}")` }) : '',
    r.poster ? el('img', { className: 'serie__capa', src: r.poster.replace('/poster/small/', '/poster/medium/'), alt: '' }) : '',
    el('div', { className: 'serie__info' },
      el('h3', { textContent: r.titulo }),
      el('div', { className: 'serie__nums' },
        el('p', { className: 'serie__nossa' }, el('i', { innerHTML: ESTRELA }), el('b', { textContent: nota1(r.media) }), el('small', { textContent: 'nossa média' })),
        r.nota ? el('p', {}, el('b', { textContent: (+r.nota).toFixed(1) }), el('small', { textContent: 'IMDb' })) : '',
        el('p', {}, el('b', { textContent: r.vistos }), el('small', { textContent: r.vistos === 1 ? 'episódio projetado' : 'episódios projetados' }))),
      fav ? el('p', { className: 'serie__fav' }, el('small', { textContent: 'O favorito de vocês' }), el('b', { textContent: `${fav.s ? `T${fav.s} · ` : ''}${fav.e ? 'E' + fav.e : 'episódio sem número'}` }), fav.nome ? el('span', { textContent: fav.nome }) : '', el('em', { textContent: '★ ' + nota1(fav.media) })) : ''))
  const pessoas = gente.length ? el('ul', { className: 'serie__gente' }, ...gente.map(g => el('li', {}, pfpImg(g.k, 34, nome(g.k)), el('div', {}, el('b', { textContent: nome(g.k) }), el('small', { textContent: `${g.n} nota${g.n > 1 ? 's' : ''}` })), el('span', { className: 'serie__gmedia' }, el('i', { innerHTML: ESTRELA }), nota1(g.m))))) : ''
  const abas = temps.length > 1 ? el('div', { className: 'serie__temps', role: 'tablist' }, ...temps.map(x => {
    const b = el('button', { type: 'button', role: 'tab', className: x === t ? 'on' : '', ariaSelected: String(x === t), textContent: x ? `Temporada ${x}` : 'Sem temporada' })
    b.addEventListener('click', () => carregaSerie(r.titulo, x))
    return b
  })) : ''
  // a curva da temporada: IMDb (de 0 a 10, convertido para 5) atrás e a nota da sala na frente
  const curva = eps.length > 1 ? el('div', { className: 'serie__curva', title: 'Amarelo: a nota de vocês · cinza: IMDb' }, ...eps.map((x, i) => el('div', { style: `--i:${i}`, title: `E${x.e}${x.nome ? ' · ' + x.nome : ''}${x.media != null ? ' · vocês ★ ' + nota1(x.media) : ''}${x.imdb ? ' · IMDb ' + x.imdb.toFixed(1) : ''}` },
    el('i', { className: 'imdb', style: `--h:${x.imdb ? Math.round(x.imdb * 10) : 0}%` }), el('i', { className: 'sala', style: `--h:${x.media != null ? Math.round(x.media * 20) : 0}%` }), el('span', { textContent: x.e || '?' })))) : ''
  const podeDar = !!roomId && !!me.key
  const linha = x => {
    const minha = x.notas[me.key] || 0, quem = Object.entries(x.notas)
    const li = el('li', { className: 'serie__ep' + (x.vistos.length ? ' visto' : '') + (fav === x ? ' fav' : '') })
    const rot = el('span', { className: 'nota-rotulo' })
    const dar = podeDar ? linhaEstrelas(minha, async n => {
      if (n) x.notas[me.key] = n; else delete x.notas[me.key]
      const vs = Object.values(x.notas); x.media = vs.length ? vs.reduce((a, v) => a + v, 0) / vs.length : null
      if (n && !r.nomes[me.key]) r.nomes[me.key] = me.name
      const res = await api('sala', { method: 'POST', body: { op: 'nota1', r: roomId, pw: roomPw, ti: r.titulo, s: x.s, e: x.e, key: me.key, v: n } })
      if (!res?.ok) {
        if(minha)x.notas[me.key]=minha
        else delete x.notas[me.key]
        toast('Não deu para salvar a nota agora',3000)
      } else {
        if(res.ep?.notas)x.notas=res.ep.notas
        if(n && x.e)sessaoClube.avaliar({tipo:'serie',titulo:r.titulo,s:x.s,e:x.e})
      }
      const salvas=Object.values(x.notas)
      x.media=salvas.length?salvas.reduce((a,b)=>a+b,0)/salvas.length:null
      const com = r.eps.filter(y => y.media != null); r.media = com.length ? com.reduce((a, y) => a + y.media, 0) / com.length : null
      carregaSerie(r.titulo, t)
    }, rot, true) : ''
    li.append(
      el('div', { className: 'serie__ep-n' }, el('b', { textContent: x.e ? 'E' + x.e : '?' })),
      el('div', { className: 'serie__ep-txt' },
        el('b', { textContent: x.nome || (x.e ? `Episódio ${x.e}` : 'Episódio não identificado') }),
        el('small', { textContent: [x.vistos.length ? 'projetado em ' + x.vistos.map(diaCurto).join(', ') + (x.ms ? ' · '+durTxt(x.ms) : '') : x.media != null ? 'avaliado sem projeção registrada' : 'sem projeção registrada', x.imdb ? `IMDb ${x.imdb.toFixed(1)}` : ''].filter(Boolean).join(' · ') }),
        quem.length ? el('ul', { className: 'serie__ep-quem' }, ...quem.sort((a, b) => b[1] - a[1]).map(([k, n]) => el('li', { title: `${nome(k)}: ${ROTULO_NOTA[n]}` }, pfpImg(k, 20, nome(k)), el('span', { className: 'mini-estrelas', innerHTML: ESTRELA.repeat(n) })))) : ''),
      el('div', { className: 'serie__ep-nota' },
        x.media != null ? el('p', { className: 'serie__ep-media' }, el('i', { innerHTML: ESTRELA }), el('b', { textContent: nota1(x.media) })) : el('p', { className: 'serie__ep-media vazio', textContent: 'sem nota' }),
        dar ? el('div', { className: 'serie__ep-dar', title: 'Sua nota (toque de novo para tirar)' }, dar) : ''))
    return li
  }
  seriesEl.replaceChildren(voltar, hero, pessoas, abas, curva, el('ol', { className: 'serie__eps' }, ...eps.map(linha)))
}
const horasTxt = ms => { const h = ms / 3.6e6; return h >= 10 ? `${Math.round(h)} h` : h >= 1 ? `${h.toFixed(1).replace('.', ',')} h` : `${Math.round(ms / 60000)} min` }
async function carregaRetro(ano) {
  retroEl.replaceChildren(el('div', { className: 'esq esq--hero' }), ...esqueleto(3, 'div'))
  const r = await api('sessoes?retro=' + ano)
  if (!r?.ano) return retroEl.replaceChildren(el('p', { className: 'diary__empty', textContent: 'Não deu para carregar agora.' }))
  if (!r.sessoes) return retroEl.replaceChildren(el('p', { className: 'diary__empty', textContent: `Nenhuma sessão registrada em ${ano} ainda.` }))
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  const dia = SEM[r.semana.indexOf(Math.max(...r.semana))], hora = r.horas.indexOf(Math.max(...r.horas))
  const maxMes = Math.max(...r.meses, 1)
  const anos = r.anos.length > 1 ? el('div', { className: 'retro__anos' }, ...r.anos.map(a => { const b = el('button', { type: 'button', className: a === r.ano ? 'on' : '', textContent: a }); b.addEventListener('click', () => carregaRetro(a)); return b })) : ''
  const sec = (t, ...kids) => el('section', { className: 'retro__sec' }, el('h3', { textContent: t }), ...kids)
  const compartilhar = el('button', { type: 'button', className: 'retro__share' }, icon('send'), el('span', { textContent: 'Imagem para o grupo' }))
  compartilhar.addEventListener('click', () => imagemRetro(r, compartilhar))
  retroEl.replaceChildren(
    anos,
    el('div', { className: 'retro__hero' }, compartilhar,
      el('small', { textContent: `${r.ano} no Cineminha` }),
      el('b', { textContent: horasTxt(r.ms) }), el('span', { textContent: 'juntos na call' }),
      el('div', { className: 'retro__nums' },
        el('p', {}, el('b', { textContent: r.sessoes }), ' sessões'),
        el('p', {}, el('b', { textContent: horasTxt(r.msProj) }), ' de tela'),
        el('p', {}, el('b', { textContent: r.titulos.length }), ' títulos'),
        r.msJogo ? el('p', {}, el('b', { textContent: horasTxt(r.msJogo) }), ' jogando') : '')),
    r.titulos.length ? sec('O que mais passou', el('ol', { className: 'retro__tops' }, ...r.titulos.map((t, i) => el('li', {},
      t.poster ? el('img', { src: t.poster.replace('/poster/small/', '/poster/medium/'), alt: '', loading: 'lazy' }) : el('span', { className: 'retro__semcapa' }, icon('film')),
      el('i', { textContent: i + 1 }),
      el('div', {}, el('b', { textContent: t.titulo }), el('small', { textContent: [horasTxt(t.ms), t.notaSala ? `★ ${String(t.notaSala).replace('.', ',')} da sala` : '', t.eps ? `${t.eps} episódio${t.eps > 1 ? 's' : ''}` : '', t.sessoes > 1 ? `${t.sessoes} sessões` : ''].filter(Boolean).join(' · ') })))))) : '',
    r.jogos?.length ? sec('Mais jogados', el('ol', { className: 'retro__jogos' }, ...r.jogos.filter(g => JOGOS[g.j]).map((g, i, l) => el('li', { style: `--w:${Math.round(g.ms / l[0].ms * 100)}%;--i:${i}` },
      el('span', { className: 'retro__jogo-ic' }, iconeMesa(g.j) ? el('img', { src: iconeMesa(g.j), alt: '' }) : el('span', { innerHTML: ICONES_JOGO[g.j] || '' })),
      el('div', {}, el('b', { textContent: JOGOS[g.j].nome }), el('small', { textContent: [horasTxt(g.ms), `${g.calls} ${g.calls > 1 ? 'sessões' : 'sessão'}`, g.fa ? `quem mais jogou: ${g.fa}` : ''].filter(Boolean).join(' · ') }), el('i', { className: `retro__jogo-barra diary__tempo-it--${g.j}` })))))) : '',
    sec('Quem mais apareceu', el('div', { className: 'retro__gente' }, ...r.pessoas.map((p, i) => el('div', { className: i === 0 ? 'top' : '' }, pfpImg(p.key, i === 0 ? 64 : 44, p.nome), el('b', { textContent: p.nome }), el('small', { textContent: `${p.n} ${p.n > 1 ? 'sessões' : 'sessão'}` }))))),
    el('div', { className: 'retro__dupla' },
      r.maior ? sec('Maratona do ano', el('p', { className: 'retro__grande', textContent: horasTxt(r.maior.ms) }), el('small', { textContent: [new Date(r.maior.ini).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }), r.maior.titulo, `${r.maior.presentes} pessoas`].filter(Boolean).join(' · ') })) : '',
      r.projetou[0]?.ms ? sec('Projecionista do ano', el('p', { className: 'retro__grande', textContent: r.projetou[0].nome }), el('small', { textContent: `${horasTxt(r.projetou[0].ms)} projetando` })) : '',
      sec('O horário de vocês', el('p', { className: 'retro__grande', textContent: `${dia}, ${hora}h` }), el('small', { textContent: 'o dia e a hora em que mais começa sessão' }))),
    sec('Mês a mês', el('div', { className: 'retro__meses' }, ...r.meses.map((ms, i) => el('div', { title: horasTxt(ms) }, el('i', { style: `--h:${Math.round(ms / maxMes * 100)}%` }), el('small', { textContent: MES[i] }))))))
}
// Entrar na sala: a cortina da entrada se abre para os lados (uma vez por entrada)
function abreCortinaEntrada() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('auto')) return
  const c = el('div', { className: 'entrada-cortina', ariaHidden: 'true' }, el('i', { className: 'l' }), el('i', { className: 'r' }))
  document.body.append(c)
  requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('abre')))
  setTimeout(() => c.remove(), 1900)
}
// Retrospectiva em imagem vertical (1080×1920, tipo stories) para mandar no grupo
async function imagemRetro(r, btn) {
  btn.disabled = true
  try {
    const W = 1080, H = 1920, c = el('canvas', { width: W, height: H }), g = c.getContext('2d')
    const carrega = src => new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
    const fonte = (peso, px) => `${peso} ${px}px Inter, system-ui, sans-serif`
    const bg = g.createRadialGradient(0, 0, 0, 0, 0, 1900); bg.addColorStop(0, '#e5484d'); bg.addColorStop(.45, '#8a1c2b'); bg.addColorStop(1, '#16070b')
    g.fillStyle = bg; g.fillRect(0, 0, W, H)
    // logo: o "c" com o play
    g.save(); g.translate(90, 110); g.scale(.62, .62); g.translate(-36, -36)
    g.fillStyle = '#fff4e6'; g.fill(new Path2D('M183.4 64.6A84 84 0 1 0 124 208H204a8 8 0 0 0 8-8V176a8 8 0 0 0-8-8H124A44 44 0 1 1 155.1 92.9Z'))
    g.fillStyle = '#ffc23d'; g.fill(new Path2D('M106 98 151 124 106 150Z')); g.restore()
    g.fillStyle = '#fff4e6'; g.font = fonte(800, 52); g.fillText('Cineminha', 230, 185)
    g.font = fonte(700, 34); g.globalAlpha = .8; g.fillText(`RETROSPECTIVA ${r.ano}`, 90, 330); g.globalAlpha = 1
    g.font = fonte(800, 210); g.fillText(horasTxt(r.ms), 82, 530)
    g.font = fonte(500, 46); g.fillText('juntos na call', 90, 600)
    const nums = [[r.sessoes, 'sessões'], [horasTxt(r.msProj), 'de tela'], [r.titulos.length, 'títulos']]
    nums.forEach(([n, t], i) => { const x = 90 + i * 310; g.font = fonte(800, 64); g.fillText(String(n), x, 720); g.font = fonte(500, 32); g.globalAlpha = .8; g.fillText(t, x, 765); g.globalAlpha = 1 })
    // o que mais passou (capas pelo nosso domínio)
    g.font = fonte(700, 30); g.globalAlpha = .7; g.fillText('O QUE MAIS PASSOU', 90, 880); g.globalAlpha = 1
    const top = r.titulos.slice(0, 3)
    const capas = await Promise.all(top.map(t => t.poster ? carrega('api/filmes?capa=' + encodeURIComponent(t.poster.replace('/poster/small/', '/poster/medium/'))) : null))
    top.forEach((t, i) => {
      const y = 920 + i * 200
      if (capas[i]) { g.save(); g.beginPath(); g.roundRect(90, y, 116, 172, 12); g.clip(); g.drawImage(capas[i], 90, y, 116, 172); g.restore() }
      else { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(90, y, 116, 172, 12); g.fill() }
      g.fillStyle = i ? '#fff4e6' : '#ffc23d'; g.font = fonte(800, 56); g.fillText(String(i + 1), 240, y + 100)
      g.fillStyle = '#fff4e6'; g.font = fonte(700, 46)
      let nome = t.titulo; while (g.measureText(nome).width > 640 && nome.length > 4) nome = nome.slice(0, -2)
      g.fillText(nome === t.titulo ? nome : nome + '…', 310, y + 80)
      g.font = fonte(500, 32); g.globalAlpha = .75; g.fillText([horasTxt(t.ms), t.eps ? `${t.eps} episódios` : '', t.notaSala ? `★ ${t.notaSala} da sala` : ''].filter(Boolean).join(' · '), 310, y + 128); g.globalAlpha = 1
    })
    // quem mais apareceu
    const yP = 1560
    g.font = fonte(700, 30); g.globalAlpha = .7; g.fillText('QUEM MAIS APARECEU', 90, yP); g.globalAlpha = 1
    const gente = r.pessoas.slice(0, 5), fotos = await Promise.all(gente.map(p => person(p.key, p.nome).foto ? carrega(person(p.key, p.nome).foto) : null))
    gente.forEach((p, i) => {
      const x = 90 + i * 186, y = yP + 40
      g.save(); g.beginPath(); g.arc(x + 70, y + 70, 70, 0, Math.PI * 2); g.clip()
      if (fotos[i]) g.drawImage(fotos[i], x, y, 140, 140); else { g.fillStyle = person(p.key, p.nome).cor || '#888'; g.fillRect(x, y, 140, 140) }
      g.restore()
      g.fillStyle = i ? '#fff4e6' : '#ffc23d'; g.font = fonte(700, 30); g.textAlign = 'center'; g.fillText(p.nome.slice(0, 10), x + 70, y + 190)
      g.font = fonte(500, 26); g.globalAlpha = .7; g.fillText(`${p.n} sessões`, x + 70, y + 226); g.globalAlpha = 1; g.textAlign = 'left'
    })
    const blob = await new Promise(ok => c.toBlob(ok, 'image/png'))
    const arq = new File([blob], `cineminha-${r.ano}.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [arq] })) await navigator.share({ files: [arq], title: `Cineminha ${r.ano}` }).catch(() => {})
    else { const a = el('a', { href: URL.createObjectURL(blob), download: arq.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Imagem salva: é só mandar no grupo') }
  } catch (e) { toast('Não deu para gerar a imagem agora') }
  btn.disabled = false
}
async function openDiary() {
  closePops()
  mostraRetro(false)
  $('#diaryList').replaceChildren(...esqueleto(3))
  $('#diaryModal').hidden = false
  const r = await api('sessoes')
  sessCache = r?.list || []
  chamCache = r?.chamadas || []
  const list = sessCache
  const hm = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const dia = t => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
  // o que foi projetado numa sessão da call: título, quanto tempo, quem projetou
  const projs = c => c?.proj?.length ? el('ul', { className: 'diary__proj' }, ...c.proj.slice(0, 6).map(x => el('li', {}, icon(x.k === 'arquivo' ? 'film' : 'monitor'), el('b', { textContent: x.t }), el('span', { textContent: `${x.ms >= 60e3 ? durTxt(x.ms) : 'menos de 1 min'} · por ${x.por}` })))) : ''
  const cast = (pres, txt) => el('div', { className: 'diary__cast' }, ...(pres || []).map(p => pfpImg(p.key, 26, p.nome)), el('span', { textContent: txt }))
  const planned = list.map(s => {
    const r = s.resumo, c = chamCache.find(x => x.sessao === s.id)
    const quando = s.quando || new Date(s.criado).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
    const info = el('div', { className: 'diary__info' },
      el('span', { className: 'diary__when', textContent: r ? quando : `Próxima · ${quando}` }),
      el('h3', { textContent: s.filme || 'Sessão' }, s.ano ? el('small', { textContent: ` ${s.ano}` }) : ''),
      s.diretor ? el('p', { className: 'diary__meta', textContent: `de ${s.diretor}${s.duracao ? ' · ' + s.duracao : ''}` }) : '',
      s.sinopse && !r ? el('p', { className: 'diary__sinopse', textContent: s.sinopse }) : '',
      r ? cast(r.presentes, `${r.duracao || 0} min${r.mensagens ? ` · ${r.mensagens} mensagens` : ''}${r.reacoes ? ` · ${r.reacoes} reações` : ''}`) : '',
      projs(c),
      r?.destaque ? el('blockquote', { className: 'diary__quote' }, el('span', { textContent: `“${r.destaque.texto}”` }), el('cite', { textContent: `${r.destaque.nome} · ${r.destaque.n} reações` })) : '',
      !r ? (() => { const b = el('button', { type: 'button', className: 'btn btn--ghost diary__invite' }, icon('ticket'), el('span', { textContent: 'Convidar' })); b.addEventListener('click', () => openInvite(s)); return b })() : '',
      s.convite && !r ? el('a', { className: 'diary__link', href: '/' + s.convite, textContent: 'Abrir convite' }) : '')
    return { t: r?.fim || s.criado || 0, proxima: !r, node: el('li', { className: 'diary__item' }, s.poster ? el('img', { className: 'diary__poster', src: s.poster, alt: '', loading: 'lazy' }) : el('div', { className: 'diary__poster diary__poster--none' }, icon('film')), info) }
  })
  // sessões da call registradas sozinhas (as que não viraram uma sessão cadastrada)
  const auto = chamCache.filter(c => !c.sessao).map(c => {
    const agora = Date.now() - c.fim < 15 * 60e3
    // reconhecido na projeção (Netflix…): capa, série, episódios e nota; o mais assistido da call manda
    const m = [...c.proj].filter(x => x.m).sort((x, y) => y.ms - x.ms)[0]?.m
    const jg = (c.jogos || []).filter(x => x.ms >= 60e3 && JOGOS[x.j])
    const msVendo = c.proj.reduce((a, x) => a + x.ms, 0), msJogo = jg.reduce((a, x) => a + x.ms, 0)
    // o que mais tomou tempo dá o título: o que passou na tela ou o jogo ("Jogando Uno e Coup")
    const jogoManda = jg.length && msJogo > msVendo
    const titulo = jogoManda ? 'Jogando ' + jg.slice(0, 3).map(x => JOGOS[x.j].nome).join(jg.length > 2 ? ', ' : ' e ').replace(/, ([^,]+)$/, ' e $1') : m?.ti || c.proj[0]?.t || (jg.length ? 'Jogando ' + JOGOS[jg[0].j].nome : 'Só conversa')
    const eps = m?.tp === 'serie' ? [...new Map(c.proj.filter(x => x.m?.ti === m.ti && x.m.e).map(x => [`${x.m.s}:${x.m.e}`, x.m])).values()].sort((x, y) => x.s - y.s || x.e - y.e) : []
    const epTxt = eps.length > 1 ? '' : eps.length ? [...new Set(eps.map(x => x.s))].map(t => `${t ? `T${t} · ` : ''}${eps.filter(x => x.s === t).map(x => 'E' + x.e).join(', ')}`).join(' · ') + (eps.length === 1 && eps[0].ep ? ` · ${eps[0].ep}` : '') : m?.a || ''
    const info = el('div', { className: 'diary__info' },
      el('span', { className: 'diary__when' }, agora ? el('em', { className: 'diary__agora', textContent: 'agora' }) : '', `${dia(c.ini)} · ${hm(c.ini)}–${hm(c.fim)}`),
      el('h3', { textContent: titulo }),
      m ? el('p', { className: 'diary__meta diary__midia' }, m.pl ? el('span', { className: 'diary__plat', innerHTML: (ICONE_PLAT[m.pl] || '') + (NOME_PLAT[m.pl] || '') }) : '', epTxt ? el('span', { textContent: epTxt }) : '', eps.length === 1 && eps[0].en ? el('span', { className: 'diary__nota', innerHTML: `<i>★</i> ${(+eps[0].en).toFixed(1)} episódio` }) : '', m.n ? el('span', { className: 'diary__nota', innerHTML: `<i>★</i> ${(+m.n).toFixed(1)} ${m.tp === 'serie' ? 'série' : 'IMDb'}` }) : '', eps.length > 1 ? '' : notaSala(c, m.ti, eps[0])) : '',
      // vários episódios na mesma call: cada um com a sua nota (IMDb do episódio e estrelas da sala)
      eps.length > 1 ? el('ul', { className: 'diary__eps' }, ...eps.map(x => el('li', {}, el('b', { textContent: `${x.s ? 'T' + x.s : ''}E${x.e}` }), x.ep ? el('span', { className: 'diary__epnome', textContent: x.ep }) : '', x.en ? el('span', { className: 'diary__nota', innerHTML: `<i>★</i> ${(+x.en).toFixed(1)} IMDb` }) : '', notaSala(c, m.ti, x)))) : '',
      m?.tp === 'serie' ? (() => { const b = el('button', { type: 'button', className: 'diary__serie' }, el('span', { innerHTML: ESTRELA }), el('span', { textContent: 'Notas da série' }), icon('chevron-right')); b.addEventListener('click', () => mostraSeries(true, m.ti)); return b })() : '',
      tempoDaCall(c, jg, msVendo, m),
      cast(c.presentes, durTxt(c.fim - c.ini)),
      c.proj.length > 1 || (c.proj[0] && c.proj[0].ms >= 60e3) ? projs(c) : '')
    const capa = jogoManda || (!m?.p && jg.length) ? capaJogo(jg[0].j) : m?.p ? el('img', { className: 'diary__poster', src: m.p.replace('/poster/small/', '/poster/medium/'), alt: '', loading: 'lazy' }) : el('div', { className: 'diary__poster diary__poster--none' }, icon(c.proj[0]?.k === 'arquivo' ? 'film' : c.proj.length ? 'monitor' : 'users'))
    return { t: c.ini, node: el('li', { className: 'diary__item diary__item--auto' }, capa, info) }
  })
  const proximas = planned.filter(x => x.proxima), vistas = [...planned.filter(x => !x.proxima), ...auto].sort((a, b) => b.t - a.t)
  if (!proximas.length && !vistas.length) return $('#diaryList').replaceChildren(el('li', { className: 'diary__empty', textContent: 'Nada ainda. Cada sessão da call entra aqui sozinha, com o que foi projetado e quem estava.' }))
  $('#diaryList').replaceChildren(
    ...(proximas.length ? [el('li', { className: 'diary__sec', textContent: 'Próximas' }), ...proximas.map(x => (x.node.classList.add('diary__item--proxima'), x.node))] : []),
    ...(vistas.length ? porMes(vistas) : []))
}
$('#btnDiary').addEventListener('click', openDiary)
/* ---------- Barra lateral (como o Discord): salas de cinema (calls), chats de texto e o seu perfil ----------
   As salas de cinema são os canais de voz: cada uma é uma call P2P separada, e dá para ver quem está em cada.
   Os chats são canais de texto que não dependem da call (histórico no servidor; quem está na mesma call
   recebe na hora, os outros a cada poucos segundos). "Conversa da sala" é o chat da call em que você está. */
let chatCh = '', textos = [], textoPoll = 0, textoUltimo = 0
const textoR = new Map(), naoLidas = new Map()
const chatR = () => chatCh ? textoR.get(chatCh) || roomId : roomId
const rascunhos = new Map()
function guardarTexto(){
  setTyping(false)
  const campo=$('#chatInput')
  if(campo.value)rascunhos.set(chatR(),campo.value)
  else rascunhos.delete(chatR())
  campo.value=''
}
function chatChegou(m) {
  if (m.edita != null || m.apaga) return aplicaEdicao(m, peers.get(m.from)?.key)
  const ch = typeof m.ch === 'string' ? m.ch.slice(0, 30) : ''
  if (m.key !== me.key && mencionaMe(m.text)) avisaMencao(m, ch)
  if (ch === chatCh) return addMsg(m)
  naoLidas.set(ch, (naoLidas.get(ch) || 0) + 1)
  if (!ch && !m.sys) { sfx('chat', m.key); showBubble(m) } // a conversa da call continua aparecendo nos bonecos
  renderLateral()
}
async function abreChat(ch, grande) {
  if(ch && cotas().redis>=100)return toast('Sem Redis, use a conversa da sala.')
  if (grande) chatGrande(true)
  if (ch === chatCh && messages.length) { if(!chatVisible())setChat(true); renderLateral(); fechaLateral(); return }
  if (ch && !textoR.has(ch)) textoR.set(ch, 'x' + (await sha('texto:' + roomPw + ':' + ch)).slice(0, 40))
  guardarTexto()
  chatCh = ch; naoLidas.delete(ch); mencoes.delete(ch)
  $('#chatInput').value=rascunhos.get(chatR())||''
  clearInterval(textoPoll); textoPoll = 0
  clearChat()
  const t = textos.find(x => x.id === ch)
  $('#chat .chat__head h2').textContent = ch ? t?.nome || ch : 'Conversa da sala'
  setIcon($('#chat .chat__head svg'), ch ? 'hash' : 'volume-2')
  $('#chatInput').placeholder = ch ? `Conversar em #${t?.nome || ch}` : 'Mensagem para a sala'
  $('#chat').classList.remove('troca'); void $('#chat').offsetWidth; $('#chat').classList.add('troca')
  await loadHistory()
  if (chatCh!==ch) return
  textoUltimo = Math.max(0, ...messages.map(m => m.ts || 0))
  let ultima=Date.now(), vazias=0, buscando=false
  if (ch) textoPoll = setInterval(async () => {
    const intervalo=document.hidden || !chatVisible() ? 30000 : vazias>=4 ? 15000 : 5000
    if(buscando || Date.now()-ultima<intervalo-200)return
    buscando=true
    ultima=Date.now()
    const r = await api(`chat?novas=1&r=${chatR()}&desde=${textoUltimo + 1}`)
    buscando=false
    if (chatCh !== ch) return
    vazias=r?.list?.length ? 0 : vazias+1
    for (const m of r?.list || []) { if (!seen.has(m.id) && m.key !== me.key && mencionaMe(m.text)) avisaMencao(m, ch); addMsg(m); textoUltimo = Math.max(textoUltimo, m.ts || 0) }
  }, 5000)
  if (!chatVisible()) setChat(true)
  renderLateral(); fechaLateral(); renderChatCanais()
}
// Chat grande (duplo clique no chat na lateral ou no título do chat): o histórico ocupa a tela; Esc volta
function chatGrande(on = !$('#chat').classList.contains('chat--grande')) {
  $('#chat').classList.toggle('chat--grande', on)
  document.body.classList.toggle('chat-grande-on', on)
  if (on) { (imersivo() ? theater : document.body).append($('#chatFundo') || el('div', { id: 'chatFundo', className: 'chat-fundo', onclick: () => chatGrande(false) })); $('#chatInput').focus() }
  else $('#chatFundo')?.remove()
  listEl.scrollTop = listEl.scrollHeight
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#chat').classList.contains('chat--grande')) chatGrande(false) })
// No próprio painel do chat: o título vira um seletor de chats
function renderChatCanais() {
  const h = $('#chat .chat__head')
  let b = h.querySelector('.chat__trocar:not(.conversa-lupa)')
  if (!b) {
    b = el('button', { type: 'button', className: 'chat__trocar', title: 'Trocar de chat', ariaExpanded: 'false' }, icon('chevron-down'))
    const g = el('button', { type: 'button', className: 'chat__trocar', title: 'Chat grande (duplo clique no título)' }, icon('maximize-2'))
    g.addEventListener('click', () => chatGrande())
    h.querySelector('h2').addEventListener('dblclick', () => chatGrande())
    h.querySelector('h2').addEventListener('click', () => b.click())
    b.addEventListener('click', () => {
      const aberto = h.querySelector('.chat__canais')
      if (aberto) return aberto.remove()
      const it = (id, nome, ic) => { const x = el('button', { type: 'button', className: chatCh === id ? 'on' : '' }, icon(ic), el('span', { textContent: nome }), naoLidas.get(id) ? el('b', { className: 'lat-badge', textContent: naoLidas.get(id) }) : ''); x.addEventListener('click', () => { m.remove(); abreChat(id) }); return x }
      const novo = el('button', { type: 'button', className: 'chat__canais-novo' }, icon('plus'), el('span', { textContent: 'Novo chat' }))
      novo.addEventListener('click', () => { m.remove(); abreLateral(); setTimeout(() => painel.querySelectorAll('.lateral__mais')[1]?.click(), 50) })
      const m = el('div', { className: 'chat__canais' }, it('', 'conversa-da-sala', 'volume-2'), ...textos.map(t => it(t.id, t.nome, 'hash')), novo)
      h.append(m)
    })
    h.append(g, b)
  }
}
async function loadTextos() {
  if (!roomPw) return
  const r = await api('sala', { method: 'POST', body: { op: 'textos', pw: roomPw } })
  if (Array.isArray(r?.textos)) { textos = r.textos; renderLateral() }
}

// Lateral = trilho fino sempre à mostra (salas em círculos, chats, projetar, mic, som e você) +
// painel completo que abre por cima ao clicar no trilho (e fecha ao clicar fora).
const lateral = el('nav', { className: 'lateral', ariaLabel: 'Salas e chats' })
const rail = el('div', { className: 'lat-rail' }), painel = el('div', { className: 'lat-painel', id:'painelSalas' })
lateral.append(rail, painel)
document.body.append(lateral, el('div', { className: 'lateral__fundo', onclick: () => fechaLateral() }))
const menuSalas = el('button',{type:'button',className:'rail-b rail-menu',ariaLabel:'Abrir menu de salas'},
  icon('menu'),el('span',{textContent:'Menu'}),icon('chevron-right'))
const botoesMenu=[menuSalas,$('#btnLateral')]
for(const botao of botoesMenu){
  botao.setAttribute('aria-controls',painel.id)
  botao.setAttribute('aria-expanded','false')
}
function mostrarLateral(aberta){
  document.body.classList.toggle('lateral-aberta',aberta)
  for(const botao of botoesMenu)botao.setAttribute('aria-expanded',String(aberta))
  menuSalas.ariaLabel=aberta?'Fechar menu de salas':'Abrir menu de salas'
  if(aberta)renderLateral()
  else if(painel.contains(document.activeElement))botoesMenu.find(b=>b.offsetWidth)?.focus({preventScroll:true})
}
const abreLateral=()=>mostrarLateral(true)
const fechaLateral=()=>mostrarLateral(false)
const alternarLateral=()=>mostrarLateral(!document.body.classList.contains('lateral-aberta'))
const atalhosClube=[
  ['store','Loja',()=>clube.abrir('Loja')],
  ['trophy','Conquistas',()=>clube.abrir('Conquistas')],
  ['paw-print','Pets',()=>clube.abrir('Pets')],
  ['shirt','Meu visual',()=>clube.abrir('Visual')]
].map(([icone,nome,abrir])=>({icone,nome,acao:()=>{fechaLateral();abrir()}}))
rail.addEventListener('click', e => {
  if (e.target.closest('.rail-logo') && !e.shiftKey && jogos[foco]?.espiar?.()) return
  if (!e.target.closest('[data-direto]')) alternarLateral()
})
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('lateral-aberta')) fechaLateral() })
// o "Projetar" (com o menu de tela/arquivo/YouTube) mora na lateral fora da tela cheia; em tela cheia volta para a barra
// Troca o conteúdo só se o HTML mudou (tempos que andam sozinhos não contam). Antes a lateral era
// recriada inteira a cada 10 s: as fotos recarregavam e as animações de entrada rodavam de novo (piscava).
function trocaSeMudou(alvo, filhos, antes) {
  const tmp = document.createElement('div')
  tmp.append(...filhos.filter(x => x !== '' && x != null))
  const sig = tmp.innerHTML.replace(/(<i class="tempo-vivo[^>]*>)[^<]*/g, '$1').replace(/ · call há [^·"]*/g, '')
  if (alvo._sig === sig && alvo.childNodes.length) { antes?.(); return false }
  alvo._sig = sig
  alvo.replaceChildren(...tmp.childNodes)
  return true
}
const projCasa = document.createComment('projetar'), projSlot = el('div', { className: 'lat-proj' })
function moveProjetar() {
  const w = $('#btnShare')?.closest('.popwrap'), dentro = !imersivo() && document.body.classList.contains('com-lateral') && innerWidth >= 1000
  if (!w) return
  if (dentro && !projSlot.contains(w)) { w.before(projCasa); projSlot.append(w, $('#btnTrocar')) }
  else if (!dentro && projSlot.contains(w)) { projCasa.replaceWith(w); w.after($('#btnTrocar')) }
}
addEventListener('resize', () => moveProjetar())
const secao = (titulo, onMais, dica) => {
  const h = el('div', { className: 'lateral__sec' }, el('span', { textContent: titulo }))
  if (onMais) { const b = el('button', { type: 'button', className: 'lateral__mais', title: dica, ariaLabel: dica }, icon('plus')); b.addEventListener('click', onMais); h.append(b) }
  return h
}
// criar sala ou chat: um campo aparece no lugar, Enter cria (a lateral não se redesenha enquanto você digita)
function criaInline(onde, ph, fn) {
  painel.querySelector('.lateral__novo')?.remove()
  const inp = el('input', { maxLength: 30, placeholder: ph })
  const f = el('form', { className: 'lateral__novo' }, inp, el('small', { textContent: 'Enter cria · Esc cancela' }))
  f.addEventListener('submit', async e => { e.preventDefault(); const v = inp.value.trim(); f.remove(); if (v) await fn(v); renderLateral() })
  inp.addEventListener('keydown', e => { if (e.key === 'Escape') { f.remove(); renderLateral() } })
  inp.addEventListener('blur', () => setTimeout(() => { if (f.isConnected && !inp.value.trim()) { f.remove(); renderLateral() } }, 200))
  onde.after(f); inp.focus()
}
function estadoDe(key) {
  if (key === me.key) return { soJogar: me.soJogar, muted: me.muted, deaf: me.deaf, speaking: me.speaking, proj: !!myShare }
  for (const [id, p] of peers) if (p.key === key) return { soJogar: p.soJogar, muted: p.muted, deaf: p.deaf, away: p.away, speaking: p.speaking, proj: tiles.has(id) }
  return {}
}
const iniciais = n => String(n || '?').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase()
function renderLateral() {
  if (!me.key) return
  moveProjetar()
  if (painel.querySelector('.lateral__novo input') === document.activeElement) return // criando algo: não apaga o campo
  const salas = ordena([...canais], prefs.ordemSalas)
  if (!salas.some(c => c.id === canal)) salas.push({ id: canal, nome: canalNome(canal), pres: [] })
  const textosOrd = ordena([...textos], prefs.ordemChats)
  const aqui = new Map([...srvPres,[me.key, me.name], ...[...peers.values()].filter(p => p.key).map(p => [p.key, p.name])])
  const gente = c => c.id === canal ? [...aqui].map(([key, name]) => ({ key, name })) : (c.pres || []).filter(p => p.key !== me.key)
  const totalNaoLidas = [...naoLidas.values()].reduce((a, n) => a + n, 0)
  // ---------- trilho ----------
  const bolinha = (conteudo, cls, dica, fn, direto) => {
    const b = el('button', { type: 'button', className: 'rail-b ' + (cls || ''), title: dica, ariaLabel: dica }, ...[].concat(conteudo))
    if (direto) b.dataset.direto = '1'
    if (fn) b.addEventListener('click', fn)
    return b
  }
  const mic = bolinha(icon(me.muted ? 'mic-off' : 'mic'), me.muted ? 'off' : '', me.muted ? 'Ligar microfone (M)' : 'Mutar (M) · botão direito: voz e áudio', () => $('#btnMic').click(), true)
  mic.classList.add('rail-voz')
  const som = bolinha(icon(me.deaf ? 'headphone-off' : 'headphones'), me.deaf ? 'off' : '', me.deaf ? 'Ligar o som (D)' : 'Cortar o som (D) · botão direito: voz e áudio', () => $('#btnDeaf').click(), true)
  som.classList.add("rail-voz")
  for (const b of [mic, som]) b.addEventListener('contextmenu', e => { e.preventDefault(); openAudioMenu(b, e.clientX, e.clientY) })
  const mudouTrilho=trocaSeMudou(rail, [
    bolinha(el('img', { src: 'assets/icon.svg', alt: '' }), 'rail-logo', 'Abrir salas e chats'),
    el('i', { className: 'rail-sep' }),
    ...salas.map(c => {
      const n = gente(c).length, atual = c.id === canal
      const rostos = gente(c).slice(0, 4)
      const miolo = rostos.length ? el('span', { className: 'rail-rostos rail-rostos--' + rostos.length }, ...rostos.map(p => pfpImg(p.key, rostos.length === 1 ? 46 : 22, p.name))) : emojiDe(c.nome)[0] ? el('span', { className: 'rail-emoji', textContent: emojiDe(c.nome)[0] }) : icon('armchair')
      const b = bolinha([miolo, n > 4 ? el('b', { className: 'rail-n', textContent: '+' + (n - 4) }) : ''], 'rail-sala' + (atual ? ' on' : '') + (atual && tiles.size ? ' aovivo' : '') + (rostos.length ? ' cheia' : ''), `${c.nome}${n ? ` · ${gente(c).map(p => p.name || person(p.key).nome).join(', ')}` : ' · vazia'}${(atual ? callIni || entrouEm : n && c.callIni) ? ` · call há ${durTxt(Date.now() - (atual ? callIni || entrouEm : c.callIni))}` : ''}${atual ? ' · você está aqui' : ''}`, () => { if (atual) alternarLateral(); else switchCanal(c.id) }, true)
      b.dataset.nome = c.nome
      return b
    }),
    el('i', { className: 'rail-sep' }),
    bolinha([icon('message-square'), mencoes.size ? el('b', { className: 'rail-n rail-n--mencao', textContent: '@' }) : totalNaoLidas ? el('b', { className: 'rail-n rail-n--vermelho', textContent: totalNaoLidas > 99 ? '99+' : totalNaoLidas }) : ''], '', mencoes.size ? 'Chats · te marcaram' : 'Chats'),
    (() => { const b = bolinha(icon('ticket'), 'rail-convite', 'Convidar: copia o link · botão direito: personalizar', () => $('#btnInvite').click(), true); b.addEventListener('contextmenu', e => { e.preventDefault(); $('#btnInviteDetails').click() }); return b })(),
    bolinha(icon(myShare ? 'monitor-off' : 'projector'), 'rail-proj' + (myShare ? ' ativo' : ''), myShare ? 'Parar de projetar' : 'Projetar (tela, arquivo ou YouTube)', myShare ? () => stopShare() : null, !!myShare),
    el('i', { className: 'rail-sep' }),
    ...atalhosClube.slice(0,2).map(({icone,nome,acao})=>bolinha(icon(icone),'rail-'+icone,nome,acao,true)),
    el('span', { className: 'rail-grow' }),
    me.soJogar ? bolinha(icon('gamepad-2'), 'rail-jogos', 'Só jogar · Abrir jogos', () => $('#btnJogo').click(), true) : mic, som,
    bolinha(icon(me.soJogar ? 'log-out' : 'phone-off'), 'rail-sair', me.soJogar ? 'Sair da sala' : 'Sair da call', sairDaCall, true),
    bolinha(pfpImg(me.key, 36, me.name), 'rail-eu' + (me.speaking ? ' fala' : ''), `${me.name} · conta, configurações e sair`, e => menuPerfil(e.currentTarget), true)])
  if(mudouTrilho)rail.querySelector('.rail-logo').after(menuSalas)
  if (!document.body.classList.contains('lateral-aberta')) { painel._sig = null; if (!projSlot.isConnected) painel.append(projSlot); return } // o menu de projetar precisa continuar na página
  // ---------- painel ----------
  const projAntes = projSlot.parentNode, projProx = projSlot.nextSibling
  const linhaSala = c => {
    const atual = c.id === canal, ativo = atual && tiles.size
    const b = el('button', { type: 'button', className: 'lat-sala' + (atual ? ' on' : ''), title: (atual ? 'Você está nesta sala' : `Entrar em ${c.nome}`) + (c.id ? ' · botão direito: renomear ou apagar' : '') },
      icon(ativo ? 'projector' : 'volume-2'), el('span', { textContent: c.nome }), ativo ? el('em', { className: 'lat-aovivo', textContent: 'AO VIVO' }) : '',
      (atual || gente(c).length) && (atual ? callIni || entrouEm : c.callIni) ? tempoVivo(atual ? callIni || entrouEm : c.callIni, 'lat-tempo') : '')
    b.addEventListener('click', () => { if (!atual) switchCanal(c.id) })
    if (c.id) b.addEventListener('contextmenu', e => { e.preventDefault(); menuItemLateral(e, 'canal', c) })
    const lista = el('ul', { className: 'lat-gente' }, ...gente(c).map(p => {
      const st = atual ? estadoDe(p.key) : {}
      const li = el('li', { className: (st.speaking ? 'fala' : '') + (atual ? '' : ' longe'), title: p.name || person(p.key).nome },
        el('span', { className: 'lat-rosto' }, pfpImg(p.key, 24, p.name)), el('span', { className: 'lat-nome', textContent: p.name || person(p.key).nome }),
        st.proj ? el('em', { className: 'lat-tag', textContent: 'TELA' }) : '',
        tempoVivo(atual ? desdeSrv.get(p.key) || (p.key === me.key ? entrouEm : 0) : p.desde, 'lat-tempo'),
        st.soJogar ? el('span', { className: 'lat-ic', title: 'Só jogar' }, icon('gamepad-2')) : st.muted ? el('span', { className: 'lat-ic' }, icon('mic-off')) : '', st.deaf ? el('span', { className: 'lat-ic' }, icon('headphone-off')) : '',
        prefs.pmute[p.key] ? el('span', { className: 'lat-ic lat-ic--calado', title: 'Silenciado por você' }, icon('volume-x')) : '')
      if (atual) {
        li.dataset.key = p.key
        li.addEventListener('click', () => cartaoPessoa(p.key, li))
        li.addEventListener('contextmenu', e => { e.preventDefault(); cartaoPessoa(p.key, li, true) })
      }
      if (me.key === 'kellyson') pessoaArrastavel(li, p, atual ? roomId : c.r, c.id)
      return li
    }))
    return recebePessoa(arrastavel(el('div', { className: 'lat-bloco' }, b, atual ? projSlot : '', lista), 'ordemSalas', c.id), c)
  }
  const linhaChat = (id, nome, ic) => {
    const n = naoLidas.get(id) || 0, marcado = mencoes.get(id)
    const b = el('button', { type: 'button', className: 'lat-chat' + (chatCh === id ? ' on' : '') + (n || marcado ? ' novo' : ''), title: 'Duplo clique: abrir o chat grande' }, icon(ic), el('span', { textContent: nome }), marcado ? el('b', { className: 'lat-badge lat-badge--mencao', textContent: '@' }) : n ? el('b', { className: 'lat-badge', textContent: n > 99 ? '99+' : n }) : '')
    b.addEventListener('click', () => abreChat(id))
    b.addEventListener('dblclick', () => abreChat(id, true))
    const t = textos.find(x => x.id === id)
    if (t && !t.fixo) b.addEventListener('contextmenu', e => { e.preventDefault(); menuItemLateral(e, 'texto', t) })
    return id ? arrastavel(b, 'ordemChats', id) : b
  }
  const secSalas = secao('Salas de cinema', e => criaInline(e.currentTarget.parentElement, 'nome da sala', async nome => {
    const r = await api('sala', { method: 'POST', body: { op: 'canal-novo', pw: roomPw, nome, key: me.key } })
    if (!r?.canal) return toast('Não consegui criar a sala.')
    canais.push({ ...r.canal, pres: [] }); toast(`Sala “${r.canal.nome}” criada`); switchCanal(r.canal.id)
  }), 'Criar sala de cinema')
  const secChats = secao('Chats', e => criaInline(e.currentTarget.parentElement, 'nome-do-chat', async nome => {
    const r = await api('sala', { method: 'POST', body: { op: 'texto-novo', pw: roomPw, nome, key: me.key } })
    if (!r?.texto) return toast('Não consegui criar o chat.')
    if (!textos.some(t => t.id === r.texto.id)) textos.push(r.texto)
    toast(`Chat #${r.texto.nome} criado`); abreChat(r.texto.id)
  }), 'Criar chat')
  const euRosto = el('button', { type: 'button', className: 'lat-rosto lat-rosto--b' + (me.speaking ? ' fala' : ''), title: 'Conta, configurações e sair' }, pfpImg(me.key, 32, me.name))
  euRosto.addEventListener('click', e => menuPerfil(e.currentTarget))
  const eu = el('div', { className: 'lat-eu' },
    euRosto,
    el('div', { className: 'lat-eu__txt' }, el('b', { textContent: me.name }), el('small', { textContent: me.soJogar ? 'Só jogar · ' + canalNome(canal) : `🔊 ${canalNome(canal)}` })),
    ...[['btnMic', me.muted ? 'mic-off' : 'mic', me.muted ? 'Ligar microfone' : 'Mutar', me.muted], ['btnDeaf', me.deaf ? 'headphone-off' : 'headphones', me.deaf ? 'Ligar o som' : 'Cortar o som', me.deaf]].filter(([alvo]) => !me.soJogar || alvo !== 'btnMic').map(([alvo, ic, t, vermelho]) => {
      const b = el('button', { type: 'button', className: 'lat-eu__b' + (vermelho ? ' off' : ''), title: t + ' · botão direito: voz e áudio', ariaLabel: t }, icon(ic))
      b.addEventListener('click', () => $('#' + alvo)?.click())
      b.addEventListener('contextmenu', e => { e.preventDefault(); openAudioMenu(b, e.clientX, e.clientY) })
      return b
    }),
    (() => { const b = el('button', { type: 'button', className: 'lat-eu__b', title: 'Configurações', ariaLabel: 'Configurações' }, icon('settings')); b.addEventListener('click', () => abreAjustes()); return b })())
  trocaSeMudou(painel, [
    el('header', { className: 'lateral__topo' }, el('img', { src: 'assets/icon.svg', alt: '' }), el('b', { textContent: CFG.nome || 'Cineminha' }),
      (() => { const b = el('button', { type: 'button', className: 'lateral__ic', title: 'Convidar (copia o link) · botão direito: personalizar' }, icon('ticket')); b.addEventListener('click', () => $('#btnInvite').click()); b.addEventListener('contextmenu', e => { e.preventDefault(); fechaLateral(); $('#btnInviteDetails').click() }); return b })(),
      (() => { const b = el('button', { type: 'button', className: 'lateral__ic', title: 'Diário de sessões' }, icon('book-open')); b.addEventListener('click', () => { fechaLateral(); openDiary() }); return b })(),
      (() => { const b = el('button', { type: 'button', className: 'lateral__ic', title: 'Fechar (Esc)' }, icon('chevron-left')); b.addEventListener('click', fechaLateral); return b })()),
    el('div', { className: 'lateral__corpo' },
      el('div',{className:'lat-clube'},
        el('div',{},el('b',{textContent:'Clube da Pipoca'}),el('span',{className:'clube-saldo valor'},clube.moeda(),String(clube.saldo()))),
        ...atalhosClube.map(({icone,nome,acao})=>el('button',{type:'button',onclick:acao},icon(icone),nome))),
      secSalas, ...salas.map(linhaSala),
      secChats, linhaChat('', 'conversa-da-sala', 'volume-2'), ...textosOrd.map(t => linhaChat(t.id, t.nome, 'hash'))),
    eu], () => { if (projAntes && painel.contains(projAntes)) projAntes.insertBefore(projSlot, projProx?.parentNode === projAntes ? projProx : null) })
}
/* Prévia de links no chat (YouTube, IMDb, Letterboxd): capa, título e descrição num cartão */
const SITES_PREVIA = /^https:\/\/(?:www\.|m\.)?(youtube\.com|youtu\.be|music\.youtube\.com|imdb\.com|letterboxd\.com|boxd\.it)\/\S+/i
const linkComPrevia = t => t.split(/\s+/).find(w => SITES_PREVIA.test(w))?.replace(/[)\].,!?]+$/, '')
const previas = new Map()
function previaLink(url) {
  const card = el('a', { className: 'msg__prev msg__prev--carregando', href: url, target: '_blank', rel: 'noopener noreferrer' }, el('span', { className: 'esq msg__prev-img' }), el('span', { className: 'msg__prev-txt' }, el('i', { className: 'esq esq--l1' }), el('i', { className: 'esq esq--l2' })))
  if (!previas.has(url)) previas.set(url, api('filmes?link=' + encodeURIComponent(url)).then(r => r?.prev || null).catch(() => null))
  previas.get(url).then(p => {
    if (!p) return card.remove()
    card.classList.remove('msg__prev--carregando')
    card.replaceChildren(
      p.img ? el('img', { className: 'msg__prev-img', src: p.img, alt: '', loading: 'lazy' }) : '',
      el('span', { className: 'msg__prev-txt' }, el('small', { textContent: p.site }), el('b', { textContent: p.titulo }), p.desc ? el('span', { textContent: p.desc }) : ''))
    card.classList.toggle('msg__prev--yt', p.site === 'YouTube')
  })
  return card
}
/* ---------- Editar e apagar a própria mensagem ----------
   Muda na hora para quem está na call (P2P) e no histórico do servidor (para quem chegar depois). */
function aplicaEdicao(d, quem) {
  const m = messages.find(x => x.id === d.id)
  if (!m || (quem && m.key !== quem)) return
  const li = msgEls.get(d.id)
  if (d.apaga) {
    messages.splice(messages.indexOf(m), 1); msgEls.delete(d.id)
    if (li) { li.classList.add('msg--sumindo'); setTimeout(() => {const next=li.nextElementSibling;li.remove();regroup(next);painelChat.atualizar()}, 260) }
    return
  }
  m.text = String(d.edita).slice(0, 500); m.ed = Date.now(); painelChat.atualizar()
  if (li) {
    const line = li.querySelector('.msg__line'), velho = line?.querySelector('.msg__text')
    velho?.replaceWith(textoComMencoes(m.text))
    if (line && !line.querySelector('.msg__editada')) line.append(el('small', { className: 'msg__editada', textContent: '(editada)' }))
  }
}
function editarMsg(m) {
  const li = msgEls.get(m.id), alvo = li?.querySelector('.msg__text')
  if (!alvo) return
  const inp = el('textarea', { className: 'msg__editar', value: m.text, maxLength: 500, rows: 1 })
  const dica = el('small', { className: 'msg__editar-dica', textContent: 'Enter salva · Esc cancela' })
  alvo.replaceWith(inp); inp.after(dica)
  inp.style.height = inp.scrollHeight + 'px'; inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length)
  const volta = () => { inp.replaceWith(textoComMencoes(m.text)); dica.remove() }
  inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = inp.scrollHeight + 'px' })
  inp.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); volta() }
    else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const t = inp.value.trim()
      if (!t || t === m.text) return volta()
      volta(); aplicaEdicao({ id: m.id, edita: t })
      actions?.chat.send({ id: m.id, edita: t, key: me.key, text: '', ts: Date.now() })
      api('chat', { method: 'POST', body: { r: chatR(), edita: { id: m.id, key: me.key, text: t } } })
    }
  })
  inp.addEventListener('blur', () => setTimeout(() => { if (inp.isConnected) volta() }, 150))
}
function apagarMsg(m, botao) {
  // primeiro clique arma, o segundo apaga (sem janelinha de confirmação)
  if (!botao.classList.contains('armado')) { botao.classList.add('armado'); botao.title = 'Clique de novo para apagar'; setTimeout(() => { botao.classList.remove('armado'); botao.title = 'Apagar' }, 2500); return }
  aplicaEdicao({ id: m.id, apaga: 1 })
  actions?.chat.send({ id: m.id, apaga: 1, key: me.key, text: '', ts: Date.now() })
  api('chat', { method: 'POST', body: { r: chatR(), apaga: { id: m.id, key: me.key } } })
}

/* ---------- Menções com @ ----------
   "@Nome" (ou @todos) no chat: a mensagem fica destacada para quem foi marcado, toca um som, acende o
   chat na lateral com um "@" e, se a aba estiver em segundo plano, o título pisca. Digitar @ sugere nomes. */
const nomesMencao = () => [...new Map([...PEOPLE.filter(p => !p.ausente).map(p => [p.nome, p.id]), ...[...peers.values()].filter(p => p.name).map(p => [p.name, p.key])]).keys()]
const reEsc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const mencionaMe = t => !!t && me.name && (new RegExp(`(^|\\s)@(${reEsc(me.name)}|todos|everyone)(?![\\wÀ-ú])`, 'i')).test(t)
function textoComMencoes(t) {
  const span = el('span', { className: 'msg__text' })
  const nomes = nomesMencao().sort((a, b) => b.length - a.length).map(reEsc)
  if (!t.includes('@') || !nomes.length) { span.textContent = t; return span }
  const re = new RegExp(`@(${[...nomes, 'todos', 'everyone'].join('|')})(?![\\wÀ-ú])`, 'gi')
  let i = 0
  for (const x of t.matchAll(re)) {
    if (x.index > i) span.append(t.slice(i, x.index))
    span.append(el('b', { className: 'mencao' + (x[1].toLowerCase() === me.name?.toLowerCase() || /^(todos|everyone)$/i.test(x[1]) ? ' mencao--eu' : ''), textContent: x[0] }))
    i = x.index + x[0].length
  }
  if (i < t.length) span.append(t.slice(i))
  return span
}
const mencoes = new Map() // chat → marcado e ainda não viu
let tituloPisca = 0
function avisaMencao(m, ch) {
  sfx('chat', m.key)
  if (ch !== chatCh || document.hidden) { mencoes.set(ch, true); toast(`${m.name || 'Alguém'} te marcou${ch ? ` em #${textos.find(t => t.id === ch)?.nome || ch}` : ''}`, 4000) }
  if (document.hidden && !tituloPisca) {
    const orig = document.title
    tituloPisca = setInterval(() => { document.title = document.title === orig ? `(@) ${m.name || 'Alguém'} te marcou` : orig }, 1200)
    addEventListener('focus', function volta() { clearInterval(tituloPisca); tituloPisca = 0; document.title = orig; removeEventListener('focus', volta) })
  }
  renderLateral()
}
// sugestões ao digitar @
const sugMencao = el('div', { className: 'sug-mencao', hidden: true })
$('#chatForm').append(sugMencao)
let sugIdx = 0
function atualizaSug() {
  const inp = $('#chatInput'), antes = inp.value.slice(0, inp.selectionStart), x = antes.match(/(^|\s)@([\wÀ-ú]*)$/)
  if (!x) { sugMencao.hidden = true; return }
  const q = x[2].toLowerCase(), lista = [...nomesMencao().filter(n => n !== me.name && n.toLowerCase().startsWith(q)), ...('todos'.startsWith(q) ? ['todos'] : [])].slice(0, 6)
  if (!lista.length) { sugMencao.hidden = true; return }
  sugIdx = Math.min(sugIdx, lista.length - 1)
  sugMencao.replaceChildren(...lista.map((n, i) => {
    const key = PEOPLE.find(p => p.nome === n)?.id || [...peers.values()].find(p => p.name === n)?.key
    const b = el('button', { type: 'button', className: i === sugIdx ? 'on' : '' }, n === 'todos' ? el('span', { className: 'sug-mencao__todos', textContent: '@' }) : pfpImg(key, 22, n), el('span', { textContent: n === 'todos' ? 'todos (avisa a sala)' : n }))
    b.addEventListener('pointerdown', e => { e.preventDefault(); escolheSug(n) })
    return b
  }))
  sugMencao.hidden = false
}
function escolheSug(n) {
  const inp = $('#chatInput'), pos = inp.selectionStart, antes = inp.value.slice(0, pos).replace(/@([\wÀ-ú]*)$/, `@${n} `)
  inp.value = antes + inp.value.slice(pos); inp.setSelectionRange(antes.length, antes.length)
  sugMencao.hidden = true; sugIdx = 0; inp.focus()
}
$('#chatInput').addEventListener('input', () => { sugIdx = 0; atualizaSug() })
$('#chatInput').addEventListener('keydown', e => {
  if (sugMencao.hidden) return
  const bs = [...sugMencao.querySelectorAll('button')]
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; atualizaSug() }
  else if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); bs[sugIdx]?.dispatchEvent(new PointerEvent('pointerdown')) }
  else if (e.key === 'Escape') sugMencao.hidden = true
}, true)
$('#chatInput').addEventListener('blur', () => setTimeout(() => { sugMencao.hidden = true }, 150))

/* Botão direito numa sala ou chat criado por alguém: renomear ou apagar (quem criou ou o admin) */
function menuItemLateral(e, tipo, item) {
  document.querySelector('.perfil-menu')?.remove()
  const pode = !!admTok || (item.por && item.por === me.key)
  const nomeTipo = tipo === 'canal' ? 'sala' : 'chat'
  const acao = (op, extra) => api('sala', { method: 'POST', body: { op: `${tipo}-${op}`, pw: roomPw, tok: admTok || '', key: me.key, id: item.id, ...extra } })
  const it = (ic, txt, fn, cls) => { const b = el('button', { type: 'button', className: cls || '', disabled: !pode }, icon(ic), el('span', { textContent: txt })); b.addEventListener('click', () => fn(b)); return b }
  const m = el('div', { className: 'perfil-menu', role: 'menu' },
    el('header', {}, el('div', {}, el('b', { textContent: (tipo === 'texto' ? '# ' : '') + item.nome }), el('small', { textContent: pode ? (item.por === me.key ? `você criou este ${nomeTipo}` : 'você é admin') : `só quem criou${item.por ? ` (${person(item.por).nome})` : ''} ou o admin mexe` }))),
    it('pencil', 'Renomear', () => {
      const inp = el('input', { className: 'perfil-menu__input', value: item.nome, maxLength: 32 })
      m.querySelector('header').after(inp); inp.focus(); inp.select()
      inp.addEventListener('keydown', async ev => {
        if (ev.key === 'Escape') m.remove()
        if (ev.key !== 'Enter' || !inp.value.trim()) return
        const r = await acao('renomear', { nome: inp.value.trim() })
        if (!r?.ok) return toast(r?.error || 'Não deu para renomear')
        item.nome = r.nome; m.remove(); toast(`Agora é “${r.nome}”`)
        tipo === 'canal' ? loadCanais() : loadTextos()
        if (tipo === 'texto' && chatCh === item.id) $('#chat .chat__head h2').textContent = r.nome
      })
    }),
    it('trash-2', `Apagar ${nomeTipo}`, async b => {
      if (!b.classList.contains('armado')) { b.classList.add('armado'); b.querySelector('span').textContent = 'Clique de novo para apagar'; return }
      const r = await acao('apagar')
      m.remove()
      if (!r?.ok) return toast(r?.error || 'Não deu para apagar')
      toast(`${nomeTipo === 'sala' ? 'Sala' : 'Chat'} “${item.nome}” apagad${nomeTipo === 'sala' ? 'a' : 'o'}`)
      if (tipo === 'texto') { textos = textos.filter(x => x.id !== item.id); if (chatCh === item.id) abreChat(''); renderLateral() } else loadCanais()
    }, 'perigo'))
  document.body.append(m)
  m.style.left = Math.min(e.clientX, innerWidth - m.offsetWidth - 8) + 'px'
  m.style.top = Math.min(e.clientY, innerHeight - m.offsetHeight - 8) + 'px'
  setTimeout(() => document.addEventListener('pointerdown', function fora(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('pointerdown', fora) } }), 0)
}
/* Admin: arrastar uma pessoa da lista de uma sala para outra sala. O pedido vai pelo servidor (a pessoa
   pode estar numa call em que você não está) e ela troca de sala sozinha em até ~15 s. */
let arrastaPessoa = null
function pessoaArrastavel(li, p, r, de) {
  li.draggable = true
  li.title += ' · arraste para outra sala'
  li.addEventListener('dragstart', e => { e.stopPropagation(); arrastaPessoa = { key: p.key, nome: p.name || person(p.key).nome, r, de }; li.classList.add('arrastando'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p.key) })
  li.addEventListener('dragend', () => { arrastaPessoa = null; li.classList.remove('arrastando'); painel.querySelectorAll('.recebe').forEach(x => x.classList.remove('recebe')) })
}
function recebePessoa(bloco, c) {
  bloco.addEventListener('dragover', e => { if (!arrastaPessoa || arrastaPessoa.de === c.id) return; e.preventDefault(); e.stopPropagation(); bloco.classList.add('recebe') })
  bloco.addEventListener('dragleave', e => { if (!bloco.contains(e.relatedTarget)) bloco.classList.remove('recebe') })
  bloco.addEventListener('drop', async e => {
    if (!arrastaPessoa || arrastaPessoa.de === c.id) return
    e.preventDefault(); e.stopPropagation(); bloco.classList.remove('recebe')
    const a = arrastaPessoa; arrastaPessoa = null
    if (!admTok) return toast('Entre como admin nas configurações para mover pessoas')
    if (a.key === me.key) return switchCanal(c.id)
    const r = await api('sala', { method: 'POST', body: { op: 'cmd', r: a.r, pw: roomPw, tok: admTok, cmd: 'mover', canal: c.id, key: a.key, por: me.name, quem: me.key, nomeAlvo: a.nome } })
    toast(r?.ok ? `Levando ${a.nome} para ${c.nome}… (até 15 s)` : 'Não deu para mover agora', 3500)
  })
  return bloco
}
/* Arrastar para reordenar salas e chats na lateral (a ordem é de cada pessoa, fica nas preferências) */
function ordena(lista, ordem) {
  if (!Array.isArray(ordem) || !ordem.length) return lista
  const pos = id => { const i = ordem.indexOf(id); return i < 0 ? 1e6 : i }
  return lista.sort((a, b) => pos(a.id) - pos(b.id))
}
let arrastando = null
function arrastavel(node, chave, id) {
  node.draggable = true
  node.dataset.ordem = chave; node.dataset.id = id
  node.addEventListener('dragstart', e => { arrastando = { chave, id }; node.classList.add('arrastando'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id) })
  node.addEventListener('dragend', () => { arrastando = null; node.classList.remove('arrastando'); painel.querySelectorAll('.solta-antes, .solta-depois').forEach(x => x.classList.remove('solta-antes', 'solta-depois')) })
  node.addEventListener('dragover', e => {
    if (!arrastando || arrastando.chave !== chave || arrastando.id === id) return
    e.preventDefault()
    const r = node.getBoundingClientRect(), antes = e.clientY < r.top + r.height / 2
    node.classList.toggle('solta-antes', antes); node.classList.toggle('solta-depois', !antes)
  })
  node.addEventListener('dragleave', () => node.classList.remove('solta-antes', 'solta-depois'))
  node.addEventListener('drop', e => {
    if (!arrastando || arrastando.chave !== chave) return
    e.preventDefault()
    const ids = [...painel.querySelectorAll(`[data-ordem="${chave}"]`)].map(x => x.dataset.id).filter(x => x !== arrastando.id)
    const antes = node.classList.contains('solta-antes')
    ids.splice(ids.indexOf(id) + (antes ? 0 : 1), 0, arrastando.id)
    prefs[chave] = ids; savePrefs(); arrastando = null; renderLateral()
  })
  return node
}
// Clicar na sua foto (trilho ou painel): sua conta, configurações e sair — o topo não precisa mais disso
function menuPerfil(ancora) {
  const ja = document.querySelector('.perfil-menu')
  if (ja) { ja.remove(); return }
  const item = (ic, txt, fn, cls) => { const b = el('button', { type: 'button', className: cls || '' }, icon(ic), el('span', { textContent: txt })); b.addEventListener('click', () => { m.remove(); fn() }); return b }
  const m = el('div', { className: 'perfil-menu', role: 'menu' },
    el('header', {}, pfpImg(me.key, 44, me.name), el('div', {}, el('b', { textContent: me.name }), el('small', { textContent: me.soJogar ? 'Só jogar · ' + canalNome(canal) : `🔊 ${canalNome(canal)}` }))),
    item('shirt','Meu visual',()=>clube.abrir('Visual')),
    item('paw-print','Pets',()=>clube.abrir('Pets')),
    item('store','Loja',()=>clube.abrir('Loja')),
    item('trophy','Conquistas',()=>clube.abrir('Conquistas')),
    item('user', 'Minha conta', () => { abreAjustes(); mostraAjuste('conta') }),
    item('settings', 'Configurações', () => abreAjustes()),
    el('i', { className: 'perfil-menu__sep' }),
    item('log-out', 'Sair da conta', () => $('#topLogout').click(), 'perigo'))
  document.body.append(m)
  const r = ancora.getBoundingClientRect()
  m.style.left = Math.min(r.right + 12, innerWidth - m.offsetWidth - 8) + 'px'
  m.style.top = Math.max(8, Math.min(r.bottom - m.offsetHeight, innerHeight - m.offsetHeight - 8)) + 'px'
  setTimeout(() => document.addEventListener('pointerdown', function fora(e) { if (!m.contains(e.target) && !ancora.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', fora) } }), 0)
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.perfil-menu')?.remove() })
// mantém a lista de quem está em cada sala atualizada
let lateralTimer = 0
$('#btnLateral').addEventListener('click',alternarLateral)
function ligaLateral() {
  document.body.classList.add('com-lateral')
  $('#chat .chat__head h2').textContent = 'Conversa da sala'; setIcon($('#chat .chat__head svg'), 'volume-2')
  renderChatCanais(); moveProjetar()
  loadCanais(); loadTextos()
  clearInterval(lateralTimer); lateralTimer = setInterval(() => { if (!document.hidden && $('#canalPop').hidden) loadCanais() }, 40000)
}

/* ---------- Canais ----------
   O principal sempre existe; qualquer pessoa da sala pode criar outro.
   Trocar de canal sai da sala P2P atual e entra na outra sem recarregar a página. */
let canais = [], canalTimer = 0, trocando = false
const canalNome = id => canais.find(c => c.id === id)?.nome || (id ? id.replace(/-/g, ' ') : 'Principal')
async function loadCanais() {
  if (!roomPw) return canais
  const r = await api('sala', { method: 'POST', body: { op: 'canais', pw: roomPw } })
  if (Array.isArray(r?.canais)) canais = r.canais
  renderCanais()
  return canais
}
function renderCanais() {
  renderLateral()
  $('#canalNome').textContent = canalNome(canal)
  // pontinho: tem gente em outro canal
  $('#canalDot').hidden = !canais.some(c => c.id !== canal && c.pres.some(p => p.key !== me.key))
  const list = [...canais]
  if (!list.some(c => c.id === canal)) list.push({ id: canal, nome: canalNome(canal), pres: [] }) // ?sala= de teste
  $('#canalList').replaceChildren(...list.map(c => {
    const aqui = c.id === canal
    const pres = aqui ? [] : c.pres.filter(p => p.key !== me.key)
    const b = el('button', { type: 'button', className: 'chan__item', title: aqui ? 'Você está aqui' : `Entrar em ${c.nome}` },
      icon('hash'), el('span', { className: 'chan__name', textContent: c.nome }),
      pres.length ? el('span', { className: 'chan__who', title: pres.map(p => p.name || person(p.key).nome).join(', ') }, ...pres.slice(0, 4).map(p => pfpImg(p.key, 20, p.name)), pres.length > 4 ? el('small', { textContent: `+${pres.length - 4}` }) : '') : '',
      aqui ? el('small', { className: 'chan__here', textContent: 'aqui' }) : '')
    if (aqui) b.setAttribute('aria-current', 'true')
    b.addEventListener('click', () => switchCanal(c.id))
    const li = el('li', {}, b)
    if (admTok && c.id && !aqui) {
      const x = el('button', { type: 'button', className: 'chan__del', title: `Apagar o canal ${c.nome}` }, icon('trash-2'))
      x.addEventListener('click', async () => {
        if (!confirm(`Apagar o canal “${c.nome}”? Quem estiver nele continua até sair.`)) return
        await api('sala', { method: 'POST', body: { op: 'canal-apagar', pw: roomPw, tok: admTok, id: c.id } })
        loadCanais()
      })
      li.append(x)
    }
    return li
  }))
}
$('#btnCanal').addEventListener('click', () => {
  const p = $('#canalPop'), open = p.hidden
  closePops(open ? p : null)
  p.hidden = !open
  $('#btnCanal').setAttribute('aria-expanded', String(open))
  clearInterval(canalTimer)
  if (open) { loadCanais(); canalTimer = setInterval(() => $('#canalPop').hidden ? clearInterval(canalTimer) : loadCanais(), 15000) }
})
$('#canalForm').addEventListener('submit', async e => {
  e.preventDefault()
  const nome = $('#canalInput').value.trim()
  if (!nome) return $('#canalInput').focus()
  const r = await api('sala', { method: 'POST', body: { op: 'canal-novo', pw: roomPw, nome, key: me.key } })
  if (!r?.canal) return toast('Não consegui criar o canal.')
  $('#canalInput').value = ''
  canais.push({ ...r.canal, pres: [] })
  switchCanal(r.canal.id)
})
async function switchCanal(id, peloAdmin) {
  if (trocando || id === canal || !roomPw) return
  if (myShare && !peloAdmin && !confirm('Você está projetando. Trocar de canal encerra a projeção. Continuar?')) return
  trocando = true
  if (!await reservarSala(id)) {
    trocando = false
    return toast('Essa sala já está aberta em outra aba.')
  }
  paraSussurro();sussurros.clear();renderSussurro()
  guardarTexto()
  // entrou numa call: o chat volta a ser o da call
  if (chatCh) {
    chatCh = ''; clearInterval(textoPoll); textoPoll = 0
    $('#chat .chat__head h2').textContent = 'Conversa da sala'; setIcon($('#chat .chat__head svg'), 'volume-2'); $('#chatInput').placeholder = 'Mensagem para a sala'
  }
  closePops()
  fecharNuvem()
  // sai da sala atual
  clearInterval(presTimer); clearInterval(pollTimer); pollTimer = 0
  if (roomId && me.key) api('sala', { method: 'POST', body: { op: 'saiu', r: roomId, key: me.key } })
  await avisarSaida()
  stopShare(true); endMidia(false)
  try { room?.leave() } catch {}
  sumindo.forEach(s => clearTimeout(s.timer)); sumindo.clear(); avisouVolta.clear(); renderReconexao()
  room = null; actions = null
  ;[...peers.keys()].forEach(dropVoice); peers.clear()
  ;[...shareInfo.keys()].forEach(k => removeTile(k, true)); shareInfo.clear()
  srvPres.clear(); ghostWarned.clear(); atualizarDispositivos()
  banner = null; showBanner('')
  clearChat(); reactCount = 0; me.since = Date.now()
  salaLayout = defaultLayout()
  layout()
  // endereço: ?sala=<canal>; um convite de outro canal deixa de valer no recarregar
  canal = id
  const u = new URL(location.href)
  if (invite && (invite.sala || '') !== id) u.pathname = '/'
  id ? u.searchParams.set('sala', id) : u.searchParams.delete('sala')
  history.replaceState(null, '', u.pathname + u.search)
  renderCanais()
  try { await start(roomPw) } finally { trocando = false }
  $('#chatInput').value=rascunhos.get(chatR())||''
  sysMsg(`Você entrou em #${canalNome(id)}`)
  somPresenca('euEntrei',me)
}

$('#diaryX').addEventListener('click', () => { $('#diaryModal').hidden = true })
$('#diaryModal').addEventListener('click', e => { if (e.target.id === 'diaryModal') $('#diaryModal').hidden = true })
// Créditos: sobem por cima de tudo (não dependem da transmissão)
function showCredits() {
  if (myShare?.kind === 'arquivo' && myShare.video && !myShare.video.paused) myShare.video.pause()
  const cast = new Map()
  ;[me, ...peers.values()].forEach(p => { if (p.key && !cast.has(p.key)) cast.set(p.key, p.name || person(p.key).nome) })
  const film = invite?.filme || CFG.subtitulo || ''
  const mins = Math.max(1, Math.round((Date.now() - (me.since || Date.now())) / 60000))
  const dur = mins >= 60 ? `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, '0')}` : `${mins} min`
  const msgs = messages.filter(m => !m.sys && m.ts >= (me.since || 0)).length
  const stat = (t, v) => [el('span', { textContent: t }), el('b', { textContent: v })]
  $('#creditsRoll').replaceChildren(
    el('h2', { textContent: 'Fim' }),
    film ? el('div', {}, el('h3', { textContent: 'Vocês assistiram' }), el('p', { className: 'credits__film', textContent: film })) : '',
    el('div', {}, el('h3', { textContent: 'Estrelando' }), el('div', { className: 'credits__cast' }, ...[...cast].map(([k, n]) => el('div', {}, pfpImg(k, 40, n), el('span', { textContent: n }))))),
    el('div', {}, el('h3', { textContent: 'Nesta sessão' }), el('div', { className: 'credits__stats' }, ...stat('Duração', dur), ...stat('Mensagens', String(msgs)), ...stat('Reações', String(reactCount)), ...stat('Na sala', String(cast.size)))),
    el('div', {}, el('h3', { textContent: 'Uma produção' }), el('p', { className: 'credits__film', textContent: CFG.nome })),
    el('p', { className: 'credits__end', textContent: 'Até a próxima sessão' }))
  const roll = $('#creditsRoll')
  roll.style.animation = 'none'; void roll.offsetWidth; roll.style.animation = ''
  roll.style.setProperty('--dur', `${18 + cast.size * 1.5}s`)
  $('#credits').hidden = false
}
$('#creditsX').addEventListener('click', () => { $('#credits').hidden = true })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#credits').hidden) $('#credits').hidden = true })
$('#admClear').addEventListener('click', () => {
  if (!confirm('Apagar o chat para todos?')) return
  admSend('clear'); clearChat()
  api('chat', { method: 'DELETE', body: { r: chatR(), tok: admTok } })
})
function showBanner(text) { $('#banner').hidden = !text; $('#bannerText').textContent = text || '' }
async function onAdmin(d, peerId) {
  if (!d || !await validTok(d.tok)) return
  const who = peers.get(peerId)?.name || 'O admin'
  if (d.op === 'mute') { setMuted(true); toast(`${who} te mutou`) }
  else if (d.op === 'stop') { stopShare(); toast(`${who} parou sua projeção`) }
  else if (d.op === 'kick') leave(`${who} te tirou da sala.`)
  else if (d.op === 'clear') { clearChat(); sysMsg(`${who} limpou o chat`) }
  else if (d.op === 'sala' && d.layout) { salaLayout = cleanLayout(d.layout); renderSeats() }
  else if (d.op === 'fim') showCredits()
  else if (d.op === 'aviso') { banner = d.text ? d : null; showBanner(String(d.text || '').slice(0, 140)) }
  else if (d.op === 'reset' && (d.key === me.key || d.key === '*')) reconectarPorAdmin(who)
}
// Sair da call por vontade própria: mesma saída do "te tirou", com outro título
function sairDaCall() {
  if (myShare && !confirm('Você está projetando. Sair da call encerra a projeção. Sair mesmo?')) return
  $('#kickedTit').textContent = 'Até a próxima sessão'
  leave(me.soJogar ? 'Quando quiser jogar de novo, é só voltar.' : 'Seu microfone já está desligado.')
}
$('#btnSairCall').addEventListener('click', sairDaCall)
// A cortina fecha com o seu boneco na plateia e mostra quem continua lá dentro.
function mostrarSaida(turma = []) {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  const p = me.key && person(me.key), nomes = turma.slice(0, 2).map(nomeDe), resto = turma.length - nomes.length
  $('#saidaBoneco').replaceChildren(...(p?.boneco ? [el('img', { src: basePadrao(p), alt: '' })] : []))
  $('#saidaTurma').replaceChildren(...(turma.length ? [el('span', { className: 'saida__rostos' }, ...turma.slice(0, 4).map(k => pfpImg(k, 34))),
    el('span', { textContent: resto ? `${nomes.join(', ')} e mais ${resto} continuam na sala` : `${nomes.join(' e ')} ${nomes.length > 1 ? 'continuam' : 'continua'} na sala` })] : []))
  $('#kicked').hidden = false
  $('#saidaVoltar').focus({ preventScroll: true })
}
$('#saidaVoltar').addEventListener('click', () => location.reload())
async function leave(msg) {
  ursoCom=null
  seriePet=proximaCena=duplaApos=0
  escutarFrases=false
  escutaLocal.parar()
  vezPet.limpar()
  lembranca.limpar()
  pararFala()
  if (!room || document.body.classList.contains('locked')) return
  fecharNuvem()
  const envio = avisarSaida()
  clearInterval(presTimer); clearInterval(pollTimer); pollTimer = 0
  if (roomId && me.key) api('sala', { method: 'POST', body: { op: 'saiu', r: roomId, key: me.key } })
  stopShare(true)
  somDespedida()
  micOff()
  sumindo.forEach(s => clearTimeout(s.timer)); sumindo.clear(); renderReconexao()
  roleta.cancelar(); bolha.sair()
  $('#kickedMsg').textContent = msg
  mostrarSaida([...new Set([...peers.values()].filter(p => p.key && p.key !== me.key && !p.saindo).map(p => p.key))])
  document.body.classList.add('locked')
  await envio
  const anterior = room
  room = null; actions = null
  for (const id of [...voices.keys()]) dropVoice(id)
  for (const id of [...tiles.keys()]) removeTile(id,true)
  peers.clear(); srvPres.clear(); shareInfo.clear(); atualizarDispositivos()
  try { anterior?.leave() } catch {}
  liberarSala?.(); liberarSala = null
}
$('#logout').addEventListener('click', logout)
async function logout() {
  fecharNuvem()
  if (room) { somDespedida(); micOff(); await avisarSaida() }
  if (conta?.token) await api('conta', { method: 'POST', body: { op: 'sair', t: conta.token } })
  clearTimeout(prefsTimer)
  if (me.key) await api('prefs', { method: 'PUT', body: { k: me.key, prefs } })
  store.del('conta'); store.del('sess'); store.del('adm'); store.del('prefs')
  try { room?.leave() } catch {}
  micOff(); location.assign('/' + location.search)
}

/* ---------- Minha conta ---------- */
let accountPhoto, accountPhotoBusy = false
function renderAccountBadge() {
  const owner = me.key === 'kellyson'
  if (!owner) { admTok = null; me.admin = false; store.del('adm'); $('#admTools').hidden = true; $('#bannerX').hidden = true }
  $('#admHeading').hidden = !owner
  $('#admLogin').hidden = !owner || me.admin
  $('#topName').textContent = me.name || 'Você'
  $('#topPfp').replaceChildren(pfpImg(me.key, 30, me.name))
  $('#contaNome').textContent = me.name || 'Você'
  $('#contaPfp').replaceChildren(pfpImg(me.key, 36, me.name))
}
function renderAccountPhoto() {
  const src = accountPhoto === null ? ORIG[me.key]?.foto : accountPhoto || person(me.key, me.name).foto
  $('#contaFoto').replaceChildren(el('img', { className: 'pfp', src, width: 72, height: 72, alt: 'Sua foto' }))
}
function openAccount() {
  closePops()
  accountPhoto = undefined
  const fixed = !!ORIG[me.key]
  $('#contaFotoRow').hidden = !fixed; $('#contaCorRow').hidden = !fixed
  $('#contaFile').disabled = !fixed
  $('#contaSub').textContent = me.name + (fixed ? '' : ' · convidado')
  $('#contaCor').value = person(me.key, me.name).cor
  $('#prefMuted').checked = !!prefs.entryMuted
  $('#prefSubs').checked = !!prefs.subs
  $('#prefSpatial').checked = !!prefs.spatial
  $('#prefNudges').checked = !!prefs.nudges
  renderAccountPhoto()
  $('#contaModal').hidden = false
  $('#contaClose').focus()
}
$('#btnConta').addEventListener('click', openAccount)
$('#btnProfile').addEventListener('click', openAccount)
$('#topLogout').addEventListener('click', logout)
$('#contaFotoBtn').addEventListener('click', () => $('#contaFile').click())
$('#contaFotoReset').addEventListener('click', () => { accountPhoto = null; renderAccountPhoto() })
$('#contaFile').addEventListener('change', async e => {
  const file = e.target.files?.[0]; e.target.value = ''
  if (!file) return
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 20 * 1024 * 1024) return toast('Escolha uma imagem PNG, JPEG, WebP ou GIF de até 20 MB')
  accountPhotoBusy = true
  try {
    const bitmap = await createImageBitmap(file)
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256
    const side = Math.min(bitmap.width, bitmap.height)
    canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256)
    bitmap.close()
    accountPhoto = canvas.toDataURL('image/webp', .82)
    if (accountPhoto.length > 160000) throw new Error('imagem grande')
    renderAccountPhoto()
  } catch { toast('Não consegui abrir essa imagem. Escolha outra.') }
  finally { accountPhotoBusy = false }
})
$('#contaForm').addEventListener('submit', async e => {
  e.preventDefault()
  if (accountPhotoBusy) return toast('Aguarde a foto carregar')
  const btn = e.submitter; if (btn) btn.disabled = true
  try {
    if (ORIG[me.key]) {
      const r = await api('conta', { method: 'POST', body: { op: 'perfil', t: conta?.token, ...(accountPhoto !== undefined ? { foto: accountPhoto } : {}), cor: $('#contaCor').value } })
      if (!r?.ok) return toast('Não foi possível salvar seu perfil. Tente novamente.')
      applyPerfis((await api('conta?perfis=1'))?.perfis)
      refreshProfileUI()
      actions?.hello.send({ ...helloMsg(), perfilAtualizado: true })
    }
    Object.assign(prefs, { entryMuted: $('#prefMuted').checked, subs: $('#prefSubs').checked, spatial: $('#prefSpatial').checked, spatialVersion: 3, nudges: $('#prefNudges').checked })
    savePrefs(); applyPrefs()
    const saved = await api('prefs', { method: 'PUT', body: { k: me.key, prefs } })
    $('#contaModal').hidden = true
    toast(saved?.ok ? 'Conta e preferências salvas' : 'Preferências salvas neste navegador; sincronização pendente')
  } finally { if (btn) btn.disabled = false }
})
function refreshProfileUI() {
  renderAccountBadge(); renderSeats()
  for (const node of document.querySelectorAll('.msg[data-key]')) {
    const p = person(node.dataset.key)
    const img = node.querySelector('.msg__gutter .pfp'); if (img) img.replaceWith(pfpImg(p.id, 36))
    const name = node.querySelector('.msg__head b'); if (name) name.style.color = p.cor
  }
}
$('#contaClose').addEventListener('click', () => { $('#contaModal').hidden = true; $('#btnSettings').focus() })
$('#contaSair').addEventListener('click', logout)
for (const id of ['contaModal', 'inviteModal']) {
  $( '#' + id).addEventListener('click', e => { if (e.target.id === id) e.target.hidden = true })
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('#contaModal').hidden = true; $('#inviteModal').hidden = true }
})

/* ---------- Entrada, saída e processamento de voz ---------- */
let outputRequest = 0, micGeneration = 0
async function applyOutputDevice(device = '') {
  const request = ++outputRequest
  if (mix.ac?.setSinkId) await mix.ac.setSinkId(device)
  else if (device) throw new Error('Troca de saída não disponível neste navegador')
  if (myShare?.video?.setSinkId) await myShare.video.setSinkId(device)
  if (request !== outputRequest) return false
  return true
}
async function restartMic() {
  stopMicTest(true)
  if (!mic) return
  const muted = me.muted
  micOff()
  await micOn(false, muted)
}
async function changeAudioInput(value) {
  prefs.mic = value; savePrefs()
  await restartMic(); await listDevices()
}
async function updateVoice(values, profile = 'custom') {
  prefs.voiceProfile = profile; prefs.voiceSettings = cleanVoice(values); savePrefs()
  renderVoiceOptions()
  await restartMic()
}
// janelinhas que abrem perto da borda esquerda não podem ficar atrás do trilho da lateral
const minEsq = () => document.body.classList.contains('com-lateral') && innerWidth >= 1000 && !imersivo() ? 80 + (document.body.classList.contains('lateral-aberta') ? painel.offsetWidth : 0) : 8
const audioMenu = el('section', { className: 'pop audio-menu', id: 'audioMenu', hidden: true, role: 'dialog', ariaLabel: 'Entrada, saída e processamento de voz' })
audioMenu.innerHTML = `<header class="audio-menu__head"><span class="audio-menu__mark" title="Voz e áudio"><svg data-icon="headphones"></svg></span><button type="button" id="audioMenuClose" aria-label="Fechar" title="Fechar"><svg data-icon="x"></svg></button></header>
<label class="audio-menu__field" title="Escolha o microfone usado na sala"><span><svg data-icon="mic"></svg>Entrada</span><select id="audioInput" aria-label="Entrada de som"></select></label>
<div class="audio-menu__output"><label class="audio-menu__field" title="Escolha o fone ou a caixa de som"><span><svg data-icon="headphones"></svg>Saída</span><select id="audioOutput" aria-label="Saída de som"></select></label><button type="button" class="audio-menu__test" id="testOutput" title="Testar saída" aria-label="Testar saída"><svg data-icon="volume-2"></svg></button></div>
<label class="check" title="A posição de cada pessoa na sala dá direção à voz"><svg data-icon="headphones"></svg><span><b>Espacial</b></span><input id="audioSpatial" type="checkbox"></label>
<label class="audio-menu__field" title="Preservar voz evita cortar falas baixas"><span><svg data-icon="mic"></svg>Perfil</span><select id="voiceProfile"><option value="balanced">Preservar voz</option><option value="strong">Ruído intenso · vento</option><option value="native">Nativo · navegador</option><option value="raw">Sem filtros</option><option value="custom">Manual</option></select></label>
<label class="audio-menu__field" id="noiseEngineField" title="Escolha o processador de supressão de ruído"><span><svg data-icon="sliders-horizontal"></svg>Ruído</span><select id="noiseEngine"><option value="rnnoise">RNNoise</option><option value="gtcrn">GTCRN · mais forte</option><option id="perfilKrisp" value="krisp" disabled>Krisp · LiveKit</option><option value="browser">Navegador</option><option value="off">Desligado</option></select></label>
<small id="vozAtiva" role="status" hidden></small>
<div class="audio-menu__meter" title="Nível do sinal do microfone"><svg data-icon="mic"></svg><meter id="micLevel" aria-label="Nível do microfone" min="-75" max="0" low="-45" high="-10" optimum="-20" value="-75"></meter><small id="micLevelText">Mudo</small></div>
<div class="mic-test"><button type="button" id="testMic" data-state="idle" title="Gravar 3 segundos com os filtros atuais e ouvir só neste fone" aria-label="Testar microfone">
<span class="mic-test__dial"><svg class="mic-test__ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" pathLength="100"/></svg><span id="micTestGlyph"></span></span>
<span class="mic-test__copy"><b id="micTestTitle">Teste de voz</b><small id="micTestStatus" role="status">3s · só você</small></span><span id="micTestAction" aria-hidden="true"></span></button></div>
<div class="voz-painel">
<label class="check"><span>Detectar fala com Silero</span><input type="checkbox" id="vozIA"></label>
<label class="check"><span>Equilibrar volumes</span><input type="checkbox" id="nivelar"></label>
<label class="check"><span>Baixar filme durante a fala</span><input type="checkbox" id="vozDuck"></label>
<details id="saudeCall"><summary>Qualidade da conexão</summary><div id="saudeLista"></div></details>
<button type="button" id="retomarAudio">Reconectar áudio</button>
</div>
<details id="voiceAdvanced"><summary><svg data-icon="sliders-horizontal"></svg>Ajustes</summary>
<label class="audio-menu__range" title="Aumenta ou reduz o volume captado antes dos filtros"><span>Ganho <output id="inputGainOut"></output></span><input id="inputGain" aria-label="Ganho de entrada" type="range" min="-12" max="18" step="1"></label>
<label class="audio-menu__range" title="Remove vibrações e graves abaixo desta frequência"><span>Graves <output id="highpassOut"></output></span><input id="highpass" aria-label="Corte de graves" type="range" min="0" max="180" step="10"></label>
<label class="check" title="Fecha a entrada quando o sinal fica baixo. Desligue se sílabas estiverem sumindo"><svg data-icon="mic-off"></svg><span><b>Portão de voz</b></span><input id="gateEnabled" type="checkbox"></label>
<label class="audio-menu__range" title="Volume mínimo para abrir o portão"><span>Limiar <output id="gateThresholdOut"></output></span><input id="gateThreshold" aria-label="Limite de abertura" type="range" min="-75" max="-20" step="1"></label>
<label class="audio-menu__range" title="Tempo de silêncio antes de fechar o portão"><span>Espera <output id="gateHoldOut"></output></span><input id="gateHold" aria-label="Espera antes de fechar" type="range" min="150" max="1600" step="50"></label>
<label class="check" title="Reduz o retorno do som das caixas no microfone"><svg data-icon="volume-2"></svg><span><b>Eco</b></span><input id="echoCancel" type="checkbox"></label>
<label class="check" title="Mantém o volume de voz mais uniforme"><svg data-icon="sliders-horizontal"></svg><span><b>Ganho automático</b></span><input id="autoGain" type="checkbox"></label>
</details>`
audioMenu.querySelectorAll('svg[data-icon]').forEach(svg => setIcon(svg, svg.dataset.icon))
theater.append(audioMenu)
function renderRede(){
  if(!$('#saudeCall')?.open || audioMenu.hidden)return
  const itens=[]
  let soma=0
  for(const [id,p] of peers){
    if(!p.key || p.key===me.key)continue
    const m=conexoes.get(id)
    soma+=m?.upload||0
    const dado=(n,s)=>Number.isFinite(n)?(Math.round(n*10)/10)+s:'—'
    itens.push(el('section',{},el('b',{textContent:p.name+' · '+(!m?'Conectando':m.cpu?'CPU alta':m.travou?'Vídeo travou':m.ruim?'Oscilando':'Conectado')}),
      el('small',{textContent:'Ida e volta '+dado(m?.rtt??p.rtt,' ms')+' · Jitter '+dado(m?.jitter,' ms')}),
      el('small',{textContent:'Perda '+dado(m?.perda,'%')+' · Áudio reconstruído '+dado(m?.reconstruido,'%')})))
  }
  $('#saudeLista').replaceChildren(el('section',{},el('small',{textContent:nuvem?'LiveKit + conexão direta':'Conexão direta'}),el('b',{textContent:'Envio direto · '+(soma/1e6).toFixed(2)+' Mbps'}),
    el('small',{textContent:itens.length?'— indica medição indisponível':'Aguardando outros participantes'})),...itens)
}
$('#saudeCall').ontoggle=()=>{renderRede();clampAudioMenu()}
$('#vozIA').onchange=async e=>{prefs.vad=e.target.checked;savePrefs();await restartMic()}
$('#nivelar').onchange=e=>{
  prefs.nivelar=e.target.checked;savePrefs()
  if(!prefs.nivelar)for(const {normal} of mix.peer.values())normal.gain.setTargetAtTime(1,mix.ac.currentTime,.1)
}
$('#vozDuck').onchange=e=>{prefs.duck=e.target.checked;savePrefs();updateDucking()}
$('#retomarAudio').onclick=async()=>{
  if(me.soJogar)return toast('Entre na call para reconectar o áudio.')
  const ac=audioCtx()
  try {
    await ac.resume()
    await recuperarAudio()
    if(mic)await restartMic()
    else await micOn(false,true)
    toast(mic?'Áudio reconectado':'Verifique a permissão do microfone.')
  } catch {toast('Não consegui retomar o áudio. Verifique o dispositivo.')}
}
function renderVoiceOptions() {
  $('#vozIA').checked=prefs.vad!==false
  $('#nivelar').checked=!!prefs.nivelar
  $('#vozDuck').checked=!!prefs.duck
  renderRede()
  const settings = cleanVoice(prefs.voiceSettings)
  $('#voiceProfile').value = prefs.voiceProfile
  $('#noiseEngine').value = settings.engine
  $('#audioSpatial').checked = !!prefs.spatial
  $('#inputGain').value = settings.gain; $('#inputGainOut').textContent = settings.gain + ' dB'
  $('#highpass').value = settings.highpass; $('#highpassOut').textContent = settings.highpass ? settings.highpass + ' Hz' : 'Desligado'
  $('#gateEnabled').checked = settings.gate
  $('#gateThreshold').value = settings.threshold; $('#gateThresholdOut').textContent = settings.threshold + ' dB'
  $('#gateHold').value = settings.hold; $('#gateHoldOut').textContent = settings.hold + ' ms'
  $('#echoCancel').checked = settings.echo; $('#autoGain').checked = settings.agc
  $('#noiseEngineField').title = settings.engine === 'rnnoise' ? 'RNNoise faz a limpeza; a supressão do navegador fica desligada.' : settings.engine === 'gtcrn' ? 'GTCRN: limpa vento, ventilador e barulho forte. A voz fica um pouco menos aguda.' : settings.engine === 'browser' ? 'Usando a supressão nativa do navegador.' : 'Supressão desligada. Eco, ganho e portão são independentes.'
}
function clampAudioMenu() {
  if (audioMenu.hidden) return
  audioMenu.style.top = Math.max(8, Math.min(parseFloat(audioMenu.style.top) || 8, innerHeight - audioMenu.offsetHeight - 8)) + 'px'
  audioMenu.style.left = Math.max(minEsq(), Math.min(parseFloat(audioMenu.style.left) || 8, innerWidth - audioMenu.offsetWidth - 8)) + 'px'
}
$('#voiceAdvanced').addEventListener('toggle', clampAudioMenu)
addEventListener('resize', clampAudioMenu)
async function openAudioMenu(button, x, y) {
  closePops(audioMenu); audioMenu.hidden = false
  renderVoiceOptions(); await listDevices()
  const rect = button.getBoundingClientRect()
  const left = x ?? rect.left, top = y ?? rect.top - audioMenu.offsetHeight - 10
  audioMenu.style.left = Math.max(minEsq(), Math.min(left, innerWidth - audioMenu.offsetWidth - 8)) + 'px'
  audioMenu.style.top = Math.max(8, Math.min(top, innerHeight - audioMenu.offsetHeight - 8)) + 'px'
  clampAudioMenu(); audioMenu.scrollTop = 0
  $('#audioInput').focus()
}
for (const id of ['btnMic', 'btnDeaf']) {
  $('#' + id).addEventListener('contextmenu', e => { e.preventDefault(); openAudioMenu(e.currentTarget, e.clientX, e.clientY) })
  $('#' + id).title += ' · botão direito: voz e áudio'
}
for (const id of ['btnMicOptions', 'btnDeafOptions']) {
  const button = $('#' + id)
  button.addEventListener('click', () => {
    if (!audioMenu.hidden && button.getAttribute('aria-expanded') === 'true') return closePops()
    openAudioMenu(button)
    button.setAttribute('aria-expanded', 'true')
  })
}
$('#audioMenuClose').addEventListener('click', () => closePops())
$('#audioInput').addEventListener('change', e => changeAudioInput(e.target.value))
$('#audioOutput').addEventListener('change', async e => {
  const next = e.target.value, previous = prefs.output
  try { await applyOutputDevice(next); prefs.output = next; savePrefs(); toast('Saída de som atualizada') }
  catch { e.target.value = previous; await applyOutputDevice(previous).catch(() => {}); toast('Não consegui usar essa saída. Verifique a permissão de áudio do navegador.') }
})
$('#voiceProfile').addEventListener('change', e => {
  if (VOICE_PROFILES[e.target.value]) updateVoice(VOICE_PROFILES[e.target.value], e.target.value)
  else prefs.voiceProfile = 'custom'
})
$('#noiseEngine').addEventListener('change', e => updateVoice({ ...prefs.voiceSettings, engine: e.target.value }))
$('#audioSpatial').addEventListener('change', e => { prefs.spatial = e.target.checked; prefs.spatialVersion = 3; applyPrefs(); savePrefs() })
for (const [id, key, suffix] of [['inputGain','gain','dB'],['highpass','highpass','Hz'],['gateThreshold','threshold','dB'],['gateHold','hold','ms']]) {
  $('#' + id).addEventListener('input', e => $('#' + id + 'Out').textContent = e.target.value + ' ' + suffix)
  $('#' + id).addEventListener('change', e => updateVoice({ ...prefs.voiceSettings, [key]: +e.target.value }))
}
for (const [id, key] of [['gateEnabled','gate'],['echoCancel','echo'],['autoGain','agc']]) $('#' + id).addEventListener('change', e => updateVoice({ ...prefs.voiceSettings, [key]: e.target.checked }))
$('#testOutput').addEventListener('click', () => {
  const ac = audioCtx(), osc = ac.createOscillator(), gain = ac.createGain()
  osc.frequency.value = 440; gain.gain.setValueAtTime(0, ac.currentTime); gain.gain.linearRampToValueAtTime(.08, ac.currentTime + .02); gain.gain.linearRampToValueAtTime(0, ac.currentTime + .3)
  osc.connect(gain).connect(ac.destination); osc.start(); osc.stop(ac.currentTime + .32)
  osc.onended = () => { osc.disconnect(); gain.disconnect() }
})
// A gravação de teste usa uma saída privada dos mesmos filtros. Nunca vai para o WebRTC.
let micTest = null
function stopMicTest(restore = true) {
  const test = micTest
  if (!test) return
  micTest = null; clearTimeout(test.timer)
  if (!mic) micGeneration++
  if (test.recorder?.state === 'recording') test.recorder.stop()
  clearInterval(test.countdown)
  if (test.playback) { try { test.playback.source.stop() } catch {}; test.playback.disconnect() }
  if (restore) setMuted(test.wasMuted, true)
  renderMicTest('idle')
}
function renderMicTest(state, seconds = 3, progress = 0) {
  const button = $('#testMic')
  const previousState = button.dataset.state
  if (previousState !== state) button.dataset.state = state
  button.style.setProperty('--progress', progress)
  const glyph = $('#micTestGlyph')
  if (previousState !== state || !glyph.firstChild || (state === 'recording' && glyph.dataset.second !== String(seconds))) {
    glyph.replaceChildren(state === 'recording' ? el('b', { className: 'mic-test__digit', textContent: String(seconds) }) : icon(state === 'playing' ? 'headphones' : 'mic'))
    glyph.dataset.second = String(seconds)
  }
  if (previousState !== state || !$('#micTestAction').firstChild) {
    button.setAttribute('aria-label', state === 'idle' ? 'Testar microfone' : 'Cancelar teste')
    $('#micTestTitle').textContent = { idle: 'Teste de voz', loading: 'Preparando', recording: 'Gravando', playing: 'Sua voz' }[state]
    $('#micTestStatus').textContent = { idle: '3s · só você', loading: 'Um instante', recording: 'Fale agora', playing: 'Ouvindo' }[state]
    $('#micTestAction').replaceChildren(icon(state === 'idle' ? 'play' : 'square'))
    button.title = state === 'idle' ? 'Gravar 3 segundos com os filtros atuais e ouvir neste fone' : 'Cancelar teste'
  }
}
renderMicTest('idle')
async function testMicrophone() {
  if (me.soJogar) return toast('Entre na call para testar o microfone')
  if (micTest) return stopMicTest(true)
  if (typeof MediaRecorder === 'undefined') return toast('Este navegador não oferece gravação de teste')
  const test = { wasMuted: me.muted }
  micTest = test
  renderMicTest('loading')
  try {
    setMuted(true, true)
    if (!mic) await micOn(false, true)
    if (micTest !== test) return
    if (!mic?.testStream) throw new Error('Microfone indisponível')
    const chunks = []
    test.recorder = new MediaRecorder(mic.testStream)
    test.recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
    test.recorder.onerror = () => { if (micTest === test) { stopMicTest(true); toast('Não consegui gravar o teste') } }
    test.recorder.onstop = async () => {
      if (micTest !== test) return
      clearInterval(test.countdown)
      try {
        const blob = new Blob(chunks, { type: test.recorder.mimeType })
        if (!blob.size) throw new Error('Gravação vazia')
        clearInterval(test.countdown)
        renderMicTest('loading')
        const ac = audioCtx()
        const buffer = await ac.decodeAudioData(await blob.arrayBuffer())
        if (micTest !== test) return
        test.playback = createCenteredPlayback(ac, buffer)
        test.playback.source.onended = () => { if (micTest === test) stopMicTest(true) }
        renderMicTest('playing')
        test.playback.source.start()

      } catch { if (micTest === test) { stopMicTest(true); toast('Não consegui reproduzir o teste. Confira sua saída de áudio.') } }
    }
    test.recorder.start()
    const began = performance.now()
    renderMicTest('recording', 3, 0)
    test.countdown = setInterval(() => {
      const elapsed = performance.now() - began
      renderMicTest('recording', Math.max(1, Math.ceil((3000 - elapsed) / 1000)), Math.min(1, elapsed / 3000))
    }, 50)
    test.timer = setTimeout(() => { if (micTest === test && test.recorder.state === 'recording') test.recorder.stop() }, 3000)
    clampAudioMenu()
  } catch { if (micTest === test) { stopMicTest(true); toast('Libere o microfone para fazer o teste') } }
}
$('#testMic').addEventListener('click', testMicrophone)

function updateMicMeter() {
  if (audioMenu.hidden) return
  const an = mic?.analyser
  const level = an && (!me.muted || micTest) ? dbOf(an) : -75
  $('#micLevel').value = Math.max(-75, level)
  $('#micLevelText').textContent = !mic || (me.muted && !micTest) ? 'Mudo' : Math.round(Math.max(-75, level)) + ' dB'
}

/* ---------- Painéis, chat, tela cheia e atalhos ---------- */
function closePops(except) {
  if (except !== audioMenu) stopMicTest(true)
  document.querySelectorAll('.pop, .cartao, .reactgrid, .msgpick').forEach(x => { if (x !== except) x.hidden = true })
  document.querySelectorAll('[aria-expanded]').forEach(b => b.setAttribute('aria-expanded', 'false'))
}
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.player-controls')) {
    document.querySelectorAll('.player-settings').forEach(menu => menu.hidden = true)
    document.querySelectorAll('.player-controls [aria-expanded=true]').forEach(button => button.setAttribute('aria-expanded','false'))
  }
  if (!e.target.closest('.popwrap, .seat, .cartao, .lat-gente li[data-key], .msg__acts, .ctxmenu, .audio-menu, .settings, .chat__canais')) closePops() })
$('#btnSettings').addEventListener('click', () => {
  const p = $('#settings'), open = p.hidden
  closePops(open ? p : null)
  if (open) { montaAjustes(); (imersivo() ? theater : document.body).append(p) } // janela no meio da tela (fora do topo)
  p.hidden = !open
  $('#btnSettings').setAttribute('aria-expanded', String(open))
  if (open) { listDevices(); renderSetPrefs(); admFaixa(); mostraAjuste(ajusteAtual) }
})
/* Configurações em janela (como no Discord): categorias à esquerda, a escolhida à direita */
let ajusteAtual = 'voz', ajustesMontados = false
const abreAjustes = () => { fechaLateral?.(); if ($('#settings').hidden) $('#btnSettings').click() }
function montaAjustes() {
  if (ajustesMontados) return
  ajustesMontados = true
  const st = $('#settings')
  const grupo = (id, ...nodes) => el('section', { className: 'cfg-g', id: 'cfg-' + id }, ...nodes.filter(Boolean))
  const vozH = [...st.querySelectorAll(':scope > h3')].find(h => /voz/i.test(h.textContent))
  vozH?.remove()
  const g = {
    conta: grupo('conta', el('h2', { textContent: 'Minha conta' }), $('#btnConta'), $('#logout')),
    voz: grupo('voz', el('h2', { textContent: 'Voz' }),
      el('button', { type: 'button', id: 'alternarVoz', className: 'btn btn--ghost btn--block', onclick: alternarVoz, textContent: me.soJogar ? 'Entrar na call com o microfone mudo' : 'Sair da call e continuar jogando' }),
      st.querySelector(':scope > .seg'), $('#pttRow'), $('#micDevice').closest('.srow'),
      (() => { const b = el('button', { type: 'button', className: 'btn btn--ghost btn--block' }, icon('sliders-horizontal'), el('span', { textContent: 'Entrada, saída e filtros de voz' })); b.addEventListener('click', e => { closePops(); openAudioMenu($('#btnMic'), innerWidth / 2 - 175, innerHeight / 2 - 250) }); return b })()),
    ajustes: grupo('ajustes', el('h2', { className: 'cfg-titulo' }), $('#setPrefs')),
    admin: grupo('admin', el('h2', { textContent: 'Admin' }), $('#admLogin'), $('#admTools')),
  }
  $('#admHeading')?.remove()
  const NAV = [['conta', 'Minha conta', 'user'], ['voz', 'Voz', 'mic'], ['Som', 'Som', 'volume-2'], ['Sala','Sala','armchair'], ['Tela', 'Tela', 'monitor'], ['Netflix', 'Netflix', 'film'], ['Rádio', 'Rádio', 'music'], ['admin', 'Admin', 'lock']]
  const nav = el('aside', { className: 'cfg-nav' }, el('small', { textContent: 'Configurações' }), ...NAV.map(([id, nome, ic]) => {
    const b = el('button', { type: 'button', className: 'cfg-nav__b' }, icon(ic), el('span', { textContent: nome }))
    b.dataset.aj = id
    b.addEventListener('click', () => mostraAjuste(id))
    return b
  }))
  const mais=el('details',{className:'cfg-extra',open:['Netflix','Rádio','admin'].includes(ajusteAtual)},el('summary',{textContent:'Avançado'}))
  for(const b of nav.querySelectorAll('button'))if(['Netflix','Rádio','admin'].includes(b.dataset.aj))mais.append(b)
  nav.append(mais)
  const x = el('button', { type: 'button', className: 'cfg-x', title: 'Fechar (Esc)', ariaLabel: 'Fechar' }, icon('x'))
  x.addEventListener('click', () => closePops())
  st.replaceChildren(nav, el('div', { className: 'cfg-corpo' }, ...Object.values(g)), x)
  st.classList.add('cfg')
}
function mostraAjuste(id) {
  ajusteAtual = id
  const sub = ['Sala','Som', 'Tela', 'Netflix', 'Rádio'].includes(id)
  if (sub) { abaAjustes = id; renderSetPrefs(); $('#cfg-ajustes .cfg-titulo').textContent = id }
  document.querySelectorAll('#settings .cfg-g').forEach(g => { g.hidden = g.id !== 'cfg-' + (sub ? 'ajustes' : id) })
  document.querySelectorAll('#settings .cfg-nav__b').forEach(b => {
    b.classList.toggle('on', b.dataset.aj === id)
    if (b.dataset.aj === 'admin') b.hidden = me.key !== 'kellyson'
  })
}
// admin: a resposta do Faixa a Faixa que está tocando (borrada até passar o mouse); atualiza enquanto o painel está aberto
function admFaixa() {
  const box = $('#admFaixa'), r = !$('#admTools').hidden && faixa?.resposta?.()
  box.hidden = !r
  if (r) { $('#admFaixaRot').textContent = `Faixa a Faixa · música ${r.i}/${r.n}`; $('#admFaixaResp').textContent = `${r.t} — ${r.a}${r.ano ? ` (${r.ano})` : ''}` }
}
setInterval(() => { if (!$('#settings').hidden) admFaixa() }, 1000)
// Preferências rápidas no menu de configurações (as mesmas do mixer e da conta, sempre sincronizadas)
function setToggle(texto, dica, get, set) {
  const cb = el('input', { type: 'checkbox', checked: !!get() })
  cb.addEventListener('change', () => { set(cb.checked); savePrefs() })
  return el('label', { className: 'setp' }, el('span', {}, el('b', { textContent: texto }), dica ? el('small', { textContent: dica }) : ''), cb)
}
function setVol(texto, get, set, max = 1) {
  const r = el('input', { type: 'range', min: 0, max, step: .01, value: get(), ariaLabel: texto })
  const o = el('output', { textContent: pct(get()) })
  r.addEventListener('input', () => { set(+r.value); o.textContent = pct(+r.value) })
  return el('label', { className: 'setp setp--vol' }, el('span', {}, el('b', { textContent: texto })), r, o)
}
// Ajustes em abas (Som, Tela, Netflix, Rádio); lembra a última aba aberta
let abaAjustes = 'Som'
function renderSetPrefs() {
  const box = $('#setPrefs')
  const ABAS = [
    ['Sala',()=>[
      el('button',{className:'btn btn--ghost btn--block',type:'button',textContent:'Estúdio de bonecos',onclick:abrirAtelier}),
      el('p',{className:'cine-atalhos',textContent:'M microfone · D som · R reações · C chat · F tela cheia · T teatro · G palco · ? atalhos. Segure numa pessoa para brincar ou sussurrar. Shift + roda na poltrona ajusta o volume.'}),
      setToggle('Cenário da loja','Usar o fundo equipado na sala de espera',()=>prefs.cenario!==false,v=>{prefs.cenario=v;iluminar()}),
      setToggle('Sessão da madrugada','Luz baixa das 00h30 às 6h, no seu horário local',()=>prefs.noite!==false,v=>{prefs.noite=v;iluminar()}),
      el('button',{className:'btn btn--ghost btn--block',type:'button',textContent:'Pets: voz, falas e comportamento',onclick:()=>{closePops();clube.abrir('Pets')}}),
      setToggle('Receber brincadeiras','Itens interativos dos amigos',()=>prefs.brincadeiras!==false,v=>prefs.brincadeiras=v),
      setToggle('Receber cutucadas','Toque e aviso pessoal na sala',()=>prefs.cutucadas!==false,v=>prefs.cutucadas=v),
      setToggle('Avisar quando falo no mudo','O medidor do microfone identifica atividade localmente',()=>prefs.avisoMudo!==false,v=>prefs.avisoMudo=v),
      setToggle('Mostrar movimentos da plateia','Inclinar, respirar e reagir',()=>prefs.movimento!==false,v=>{prefs.movimento=v;iluminar()}),
    ]],
    ['Som', () => [
  setVol('Volume geral', () => prefs.master ?? 1, v => { prefs.master = v; applyPrefs(); savePrefs() }),
  setToggle('Entrar com o microfone mutado', '', () => prefs.entryMuted, v => { prefs.entryMuted = v; const c = $('#prefMuted'); if (c) c.checked = v }),
  setToggle('Baixar o filme quando alguém fala', 'Volta ao normal quando a conversa para', () => prefs.duck, v => { prefs.duck = v; $('#duckOpt').checked = v; updateDucking() }),
  setToggle('Áudio espacial', 'Cada voz vem do lado da poltrona (melhor com fone)', () => prefs.spatial, v => { prefs.spatial = v; prefs.spatialVersion = 3; $('#spatialOpt').checked = v; if ($('#audioSpatial')) $('#audioSpatial').checked = v; updatePans() }),
  setToggle('Mostrar quando eu sussurro', 'A sala vê a animação do cochicho, mas só quem você escolheu ouve', () => prefs.susVer !== false, v => { prefs.susVer = v; if (sus) avisaSala() }),
  setToggle('Sons de aviso', 'Entrou, saiu, mensagem nova', () => prefs.sfx > 0, v => { if (!v && prefs.sfx > 0) prefs.sfxAntes = prefs.sfx; prefs.sfx = v ? (prefs.sfxAntes || .6) : 0; applyPrefs() })
    ]],
    ['Tela', () => [
  setToggle('Legendas', '', () => prefs.subs, v => { if (!!prefs.subs !== v) $('#btnSubs').click() }),
  setToggle('Chat fixo na tela cheia', 'Em vez de flutuar por cima do vídeo', () => prefs.chatFixo, v => setChatFixo(v)),
  setToggle('Avisos de volume', 'Sugere ajustes quando o filme abafa a conversa', () => prefs.nudges, v => { prefs.nudges = v; $('#nudgeOpt').checked = v }),
  setToggle('Avisar sobre bordas pretas', 'Oferece cortar as tarjas da projeção', () => prefs.avisoBordas !== false, v => { prefs.avisoBordas = v })
    ]],
    ['Netflix', () => [
  setToggle('Pular aberturas sozinho', 'Na Netflix, com a extensão: abertura e resumo são pulados sem precisar clicar', () => !!prefs.nfxPular, v => { prefs.nfxPular = v }),
  setToggle('Todo mundo controla a minha Netflix', (nfx.ext ? 'Extensão conectada. ' : 'Precisa da extensão (cineminha-boo.vercel.app/baixar/extensao). ') + 'Play, pausa e pular valem para todos; desligado, só você controla', () => prefs.nfxTodos !== false, v => { prefs.nfxTodos = v; if (myShare) { actions?.share.send(shareMsg()); updatePlayer(selfId) } })
    ]],
    ['Rádio', () => [
  setVol('Volume da rádio', () => radio.getVol(), v => { radio.setVol(v); try { syncRadioVol() } catch {} }),
  setToggle('Spotify pelo YouTube', 'Música inteira, sem login e com volume', () => radio.getFonte() !== 'sp', v => radio.setFonte(v ? 'yt' : 'sp'))
    ]]
  ]
  const abas = el('div', { className: 'setp-abas', role: 'tablist' }, ...ABAS.map(([n]) => {
    const b = el('button', { type: 'button', role: 'tab', className: 'setp-aba', textContent: n, ariaSelected: String(n === abaAjustes) })
    b.addEventListener('click', () => { abaAjustes = n; renderSetPrefs() }); return b
  }))
  const atual = ABAS.find(([n]) => n === abaAjustes) || ABAS[0]
  box.replaceChildren(abas, el('div', { className: 'setp-painel', role: 'tabpanel' }, ...atual[1]()))
}

const naGaleria = () => me.soJogar && !theater.classList.contains('curtain-open') && !$('#empty').hidden && !$('#empty').inert
const chatVisible = () => naGaleria() ? theater.classList.contains('galeria-chat') : !theater.classList.contains('no-chat')
// Chat escondido = modo teatro (a tela ocupa a largura); chat à mostra = layout normal. Não há mais botão de teatro.
function setChat(show, quiet) {
  if(show && !quiet)fechaLateral()
  if (!quiet && naGaleria()) {
    theater.classList.toggle('galeria-chat', show)
    $('#galeriaChat').ariaExpanded = String(show)
    if (show) $('#chatInput').focus({ preventScroll: true })
    else $('#galeriaChat').focus({ preventScroll: true })
    return
  }
  theater.classList.toggle('no-chat', !show)
  setTeatro(prefs.teatro ?? !show, true)
  setIcon(iconOf($('#btnChat')), show ? 'message-square' : 'message-square-off')
  if (!quiet) { prefs.chat = show; savePrefs() }
}
$('#btnChat').addEventListener('click', () => setChat(!chatVisible()))
// Modo teatro (como no YouTube): tela ocupa a largura, chat desce para baixo dela
function setTeatro(on, quiet) {
  theater.classList.toggle('teatro', on)
  $('#btnTeatro').setAttribute('aria-pressed', String(on))
  if (!quiet) { prefs.teatro = on; savePrefs() }
  tiles.forEach(t => t.fit?.())
}
$('#btnTeatro').addEventListener('click', () => setTeatro(!theater.classList.contains('teatro')))

// Palco: a página inteira vira a tela (o jogo ou o filme), sem a tela cheia do navegador. Mesmo layout da tela cheia.
const imersivo = () => !!document.fullscreenElement || theater.classList.contains('palco')
function setPalco(on) {
  if (on === theater.classList.contains('palco')) return
  theater.classList.toggle('palco', on)
  setTimeout(arrumaBarra, 50)
  document.body.classList.toggle('palco-on', on)
  $('#btnPalco').setAttribute('aria-pressed', String(on))
  setIcon(iconOf($('#btnPalco')), on ? 'minimize' : 'maximize-2')
  closePops()
  tiles.forEach(t => t.fit?.())
  if (on) {
    theater.querySelector('.palco-aviso')?.remove()
    theater.append(el('div', { className: 'palco-aviso', innerHTML: 'Palco · <b>Esc</b> ou <b>G</b> para voltar' }))
    setTimeout(() => theater.querySelector('.palco-aviso')?.remove(), 3300)
    poke()
  } else theater.classList.remove('idle')
}
$('#btnPalco').addEventListener('click', () => setPalco(!theater.classList.contains('palco')))
function toggleFs() {
  if (document.fullscreenElement) return document.exitFullscreen()
  theater.requestFullscreen?.().catch(() => {})
}
$('#btnFs').addEventListener('click', toggleFs)
document.addEventListener('fullscreenchange', () => {
  const fs = !!document.fullscreenElement
  closePops()
  $(fs ? '#settingsFsHome' : '#settingsHome').append($('#settingsWrap'))
  for (const id of ['contaModal', 'inviteModal', 'diaryModal']) (fs ? theater : document.body).append($('#' + id))
  setIcon(iconOf($('#btnFs')), document.fullscreenElement ? 'minimize' : 'maximize')
  poke()
})
// Em tela cheia, controles somem quando o mouse para
let idleTimer
function poke() {
  arrumaBarra()
  theater.classList.remove('idle')
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    if (!imersivo()) return
    // só segura a barra se estiver escrevendo de verdade (campo com texto) ou digitou há pouco
    const f = document.activeElement
    const typing = f?.matches('input:not([type=range]), textarea') && (f.value.trim() || performance.now() - lastKey < 4000)
    const panelOpen = [...document.querySelectorAll('.pop, .cartao, .reactgrid, #gifs, .player-settings, .jogosmenu')].some(x => !x.hidden)
    if (typing || panelOpen) return poke()
    if (theater.contains(document.activeElement)) document.activeElement.blur()
    theater.classList.add('idle')
  }, matchMedia('(pointer: coarse)').matches ? 5000 : 2500)
}
// Tela cheia em uma linha só: bonecos à esquerda, barrinha do vídeo no meio, botões à direita.
// A barrinha ocupa o que sobra entre os dois; com muita gente na fileira e pouco espaço, ela sobe.
// Em tela cheia, microfone e som saem da barra da direita e ficam logo depois dos bonecos:
// bonecos | mic e som | barrinha do vídeo | outros botões
const vozEl = el('div', { className: 'toolbar toolbar--voz' }), vozCasa = document.createComment('voicectl')
function moveVoz() {
  const v = document.querySelector('.voicectl')
  if (!v) return
  if (imersivo() && !vozEl.contains(v)) { v.before(vozCasa); vozEl.append(v); theater.append(vozEl) }
  else if (!imersivo() && vozEl.contains(v)) { vozCasa.replaceWith(v); vozEl.remove() }
}
/* Computador com a lateral (fora da tela cheia): tudo numa linha embaixo da tela, como na tela cheia:
   bonecos | barra do player | botões. A barra do vídeo principal sai de dentro do vídeo e vai para o meio
   dessa linha (fica sempre visível e não tampa a imagem). Tela de compartilhamento sem linha do tempo
   continua com a barra dentro do vídeo, no hover. */
const playerSlot = el('div', { className: 'barra-player' })
$('#theater .stage').append(playerSlot)
const linhaUnica = () => !imersivo() && innerWidth >= 1000 && document.body.classList.contains('com-lateral') && !document.body.classList.contains('locked')
function arrumaPlayer() {
  let alvo = null
  if (linhaUnica()) {
    const ok = t => t?.player && !t.el.classList.contains('thumb') && !t.player.root.classList.contains('sem-linha')
    alvo = (focusId && ok(tiles.get(focusId)) ? tiles.get(focusId) : [...tiles.values()].find(ok)) || null
  }
  for (const r of [...playerSlot.children]) {
    if (r === alvo?.player.root) continue
    r.querySelector('.player-settings')?.setAttribute('hidden', '')
    if (r._tile?.el.isConnected) r._tile.el.append(r); else r.remove()
  }
  if (alvo && alvo.player.root.parentNode !== playerSlot) playerSlot.append(alvo.player.root)
  theater.classList.toggle('player-fora', !!alvo)
}
new MutationObserver(() => arrumaPlayer()).observe($('#tiles'), { childList: true, subtree: true, attributeFilter: ['class'] })
function arrumaBarra() {
  moveVoz(); try { moveProjetar() } catch {}
  arrumaPlayer()
  if (!imersivo()) { theater.classList.remove('barra-acima'); return }
  const row = theater.querySelector('.row__seats'), tb = theater.querySelector('.toolbar:not(.toolbar--voz)')
  const W = theater.clientWidth, rr = row?.getBoundingClientRect(), tr = tb?.getBoundingClientRect(), th = theater.getBoundingClientRect()
  vozEl.style.left = (rr?.width ? rr.right - th.left + 12 : 16) + 'px'
  const vr = vozEl.getBoundingClientRect()
  const esq = vr.width ? vr.right - th.left + 12 : rr?.width ? rr.right - th.left + 14 : 16, dir = tr?.width ? th.right - tr.left + 12 : 16
  theater.style.setProperty('--tbh', (tr?.height || 52) + 'px')
  theater.classList.toggle('barra-acima', W - esq - dir < 420)
  // a barrinha mora dentro de cada tela: converte para as bordas dela
  for (const t of tiles.values()) {
    const r = t.el.getBoundingClientRect()
    t.el.style.setProperty('--esq', Math.max(8, esq - (r.left - th.left)) + 'px')
    t.el.style.setProperty('--dir', Math.max(8, dir - (th.right - r.right)) + 'px')
    t.el.style.setProperty('--bb', Math.max(0, (tr ? r.bottom - tr.bottom : 12)) + 'px')
  }
}
new ResizeObserver(arrumaBarra).observe(theater)
setTimeout(() => { const r = theater.querySelector('.row__seats'), t = theater.querySelector('.toolbar'); const o = new ResizeObserver(arrumaBarra); r && o.observe(r); t && o.observe(t); o.observe(vozEl) }, 0)
document.addEventListener('fullscreenchange', () => setTimeout(arrumaBarra, 50))
// Em tela cheia, a barra só acorda com o mouse perto dela (faixa de baixo, ou de cima quando a barra
// fica no topo) ou em cima da barra/chat; mexer o mouse no meio do filme não mostra nada.
function naZonaDaBarra(e) {
  if (e.target.closest?.('.toolbar, .toolbar--voz, .chat, .pop, .jogosmenu, .trocajogo, .player-controls, .player-settings, .midia-card')) return true
  const r = (theater.querySelector('.toolbar') || $('.toolbar'))?.getBoundingClientRect()
  const faixa = Math.max(110, (r?.height || 50) + 70)
  if (e.clientY < 130 && e.clientX < 520) return true // canto do "passando agora"
  return r && r.top < innerHeight / 2 ? e.clientY < faixa : e.clientY > innerHeight - faixa
}
theater.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (!imersivo() || naZonaDaBarra(e))) poke() })
let lastKey = 0
document.addEventListener('keydown', () => { lastKey = performance.now(); if (imersivo()) poke() }, true)
// janela sem foco ou mouse fora: esconde na hora (se não estiver escrevendo)
function idleNow() {
  if (!imersivo()) return
  const f = document.activeElement
  if (f?.matches('input:not([type=range]), textarea') && f.value.trim()) return
  clearTimeout(idleTimer); theater.classList.add('idle')
}
window.addEventListener('blur', idleNow)
document.documentElement.addEventListener('mouseleave', idleNow)
// chat em tela cheia: flutuante (metade de baixo, translúcido) ou fixo à direita
function setChatFixo(on, quiet) {
  theater.classList.toggle('chat-fixo', on)
  $('#chatModo').title = on ? 'Deixar o chat flutuando sobre o vídeo' : 'Fixar o chat à direita'
  setIcon($('#chatModo').firstChild, on ? 'maximize-2' : 'panel-right')
  if (!quiet) { prefs.chatFixo = on; savePrefs() }
  tiles.forEach(t => t.fit?.())
}
$('#chatModo').addEventListener('click', () => setChatFixo(!theater.classList.contains('chat-fixo')))
// toque: com a barra escondida, o primeiro toque só mostra os controles (não clica no que está embaixo)
let wokeAt = 0
theater.addEventListener('pointerdown', e => {
  if (theater.classList.contains('idle')) { wokeAt = Date.now(); for (const t of tiles.values()) if (t.el.contains(e.target)) t.reveal?.() }
  poke()
}, true)
theater.addEventListener('click', e => { if (Date.now() - wokeAt < 500) { e.stopPropagation(); e.preventDefault() } }, true)

// Aperte para falar
let pttDown = false, capturingKey = false
$('#pttKey').addEventListener('click', () => { capturingKey = true; $('#pttKey').textContent = 'Aperte…' })
document.querySelectorAll('input[name=vmode]').forEach(r => r.addEventListener('change', () => {
  prefs.vmode = r.value; savePrefs(); applyPrefs(); restartMic()
  toast(r.value === 'ptt' ? `Segure ${prefs.pttLabel} para falar` : 'Microfone aberto')
}))
document.addEventListener('keydown', e => {
  if (capturingKey) {
    e.preventDefault(); capturingKey = false
    if (e.key !== 'Escape') { prefs.pttKey = e.code; prefs.pttLabel = e.key.length === 1 ? e.key.toUpperCase() : e.key; savePrefs() }
    return applyPrefs()
  }
  if(e.target.closest('dialog[open]') || e.target.isContentEditable)return
  if (e.target.matches('input:not([type=range]), textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return
  if (prefs.vmode === 'ptt' && e.code === prefs.pttKey) { e.preventDefault(); if (!pttDown) { pttDown = true; renderMic() } return }
  // ← → voltam/avançam 5 s no vídeo controlável (o em foco, ou o único arquivo/Netflix na sala)
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.matches('input[type=range]')) {
    const ctrl = id => { const i = playerInfo(id); return i?.kind === 'arquivo' || (id === selfId ? !!nfxDe(myShare) : !!i?.nfx) }
    const ids = [...tiles.keys()].filter(ctrl), id = focusId && ctrl(focusId) ? focusId : ids.length === 1 ? ids[0] : null
    if (id) { e.preventDefault(); playerCommand(id, 'seek', e.key === 'ArrowLeft' ? -5 : 5); tiles.get(id)?.reveal?.() }
    return
  }
  if (e.repeat) return
  const k = e.key.toLowerCase()
  if (k === 'f') toggleFs()
  else if (k === 'c') setChat(!chatVisible())
  else if(k==='t')$('#btnTeatro').click()
  else if(k==='?' && !document.querySelector('dialog[open]')){abreAjustes();mostraAjuste('Sala')}
  else if (k === 'g') setPalco(!theater.classList.contains('palco'))
  else if (/^[1-9]$/.test(k)) react(REACTS[+k - 1]?.id)
  else if (k === 'r') toggleReactGrid()
  else if (k === 'm') toggleMute()
  else if (k === 'd') setDeaf(!me.deaf)
  else if (k === 'p') askPause()
  else if ((k === 'q' || k === 'x') && companheiro.atalho(k, focusId)) e.preventDefault()
  else if (e.key === 'Escape') { if (theater.classList.contains('palco') && !document.querySelector('.pop:not([hidden]), .reactgrid:not([hidden]), #gifs:not([hidden])')) setPalco(false); else closePops() }
  else if (e.key === 'Enter' && chatVisible()) { e.preventDefault(); $('#chatInput').focus() }
})
document.addEventListener('keyup', e => { if (e.code === prefs.pttKey && pttDown) { pttDown = false; renderMic() } })
window.addEventListener('blur', () => { if (pttDown) { pttDown = false; renderMic() } })

/* ---------- Reações (saem da cabeça do boneco) ----------
   Item: { e: código Noto } = emoji animado, ou { k: ícone Lucide, c: cor } (temas antigos). */
const REACTS = (CFG.reacoes || EMOJI).map(r => ({ ...r, id: r.e || r.k }))
const REACT_BY = Object.fromEntries(REACTS.map(r => [r.id, r]))
REACT_BY.aplauso={id:'aplauso',label:'Bis!'}
const EMO_BY = Object.fromEntries(EMOJI.map(r => [r.e, { ...r, id: r.e }]))
const MEME_LIST = CFG.memes || MEMES
const MEME_BY = Object.fromEntries(MEME_LIST.map(m => [m.id, m]))
function reactArt(def, size, still) {
  if(def.id==='aplauso'){
    const f=figura(def.id)
    f.style.width=size+'px'
    return f
  }
  if (def.e) {
    const img = el('img', { className: 'remoji', src: `reacoes/emoji/${def.e}.${still ? 'png' : 'webp'}`, alt: def.label, width: size, height: size, draggable: false })
    if (still) img.onerror = () => { img.onerror = null; img.src = `reacoes/emoji/${def.e}.webp` }
    return img
  }
  const s = icon(def.k)
  s.style.cssText = `color:${def.c || 'currentColor'};width:${size}px;height:${size}px`
  return s
}
const fxEl = $('#fx')
// Ponto da cabeça do boneco (relativo ao #theater)
function headPos(key) {
  const node = seatNodes.get(key)
  const art = node?.classList.contains('online') && node.querySelector('.seat__avatar img, .seat__avatar .pfp')
  if (!art || !art.getClientRects().length) return null
  const r = art.getBoundingClientRect(), t = theater.getBoundingClientRect()
  const boneco = !node.classList.contains('seat--pfp')
  return { x: r.left - t.left + r.width * (boneco ? .42 : .5), y: r.top - t.top + r.height * (boneco ? .08 : 0) }
}
function fallbackPos() {
  const r = $('#screenInner').getBoundingClientRect(), t = theater.getBoundingClientRect()
  return { x: r.right - t.left - 60 - Math.random() * 120, y: r.bottom - t.top - 20 }
}
let reactCount = 0
const clapAt = new Map()
function showReact(id, key) {
  const def = REACT_BY[id]
  if (!def) return
  gesto(seatNodes.get(key),id)
  const av=avatarSala(key)
  reagirPet(av,def.e||id,av?.querySelector('[data-item=papagaio]')?reactArt(def,25):null)
  reactCount++
  if (def.e === '1f44f' || id==='aplauso') {
    setPose(key, 'palmas', 2600)
    // som de aplauso: um por pessoa a cada 2,5 s (segurar a tecla não vira metralhadora)
    if (Date.now() - (clapAt.get(key) || 0) > 2500) { clapAt.set(key, Date.now()); sfx('palmas', key) }
  }
  else if (def.e === '1f37f') setPose(key, 'pipoca', 4500)
  const old = fxEl.querySelectorAll('.fx__react')
  if (old.length > 50) old[0].remove()
  const p = headPos(key) || fallbackPos()
  const r = el('div', { className: 'fx__react' }, reactArt(def, 46))
  const dur = 2.3 + Math.random() * .9
  r.style.cssText = `left:${p.x.toFixed(0)}px;top:${p.y.toFixed(0)}px;--dx:${(Math.random() * 70 - 35).toFixed(0)}px;--rot:${(Math.random() * 30 - 15).toFixed(0)}deg;--s:${(.8 + Math.random() * .35).toFixed(2)};animation-duration:${dur.toFixed(2)}s`
  r.addEventListener('animationend', () => r.remove())
  fxEl.append(r)
}
const memeShown = new Map() // key -> cartão na tela (um por pessoa)
function showMeme(id, key) {
  const m = MEME_BY[id]
  if (!m) { if (/^u-[a-f0-9]{24}$/.test(id) && !showMeme.tried?.has(id)) { (showMeme.tried ||= new Set()).add(id); loadMemesUser(true).then(() => showMeme(id, key)) } return }
  reactCount++
  memeShown.get(key)?.remove()
  const p = headPos(key) || fallbackPos()
  const w = Math.min(200, theater.clientWidth * .3)
  const x = Math.max(8, Math.min(theater.clientWidth - w - 8, p.x - w * .25))
  const card = el('div', { className: 'fx__meme' }, el('img', { src: m.src, alt: m.label, draggable: false }))
  card.style.cssText = `left:${x.toFixed(0)}px;top:${p.y.toFixed(0)}px;width:${w.toFixed(0)}px;--ox:${(p.x - x).toFixed(0)}px;--rot:${(Math.random() * 8 - 4).toFixed(1)}deg`
  card.addEventListener('animationend', () => card.remove())
  memeShown.set(key, card)
  fxEl.append(card)
}
let lastReact = 0, lastMeme = 0
const memeFrom = new Map()
function react(id) {
  if (!id || !REACT_BY[id]) return
  const now = performance.now()
  if (now - lastReact < 140) return
  lastReact = now
  showReact(id, me.key)
  actions?.react.send({ k: id })
}
function sendMeme(id) {
  if (Date.now() - lastMeme < 5000) return toast('Calma, um meme de cada vez', 1600)
  lastMeme = Date.now()
  showMeme(id, me.key)
  actions?.react.send({ m: id })
  toggleReactGrid(false)
}
const ultimosToques=new Map()
function intervaloToque(id,ms){
  if(Date.now()-(ultimosToques.get(id)||0)<ms)return false
  ultimosToques.set(id,Date.now())
  return true
}
function toque(key){
  const ac=mix.ac
  if(!ac || me.deaf || !prefs.sfx)return
  for(const [i,hz] of [587,880].entries()){
    const t=ac.currentTime+i*.11, o=ac.createOscillator(), g=ac.createGain()
    o.frequency.value=hz
    g.gain.setValueAtTime(.0001,t)
    g.gain.exponentialRampToValueAtTime(Math.max(.0001,.085*personGain(key,'effects')),t+.009)
    g.gain.exponentialRampToValueAtTime(.0001,t+.22)
    o.connect(g).connect(mix.sfx)
    o.start(t);o.stop(t+.23)
  }
}
function audioSala(){
  if(me.deaf||prefs.sfx<=0)return
  return [audioCtx(),mix.sfx]
}
function somPresenca(nome,p){
  const chegada=nome==='euEntrei'||nome==='entrou'
  const id=p.aderecos?.find(x=>(chegada?entradas:saidas).includes(x))
  if(chegada)for(const av of filaViva())reagirPet(av,'entrou')
  if(id)somItem(id,audioSala(),personGain(p.key,'effects'),p!==me)
  else sfx(nome,p===me?undefined:p.key)
}
function filaViva(){
  return [...document.querySelectorAll('.seat.online:not(.ghost) .seat__avatar')].filter(n=>n.offsetWidth)
}
setInterval(()=>{if(room){passeio(filaViva());if(peers.size)aquecer(audioSala())}},14500)
// Durante um jogo a fileira some, e nem todo jogo mostra todo mundo. Estes rostos na barra garantem
// um lugar para segurar (sussurrar) e arrastar (brincar) em qualquer mesa.
function desenhaPlateia(){
  const raiz=$('#plateia'); if(!raiz)return
  const gente=foco&&foco!=='faixa'&&room&&!me.soJogar?[me,...[...peers.values()].filter(p=>p.key&&p.key!==me.key&&!p.saindo)]:[]
  const unicos=[...new Map(gente.map(p=>[p.key,p])).values()]
  raiz.hidden=unicos.length<2
  const sinal=raiz.hidden?'':unicos.map(p=>p.key+'|'+p.name).join()
  if(raiz.dataset.sinal!==sinal){
    raiz.dataset.sinal=sinal
    raiz.replaceChildren(...(sinal?unicos:[]).map(p=>{
      const img=pfpImg(p.key,32,p.name); img.dataset.quem=p.key; img.draggable=false
      if(p!==me){img.dataset.cochicho=p.key;img.setAttribute('aria-label',p.name+': segure para sussurrar, arraste para brincar')}
      return el('span',{className:'plateia__rosto'},img)
    }))
  }
  if(sinal)unicos.forEach((p,i)=>{const n=raiz.children[i];n.classList.toggle('fala',!!p.speaking&&!p.muted);n.classList.toggle('fora',!!p.hidden)})
}
// Com um jogo aberto a fileira fica invisível: vale o retrato da pessoa dentro do jogo.
function avatarSala(key){
  const visivel=n=>n?.offsetWidth&&n.checkVisibility?.({opacityProperty:true,visibilityProperty:true})!==false
  const av=seatNodes.get(key)?.querySelector('.seat__avatar')
  if(visivel(av))return av
  return [...document.querySelectorAll('.pfp[data-quem]')].find(n=>n.dataset.quem===key&&visivel(n))||(av?.offsetWidth?av:undefined)
}
function petDe(p){return p?.aderecos?.find(id=>Object.hasOwn(falas,id))}
const lembranca=memoriaPet()
let seriePet=0,proximaCena=0,duplaApos=0,escutarFrases=false
const vezPet=relogioPet(id=>{
  if(foco===id&&jogos[id]?.ativo?.()&&!me.speaking)cenaLocal('demora')
})
function parceiroPet(){
  const lista=[...peers.values()].filter(p=>p.key&&p.key!==me.key&&!p.saindo&&petDe(p)&&(!foco||p.mesa===foco))
  return lista[Math.floor(Math.random()*lista.length)]
}
function cenaLocal(tipo,parceiro,prioridade=false){
  const id=petDe(me),agora=Date.now()
  if(!tipo||!id||!room||document.hidden||sus||nivelPet()==='Quieto'||document.querySelector('dialog[open]'))return false
  if(!prioridade&&(agora<proximaCena||(tipo==='dupla'&&agora<duplaApos)||susChegando()))return false
  const dupla=tipo==='dupla'
  if(dupla){
    if(prefs.duplasPet===false||!petDe(parceiro))return false
    duplaApos=agora+180000
  }
  const cena=cenaPet[dupla?'pergunta':tipo]
  if(!cena)return false
  const n=indiceCena(cena,id,prefs.acido!==false)
  if(n==null)return false
  proximaCena=agora+(nivelPet()==='Tagarela'?15000:40000)
  const audio=()=>prefs.vozPet===false?null:audioSala()
  const animar=p=>{
    if(prefs.movimento===false||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    avatarSala(p.key)?.querySelector('[data-item="'+petDe(p)+'"]')?.animate(
      [0,-8,0,-5,0].map(y=>({transform:'translateY('+y+'px) rotate('+y+'deg)'})),760)
  }
  animar(me)
  falar(id,n,null,audio(),dupla?()=>{
    if(!room||sus||document.hidden||petDe(me)!==id||!petDe(parceiro)||![...peers.values()].includes(parceiro)||parceiro.saindo||prefs.duplasPet===false)return
    animar(parceiro)
    falar(petDe(parceiro),cenaPet.resposta.indice,null,audio())
  }:null)
  return true
}
function frasePet(texto){
  const pet=petDe(me)
  if(!pet||!room||sus||nivelPet()==='Quieto')return
  const tipo=lembranca.frase(gatilho(texto),foco,pet,Date.now())
  if(tipo)cenaLocal(tipo,tipo==='dupla'?parceiroPet():null)
}
const escutaLocal=escutaPet({
  faixa:()=>escutarFrases&&room&&!me.muted&&!me.soJogar&&!sus&&nivelPet()!=='Quieto'&&petDe(me)?mic?.stream.getAudioTracks()[0]:null,
  ouviu:frasePet,
  indisponivel:()=>{
    escutarFrases=false
    const campo=document.querySelector('#petEscuta')
    if(campo)campo.checked=false
    toast('Reconhecimento local em português indisponível. Os pets continuam reagindo ao chat.',5500)
  }
})
function opcaoEscuta(){
  const campo=setToggle('Reagir ao que eu digo','Só nesta sessão, com microfone aberto e português local disponível. Pausa nos sussurros.',()=>escutarFrases,v=>{
    escutarFrases=v
    escutaLocal.iniciar()
    if(v&&nivelPet()==='Quieto')toast('Seu pet está no Quieto. Escolha Normal ou Tagarela para ele responder.')
    else if(v&&(!petDe(me)||me.muted||me.soJogar||!mic))toast('Ativa quando você equipar um pet e ligar o microfone na call.')
  })
  campo.querySelector('input').id='petEscuta'
  return campo
}
// Quem já tinha desligado os comentários continua com o pet quieto.
const NIVEIS_PET={Quieto:'Só fala no fim da partida',Normal:'Comenta de vez em quando',Tagarela:'Comenta quase tudo'}
const nivelPet=()=>prefs.petFala||(prefs.cenasPet===false?'Quieto':'Normal')
function ajustesPets(){
  const dica=el('small',{textContent:NIVEIS_PET[nivelPet()]})
  const grupo=el('div',{className:'segmento',role:'group',ariaLabel:'Quanto o pet fala'},...Object.keys(NIVEIS_PET).map(nome=>{
    const b=el('button',{type:'button',className:'bt',textContent:nome,ariaPressed:String(nivelPet()===nome),onclick:()=>{
      prefs.petFala=nome
      savePrefs()
      lembranca.limpar()
      pararFala()
      escutaLocal.iniciar()
      dica.textContent=NIVEIS_PET[nome]
      for(const x of grupo.children)x.ariaPressed=String(x===b)
    }})
    return b
  }))
  return [
    el('div',{className:'fala-nivel'},el('b',{textContent:'Quanto o seu pet fala'}),grupo,dica),
    setToggle('Voz','Só você ouve o seu pet. Sem voz, fica só o balão.',()=>prefs.vozPet!==false,v=>{prefs.vozPet=v;pararFala()}),
    setToggle('Palavrões','Inclui as falas sem filtro nas derrotas e nos comentários',()=>prefs.acido!==false,v=>{prefs.acido=v;pararFala()}),
    setToggle('Conversar com outros pets','O seu pode puxar papo com o de um amigo',()=>prefs.duplasPet!==false,v=>{prefs.duplasPet=v;pararFala()}),
    opcaoEscuta(),
    setToggle('Mostrar os pets dos amigos','Desligue para ver só o seu na plateia',()=>prefs.petsAmigos!==false,v=>{prefs.petsAmigos=v;renderSeats()})
  ]
}
function ouvirPet(id,{venceu,cena},palco){
  if(!cena)return vozPet(id,venceu,palco)
  const n=indiceCena(cenaPet[cena],id,true)
  if(n!=null)falar(id,n,palco,prefs.vozPet===false?null:audioSala())
}
function vozPet(id,venceu,palco){
  if(!falas[id])return
  const n=escolherFala(id,venceu,prefs.acido!==false)
  falar(id,n,palco,prefs.vozPet===false?null:audioSala())
}
function testarItem(id,palco,venceu){
  if(falas[id])return vozPet(id,venceu,palco)
  somItem(id,audioSala())
  efeito(id,null,palco.querySelector('.cine-modelo'),palco)
}
function fimVisual(p,venceu){
  const av=avatarSala(p.key),acao=venceu?'ganhou':'perdeu'
  gesto(seatNodes.get(p.key),acao)
  reagirPet(av,acao)
  const id=p.aderecos?.find(i=>(venceu?vitorias:derrotas).includes(i))
  if(id&&(!['chuva','fumaca'].includes(id)||!av?.classList.contains('seat__avatar'))){
    efeito(id,av,av)
    somItem(id,audioSala(),personGain(p.key,'effects'))
  }
}
function resultadoLocal(m,mesa){
  const resposta=lembranca.resultado(mesa,petDe(me),m.venceu,Date.now())
  if(m.semVencedor)return
  fimVisual(me,m.venceu)
  const serie=sequencia(seriePet,m.venceu)
  seriePet=serie.n
  // Na terceira derrota, o pet pede uma segunda opinião a outro pet da mesa.
  const dupla=!resposta&&seriePet===-3&&Date.now()>=duplaApos&&cenaLocal('dupla',parceiroPet(),true)
  if(!dupla&&!cenaLocal(resposta||serie.cena,null,true))vozPet(petDe(me),m.venceu)
  proximaCena=Date.now()+10000
  if(me.aderecos?.some(id=>id==='dragao'||vitorias.includes(id)||derrotas.includes(id)))actions?.react.send({final:!!m.venceu})
}
let ursoCom=null
// Rajada curta e depois uma por vez. Quem recebe tolera um pouco mais, por causa do atraso da rede.
const meuRitmo=ritmo(5,650), ritmoDeles=ritmo(8,500), sequenciaDe=sequencias()
// Devolve quantas seguidas já foram, ou 0 se não saiu.
function brincarNaSala(p,id,para,semente){
  if(!p?.key||p.key===para||!podeBrincar(id,p.aderecos||[],ursoCom===p.key))return 0
  if(para!==me.key&&![...peers.values()].some(q=>q.key===para&&!q.saindo))return 0
  const meu=p.key===me.key, unica=id==='foto'
  if(!(meu?meuRitmo:ritmoDeles)(p.key)||unica&&!intervaloToque('foto:'+p.key,5000))return 0
  semente=Number.isInteger(semente)&&semente>=0?semente%1000:meu?Math.floor(Math.random()*1000):0
  if(id==='ursinho')ursoCom=para
  if(meu)actions?.react.send({brincar:id,para,n:semente})
  else if(prefs.brincadeiras===false||(para===me.key&&['campainha','cutucao'].includes(id)&&prefs.cutucadas===false))return 0
  const n=sequenciaDe(p.key,id,para)
  if(para===me.key&&id==='tomate'&&n===1)cenaLocal('tomate')
  if(id==='ursinho'&&para===me.key)cenaLocal('dupla',p)
  brincar(id,{de:avatarSala(p.key),para:avatarSala(para),n,semente})
  somBrincadeira(id,audioSala(),personGain(p.key,'effects'),n)
  if(para===me.key&&!meu){
    piscaTitulo(nomeDe(p.key))
    if(Math.random()<.3)setTimeout(()=>cenaLocal('brincaram'),2600)
  }
  if(unica&&meu){
    const fila=[...seatNodes].filter(([,n])=>n.matches('.online:not(.ghost)')).map(([key,n])=>({av:n.querySelector('.seat__avatar'),nome:nomeDe(key)}))
    setTimeout(()=>fotoTurma(fila),2600)
  }
  if(para===me.key)oferecerRevide(p,id)
  return n
}
const bolha=criarBolha({el})
// Logo depois de mandar, a bolha fica embaixo do ponteiro: clicar de novo repete.
function mandar(key,id,x,y){
  const n=brincarNaSala(me,id,key)
  if(n)aprendeu('brinca')
  if(!n)return toast('Calma, uma de cada vez',1400)
  if(['foto','ursinho'].includes(id))return
  bolha.mostrar({arte:figura(id),titulo:'Mandar de novo: '+nomeItem(id),x,y,ms:2600,acao:()=>brincarNaSala(me,id,key)})
}
function oferecerRevide(p,id){
  const troco=podeBrincar(id,me.aderecos||[],ursoCom===me.key)?id:'cutucao'
  const r=avatarSala(me.key)?.getBoundingClientRect()
  bolha.mostrar({arte:figura(troco),texto:[el('span',{textContent:nomeDe(p.key)+' · '+nomeItem(id)}),el('strong',{textContent:id==='ursinho'?'Passar de volta':'Revidar'})],titulo:'Revidar com '+nomeItem(troco),
    x:r?r.left+r.width/2:innerWidth/2,y:r?r.top-86:innerHeight-90,ms:5000,acao:()=>brincarNaSala(me,troco,p.key)&&true})
}
function opcoesPara(key){
  const pessoa=[...peers.values()].find(p=>p.key===key&&!p.saindo)
  if(!pessoa||key===me.key)return []
  const lista=[...gratis,...brincadeiras].filter(id=>podeBrincar(id,me.aderecos||[],ursoCom===me.key)).map(id=>({id,nome:nomeItem(id),arte:()=>figura(id)}))
  if(petDe(me)&&petDe(pessoa)&&prefs.duplasPet!==false&&nivelPet()!=='Quieto')lista.push({nome:'Pets conversarem',classe:'roleta__item--acao',arte:()=>icon('paw-print'),dica:'Solte para ouvir',dicaClique:'Clique para ouvir',acao:()=>cenaLocal('dupla',pessoa,true)})
  if(brincadeiras.some(id=>!(me.aderecos||[]).includes(id)))lista.push({nome:'Mais brincadeiras',classe:'roleta__item--acao',arte:()=>icon('plus'),dica:'Solte para abrir a loja',dicaClique:'Abrir a loja',acao:()=>clube.abrir('Loja','Brincadeira')})
  return lista
}
const roleta=criarRoleta({el,opcoes:opcoesPara,
  escolher:(key,o,x,y)=>o.acao?o.acao():mandar(key,o.id,x,y),
  som:(nome,volume,vel)=>somRoleta(nome,audioSala(),volume,vel),
  parado:key=>{
    const pessoa=[...peers.values()].find(p=>p.key===key&&!p.saindo)
    if(me.soJogar||me.deaf||!pessoa||pessoa.soJogar)return null
    const ligado=sus?.key===key
    // Dentro do jogo o gesto é quase sempre para sussurrar: espera menos.
    return {espera:foco?380:560,arte:()=>icon(ligado?'ear-off':'ear'),nome:ligado?'Parar o sussurro':'Sussurrar para '+nomeDe(key),
      clique:()=>{aprendeu('sus');ligado?paraSussurro():sussurrar(key,'fixo')},
      inicio:(x,y)=>{aprendeu('sus');sussurrar(key,'segura');abreCapsula(key,x,y)},
      mover:moveCapsula,
      fim:()=>{const fica=capsula?.classList.contains('travou');fechaCapsula();if(!fica&&sus?.key===key&&sus.modo==='segura')paraSussurro()}}
  }
})

function gotReact(d, peerId) {
  const autor=peers.get(peerId)
  if(d?.brincar||typeof d?.final==='boolean'){
    if(!autor?.key||autor.saindo||autor.key===me.key)return
    if(d.brincar)return brincarNaSala(autor,d.brincar,d.para,d.n)
    if(prefs.brincadeiras!==false&&intervaloToque('final:'+autor.key,4500))fimVisual(autor,d.final)
    return
  }
  const key = peers.get(peerId)?.key
  if (d?.stop) { if (liveSounds.size) { stopSounds(); toast(`${peers.get(peerId)?.name || 'Alguém'} parou o som`, 1800) } return }
  if (typeof d?.s === 'string') {
    if (Date.now() - (soundFrom.get(peerId) || 0) < 2500) return
    soundFrom.set(peerId, Date.now())
    return playSound(d.s, String(d.n || '').slice(0, 40), key)
  }
  if (typeof d?.m === 'string') {
    if (Date.now() - (memeFrom.get(peerId) || 0) < 3000) return
    memeFrom.set(peerId, Date.now())
    return showMeme(d.m, key)
  }
  if(d?.k==='aplauso' && !peers.get(peerId)?.aderecos?.includes('aplauso'))return
  showReact(d?.k, key)
}
const rgrid = $('#reactGrid')
REACTS.forEach((def, i) => {
  const art = reactArt(def, 34, true)
  const b = el('button', { type: 'button', className: 'reactgrid__item', title: def.label + (i < 9 ? ` (${i + 1})` : '') }, art, el('span', { textContent: def.label }))
  if (def.e) {
    b.addEventListener('pointerenter', () => { art.src = `reacoes/emoji/${def.e}.webp` })
    b.addEventListener('pointerleave', () => { art.src = `reacoes/emoji/${def.e}.png` })
  }
  let hold, first
  const stop = () => { clearTimeout(first); clearInterval(hold) }
  b.addEventListener('pointerdown', e => { e.preventDefault(); react(def.id); first = setTimeout(() => { hold = setInterval(() => react(def.id), 150) }, 300) })
  ;['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop))
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); react(def.id) } })
  $('#reactEmoji').append(b)
})
function memeButton(m) {
  const b = el('button', { type: 'button', className: 'reactgrid__meme', title: m.label + (m.byName ? ` · por ${m.byName}` : '') }, el('img', { src: m.src, alt: m.label, loading: 'lazy', draggable: false }))
  b.dataset.id = m.id
  b.addEventListener('click', () => sendMeme(m.id))
  // quem adicionou pode apagar (botão direito / segurar)
  if (m.by) b.addEventListener('contextmenu', async e => {
    if (m.by !== me.key) return
    e.preventDefault()
    if (!window.confirm(`Apagar o meme “${m.label}”?`)) return
    const r = await api('chat', { method: 'POST', body: { r: roomId, memeDel: m.id, key: me.key } })
    if (!r?.ok) return toast('Não consegui apagar.')
    delete MEME_BY[m.id]; b.remove(); toast('Meme apagado', 1500)
  })
  b._busca = semAcento(`${m.label} ${m.id.replace(/-/g, ' ')} ${m.tags || ''} ${m.byName || ''}`)
  return b
}
MEME_LIST.forEach(m => $('#reactMemes').append(memeButton(m)))
// memes que o pessoal adicionou: ficam no servidor e valem para todas as salas
let memesUser = 0
async function loadMemesUser(force) {
  if (!force && Date.now() - memesUser < 30000) return
  memesUser = Date.now()
  const r = await api('chat?memes=1')
  if (!r?.list) return
  const grid = $('#reactMemes')
  for (const raw of r.list.slice().reverse()) {
    const m = { ...raw, src: `api/chat?img=${raw.id.slice(2)}` }
    if (MEME_BY[m.id]) continue
    MEME_BY[m.id] = m
    grid.insertBefore(memeButton(m), $('#memeAdd').nextSibling)
  }
  $('#memesQ').dispatchEvent(new Event('input'))
}
loadMemesUser(true)
let memeNovo = null
$('#memeAdd').addEventListener('click', () => $('#memeFile').click())
$('#memeFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''
  if (!f?.type?.startsWith('image/')) return
  if (f.size > 25e6) return toast('Imagem grande demais.')
  let data = ''
  if (f.type === 'image/gif' && f.size < 650e3) data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f) })
  else {
    const bmp = await createImageBitmap(f).catch(() => null)
    if (!bmp) return toast('Não consegui abrir essa imagem.')
    for (const [max, q] of [[560, .85], [460, .75], [360, .65]]) {
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) })
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
      data = c.toDataURL('image/webp', q)
      if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', q)
      if (data.length < 650e3) break
    }
  }
  memeNovo = data
  $('#memeNovoImg').src = data
  $('#memeNovoNome').value = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 40)
  $('#memeNovoTags').value = ''
  $('#memeNovo').hidden = false
  $('#memeNovoNome').select()
})
$('#memeNovoCancel').addEventListener('click', () => { memeNovo = null; $('#memeNovo').hidden = true })
$('#memeNovo').addEventListener('submit', async e => {
  e.preventDefault()
  const label = $('#memeNovoNome').value.trim()
  if (!memeNovo || !label) return
  const btn = $('#memeNovoSalvar'); btn.disabled = true
  const r = await api('chat', { method: 'POST', body: { r: roomId || 'xxxxxx', meme: { img: memeNovo, label, tags: $('#memeNovoTags').value, key: me.key, name: me.name } } })
  btn.disabled = false
  if (!r?.id) return toast('Não consegui salvar o meme.')
  const m = { ...r, src: `api/chat?img=${r.id.slice(2)}` }
  MEME_BY[m.id] = m
  $('#reactMemes').insertBefore(memeButton(m), $('#memeAdd').nextSibling)
  memeNovo = null; $('#memeNovo').hidden = true
  toast(`Meme “${label}” adicionado para todo mundo`, 2200)
})
function semAcento(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() }
// busca de memes: por nome e palavras-chave, sem ligar para acento
$('#memesQ').addEventListener('input', () => {
  const words = semAcento($('#memesQ').value).split(/\s+/).filter(Boolean)
  let n = 0
  for (const b of $('#reactMemes').children) { if (!b._busca) continue; const ok = words.every(w => b._busca.includes(w)); b.hidden = !ok; n += ok }
  $('#memesNada').hidden = n > 0
})
document.querySelectorAll('.reactgrid__tab').forEach(t => t.addEventListener('click', () => {
  document.querySelectorAll('.reactgrid__tab').forEach(x => x.setAttribute('aria-selected', String(x === t)))
  $('#reactEmoji').hidden = t.dataset.tab !== 'emoji'
  $('.reactgrid__credit').hidden = t.dataset.tab !== 'emoji'
  $('#reactMemesBox').hidden = t.dataset.tab !== 'memes'
  if (t.dataset.tab === 'memes') { $('#memesQ').focus(); loadMemesUser() }
  $('#reactSons').hidden = t.dataset.tab !== 'sons'
  if (t.dataset.tab === 'sons') { loadSons(); $('#sonsQ').focus() }
}))
const bis=el('button',{type:'button',title:'Bis!',className:'reactgrid__item',onclick:()=>react('aplauso'),hidden:true},reactArt(REACT_BY.aplauso,34),el('span',{textContent:'Bis!'}))
$('#reactEmoji').append(bis)
function toggleReactGrid(open = rgrid.hidden) {
  bis.hidden=!me.aderecos?.includes('aplauso')
  closePops(open ? rgrid : null)
  rgrid.hidden = !open
  $('#btnReact').setAttribute('aria-expanded', String(open))
}
$('#btnReact').addEventListener('click', () => toggleReactGrid())
// Passar o mouse no botão de reações: atalhos para ir direto a Reações, Memes ou Sons
const atalhoReact = el('div', { className: 'react-atalho', hidden: true }, ...[['emoji', '😀', 'Reações'], ['memes', '🖼️', 'Memes'], ['sons', '🔊', 'Sons']].map(([tab, e, nome]) => {
  const b = el('button', { type: 'button', title: nome }, el('i', { textContent: e }), el('span', { textContent: nome }))
  b.addEventListener('click', () => { atalhoReact.hidden = true; toggleReactGrid(true); document.querySelector(`.reactgrid__tab[data-tab="${tab}"]`)?.click() })
  return b
}))
$('#btnReact').closest('.popwrap').append(atalhoReact)
let atalhoT = 0
const mostraAtalho = on => { clearTimeout(atalhoT); atalhoT = setTimeout(() => { atalhoReact.hidden = !on || !rgrid.hidden }, on ? 260 : 220) }
$('#btnReact').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') mostraAtalho(true) })
$('#btnReact').addEventListener('pointerleave', () => mostraAtalho(false))
atalhoReact.addEventListener('pointerenter', () => clearTimeout(atalhoT))
atalhoReact.addEventListener('pointerleave', () => mostraAtalho(false))
$('#btnReact').addEventListener('click', () => { clearTimeout(atalhoT); atalhoReact.hidden = true })

/* ---------- Soundboard (MyInstants): o som toca para todos, no canal "Sons" da mesa de som ---------- */
const soundFrom = new Map(), soundBuf = new Map()
let lastSound = 0, sonsReq = 0, sonsTimer
const okSound = f => /^\/media\/sounds\/[\w.%()+-]{1,160}\.mp3$/i.test(f)
/* Volume justo: mede o som (nível das partes altas e pico) e ajusta para ficar perto do nível de diálogo,
   sem estourar. O limitador do canal segura o que ainda passar. */
const SOUND_TARGET = .11 // ≈ -19 dBFS nas partes altas: mesmo nível das vozes e do filme
function measureSound(buf) {
  const n = buf.numberOfChannels, len = buf.length, win = Math.max(1, Math.round(buf.sampleRate * .05))
  const ch = Array.from({ length: n }, (_, i) => buf.getChannelData(i))
  let peak = 0
  const rms = []
  for (let s = 0; s < len; s += win) {
    const e = Math.min(len, s + win)
    let sum = 0
    for (let i = s; i < e; i++) for (const c of ch) { const x = c[i]; sum += x * x; const a = x < 0 ? -x : x; if (a > peak) peak = a }
    rms.push(Math.sqrt(sum / ((e - s) * n)))
  }
  const loud = rms.filter(r => r > 1e-4).sort((a, b) => a - b)
  const level = loud.length ? loud[Math.floor(loud.length * .9)] : 0
  let g = level ? SOUND_TARGET / level : 1
  g = Math.min(g, 4) // som baixinho sobe até 4×
  if (peak * g > .9) g = .9 / peak // pico abaixo de -1 dB (o limitador segura o resto)
  return g
}
async function getSound(f) {
  let s = soundBuf.get(f)
  if (!s) {
    const buf = await audioCtx().decodeAudioData(await (await fetch('api/sons?f=' + encodeURIComponent(f))).arrayBuffer())
    s = { buf, g: measureSound(buf) }
    soundBuf.set(f, s)
  }
  return s
}
// toca com entrada e saída suaves (sem estalo) e no máximo 10 s
function startSound({ buf, g }, dest) {
  const ac = audioCtx(), t = ac.currentTime, end = Math.min(buf.duration, 10)
  const src = ac.createBufferSource(), env = ac.createGain()
  src.buffer = buf
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(g, t + .012)
  if (end < buf.duration) { env.gain.setValueAtTime(g, t + end - .25); env.gain.linearRampToValueAtTime(0, t + end) }
  src.connect(env)
  if (dest) env.connect(dest)
  src.start(); src.stop(t + end)
  return { src, env }
}
async function playSound(f, n, key) {
  if (!okSound(f)) return
  try {
    const { src, env } = startSound(await getSound(f))
    connectUserSound(env, mix.board, key, 'board')
    const clean = env.onended // a limpeza do canal da pessoa fica no fim do som
    const live = { src, env, n: n || 'som' }
    liveSounds.add(live); renderSomStop()
    src.onended = () => { clean?.(); env.disconnect(); liveSounds.delete(live); renderSomStop() }
  } catch { return }
  // um rótulo sobe da cabeça de quem tocou
  const p = headPos(key) || fallbackPos()
  const tag = el('div', { className: 'fx__sound' }, icon('volume-2'), el('span', { textContent: n || 'som' }))
  tag.style.cssText = `left:${p.x.toFixed(0)}px;top:${p.y.toFixed(0)}px`
  tag.addEventListener('animationend', () => tag.remove())
  fxEl.append(tag)
}
// Sons tocando agora: botão de parar ao lado das reações, com destaque
const liveSounds = new Set()
function renderSomStop() {
  const b = $('#btnSomStop'), last = [...liveSounds].pop()
  b.hidden = !last
  if (last) { b.querySelector('span').textContent = `Parar “${last.n.slice(0, 18)}${last.n.length > 18 ? '…' : ''}”`; poke() }
}
function stopSounds() {
  liveSounds.forEach(({ src, env }) => { try { env.gain.cancelScheduledValues(0); env.gain.setTargetAtTime(0, audioCtx().currentTime, .03); src.stop(audioCtx().currentTime + .12) } catch {} })
}
$('#btnSomStop').addEventListener('click', () => {
  if (!liveSounds.size) return
  stopSounds(); stopPreview()
  actions?.react.send({ stop: 1 })
})
// Prévia: toca só para você (no volume do soundboard), sem mandar para a sala
let preview = null
function stopPreview() {
  if (!preview) return
  try { preview.src.stop() } catch {}
  preview.btn.classList.remove('tocando'); setIcon(preview.btn.firstChild, 'headphones')
  preview = null
}
async function previewSound(s, btn) {
  const same = preview?.f === s.f
  stopPreview()
  if (same) return
  btn.classList.add('tocando'); setIcon(btn.firstChild, 'square')
  preview = { f: s.f, btn, src: null }
  try {
    const snd = await getSound(s.f)
    if (preview?.f !== s.f) return
    const { src } = startSound(snd, mix.board)
    preview.src = src
    src.onended = () => { if (preview?.src === src) stopPreview() }
  } catch { stopPreview(); toast('Não deu para tocar esse som.') }
}
function sendSound(s) {
  if (Date.now() - lastSound < 3000) return toast('Calma, um som de cada vez', 1600)
  lastSound = Date.now()
  playSound(s.f, s.n, me.key)
  actions?.react.send({ s: s.f, n: s.n })
  prefs.sonsRec = [s, ...prefs.sonsRec.filter(x => x.f !== s.f)].slice(0, 12)
  savePrefs()
  api('sons', { method: 'POST', body: { f: s.f, n: s.n, c: s.c } }) // conta para "mais tocados na sala"
}
// Soundboard em botões quadrados: a cor do som no fundo, nome grande; o fone no canto ouve só você
function sonsList(list, title, extra) {
  const kids = list.map(s => {
    const send = el('button', { type: 'button', className: 'sons__send', title: `Tocar para todos: ${s.n}` },
      el('span', { className: 'sons__ic' }, icon('play')), el('span', { className: 'sons__name', textContent: s.n }),
      s.vezes ? el('small', { className: 'sons__vezes', textContent: `${s.vezes}×` }) : '')
    send.addEventListener('click', () => { stopPreview(); sendSound(s); send.classList.remove('foi'); void send.offsetWidth; send.classList.add('foi') })
    const prev = el('button', { type: 'button', className: 'sons__prev', title: 'Ouvir só você', ariaLabel: `Ouvir ${s.n} só você` }, icon('headphones'))
    prev.addEventListener('click', () => previewSound(s, prev))
    const item = el('div', { className: 'sons__item' }, send, prev)
    const c = /^#[0-9a-f]{6}$/i.test(s.c || '') && !/^#(000000|ffffff)$/i.test(s.c) ? s.c : 'var(--accent)'
    item.style.setProperty('--c', c)
    return item
  })
  return title ? [el('p', { className: 'sons__title' }, el('span', { textContent: title }), extra || ''), ...kids] : kids
}
async function loadSons() {
  const q = $('#sonsQ').value.trim()
  const req = ++sonsReq
  const grid = $('#sonsGrid')
  if (!grid.children.length || q) grid.replaceChildren(...Array.from({ length: 9 }, () => el('div', { className: 'sons__item sons__esq esq' })))
  const [r, top] = await Promise.all([api('sons' + (q ? '?q=' + encodeURIComponent(q) : '')), q ? null : api('sons?top=1')])
  if (req !== sonsReq) return
  const list = r?.list || []
  if (q) return grid.replaceChildren(...(list.length ? sonsList(list, `Resultados para “${q}”`) : [el('p', { className: 'gifs__msg', textContent: r ? 'Nada encontrado. Tente outra palavra.' : 'Não deu para buscar agora.' })]))
  const sala = (top?.list || []).filter(x => x.vezes >= 2).slice(0, 9)
  grid.replaceChildren(
    el('div',{className:'sons__title atalhos-presenca'},...['SomEntrada','SomSaida'].map((tipo,i)=>el('button',{
      type:'button',textContent:i?'Som de saída ↘':'Som de entrada ↗',
      onclick:()=>{stopPreview();closePops();clube.abrir('Loja',tipo)}
    }))),
    ...(sala.length ? sonsList(sala, 'Mais tocados na sala') : []),
    ...(prefs.sonsRec.length ? sonsList(prefs.sonsRec.slice(0, 6), 'Seus recentes') : []),
    ...sonsList(list.slice(0, 24), 'Em alta no Brasil'))
}
$('#sonsQ').addEventListener('input', () => { clearTimeout(sonsTimer); sonsTimer = setTimeout(loadSons, 450); markChip() })
// atalhos de busca
const SONS_CHIPS = ['😂 Risada', '😱 Susto', '👏 Aplausos', '🥁 Tambor', '🎻 Suspense', '💀 Fail', '🗿 Bruh', '📢 Grito', '🐐 Faustão', '🚨 Alerta']
const palavraChip = c => c.replace(/^\S+\s+/, '')
function markChip() { const q = $('#sonsQ').value.trim().toLowerCase(); $('#sonsChips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(palavraChip(b.textContent).toLowerCase() === q))) }
$('#sonsChips').append(...SONS_CHIPS.map(c => { const b = el('button', { type: 'button', textContent: c }); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') === 'true'; $('#sonsQ').value = on ? '' : palavraChip(c); markChip(); loadSons() }); return b }))

/* ---------- Balão de fala na cabeça do boneco ---------- */
let bubbleZ = 0
function showBubble(m) {
  const node = seatNodes.get(m.key)
  if (!node?.classList.contains('online')) return
  node.querySelector('.seat__bubble')?.remove()
  const b = el('div', { className: 'seat__bubble' })
  if (m.text) b.append(el('span', { textContent: m.text }))
  else if (m.gif) b.append(el('img', { src: m.gif, alt: 'GIF' }))
  else return
  b.style.zIndex = 10 + (++bubbleZ % 1000) // o mais recente fica por cima
  node.append(b)
  const ms = Math.min(9000, 3500 + (m.text?.length || 30) * 55)
  setTimeout(() => b.classList.add('out'), ms)
  setTimeout(() => b.remove(), ms + 350)
}

/* ---------- Mensagens (estilo Discord: agrupadas, horário no hover, responder, reagir) ---------- */
const listEl = $('#chatList')
const msgEls = new Map() // id -> <li>
const msgReacts = new Map() // id -> Map(emoji -> Set(key))
const QUICK = ['1f602', '2764_fe0f', '1f631', '1f480']
const painelChat=conversa({el,icon,me,lista:listEl,mensagens:messages,elementos:msgEls,
  rascunho(texto){
    const campo=$('#chatInput')
    if(campo.value.trim())return toast('Envie ou apague seu rascunho antes de usar o atalho.')
    campo.value=texto;campo.focus()
    if(texto.startsWith('/enquete '))campo.setSelectionRange(9,texto.length)
  },
  resultado(){
    const r=clube.ultimo()
    if(!r)return toast('Termine uma partida para compartilhar o resultado.')
    return JOGOS[r.jogo].nome+' · '+r.resultado+' · '+fmtTime(r.ts)
  },
  momento(){
    if(chatCh)return toast('Use a conversa da sala para marcar cenas.')
    if(!movieNow())return toast('Projete um arquivo para marcar uma cena.')
    return 'Olha essa cena! '
  }
})
const GROUP_MS = 3 * 60e3
const fmtTime = ts => new Date(ts).toLocaleString('pt-BR', new Date(ts).toDateString() === new Date().toDateString() ? { hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const fmtClock = ts => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const fmtMt = s => {
  s = Math.max(0, Math.round(s))
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
function regroup(li) {
  if (!li?.classList.contains('msg')) return
  const prev = li.previousElementSibling
  const dia=new Date(+li.dataset.ts)
  const outroDia=!prev || dia.toDateString()!==new Date(+prev.dataset.ts).toDateString()
  if(outroDia)li.dataset.dia=dia.toLocaleDateString('pt-BR',{day:'numeric',month:'long'})
  else delete li.dataset.dia
  const cont = !outroDia && !li.dataset.reply && prev?.classList.contains('msg') && prev.dataset.key === li.dataset.key && +li.dataset.ts - +prev.dataset.ts < GROUP_MS
  li.classList.toggle('cont', !!cont)
}
const actBtn = (art, title, fn) => { const b = el('button', { type: 'button', className: 'msg__act', title }, art); b.addEventListener('click', fn); return b }
function msgNode(m) {
  const p = person(m.key, m.name)
  const body = el('div', { className: 'msg__body' })
  if (m.re) {
    const q = el('button', { type: 'button', className: 'msg__quote', title: 'Ir para a mensagem' }, icon('reply'), el('b', { textContent: m.re.name || '' }), el('span', { textContent: m.re.text || 'GIF' }))
    q.addEventListener('click', () => jumpTo(m.re.id))
    body.append(q)
  }
  body.append(el('div', { className: 'msg__head' }, el('b', { textContent: p.nome, style: `color:${p.cor || 'inherit'}` }), el('time', { textContent: fmtTime(m.ts) })))
  const line = el('div', { className: 'msg__line' })
  if (Number.isFinite(m.mt)) {
    const b = el('button', { type: 'button', className: 'msg__mt', title: 'Momento do filme · clique para ir até ele' }, icon('clapperboard'), el('span', { textContent: fmtMt(m.mt) }))
    b.addEventListener('click', () => seekMovie(m.mt))
    line.append(b)
  }
  if (m.text) line.append(textoComMencoes(m.text))
  if (m.ed) line.append(el('small', { className: 'msg__editada', textContent: '(editada)' }))
  const lk = m.text && linkComPrevia(m.text)
  if (line.childNodes.length) body.append(line)
  if (m.gif) body.append(gifImg(m))
  if (lk) body.append(previaLink(lk))
  if (Array.isArray(m.poll) && m.poll.length >= 2) { line.classList.add('poll__q'); body.append(el('div', { className: 'poll' })) }
  const md = !m.gif && m.text && parseMidia(m.text)
  if (md) {
    const row = el('div', { className: 'msg__juntos' })
    if (md.kind === 'yt') { const b = el('button', { type: 'button', className: 'msg__junto' }, icon('play'), el('span', { textContent: 'Assistir junto' })); b.addEventListener('click', () => startMidia(m.text)); row.append(b) }
    const r = el('button', { type: 'button', className: 'msg__junto msg__junto--radio', title: 'Música de fundo para todos' }, icon('music'), el('span', { textContent: md.kind === 'yt' ? 'Na rádio' : 'Ouvir na rádio' }))
    r.addEventListener('click', async () => { if (await radio?.add(m.text)) toggleRadio(true) })
    row.append(r); body.append(row)
  }
  body.append(el('div', { className: 'msg__reacts' }))
  const acts = el('div', { className: 'msg__acts' },
    ...QUICK.map(e => actBtn(reactArt(EMO_BY[e], 20, true), EMO_BY[e].label, () => toggleMsgReact(m.id, e))),
    actBtn(icon('smile-plus'), 'Mais reações', ev => openMsgPick(m.id, ev.currentTarget)),
    actBtn(icon('reply'), 'Responder', () => startReply(m)),
    ...(m.key === me.key && !m.gif && m.text ? [actBtn(icon('pencil'), 'Editar', () => editarMsg(m)), actBtn(icon('trash-2'), 'Apagar', ev => apagarMsg(m, ev.currentTarget))] : []))
  const li = el('li', { className: 'msg' + (m.key === me.key ? ' mine' : '') + (m.from !== selfId && mencionaMe(m.text) ? ' msg--mencao' : '') },
    el('div', { className: 'msg__gutter' }, pfpImg(m.key, 36, m.name), el('time', { className: 'msg__clock', textContent: fmtClock(m.ts) })),
    body, acts)
  li.dataset.key = m.key
  li.dataset.id = m.id
  if (m.re) li.dataset.reply = '1'
  return li
}
function addMsg(m, quiet) {
  if (!m || typeof m.text !== 'string' || !m.id || seen.has(m.id)) return
  if (m.gif && !safeGif(m.gif)) delete m.gif
  if (!m.sys && !m.text && !m.gif) return
  if (m.re && (typeof m.re !== 'object' || typeof m.re.id !== 'string')) delete m.re
  if (m.mt != null) { m.mt = +m.mt; if (!Number.isFinite(m.mt)) delete m.mt }
  if (m.poll != null) { if (Array.isArray(m.poll) && m.poll.length >= 2) m.poll = m.poll.slice(0, 6).map(o => String(o).slice(0, 60)); else delete m.poll }
  seen.add(m.id)
  messages.push(m)
  const prev=listEl.lastElementChild
  if(m.sys && prev?.classList.contains('sys') && m.ts>=+prev.dataset.ts && m.ts-Number(prev.dataset.ts)<90000){
    if(!prev.querySelector('details')){
      const first=prev.textContent
      prev.replaceChildren(el('details',{},el('summary'),el('div',{textContent:first})))
    }
    const grupo=prev.firstChild
    grupo.append(el('div',{textContent:m.text}))
    grupo.firstChild.textContent=(grupo.childElementCount-1)+' eventos da sala'
    prev.dataset.ts=m.ts
    return
  }
  const li = m.sys ? el('li', { className: 'sys', textContent: m.text }) : msgNode(m)
  li.dataset.ts = m.ts
  if (!m.sys) msgEls.set(m.id, li)
  const atBottom = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 60
  const after = [...listEl.children].find(x => +x.dataset.ts > m.ts)
  listEl.insertBefore(li, after || null)
  regroup(li); regroup(li.nextElementSibling)
  if (!m.sys) { renderMsgReacts(m.id); if (m.poll) renderPoll(m.id) }
  if (atBottom || m.from === selfId) listEl.scrollTop = listEl.scrollHeight
  painelChat.atualizar()
  if (!quiet && !m.sys) {
    if (m.key !== me.key) sfx('chat', m.key)
    if (!m.ch) showBubble(m) // balão no boneco só para a conversa da call
  }
}
function sysMsg(text) { addMsg({ id: `${selfId}-s${msgN++}`, sys: 1, text, ts: Date.now() }, true) }
function sendMsg(fields) {
  const m = { id: `${selfId}-${msgN++}`, from: selfId, key: me.key, name: me.name, text: '', ts: Date.now(), ...fields, ...(chatCh ? { ch: chatCh } : {}) }
  const mv = movieNow()
  if (mv && !chatCh) m.mt = Math.round(mv.t)
  if (replyTo) { m.re = replyTo; cancelReply() }
  addMsg(m)
  actions?.chat.send(m)
  if(!chatCh)frasePet(m.text)
  const { from, ...keep } = m
  const origem=chatR()
  api('chat', { method: 'POST', body: { r: origem, m: keep } }).then(r=>{
    if(!r?.ok && origem===chatR())msgEls.get(m.id)?.querySelector('.msg__body')?.append(el('small',{className:'chat-falhou',textContent:'Não foi possível salvar no histórico.'}))
  })
}
function clearChat() { painelChat.limpar(); cancelReply(); seen.clear(); messages.length = 0; msgEls.clear(); msgReacts.clear(); listEl.replaceChildren() }
async function loadHistory() {
  const origem=chatR()
  const r = await api(`chat?r=${origem}&n=80`)
  if(origem!==chatR())return
  if (Array.isArray(r?.list)) r.list.forEach(m => addMsg(m, true))
  if (r?.re && typeof r.re === 'object') for (const [id, byE] of Object.entries(r.re)) for (const [e, keys] of Object.entries(byE || {})) (Array.isArray(keys) ? keys : []).forEach(k => setMsgReact(id, e, k, true))
}
// digitando no chat → boneco olha o celular
let typingTimer
function setTyping(v) { if (me.typing === v) return; me.typing = v; sendHello(); renderSeats() }
$('#chatInput').addEventListener('input', e => { setTyping(!!e.target.value.trim()); clearTimeout(typingTimer); typingTimer = setTimeout(() => setTyping(false), 6000) })
$('#chatInput').addEventListener('blur', () => setTyping(false))
$('#chatForm').addEventListener('submit', e => {
  e.preventDefault()
  setTyping(false)
  const text = $('#chatInput').value.trim().slice(0, 500)
  if (!text) return
  // Faixa a Faixa no modo chat: a resposta certa não aparece para os outros
  if (faixa?.interceptaChat(text)) { $('#chatInput').value = ''; return }
  const enq = /^\/enquete\s+(.+)/i.exec(text)
  if (enq) { const p = parseEnquete(enq[1]); sendMsg({ text: p.q, poll: p.ops }); $('#chatInput').value = ''; return }
  const gif = gifFromText(text)
  sendMsg(gif ? { gif } : { text })
  $('#chatInput').value = ''
})

/* Enquete no chat: "/enquete pizza ou hambúrguer?", "/enquete Que filme? Duna, Alien, Matrix" ou
   "/enquete Pergunta | a | b". Cada um vota em uma opção; os votos usam as reações da mensagem (p0…p5),
   então ficam no histórico e chegam para quem entra depois. */
function parseEnquete(t) {
  t = t.trim()
  let q = t, ops = []
  if (t.includes('|')) { [q, ...ops] = t.split('|').map(x => x.trim()) }
  else if (/\?\s*\S/.test(t)) { const i = t.indexOf('?'); q = t.slice(0, i + 1).trim(); ops = t.slice(i + 1).split(/,|\s+ou\s+/i).map(x => x.trim()) }
  if (ops.filter(Boolean).length < 2) ops = q.replace(/\?$/, '').split(/,|\s+ou\s+/i).map(x => x.trim())
  ops = [...new Set(ops.filter(Boolean))].slice(0, 6)
  if (ops.length < 2) ops = ['Sim', 'Não']
  return { q: q.slice(0, 200), ops: ops.map(o => o.replace(/\?$/, '').slice(0, 60)) }
}
function renderPoll(id) {
  const box = msgEls.get(id)?.querySelector('.poll'), m = messages.find(x => x.id === id)
  if (!box || !m?.poll) return
  const map = msgReacts.get(id) || new Map(), votos = m.poll.map((_, i) => map.get('p' + i) || new Set())
  const total = votos.reduce((a, s) => a + s.size, 0), max = Math.max(...votos.map(s => s.size))
  box.replaceChildren(...m.poll.map((op, i) => {
    const s = votos[i], meu = s.has(me.key), pc = total ? Math.round(s.size / total * 100) : 0
    const b = el('button', { type: 'button', className: 'poll__op' + (meu ? ' on' : '') + (s.size && s.size === max ? ' lider' : ''), style: `--pc:${pc}%`, title: [...s].map(k => person(k).nome).join(', ') || 'ninguém ainda' },
      el('span', { textContent: op }), el('div', { className: 'poll__quem' }, ...[...s].slice(0, 4).map(k => pfpImg(k, 18))), el('b', { textContent: total ? `${pc}%` : '' }))
    b.addEventListener('click', () => {
      m.poll.forEach((_, j) => { if (j !== i && votos[j].has(me.key)) toggleMsgReact(id, 'p' + j) })
      toggleMsgReact(id, 'p' + i)
    })
    return b
  }), el('small', { className: 'poll__total', textContent: total ? `${total} voto${total > 1 ? 's' : ''}` : 'toque para votar' }))
}
// Reações nas mensagens
function renderMsgReacts(id) {
  const box = msgEls.get(id)?.querySelector('.msg__reacts')
  if (!box) return
  const map = msgReacts.get(id) || new Map()
  box.replaceChildren(...[...map].filter(([e, s]) => s.size && EMO_BY[e]).map(([e, s]) => {
    const b = el('button', { type: 'button', className: 'msg__react' + (s.has(me.key) ? ' on' : ''), title: `${EMO_BY[e].label}: ${[...s].map(k => person(k).nome).join(', ')}` },
      reactArt(EMO_BY[e], 18, true), el('span', { textContent: s.size }))
    b.addEventListener('click', () => toggleMsgReact(id, e))
    return b
  }))
}
function setMsgReact(id, e, key, on) {
  if ((!EMO_BY[e] && !/^p[0-5]$/.test(e)) || !key || typeof id !== 'string') return
  let map = msgReacts.get(id)
  if (!map) msgReacts.set(id, map = new Map())
  let s = map.get(e)
  if (!s) map.set(e, s = new Set())
  if (on) s.add(key); else s.delete(key)
  renderMsgReacts(id)
  if (/^p\d$/.test(e)) renderPoll(id)
}
function toggleMsgReact(id, e) {
  if (!me.key) return
  const on = !msgReacts.get(id)?.get(e)?.has(me.key)
  setMsgReact(id, e, me.key, on)
  actions?.mre.send({ id, e, on, ch: chatCh })
  api('chat', { method: 'POST', body: { r: chatR(), re: { id, e, k: me.key, on } } })
  closePops()
}
const reactsDump = () => [...msgReacts].map(([id, map]) => [id, [...map].map(([e, s]) => [e, [...s]])])
function gotMsgReact(d, peerId) {
  if((d?.ch||'')!==chatCh)return
  if (Array.isArray(d?.all)) return d.all.forEach(([id, list]) => Array.isArray(list) && list.forEach(([e, keys]) => Array.isArray(keys) && keys.forEach(k => typeof k === 'string' && setMsgReact(id, e, k, true))))
  setMsgReact(d?.id, d?.e, peers.get(peerId)?.key, !!d?.on)
}
const msgPick = el('div', { className: 'pop msgpick', hidden: true })
EMOJI.forEach(def => {
  const b = el('button', { type: 'button', className: 'msgpick__item', title: def.label }, reactArt(def, 26, true))
  b.addEventListener('click', () => { if (msgPick.dataset.id) toggleMsgReact(msgPick.dataset.id, def.e) })
  msgPick.append(b)
})
function openMsgPick(id, anchor) {
  const open = msgPick.hidden || msgPick.dataset.id !== id
  closePops(open ? msgPick : null)
  msgPick.hidden = !open
  if (!open) return
  msgPick.dataset.id = id
  anchor.closest('.msg__acts').append(msgPick)
  // abre para cima se tiver espaço (a lista corta o que passa da borda)
  msgPick.classList.toggle('up', anchor.getBoundingClientRect().top - listEl.getBoundingClientRect().top > 190)
}

// Responder
let replyTo = null
function startReply(m) {
  replyTo = { id: m.id, name: person(m.key, m.name).nome, text: (m.text || '').slice(0, 120) }
  $('#replyName').textContent = replyTo.name
  $('#replyBar').hidden = false
  $('#chatInput').focus()
}
function cancelReply() { replyTo = null; $('#replyBar').hidden = true }
$('#replyX').addEventListener('click', cancelReply)
$('#chatInput').addEventListener('keydown', e => { if (e.key === 'Escape' && replyTo) { e.stopPropagation(); cancelReply() } })
function jumpTo(id) {
  painelChat.limpar()
  const li = msgEls.get(id)
  if (!li) return toast('Essa mensagem não está mais no histórico')
  li.scrollIntoView({ block: 'center', behavior: 'smooth' })
  li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash')
}

// Momento do filme (só quando alguém transmite um arquivo)
function movieNow() {
  if (myShare?.kind === 'arquivo' && myShare.video) return { t: myShare.video.currentTime, id: selfId }
  for (const [id, s] of shareInfo) if (s.kind === 'arquivo' && Number.isFinite(s.t)) return { t: s.t + (s.paused ? 0 : (Date.now() - s.tAt) / 1000 * (s.rate || 1)), id }
  return null
}
function seekMovie(t) {
  const cur = movieNow()
  if (!cur) return toast('Ninguém está projetando um arquivo agora')
  if (cur.id === selfId) { myShare.video.currentTime = t; toast(`Pulando para ${fmtMt(t)}`) }
  else ctl(cur.id, 'at', t)
}

/* ---------- GIFs e figurinhas ---------- */
function safeGif(u) {
  try {
    const url = new URL(u)
    if (url.origin === location.origin && url.pathname === '/api/chat' && /^[a-f0-9]{24}$/.test(url.searchParams.get('img') || '')) return true
    return url.protocol === 'https:' && (/\.(gif|webp|png|jpe?g)$/i.test(url.pathname) || /(^|\.)giphy\.com$/.test(url.hostname))
  } catch { return false }
}
/* Imagens no chat: reduz no navegador (até 1600 px) e guarda no servidor por 60 dias */
async function sendImage(file) {
  if (!file?.type?.startsWith('image/')) return
  if (file.size > 25e6) return toast('Imagem grande demais.')
  toast('Enviando imagem…')
  const read = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f) })
  let data = ''
  if (file.type === 'image/gif' && file.size < 900e3) data = await read(file) // GIF animado vai como está
  else {
    const bmp = await createImageBitmap(file).catch(() => null)
    if (!bmp) return toast('Não consegui abrir essa imagem.')
    for (const [max, q] of [[1600, .85], [1280, .75], [960, .65], [720, .55]]) {
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) })
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
      data = c.toDataURL('image/jpeg', q)
      if (data.length < 900e3) break
    }
  }
  const r = await api('chat', { method: 'POST', body: { r: chatR(), img: data } })
  if (!r?.id) return toast('Não consegui enviar a imagem.')
  sendMsg({ gif: `${location.origin}/api/chat?img=${r.id}`, foto: 1 })
}
$('#btnImg').addEventListener('click', () => $('#imgFile').click())
$('#imgFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; sendImage(f) })
$('#chatInput').addEventListener('paste', e => {
  const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'))
  if (f) { e.preventDefault(); sendImage(f) }
})
document.querySelector('.chat').addEventListener('dragover', e => { if ([...e.dataTransfer.items].some(i => i.type.startsWith('image/'))) e.preventDefault() })
document.querySelector('.chat').addEventListener('drop', e => {
  const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/'))
  if (f) { e.preventDefault(); sendImage(f) }
})
function gifFromText(t) {
  if (/\s/.test(t) || !/^https:\/\//.test(t)) return null
  const page = t.match(/^https:\/\/giphy\.com\/(?:gifs|stickers)\/(?:[\w-]*-)?([A-Za-z0-9]+)\/?$/)
  if (page) return `https://media.giphy.com/media/${page[1]}/giphy.gif`
  return safeGif(t) ? t : null
}
function gifImg(m) {
  const img = el('img', { className: 'msg__gif' + (m.sticker ? ' msg__gif--sticker' : ''), src: m.gif, alt: 'GIF', loading: 'lazy' })
  img.onload = () => { if (listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 260) listEl.scrollTop = listEl.scrollHeight }
  if (m.foto) { img.alt = 'Imagem'; img.classList.add('msg__foto'); img.addEventListener('click', () => window.open(m.gif, '_blank', 'noopener')) }
  img.onerror = () => img.replaceWith(el('a', { href: m.gif, target: '_blank', rel: 'noopener', textContent: m.gif }))
  return img
}
const gifs = $('#gifs'), ggrid = $('#gifGrid')
let gifKind = 'gifs', gifTimer, gifReq = 0
const gifCache = new Map()
function openGifs(open = gifs.hidden) {
  gifs.hidden = !open
  $('#btnGif').setAttribute('aria-pressed', String(open))
  if (open) { $('#gifQ').focus(); loadGifs() }
}
async function loadGifs() {
  if (!CFG.giphyKey) return ggrid.replaceChildren(el('p', { className: 'gifs__msg', textContent: 'Sem chave do GIPHY no config. Cole o link de um GIF na mensagem.' }))
  const q = $('#gifQ').value.trim()
  const req = ++gifReq
  const url = `https://api.giphy.com/v1/${gifKind}/${q ? 'search' : 'trending'}?api_key=${CFG.giphyKey}&limit=24&rating=pg-13&lang=pt${q ? '&q=' + encodeURIComponent(q) : ''}`
  try {
    const key = gifKind + '|' + q.toLowerCase()
    const data = gifCache.get(key) || (await (await fetch(url)).json()).data
    gifCache.set(key, data)
    if (req !== gifReq) return
    ggrid.replaceChildren(...data.map(d => {
      const im = d.images, prev = im.fixed_width_small || im.fixed_width
      const b = el('button', { type: 'button', className: 'gifs__item', title: d.title || '' }, el('img', { src: prev.webp || prev.url, alt: d.title || 'GIF', loading: 'lazy' }))
      b.addEventListener('click', () => { sendMsg({ gif: im.fixed_width.webp || im.fixed_width.url, sticker: gifKind === 'stickers' }); openGifs(false); $('#chatInput').focus() })
      return b
    }))
    if (!data.length) ggrid.replaceChildren(el('p', { className: 'gifs__msg', textContent: 'Nada encontrado.' }))
  } catch {
    if (req === gifReq) ggrid.replaceChildren(el('p', { className: 'gifs__msg', textContent: 'Não deu para buscar agora.' }))
  }
}
$('#btnGif').addEventListener('click', () => openGifs())
$('#gifClose').addEventListener('click', () => openGifs(false))
$('#gifQ').addEventListener('input', () => { clearTimeout(gifTimer); gifTimer = setTimeout(loadGifs, 600) })
document.querySelectorAll('.gifs__tab').forEach(t => t.addEventListener('click', () => {
  gifKind = t.dataset.kind
  document.querySelectorAll('.gifs__tab').forEach(x => x.setAttribute('aria-selected', String(x === t)))
  loadGifs()
}))
gifs.addEventListener('keydown', e => { if (e.key === 'Escape') { openGifs(false); $('#chatInput').focus() } })

/* ---------- Voz ----------
   Mic → corte de graves → RNNoise → portão de voz → envio P2P. O mesmo sinal limpo alimenta o indicador de fala. */
let mic = null
const voices = new Map() // peerId -> <audio>
function playVoice(stream, peerId) {
  dropVoice(peerId)
  const a = el('audio', { autoplay: true, muted: true, className: 'voice' })
  a.srcObject = stream
  document.body.append(a)
  a.play().catch(() => { needGesture = true })
  const ac = audioCtx()
  const src = ac.createMediaStreamSource(stream), g = ac.createGain()
  const an = ac.createAnalyser(); an.fftSize = 1024
  src.connect(g)
  const normal = ac.createGain()
  g.connect(normal)
  const spatialGraph = createSpatialVoice(ac, normal, mix.voice)
  g.connect(an)
  const track = stream.getAudioTracks()[0]
  const atualizar = () => { if (voices.get(peerId) === a) applyPeerVols() }
  track?.addEventListener('mute', atualizar)
  track?.addEventListener('unmute', atualizar)
  const fim = () => { if (voices.get(peerId) === a) dropVoice(peerId) }
  track?.addEventListener('ended', fim)
  a.limpar = () => {
    track?.removeEventListener('mute', atualizar)
    track?.removeEventListener('unmute', atualizar)
    track?.removeEventListener('ended', fim)
    a.pause(); a.srcObject = null; a.remove()
  }
  voices.set(peerId, a)
  mix.peer.set(peerId, { src, g, an, normal, spatialGraph })
  applyPeerVols(); updatePans()
  setTimeout(tuneReceivers, 500)
}
function dropVoice(id) {
  voices.get(id)?.limpar(); voices.delete(id)
  const p = mix.peer.get(id)
  if (p) { p.src.disconnect(); p.g.disconnect(); p.normal.disconnect(); p.an?.disconnect(); voiceDb.delete(id); p.spatialGraph?.disconnect(); mix.peer.delete(id); applyPeerVols() }
}
let rnWasm = null, gtWasm = null
function enviaMicrofone(id) {
  const p = peers.get(id)
  if (!mic || me.soJogar || !p?.key || p.soJogar || p.key === me.key || p.recebeVoz) return
  room?.addStream(mic.stream, { target: id, metadata: { voice: 1 } })
}
async function micOn(fromEntry, preserveMute = false) {
  if (!me.key || me.soJogar || document.querySelector('.escolhe:not(.sai)')) return
  const generation = ++micGeneration
  if (mic) return setMuted(false)
  let raw
  try {
    raw = await navigator.mediaDevices.getUserMedia({ audio: {
      ...(prefs.mic ? { deviceId: { ideal: prefs.mic } } : {}),
      echoCancellation: !!prefs.voiceSettings.echo, noiseSuppression: prefs.voiceSettings.engine === 'browser' || (prefs.voiceSettings.engine==='krisp' && $('#perfilKrisp').disabled), autoGainControl: !!prefs.voiceSettings.agc, voiceIsolation: false, channelCount: 1,
    } })
  } catch {
    if (generation !== micGeneration || me.soJogar) return
    me.muted = true
    if (fromEntry && !prefs.entryMuted) $('#micModal').hidden = false
    else { $('#micModal').hidden = true; toast('O navegador bloqueou o microfone. Libere no cadeado ao lado do endereço.') }
    sendHello(); renderSeats(); renderMic()
    return
  }
  if (generation !== micGeneration) { raw.getTracks().forEach(t => t.stop()); return }
  const ac = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' })
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  const src = ac.createMediaStreamSource(raw)
  const settings = cleanVoice(prefs.voiceSettings)
  const inputGain = ac.createGain(); inputGain.gain.value = 10 ** (settings.gain / 20)
  const highpass = new BiquadFilterNode(ac, { type: 'highpass', frequency: Math.max(1, settings.highpass), Q: .7 })
  src.connect(inputGain)
  let clean = inputGain
  if (settings.highpass > 0) { inputGain.connect(highpass); clean = highpass }
  let processor = null, effectiveEngine = settings.engine==='krisp' && $('#perfilKrisp').disabled?'browser':settings.engine
  if (settings.engine === 'gtcrn') {
    try {
      gtWasm ||= await loadGtcrn({ url: 'vendor/nsup/gtcrn.wasm' })
      await ac.audioWorklet.addModule('vendor/nsup/gtcrnWorklet.js')
      processor = new GtcrnWorkletNode(ac, { maxChannels: 1, wasmBinary: gtWasm })
      clean.connect(processor); clean = processor
    } catch { effectiveEngine = 'rnnoise'; toast('GTCRN indisponível. Tentando RNNoise.') }
  }
  if (effectiveEngine === 'rnnoise') {
    try {
      rnWasm ||= await loadRnnoise({ url: 'vendor/nsup/rnnoise.wasm', simdUrl: 'vendor/nsup/rnnoise_simd.wasm' })
      await ac.audioWorklet.addModule('vendor/nsup/rnnoiseWorklet.js')
      processor = new RnnoiseWorkletNode(ac, { maxChannels: 1, wasmBinary: rnWasm })
      clean.connect(processor); clean = processor
    } catch {
      effectiveEngine = 'browser'
      await raw.getAudioTracks()[0]?.applyConstraints({ noiseSuppression: true }).catch(() => {})
      toast('RNNoise indisponível; usando a supressão do navegador')
    }
  }
  if (generation !== micGeneration) { raw.getTracks().forEach(t => t.stop()); processor?.disconnect(); await ac.close(); return }
  // O detector lê a voz antes da espera. Assim o início da sílaba chega
  // ao portão depois da leitura periódica, só nos perfis com portão.
  // A prévia privada e o envio compartilham o sinal até os portões.
  // Com ganho automático, deixar a dinâmica a cargo do dispositivo.
  let sinal = clean
  if (!settings.agc && settings.engine !== 'off') {
    const nivel = new DynamicsCompressorNode(ac, { threshold:-18, knee:8, ratio:2, attack:.012, release:.18 })
    sinal = clean.connect(nivel)
  }
  let porta=null
  if (settings.gate && prefs.vmode !== 'ptt') {
    try {
      await ac.audioWorklet.addModule(new URL('./core/porta-voz.js',import.meta.url))
      porta=new AudioWorkletNode(ac,'porta-voz',{channelCount:1,outputChannelCount:[1],processorOptions:settings})
      sinal=sinal.connect(porta)
    } catch { porta=null }
  }
  if (generation!==micGeneration) {raw.getTracks().forEach(t=>t.stop());ac.close();return}
  const gate = ac.createGain()
  gate.gain.value = 0
  const dest = ac.createMediaStreamDestination()
  dest.channelCount = 1; dest.channelCountMode = 'explicit'
  sinal.connect(gate).connect(dest)
  const previewGate = ac.createGain(), previewDest = ac.createMediaStreamDestination()
  previewGate.channelCount = 1; previewGate.channelCountMode = 'explicit'
  previewDest.channelCount = 1; previewDest.channelCountMode = 'explicit'
  previewGate.gain.value = 0
  sinal.connect(previewGate).connect(previewDest)
  let previewLastLoud = -Infinity, previewAberto = false
  const bp1 = new BiquadFilterNode(ac, { type: 'highpass', frequency: 150 })
  const bp2 = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 3400 })
  const an = new AnalyserNode(ac, { fftSize: 1024 })
  clean.connect(bp1).connect(bp2).connect(an)
  const buf = new Float32Array(an.fftSize)
  let noMudo=0
  let voiced = 0, lastLoud = -Infinity, lastVoice = -Infinity, open = false
  const timer = setInterval(() => {
    an.getFloatTimeDomainData(buf)
    let sum = 0
    for (const x of buf) sum += x * x
    const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-9)
    const now = performance.now()
    const ptt = prefs.vmode === 'ptt'
    const live = !me.muted && (!ptt || pttDown || !!sus) // sussurrando, o aperte-para-falar não precisa da tecla
    if (db > settings.threshold) previewLastLoud = now
    const previewOpen = gateIsOpen({ live: true, pushToTalk: ptt, enabled: settings.gate && !porta, db, threshold: settings.threshold, now, lastLoud: previewLastLoud, hold: settings.hold })
    if (previewOpen !== previewAberto) {
      previewAberto = previewOpen
      previewGate.gain.setTargetAtTime(previewOpen ? 1 : 0, ac.currentTime, previewOpen ? .005 : .12)
    }
    const ia=mic?.ultimaAnalise && now-mic.ultimaAnalise<350
    noMudo=me.muted && !me.deaf && !micTest && !sus && prefs.avisoMudo!==false && (ia ? now-mic.falaIA<150 : db>Math.max(-32,settings.threshold+8)) ? noMudo+1 : 0
    if(noMudo===30 && intervaloToque('mudo',45000))toast('Seu microfone está mudo · M para falar',3300)
    const loud = live && (ia ? now-mic.falaIA<180 : db>settings.threshold)
    if (loud) lastLoud = now
    voiced = loud ? voiced + 1 : 0
    if (voiced >= 6) lastVoice = now
    // No modo aberto, o perfil define o tempo de espera.
    const shouldOpen = gateIsOpen({ live, pushToTalk: ptt, enabled: settings.gate && !porta, db, threshold: settings.threshold, now, lastLoud, hold: settings.hold })
    if (shouldOpen !== open) {
      open = shouldOpen
      gate.gain.setTargetAtTime(open ? 1 : 0, ac.currentTime, open ? 0.005 : 0.12)
    }
    const speaking = live && now - lastVoice < 450
    if (speaking !== me.speaking) { me.speaking = speaking; enviaFala(speaking); renderSeats(); if (speaking) { lastActive = Date.now(); if (me.away) checkAway() } }
  }, 20)
  const [out] = dest.stream.getAudioTracks()
  if ('contentHint' in out) out.contentHint = 'speech'
  out.enabled = !sus && !(preserveMute || (fromEntry && !!prefs.entryMuted))
  mic = { stream: dest.stream, raw, ctx: ac, timer, settings, effectiveEngine, analyser: an, gate, processor, testStream: previewDest.stream }
  mic.porta=porta
  if (prefs.vad !== false && settings.engine!=='off') {
    const atual=mic
    detectarFala(atual).catch(()=>{}).finally(()=>{if(mic===atual)renderMic()})
  }
  const faixaMic = raw.getAudioTracks()[0]
  faixaMic.addEventListener('ended', () => {
    if (mic?.raw !== raw) return
    micOff()
    recuperandoMic=prefs.mic
    setMuted(true, true)
    setTimeout(recuperarAudio,1200)
    toast('Microfone desconectado. Escolha uma entrada ou aperte M para reconectar.', 6500)
  }, { once:true })
  nuvem?.voz(mic,mic.effectiveEngine==='krisp')
  for (const [id,p] of peers){p.recebeVoz=false;enviaMicrofone(id)}
  cortaOutros() // sussurrando: o microfone novo também só vai para quem ouve
  setTimeout(tuneSenders, 1500)
  $('#micModal').hidden = true
  setMuted(preserveMute || (fromEntry && !!prefs.entryMuted), true)
  listDevices()
}
function micOff() {
  escutaLocal.parar()
  recuperandoMic=''
  stopMicTest(false)
  micGeneration++
  if (!mic) { if(sus)paraSussurro(); return }
  clearInterval(mic.timer)
  nuvem?.voz(null)
  mic.detector?.destroy().catch(()=>{})
  mic.porta?.disconnect()
  if(sus) { sus.mutado=true; paraSussurro() }
  try { room?.removeStream(mic.stream) } catch {}
  mic.raw.getTracks().forEach(t => t.stop())
  mic.stream.getTracks().forEach(t => t.stop())
  mic.testStream?.getTracks().forEach(t => t.stop())
  mic.ctx.close()
  mic = null
  renderMic()
}
function setMuted(m, quiet) {
  const changed = me.muted !== m
  me.muted = m
  setTimeout(renderLateral, 0)
  mic?.stream.getAudioTracks().forEach(t => { t.enabled = !m && !sus })
  escutaLocal.iniciar()
  if(sus?.privada)sus.privada.enabled=!m
  nuvem?.habilitar(!m && !sus)
  if (m && me.speaking) { me.speaking = false; actions?.spk.send(false) }
  if (changed && !quiet) sfx(m ? 'mutar' : 'desmutar')
  sendHello(); renderSeats(); renderMic()
}
function renderMic() {
  const status = $('#vozAtiva')
  if (status) {
    status.hidden = !mic
    if (mic) {
      const nomes = { krisp:!$('#perfilKrisp').disabled?'Krisp solicitado · LiveKit':'Navegador', rnnoise:'RNNoise', gtcrn:'GTCRN', browser:'Navegador', off:'Desligada' }
      const captura = mic.raw.getAudioTracks()[0]?.getSettings()
      const ativo = mic.effectiveEngine === 'browser' && captura?.noiseSuppression === false ? 'Indisponível' : nomes[mic.effectiveEngine]
      status.textContent = 'Supressão · ' + ativo + (mic.settings.engine !== mic.effectiveEngine ? ' (alternativa)' : '') + (mic.detector?' · Silero ativo':'')
    }
  }
  const b = $('#btnMic')
  const on = !!mic && !me.muted
  const ptt = prefs.vmode === 'ptt'
  setIcon(iconOf(b), on ? 'mic' : 'mic-off')
  b.setAttribute('aria-pressed', String(on))
  b.classList.toggle('btn--muted', !on)
  b.closest('.voice-control')?.classList.toggle('voice-control--muted', !on)
  b.classList.toggle('btn--ptt', on && ptt && !pttDown)
  b.title = !on ? 'Microfone mudo (M para ligar)' : ptt ? `Segure ${prefs.pttLabel} para falar · M muta` : 'Microfone ligado (M para mutar)'
}
/* ---------- Sussurrar: a voz vai só para uma pessoa ----------
   Quem sussurra silencia a faixa pública e envia um clone privado só para o alvo, e o "falando" (spk)
   vai só para quem ouve. A sala vê o fio entre os dois, a menos que a pessoa desligue nos ajustes.
   Segurar parado em alguém (na poltrona ou no retrato dentro do jogo): só enquanto segura. Subir trava; pelo cartão também fica ligado até parar. */
function peersDaKey(key) { return [...peers].filter(([, p]) => p.key === key).map(([id]) => id) }
function nomeDe(key) { return [...peers.values()].find(p => p.key === key)?.name || person(key)?.nome || 'Alguém' }
function micTrack() { return mic?.stream.getAudioTracks()[0] || null }
function manda(acao, d, ids) { for (const id of ids) try { actions?.[acao].send(d, { target: id }) } catch {} }
// A faixa comum permanece conectada e muda. Nunca reativar um envio privado antigo.
function cortaOutros() {
  if(!sus || !mic)return
  const t=micTrack()
  if(!t)return
  t.enabled=false
  nuvem?.habilitar(false)
  if(!sus.privada){
    sus.privada=t.clone()
    sus.privada.enabled=!me.muted
    sus.stream=new MediaStream([sus.privada])
  }
  for(const id of peersDaKey(sus.key)){
    if(sus.enviados.has(id) || peers.get(id)?.soJogar)continue
    sus.enviados.add(id)
    const atual=sus
    const falhou=()=>{
      if(sus===atual){sus.mutado=true;paraSussurro();toast('Falha no sussurro. Seu microfone ficou mudo.')}
    }
    try{
      Promise.resolve(room?.addStream(atual.stream,{target:id,metadata:{voice:1,privada:atual.id}})).catch(falhou)
    }catch{falhou();return}
  }
}
// "falando": sussurrando, só quem ouve fica sabendo
function enviaFala(v) {
  if (!actions) return
  if (!sus) return actions.spk.send(v)
  manda('spk', v, peersDaKey(sus.key))
}
function avisaSala() {
  if (!sus || !actions) return
  const alvo = peersDaKey(sus.key), d = { on: true, para: sus.key, id:sus.id }
  if (prefs.susVer !== false) return actions.sus.send(d)
  manda('sus', d, alvo)
  manda('sus', { on: false }, [...peers.keys()].filter(id => !alvo.includes(id)))
}
async function sussurrar(key, modo = 'fixo') {
  if (me.soJogar || ![...peers.values()].some(p => p.key === key && !p.soJogar)) return toast('Sussurros só estão disponíveis na call')
  if (!key || key === me.key) return
  if (sus?.key === key) { if (modo === 'fixo') sus.modo = 'fixo'; return renderSussurro() }
  if (!peersDaKey(key).length) return toast(`${nomeDe(key)} não está conectado agora`)
  if(me.deaf)return toast('Ligue o som antes de sussurrar')
  if (sus) paraSussurro()
  // Uma faixa privada nunca passa pelo servidor de mídia.
  escutaLocal.parar()
  const atual=sus={ key, nome:nomeDe(key), modo, id:crypto.randomUUID(), enviados:new Set(), mutado:me.muted || !mic }
  renderSussurro()
  // quem já me via falando para de ver; quem ouve passa a ver
  if (me.speaking) { actions?.spk.send(false); enviaFala(true) }
  cortaOutros()
  if(!mic){
    try{await micOn(false,true)}catch{if(sus===atual)paraSussurro();return}
    if(sus!==atual)return
    if(!mic)return paraSussurro()
    cortaOutros()
  }
  if(sus!==atual)return
  if (me.muted) setMuted(false, true)
  avisaSala()
  renderSussurro(); renderSeats()
}
function paraSussurro() {
  if (!sus) return
  const s=sus, atual=mic
  if (me.speaking) enviaFala(false)
  s.privada?.stop()
  if(s.stream)for(const target of s.enviados)try{room?.removeStream(s.stream,{target})}catch{}
  sus=null
  if(s.mutado)setMuted(true,true)
  actions?.sus.send({ on:false })
  setTimeout(()=>{
    if(sus || !atual || mic!==atual || me.muted)return
    micTrack().enabled=true
    escutaLocal.iniciar()
    nuvem?.habilitar(true)
    if(me.speaking)actions?.spk.send(true)
  },280)
  renderSussurro(); renderSeats()
}
// quem ouve
function sussurraPraMim(id) { return sussurros.get(id) === me.key }
function susChegando() { try { return [...sussurros].some(([id, k]) => k === me.key && peers.get(id)?.speaking) } catch { return false } } // o mixer pode chamar antes de peers existir
function gotSussurro(d, peerId) {
  if (me.soJogar) return
  const antes = sussurros.get(peerId)
  if (d?.on && typeof d.para === 'string') sussurros.set(peerId, d.para.slice(0, 60))
  else sussurros.delete(peerId)
  const agora = sussurros.get(peerId)
  const p=peers.get(peerId)
  if(p && !p.soJogar && p.key!==me.key){
    const anterior=p.cochicho
    p.cochicho=agora===me.key && typeof d.id==='string'?d.id:null
    if(p.cochicho && p.privada?.id===p.cochicho && anterior!==p.cochicho)playVoice(p.privada.stream,peerId)
    if(anterior && !p.cochicho){
      p.privada=null
      if(p.vozRemota)playVoice(new MediaStream([p.vozRemota]),peerId)
      else if(p.direta?.active)playVoice(p.direta,peerId)
      else dropVoice(peerId)
      if(p.nuvem)nuvem?.atualizar(p.nuvem)
    }
  }
  if (agora === me.key && antes !== me.key) psst(peers.get(peerId)?.key)
  atualizaOuvir(); renderSussurro(); renderSeats()
}
function atualizaOuvir() { applyPeerVols(); applyAudioLevels(); updatePans() }
// Dois toques agudos bem baixos, gravação que já existia. Só quem recebe ouve.
function psst(key) {
  if (!mix.ac || prefs.sfx <= 0 || me.deaf) return
  const v = .55 * personGain(key, 'effects')
  somRoleta('brilho', [mix.ac, mix.sfx], v, 1.5)
  setTimeout(() => somRoleta('brilho', [mix.ac, mix.sfx], v, 1.9), 130)
}

// Cápsula ao lado do ponteiro enquanto segura. Subir o ponteiro trava o sussurro ligado.
function abreCapsula(key,x,y){
  fechaCapsula()
  const trava=el('span',{className:'sus-capsula__trava'},icon('lock'),'Suba para travar')
  capsula=el('div',{className:'sus-capsula',role:'status'},pfpImg(key,38),el('span',{className:'sus-capsula__txt'},el('b',{textContent:'Só '+nomeDe(key)+' ouve'}),el('small',{textContent:'Solte para voltar à sala'})),onda(el),trava)
  ;(document.fullscreenElement||document.body).append(capsula)
  capsula._y=y
  const w=capsula.offsetWidth/2+10
  capsula.style.left=Math.max(w,Math.min(innerWidth-w,x))+'px'
  capsula.style.top=Math.max(92,Math.min(innerHeight-40,y-56))+'px'
  medirVozes()
}
function moveCapsula(x,y){
  if(!capsula||capsula.classList.contains('travou')||capsula._y-y<64||!sus)return
  sus.modo='fixo'
  capsula.classList.add('travou')
  capsula.querySelector('small').textContent='Travado. Esc para parar'
  capsula.querySelector('.sus-capsula__trava').remove()
  somRoleta('escolhe',audioSala(),.35)
  navigator.vibrate?.(12)
  renderSussurro()
}
function fechaCapsula(){
  const c=capsula
  capsula=null
  if(!c)return
  c.classList.add('fecha')
  setTimeout(()=>c.remove(),180)
}

// Dica do gesto ao parar o mouse em alguém, até a pessoa usar uma vez cada.
function aprendeu(o){if(!prefs.gestos?.[o]){prefs.gestos={...prefs.gestos,[o]:1};savePrefs()}}
{
  let dica,espera
  const sai=()=>{clearTimeout(espera);dica?.remove();dica=null}
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||(prefs.gestos?.sus&&prefs.gestos?.brinca))return
    const no=e.target.closest?.('[data-cochicho]'), key=no?.dataset.cochicho
    sai()
    if(!room||!key||key===me.key||!peersDaKey(key).length)return
    espera=setTimeout(()=>{
      const r=no.getBoundingClientRect()
      if(!r.width||roleta.aberta||capsula)return
      dica=el('div',{className:'dica-gesto',ariaHidden:'true'},...(me.soJogar?[]:[el('span',{},icon('ear'),'Segure: sussurra')]),el('span',{},icon('hand'),'Arraste: brinca'))
      ;(document.fullscreenElement||document.body).append(dica)
      const w=dica.offsetWidth/2+8, abaixo=r.top<54
      dica.style.left=Math.max(w,Math.min(innerWidth-w,r.left+r.width/2))+'px'
      dica.style.top=(abaixo?r.bottom+10:r.top-42)+'px'
    },380)
  })
  for(const ev of ['pointerdown','pointercancel','blur'])addEventListener(ev,sai,true)
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget?.closest?.('[data-cochicho]'))sai()})
}

// aviso no canto
const susAviso = el('div', { className: 'sus-aviso', hidden: true, role: 'status', ariaLive: 'polite' })
theater.append(susAviso)
function renderSussurro() {
  const pramim = [...sussurros].filter(([, k]) => k === me.key).map(([id]) => peers.get(id)?.key).filter(Boolean)
  const de = [...new Set(pramim)]
  for(const img of theater.querySelectorAll('.pfp[data-cochicho]'))img.classList.toggle('cine-ouvindo',img.dataset.cochicho===sus?.key || de.includes(img.dataset.cochicho))
  if(bordaSussurro.parentNode!==(document.fullscreenElement||document.body))(document.fullscreenElement||document.body).append(bordaSussurro)
  bordaSussurro.classList.toggle('on',!!de.length)
  if(!sus)fechaCapsula()
  // Segurando, a cápsula ao lado do ponteiro já diz tudo.
  const meu=sus && sus.modo==='fixo'
  if (!meu && !de.length) { susAviso.hidden = true; susAviso.replaceChildren(); return }
  const b = (txt, ic, fn) => { const x = el('button', { type: 'button', className: 'sus-aviso__btn' }, icon(ic), el('span', { textContent: txt })); if (fn) x.addEventListener('click', fn); return x }
  const linhas = []
  const texto = (t, s) => el('p', {}, el('b', { textContent: t }), el('small', { textContent: s }))
  if (meu) linhas.push(texto(de.includes(sus.key) ? `Cochichando com ${sus.nome}` : `Só ${sus.nome} ouve você`, de.includes(sus.key) ? 'A sala não escuta nenhum dos dois.' : 'A sala não escuta nada do que você fala.'), b('Parar (Esc)', 'x', () => paraSussurro()))
  for (const k of de) if (!meu || k !== sus.key) linhas.push(texto(`${nomeDe(k)} está falando só com você`, 'Mais ninguém ouve.'), ...(sus?.key === k ? [] : [botaoResponder(k, b)]))
  susAviso.replaceChildren(el('span', { className: 'sus-aviso__ic' }, meu || !de[0] ? icon('ear') : pfpImg(de[0], 44)), el('div', { className: 'sus-aviso__txt' }, ...linhas))
  susAviso.classList.toggle('eu', !!sus)
  const pai=document.fullscreenElement||theater
  if(susAviso.parentNode!==pai)pai.append(susAviso)
  if (susAviso.hidden) { susAviso.hidden = false; susAviso.classList.remove('entra'); void susAviso.offsetWidth; susAviso.classList.add('entra') }
}
// Segurar responde só enquanto segura; um toque rápido deixa ligado.
function botaoResponder(k, b) {
  const x = b('Segure para responder', 'ear')
  x.addEventListener('pointerdown', e => {
    if (e.button) return
    e.preventDefault()
    const t = performance.now()
    sussurrar(k, 'segura')
    if (sus?.key !== k) return
    abreCapsula(k, e.clientX, e.clientY)
    const move = m => moveCapsula(m.clientX, m.clientY)
    const solta = () => {
      removeEventListener('pointermove', move, true)
      for (const ev of ['pointerup', 'pointercancel', 'blur']) removeEventListener(ev, solta, true)
      const fica = capsula?.classList.contains('travou') || performance.now() - t < 280
      fechaCapsula()
      if (sus?.key !== k) return
      if (fica) { sus.modo = 'fixo'; renderSussurro() } else if (sus.modo === 'segura') paraSussurro()
    }
    addEventListener('pointermove', move, true)
    for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, solta, true)
  })
  x.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sussurrar(k, 'fixo') } })
  return x
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !sus || sus.modo !== 'fixo' || e.target.closest?.('input, textarea, [contenteditable]')) return
  paraSussurro()
})

// Na sala e no jogo: quem sussurra se inclina, um fio liga os dois e a luz de quem fala segue a voz
function pintaSussurros() {
  const pares = [...sussurros].map(([id, para]) => ({ de: peers.get(id)?.key, para, fala: !!peers.get(id)?.speaking })).filter(x => x.de && x.para)
  if (sus) pares.push({ de: me.key, para: sus.key, fala: me.speaking })
  const de = new Map(), para = new Map()
  for (const x of pares) { de.set(x.de, x); para.set(x.para, x) }
  seatNodes.forEach((node, key) => {
    const a = de.get(key), o = para.get(key)
    node.classList.toggle('sus-fala', !!a)
    node.classList.toggle('sus-ouve', !!o)
    // com voz chegando, a orelha e a mão pulsam; quem está de fora não sabe quando há voz: a orelha pulsa devagar
    node.classList.toggle('sus-voz', !!o && o.fala)
    node.classList.toggle('sus-falando', !!a && a.fala)
    node.classList.toggle('sus-longe', !!o && o.de !== me.key && o.para !== me.key)
    let concha = node.querySelector('.seat__concha'), orelha = node.querySelector('.seat__orelha')
    if (a) {
      const alvo = seatNodes.get(a.para)
      const lado = alvo && alvo.getBoundingClientRect().left < node.getBoundingClientRect().left ? 'e' : 'd'
      node.dataset.susLado = lado
      if (!concha) node.append(concha = el('span', { className: 'seat__concha', ariaHidden: 'true' }, icon('megaphone')))
    } else { delete node.dataset.susLado; concha?.remove() }
    if (o) {
      const quem = seatNodes.get(o.de)
      node.dataset.susOuvido = quem && quem.getBoundingClientRect().left < node.getBoundingClientRect().left ? 'e' : 'd'
      if (!orelha) node.append(orelha = el('span', { className: 'seat__orelha', ariaHidden: 'true' }, icon('ear')))
    } else { delete node.dataset.susOuvido; orelha?.remove() }
  })
  fios(pares.map(x=>({de:x.de,para:x.para,fala:x.fala})))
}
// segurar na poltrona ou no retrato de alguém: abre a roleta (o clique que vem depois não abre o cartão)
instalarGesto({
  pode:key=>!!room && key!==me.key && [...peers.values()].some(p=>p.key===key && !p.saindo),
  inicio:(key,x,y)=>{closePops();bolha.sair();aquecer(audioSala());roleta.abrir(key,x,y,{segurando:true,titulo:nomeDe(key)})},
  mover:(x,y)=>roleta.mover(x,y),
  fim:(key,x,y)=>roleta.soltar(x,y),
  cancelar:()=>roleta.cancelar()
})

const toggleMute = () => { if (me.soJogar) return toast('Entre na call para usar o microfone'); if (micTest) stopMicTest(false); if (me.deaf) setDeaf(false); return mic ? setMuted(!me.muted) : micOn() }

/* ---------- Cortar o som (como no Discord: some as vozes e muta o mic) ---------- */
let mutedBeforeDeaf = false
function setDeaf(d, quiet) {
  stopMicTest(true)
  if (me.deaf === d) return
  me.deaf = d
  setTimeout(renderLateral, 0)
  if (d) { mutedBeforeDeaf = me.muted; if (mic && !me.muted) setMuted(true, true) }
  else if (mic && !mutedBeforeDeaf) setMuted(false, true)
  if (!quiet) sfx(d ? 'mutar' : 'desmutar')
  updateDucking(); applyPrefs(); sendHello(); renderSeats()
  const b = $('#btnDeaf')
  setIcon(iconOf(b), d ? 'headphone-off' : 'headphones')
  b.setAttribute('aria-pressed', String(d))
  b.classList.toggle('btn--muted', d)
  b.closest('.voice-control')?.classList.toggle('voice-control--muted', d)
  b.title = d ? 'Todo o áudio desligado (D para voltar)' : 'Desativar todo o áudio (D)'
}
$('#btnDeaf').addEventListener('click', () => setDeaf(!me.deaf))

/* ---------- Ausente: sem mexer/falar por um tempo (ou com a aba escondida) ---------- */
let lastActive = Date.now(), hiddenSince = 0
;['pointermove', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { lastActive = Date.now(); if (me.away) checkAway() }, { passive: true }))
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && hiddenSince && Date.now() - hiddenSince > 45e3) setTimeout(() => cenaLocal('voltaAba'), 900)
  hiddenSince = document.hidden ? Date.now() : 0; lastActive = Date.now()
  if (me.hidden !== document.hidden) { me.hidden = document.hidden; sendHello(); renderSeats() } // aba escondida → celular no colo
  checkAway()
})
function checkAway() {
  const now = Date.now()
  const away = !me.speaking && (now - lastActive > 10 * 60e3 || (hiddenSince && now - hiddenSince > 5 * 60e3))
  if (away === me.away) return
  me.away = away
  sendHello(); renderSeats()
}
setInterval(checkAway, 15000)
$('#btnMic').addEventListener('click', toggleMute)
$('#micRetry').addEventListener('click', () => micOn())
$('#micSkip').addEventListener('click', () => { $('#micModal').hidden = true })
$('#micDevice').addEventListener('change', e => changeAudioInput(e.target.value))

/* ---------- Início ---------- */
setInterval(updateDucking, 100)
setInterval(updateMicMeter, 100)
setInterval(() => tiles.forEach((_, id) => updatePlayer(id)), 500)
applyPrefs()
// Lembra da sessão: quem já entrou neste navegador não precisa digitar de novo
const sess = store.get('sess')
const onlyOne = invite && invite.pessoas.length === 1 && !invite.convidados && invite.pessoas[0]
const showGate = () => { document.documentElement.classList.remove('auto'); voltaFim() }
if (conta && fromLink) {
  showGate()
  // link pessoal: mostra o ingresso por um instante e entra
  $('#lobbySub') && ($('#gateErr').hidden = true)
  $('.lobby__inner').append(el('p', { className: 'ticket__hello', textContent: `Bem-vindo, ${conta.nome}! Entrando…` }))
  whoEl.hidden = true; document.querySelector('.lobby__go').hidden = true
  setTimeout(() => enter(conta.pw, conta.key, conta.nome), 1600)
} else if (conta && (!invite || allowed(conta.key) || (conta.key.startsWith('g:') && guestsOk))) enter(invite?.pw || conta.pw, conta.key, conta.nome) // convite vencido não desloga ninguém
else if (onlyOne && !linkUsed) { await login(invite.pw, onlyOne, person(onlyOne).nome); enter(invite.pw, onlyOne, person(onlyOne).nome) } // convite de uma pessoa só: entra direto
else {
  showGate()
  if (linkUsed) {
    gateErr('Esse ingresso pessoal já foi usado ou não é válido. Peça um novo link a quem convidou você.')
    whoEl.hidden = true; $('#pwField').hidden = true; $('.lobby__go').hidden = true
  } else if (conta && invite && !allowed(conta.key)) gateErr('Sua conta não está na lista desta sessão. Saia da conta nos ajustes para escolher outro perfil.')
  if (!invite) $('#pw').focus()
  if (sess?.key && !conta && !linkUsed) document.querySelector(`input[name=who][value="${sess.key.startsWith('g:') ? 'guest' : sess.key}"]`)?.click()
  if (sess?.key?.startsWith('g:')) $('#guestName').value = sess.name || ''
}
