/* Tela inicial da sala: colar um link, projetar, soltar um arquivo ou entrar num jogo.
   Recebe tudo de fora; aqui só ficam o desenho e a ordem das coisas. */

// Mesa aberta primeiro, depois os últimos que a pessoa abriu, depois o sugerido do dia,
// o que cabe na turma de agora e, no fim, o que ainda precisa de gente.
export function ordemJogos(ids, { abertas = [], recentes = [], destaque, minimo = {}, gente = 1 }) {
  const grupo = id => abertas.includes(id) ? 0 : (minimo[id] || 1) > gente ? 4 : recentes.includes(id) ? 1 : id === destaque ? 2 : 3
  const dentro = id => grupo(id) === 1 ? recentes.indexOf(id) : ids.indexOf(id)
  return [...ids].sort((a, b) => grupo(a) - grupo(b) || dentro(a) - dentro(b))
}
// Arquivos arrastados: o Chrome não informa o tipo de .mkv, então vazio também passa até soltar.
export const pareceVideo = f => /^video\//.test(f.type) || /\.(mkv|mp4|webm|mov|m4v|avi)$/i.test(f.name || '')
export const trazVideo = itens => [...itens || []].some(i => i.kind === 'file' && (!i.type || /^video\//.test(i.type)))

const ARTE = {
  tela: '<svg viewBox="0 0 96 64" aria-hidden="true"><rect class="a-sombra" x="8" y="10" width="80" height="50" rx="7"/><rect class="a-corpo" x="8" y="6" width="80" height="50" rx="7"/><path class="a-topo" d="M8 13a7 7 0 0 1 7-7h66a7 7 0 0 1 7 7v5H8z"/><g class="a-aba"><path d="M15 18v-5a3 3 0 0 1 3-3h17a3 3 0 0 1 3 3v5z"/></g><path class="a-play" d="M42 27.5v19l16-9.500z"/></svg>',
  arquivo: '<svg viewBox="0 0 96 64" aria-hidden="true"><g class="a-fita"><rect class="a-corpo" x="30" y="4" width="38" height="50" rx="5"/><path class="a-furos" d="M34 9h4v5h-4zm0 10h4v5h-4zm0 10h4v5h-4zm0 10h4v5h-4zM60 9h4v5h-4zm0 10h4v5h-4zm0 10h4v5h-4zm0 10h4v5h-4z"/><path class="a-play" d="M44 21v16l13-8z"/></g><path class="a-bandeja" d="M14 40h14l4 8h32l4-8h14v13a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z"/></svg>',
}

export function criaInicio(c) {
  const { el, icon } = c
  const recentes = c.recentes()
  const podeTela = !!navigator.mediaDevices?.getDisplayMedia
  const cartao = (id, arte, nome, sub, fn) => {
    const a = el('span', { className: 'inicio__arte' }); a.innerHTML = arte
    return el('button', { type: 'button', id, className: 'inicio__acao', onclick: fn }, a, el('span', { className: 'inicio__txt' }, el('b', { textContent: nome }), el('small', { textContent: sub })))
  }
  // --- link
  const campo = el('input', { id: 'inicioLink', type: 'url', inputMode: 'url', autocomplete: 'off', spellcheck: false, placeholder: 'Cole um link do YouTube ou do Spotify' })
  campo.setAttribute('aria-label', 'Link do YouTube ou do Spotify')
  campo.setAttribute('aria-describedby', 'inicioLinkAviso')
  const capa = el('span', { className: 'inicio__link-capa' }, icon('play'))
  const ir = el('button', { type: 'submit', className: 'inicio__ir', disabled: true }, icon('play'), el('span', { textContent: 'Abrir para todos' }))
  const aviso = el('small', { id: 'inicioLinkAviso', className: 'inicio__aviso', hidden: true, role: 'status' })
  const form = el('form', { className: 'inicio__link', noValidate: true }, capa, campo, ir)
  const le = () => {
    const v = campo.value.trim(), m = v && c.lerLink(v)
    ir.disabled = !m; form.classList.toggle('pronto', !!m)
    ir.lastChild.textContent = m?.kind === 'sp' ? 'Pôr na rádio' : 'Abrir para todos'
    const img = m?.kind === 'yt' ? `https://i.ytimg.com/vi/${m.id}/mqdefault.jpg` : ''
    if (capa.dataset.img !== img) { capa.dataset.img = img; capa.replaceChildren(img ? el('img', { src: img, alt: '' }) : icon('play')) }
    aviso.hidden = !v || !!m
    if (!aviso.hidden) aviso.textContent = /^https?:|\.\w{2,}\//.test(v) ? (podeTela ? 'Esse site não abre por link. Use “Projetar uma aba” para mostrar qualquer página.' : 'Por enquanto só abrem links do YouTube e do Spotify.') : 'Cole o endereço completo, começando com https://'
    return m
  }
  campo.addEventListener('input', le)
  form.addEventListener('submit', e => { e.preventDefault(); if (!le()) return; const v = campo.value.trim(); campo.value = ''; le(); c.abrirLink(v) })

  // --- jogos
  const trilho = el('div', { className: 'inicio__trilho' })
  const cartas = new Map(c.jogos.map(([id]) => {
    const selo = el('span', { className: 'inicio__selo' })
    const b = el('button', { type: 'button', className: 'inicio__jogo', onclick: () => { lembra(id); c.abrirJogo(id) } }, el('img', { src: c.capa(id), alt: '', loading: 'lazy', draggable: false }), selo)
    b.dataset.jogo = id
    return [id, { b, selo }]
  }))
  function lembra(id) { recentes.splice(0, recentes.length, id, ...recentes.filter(x => x !== id).slice(0, 2)); c.guardaRecentes(recentes) }
  const rola = d => trilho.scrollBy({ left: d * trilho.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })
  const seta = (d, nome) => el('button', { type: 'button', className: 'inicio__seta', ariaLabel: nome, onclick: () => rola(d) }, icon(d < 0 ? 'chevron-left' : 'chevron-right'))
  const antes = seta(-1, 'Jogos anteriores'), depois = seta(1, 'Mais jogos')
  const bordas = () => { antes.hidden = trilho.scrollLeft < 8; depois.hidden = trilho.scrollLeft + trilho.clientWidth > trilho.scrollWidth - 8 }
  trilho.addEventListener('scroll', bordas, { passive: true })
  new ResizeObserver(bordas).observe(trilho)

  const convite = el('button', { type: 'button', className: 'inicio__convite', onclick: c.convidar }, icon('user-plus'), 'Chamar a turma')
  const todos = el('button', { type: 'button', id: 'emptyJogo', className: 'inicio__todos', onclick: e => c.verJogos(e.currentTarget) }, 'Ver todos', icon('chevron-right'))
  const raiz = el('div', { className: 'inicio' + (podeTela ? '' : ' sem-tela') },
    el('div', { className: 'inicio__acoes' },
      podeTela ? cartao('emptyTela', ARTE.tela, 'Projetar uma aba', 'Netflix, um site, uma janela', c.projetar) : '',
      cartao('emptyArquivo', ARTE.arquivo, 'Abrir um vídeo', matchMedia('(hover:hover)').matches ? 'Escolha ou arraste para cá' : 'Do seu aparelho', c.escolherArquivo)),
    form, aviso,
    el('section', { className: 'inicio__jogos', ariaLabel: 'Jogos' }, el('header', {}, el('h3', { textContent: 'Ou jogar agora' }), todos), el('div', { className: 'inicio__janela' }, antes, trilho, depois)))

  let sinal = '', ordena = null
  function atualiza() {
    const s = c.estado() // {gente, abertas:{id:n}, destaque}
    convite.hidden = s.gente > 1
    const novo = JSON.stringify(s); if (novo === sinal) return
    const primeira = !sinal; sinal = novo
    const abertas = Object.keys(s.abertas), minimo = Object.fromEntries(c.jogos.map(([id, l]) => [id, parseInt(l) || 1]))
    const ordem = ordemJogos(c.jogos.map(([id]) => id), { abertas, recentes, destaque: s.destaque, minimo, gente: s.gente })
    for (const [id, { b, selo }] of cartas) {
      const falta = minimo[id] - s.gente, on = id in s.abertas
      b.classList.toggle('aberta', on); b.classList.toggle('falta', !on && falta > 0)
      selo.textContent = on ? (s.abertas[id] ? `Entrar · ${s.abertas[id]} na mesa` : 'Mesa aberta') : falta > 0 ? (falta === 1 ? 'Falta 1 pessoa' : `Faltam ${falta} pessoas`) : ''
      b.setAttribute('aria-label', [c.nome(id), c.sobre(id), selo.textContent].filter(Boolean).join('. '))
      b.title = c.sobre(id) || ''
    }
    // só mexe na ordem se o ponteiro não estiver em cima: a capa não pode fugir do clique
    ordena = () => { ordena = null; trilho.append(...ordem.map(id => cartas.get(id).b)); trilho.scrollLeft = 0; bordas() }
    if (primeira || !trilho.matches(':hover,:focus-within')) ordena()
    bordas()
  }
  const solta = () => setTimeout(() => { if (ordena && !trilho.matches(':hover,:focus-within')) ordena() }, 250)
  trilho.addEventListener('pointerleave', solta); trilho.addEventListener('focusout', solta)

  // --- soltar arquivo em qualquer lugar da janela
  const alvo = el('div', { className: 'inicio-soltar', hidden: true }, el('div', {}, el('b', { textContent: 'Solte para passar na sala' }), el('span', { textContent: 'O vídeo sai direto do seu computador' })))
  let some = 0
  const fecha = () => { clearTimeout(some); alvo.hidden = true }
  addEventListener('dragover', e => {
    if (!c.livre() || !trazVideo(e.dataTransfer?.items)) return
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy'
    const raizAtual = document.fullscreenElement || document.body
    if (alvo.parentNode !== raizAtual) raizAtual.append(alvo)
    alvo.hidden = false; clearTimeout(some); some = setTimeout(fecha, 220) // dragleave falha ao cruzar filhos; a pausa resolve
  })
  addEventListener('drop', e => {
    if (alvo.hidden) return
    e.preventDefault(); fecha()
    const f = [...e.dataTransfer.files].find(pareceVideo)
    f ? c.abrirArquivo(f) : c.toast('Esse arquivo não parece ser um vídeo.')
  })
  // Ctrl+V com um link em qualquer lugar: preenche o campo; a pessoa só confirma
  addEventListener('paste', e => {
    if (!c.livre() || e.target.closest?.('input,textarea,[contenteditable]')) return
    const t = e.clipboardData?.getData('text')?.trim()
    if (!t || !c.lerLink(t)) return
    e.preventDefault(); campo.value = t; le(); ir.focus()
  })
  return { raiz, alvo, convite, atualiza }
}
