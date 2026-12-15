// A mesa mantém a aba e o texto em edição mesmo quando alguém responde ao convite.
export function preparar({ ctx, V, estado, tutorial, opcoes, temas, extras, ler, salvar, responder, iniciar, render, minimo }) {
  const { el, me } = ctx
  const host = !!salvar
  const botao = (texto, fn, cls = '') => el('button', { type: 'button', className: cls, textContent: texto, onclick: fn })
  const texto = (tag, t) => el(tag, { textContent: t })
  const presentes = new Set(ctx.presentes())
  const lista = Object.entries(V.conv).filter(([k]) => presentes.has(k))
  const n = lista.filter(([, v]) => v === 'sim').length
  const faltam = Math.max(0, minimo - n)
  const abas = ['Partida', ...(temas ? ['Temas'] : []), 'Palavras', 'Como jogar']
  const atual = estado.aba || abas[0]
  const nav = el('nav', {}, ...abas.map(a => {
    const b = botao(a, () => {
      estado.aba = a
      render()
      ctx.tela.querySelector('.prep nav [aria-pressed=true]')?.focus({ preventScroll: true })
    })
    b.setAttribute('aria-pressed', a === atual)
    return b
  }))
  let painel = opcoes
  if (atual === 'Temas') painel = temas
  if (atual === 'Como jogar') painel = tutorial
  if (atual === 'Palavras') {
    painel = el('div', {}, texto('h3', 'Palavras da sala'))
    if (host) {
      const ta = el('textarea', { ariaLabel: 'Palavras da sala', rows: 4, value: estado.txt ?? extras,
        placeholder: temas ? 'Casa da vó: Lugar\nPastel: Comida' : 'Lua\nCaju\nBicicleta' })
      const total = texto('small', ler(ta.value).length + ' na lista')
      function atualizar() {
        estado.txt = ta.value
        const palavras = ler(ta.value)
        total.textContent = palavras.length + ' na lista'
        salvar(palavras)
      }
      ta.oninput = atualizar
      painel.append(texto('p', temas ? 'Uma por linha, com tema opcional. Elas saem antes das palavras do jogo.' :
        'Uma por linha ou separadas por vírgula. O jogo completa as cartas com palavras do banco.'), ta, total)
    } else painel.append(texto('p', V.op.nExtras ? `${V.op.nExtras} na lista de ${V.hostNome}. As palavras ficam em segredo.` : 'A partida usa o banco de palavras do jogo.'))
  }
  const pessoas = el('aside', {},
    el('img', { className: 'prep-poster', src: temas ? 'jogos/impostor/capa.webp' : 'jogos/umapalavra/capa.webp', alt: temas ? 'Impostor' : 'Uma Palavra' }),
    el('h3', {}, temas ? 'Suspeitos' : 'Equipe', texto('small', n + ' de ' + lista.length + ' jogam')),
    ...lista.map(([k, v]) => el('div', { className: 'prep-pessoa' }, ctx.pfp(k, 48, ctx.nomeDe(k)),
      texto('b', k === me.key ? 'Você' : ctx.nomeDe(k)),
      el('small', { className: v === 'sim' ? 'confirmado' : '', textContent: v === 'sim' ? 'Joga' : v === 'nao' ? 'Assiste' : 'Decidindo' }))))
  const joga = V.conv[me.key] === 'sim'
  const entrar = botao(joga ? 'Só assistir' : 'Jogar', () => responder(!joga), !host && !joga ? 'principal' : '')
  const pronto = botao('Começar partida', iniciar, 'principal')
  pronto.prepend(ctx.icon('play'))
  pronto.disabled = !!faltam
  const aviso = V.conv[me.key] === '?' ? V.hostNome + ' convidou você' : faltam ? (faltam === 1 ? 'Falta 1 jogador' : `Faltam ${faltam} jogadores`) : host ? `${n} jogadores prontos` : `${V.hostNome} vai começar`
  return el('div', { className: 'prep' },
    el('div', { className: 'prep-grade' },
      el('section', {}, nav, el('div', { className: 'prep-conteudo' }, painel)), pessoas),
    el('footer', {}, texto('strong', aviso), entrar, host ? pronto : V.conv[me.key] === '?' ? botao('Só assistir', () => responder(false)) : ''))
}

export function escolhas(el, titulo, itens, selecionado, mudar, ajuda) {
  return el('div', { className: 'prep-grupo' }, el('h3', { textContent: titulo }),
    el('div', { className: 'prep-itens' }, ...itens.map(([valor, nome]) => {
      const ativo = Array.isArray(selecionado) ? selecionado.includes(valor) : selecionado === valor
      const b = el('button', { type: 'button', textContent: nome, disabled: !mudar, onclick: () => mudar(valor) })
      b.setAttribute('aria-pressed', ativo)
      return b
    })), el('p', { textContent: ajuda }))
}
