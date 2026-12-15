import { carteira, categorias, itens, nivel, resultado, trofeus } from './pipocas.js'
import { JOGOS } from './jogos.js'

export function criarClube({ me, el, loja, toast, chamar, rosto, som }) {
  let c = carteira(), chave, fila = Promise.resolve(), janela, aba = 'Loja', filtro = '', sincronizado = false, palco, festa = []
  const t = (tag, textContent) => el(tag, { textContent })
  const btn = (textContent, onclick, disabled = false) => el('button', { type:'button', textContent, onclick, disabled })
  const cache = () => 'pipocas.' + me.key
  const gradiente = i => 'linear-gradient(120deg,' + i.a + ',' + i.b + ')'
  const ativo = tipo => itens.find(i => i.id === c.usando[tipo])
  function pintar() {
    const g = ativo('Galeria'), m = ativo('Moldura')
    document.body.style.setProperty('--clube-fundo', g ? 'radial-gradient(ellipse at top left,' + g.a + ',' + g.b + ' 78%)' : '#0e0e12')
    document.body.style.setProperty('--clube-aro', m ? gradiente(m) : 'none')
    document.body.classList.toggle('clube-aro', !!m)
    document.querySelectorAll('.clube-saldo').forEach(b => b.textContent = '🍿 ' + c.saldo)
    if (janela?.open) render()
  }
  function sincronizar(pedido) {
    const k = me.key
    fila = fila.then(async () => {
      if (k !== me.key) return
      const res = await chamar(pedido)
      if (k !== me.key) return
      sincronizado = !!res?.clube
      if (!sincronizado) {
        if (pedido?.tipo === 'fim') loja.set(cache()+'.fila', [...(loja.get(cache()+'.fila') || []), pedido].slice(-100))
        else if (pedido) toast('Sem conexão com a loja. Tente de novo.')
        pintar()
        return
      }
      const antes = c
      c = res.clube
      loja.set(cache(), c)
      pintar()
      if (!pedido) return
      if (!res.aplicado) {
        if (pedido.tipo !== 'fim') toast('Saldo ou coleção atualizados. Confira e tente de novo.')
        return
      }
      const novos = trofeus.filter(t => c.ganhos[t.id] && !antes.ganhos[t.id])
      if (novos.length) comemorar(novos, antes)
      else if (pedido.tipo === 'fim' && c.saldo > antes.saldo) toast('+' + (c.saldo - antes.saldo) + ' 🍿', 2600)
    }).catch(() => toast('Não foi possível atualizar as pipocas.'))
    return fila
  }
  function iniciar() {
    if (!me.key || chave === me.key) return
    chave = me.key
    c = loja.get(cache()) || carteira()
    pintar()
    sincronizar()
    const pendentes = loja.get(cache()+'.fila') || []
    loja.del(cache()+'.fila')
    pendentes.forEach(sincronizar)
  }
  const enviados = new Set()
  function premiar(jogo, v) {
    const p = resultado(jogo, v, me.key)
    if (!p) return
    const k = me.key + ':' + jogo + ':' + p.id
    if (enviados.has(k)) return
    enviados.add(k)
    sincronizar(p)
  }
  function produto(i) {
    const possui = c.compras.includes(i.id), equipado = c.usando[i.tipo] === i.id
    const comprar = () => sincronizar({ tipo: possui ? 'equipar' : 'comprar', id: i.id })
    const arte = el('div', { className:'clube-arte', style:'--cor:' + gradiente(i) },
      i.tipo === 'Moldura' ? el('i', {}, rosto()) : el('div', { className:'clube-mini' }, ...Array.from({length:6},()=>el('i'))))
    return el('article', {}, arte, t('small', i.tipo), t('b', i.nome),
      btn(equipado ? 'Remover' : possui ? 'Equipar' : 'Comprar · ' + i.preco + ' 🍿', comprar, !sincronizado || (!possui && c.saldo < i.preco)))
  }
  const medalha = (trof, ganho) => el('span', { className:'clube-medalha clube-medalha--' + trof.nivel + (ganho ? '' : ' apagada') },
    el('u'), el('i', { textContent: trof.secreto && !ganho ? '?' : trof.icone }))
  function trofeu(trof) {
    const ganho = c.ganhos[trof.id], n = Math.min(trof.meta, c.stats[trof.stat] || 0)
    const oculto = trof.secreto && !ganho, novo = ganho && Date.now() - ganho < 864e5
    const serie = String(trofeus.indexOf(trof) + 1).padStart(3, '0')
    // Cada conquista é um ingresso: canhoto com a medalha, corpo com o filme e o carimbo quando já foi assistido.
    return el('article', { className:'clube-trofeu' + (ganho ? ' ganho' : '') + (novo ? ' novo' : ''), style:'--p:' + (n / trof.meta) },
      el('div', { className:'cine-canhoto' }, medalha(trof, ganho), t('small', 'Nº ' + serie)),
      el('div', { className:'cine-corpo' },
        t('small', 'Admite um · ' + trof.nivel),
        t('b', oculto ? 'Conquista secreta' : trof.nome), t('span', oculto ? 'Continue jogando para descobrir.' : trof.desc),
        el('div', { className:'clube-barra' }, el('i')),
        el('small', { className:'cine-pe' }, el('em', { textContent: ganho ? 'Conquistado' : oculto ? '???' : n + ' / ' + trof.meta }), el('em', { textContent: '+' + trof.premio + ' 🍿' }))),
      ganho ? t('strong', 'Visto') : '')
  }
  function perfil() {
    const nv = nivel(c), ganhou = trofeus.filter(t => c.ganhos[t.id]).length
    const ultimos = trofeus.filter(t => c.ganhos[t.id]).sort((x, y) => c.ganhos[y.id] - c.ganhos[x.id]).slice(0, 3)
    return el('div', { className:'clube-perfil', style:'--p:' + (nv.de / nv.ate) },
      el('div', { className:'clube-anel' }, rosto(), el('b', { textContent: nv.n })),
      el('div', {}, t('small', 'Estrelando · nível ' + nv.n), t('strong', nv.titulo),
        el('div', { className:'clube-barra' }, el('i')), t('span', nv.de + ' / ' + nv.ate + ' XP até o próximo nível')),
      el('div', { className:'clube-placar' },
        ...[[c.stats.partidas || 0, 'partidas'], [c.stats.vitorias || 0, 'vitórias'], [ganhou + '/' + trofeus.length, 'troféus'], [c.stats.sequencia || 0, 'melhor sequência']]
          .map(([v, r]) => el('span', {}, t('b', String(v)), t('small', r)))),
      ultimos.length ? el('div', { className:'clube-vitrine' }, t('small', 'Últimas conquistas'),
        ...ultimos.map(tr => el('span', { title: tr.desc }, medalha(tr, true), t('b', tr.nome)))) : '')
  }
  const prog = lista => lista.filter(tr => c.ganhos[tr.id]).length
  function visaoGeral() {
    const cats = categorias.map(k => {
      const lista = trofeus.filter(tr => tr.cat === k.id), feitos = prog(lista)
      return el('button', { type:'button', className:'clube-cat', style:'--p:' + (feitos / lista.length), onclick: () => { filtro = k.id; render(); janela.scrollTop = 0 } },
        el('span', { className:'clube-cat__anel' }, el('i', { textContent: k.icone })), t('b', k.nome), t('small', feitos + ' de ' + lista.length))
    })
    // As mais perto de sair: troféus ainda não ganhos, visíveis, ordenados pelo progresso.
    const perto = trofeus.filter(tr => !c.ganhos[tr.id] && !tr.secreto && (c.stats[tr.stat] || 0) > 0)
      .sort((x, y) => (c.stats[y.stat] || 0) / y.meta - (c.stats[x.stat] || 0) / x.meta).slice(0, 4)
    return [el('section', { className:'clube-cats' }, ...cats),
      perto.length ? el('div', { className:'clube-grupo' }, el('h3', {}, '🎯 Quase lá'), el('section', { className:'clube-trofeus' }, ...perto.map(trofeu))) : '']
  }
  function trilhaJogos() {
    return el('section', { className:'clube-jogos' }, ...Object.entries(JOGOS).map(([id, j]) => {
      const lista = trofeus.filter(tr => tr.jogo === id), n = c.stats['n_' + id] || 0, v = c.stats['v_' + id] || 0
      return el('article', { className:'clube-jogo' + (n ? '' : ' nunca') },
        el('img', { src: j.capa, alt: '', loading:'lazy' }),
        el('div', {}, t('b', j.nome), t('small', n ? n + (n === 1 ? ' partida' : ' partidas') + ' · ' + v + (v === 1 ? ' vitória' : ' vitórias') : 'Ainda não jogou'),
          el('div', { className:'clube-jogo__medalhas' }, ...lista.map(tr => { const m = medalha(tr, c.ganhos[tr.id]); m.title = tr.nome + ' · ' + tr.desc; return m }))))
    }))
  }
  function salaTrofeus() {
    const chips = [['', 'Visão geral', '✦'], ...categorias.map(k => [k.id, k.nome, k.icone])].map(([id, nome, ic]) => {
      const lista = id ? trofeus.filter(tr => tr.cat === id) : trofeus
      const b = el('button', { type:'button', onclick: () => { filtro = id; render() } }, ic + ' ' + nome, el('em', { textContent: prog(lista) + '/' + lista.length }))
      b.setAttribute('aria-pressed', String(filtro === id))
      return b
    })
    const k = categorias.find(x => x.id === filtro)
    let corpo
    if (!k) corpo = visaoGeral()
    else if (k.id === 'jogos') corpo = [el('h3', { className:'clube-titulo' }, k.icone + ' ' + k.nome), trilhaJogos()]
    else {
      const lista = trofeus.filter(tr => tr.cat === k.id)
      corpo = [el('div', { className:'clube-grupo' }, el('h3', {}, k.icone + ' ' + k.nome, t('small', prog(lista) + ' de ' + lista.length)),
        el('section', { className:'clube-trofeus' }, ...lista.map((tr, i) => { const a = trofeu(tr); a.style.setProperty('--k', i); return a })))]
    }
    return [perfil(), el('nav', { className:'clube-chips' }, ...chips), ...corpo]
  }
  // Uma conquista por vez, no meio da tela, com raios e confete.
  // "Plim" de conquista sintetizado: um sopro grave subindo e dois sinos com brilho, no canal de som dos jogos.
  function plim() {
    try {
      const [ac, saida] = som?.() || []
      if (!ac) return
      ac.resume?.()
      const t0 = ac.currentTime + .02, mestre = ac.createGain()
      mestre.gain.value = .5
      mestre.connect(saida || ac.destination)
      const nota = (f, ini, dur, tipo = 'sine', vol = .3) => {
        const o = ac.createOscillator(), g = ac.createGain()
        o.type = tipo; o.frequency.value = f
        g.gain.setValueAtTime(0, t0 + ini)
        g.gain.linearRampToValueAtTime(vol, t0 + ini + .012)
        g.gain.exponentialRampToValueAtTime(.0008, t0 + ini + dur)
        o.connect(g).connect(mestre); o.start(t0 + ini); o.stop(t0 + ini + dur + .05)
      }
      const sopro = ac.createOscillator(), gs = ac.createGain()
      sopro.type = 'triangle'
      sopro.frequency.setValueAtTime(180, t0); sopro.frequency.exponentialRampToValueAtTime(520, t0 + .22)
      gs.gain.setValueAtTime(0, t0); gs.gain.linearRampToValueAtTime(.18, t0 + .08); gs.gain.exponentialRampToValueAtTime(.001, t0 + .3)
      sopro.connect(gs).connect(mestre); sopro.start(t0); sopro.stop(t0 + .32)
      for (const [f, ini] of [[1046.5, .2], [1568, .32]]) {
        nota(f, ini, 1.1, 'sine', .28); nota(f * 2, ini, .5, 'sine', .07); nota(f * 3.01, ini, .25, 'triangle', .03)
      }
      nota(2093, .46, .9, 'sine', .06)
    } catch {}
  }
  // Notificação no estilo dos consoles: a medalha surge embaixo, a barra abre com a conquista e depois se recolhe.
  function comemorar(novos) {
    festa.push(...novos)
    if (palco) return
    const proxima = () => {
      const trof = festa.shift()
      palco?.remove(); palco = null
      if (!trof) return
      palco = el('div', { className:'clube-toast clube-toast--' + trof.nivel, role:'status', title:'Toque para fechar', onclick: () => { festa.length = 0; proxima() } },
        el('div', { className:'clube-toast__medalha' }, medalha(trof, true)),
        el('div', { className:'clube-toast__txt' },
          t('small', 'Conquista desbloqueada'),
          el('b', {}, el('em', { textContent: '🍿 ' + trof.premio }), trof.nome)))
      ;(document.fullscreenElement || document.body).append(palco)
      plim()
      const este = palco
      setTimeout(() => { if (palco !== este) return; este.classList.add('sai'); setTimeout(() => { if (palco === este) proxima() }, 450) }, 5200)
    }
    proxima()
  }
  function render() {
    const ganhou = Object.keys(c.ganhos).length
    const tabs = ['Loja','Troféus','Coleção'].map(nome=>{
      const b = btn(nome,()=>{ aba=nome; render(); janela.scrollTop=0 })
      b.setAttribute('aria-pressed',String(aba===nome))
      return b
    })
    const cards = aba === 'Troféus' ? [] : itens.filter(i=>aba==='Loja'||c.compras.includes(i.id)).map(produto)
    const y = janela.scrollTop
    // As entradas animadas só tocam ao abrir ou trocar de aba, não a cada sincronização.
    janela.classList.toggle('anima', janela._vista !== aba + filtro)
    janela._vista = aba + filtro
    const n = c.stats.partidas || 0, v = c.stats.vitorias || 0
    janela.replaceChildren(el('header',{},t('h2','Clube da Pipoca'),t('strong','🍿 '+c.saldo),btn('Fechar',()=>janela.close())),
      aba === 'Troféus' ? '' : t('p', n + (n === 1 ? ' partida' : ' partidas') + '  ·  ' + v + (v === 1 ? ' vitória' : ' vitórias') + '  ·  ' + ganhou + '/' + trofeus.length + ' troféus'),
      el('nav',{},...tabs),
      ...(aba === 'Troféus' ? salaTrofeus() : [t('p', sincronizado ? 'Ganhe 5 pipocas por partida e mais 5 por vitória. No Impostor, cada rodada vale uma partida.' : 'Aguardando conexão com a conta…'),
        cards.length ? el('section',{},...cards) : t('p','Os itens que você comprar vão aparecer aqui.')]))
    janela.scrollTop = y
  }
  function abrir() {
    if (janela?.open) return
    janela = el('dialog',{className:'clube cine', ariaLabel:'Clube da Pipoca'})
    janela.onclose = () => janela.remove()
    ;(document.fullscreenElement || document.body).append(janela)
    render()
    janela.showModal()
    sincronizar()
  }
  return { iniciar, abrir, premiar, saldo:()=>c.saldo, comemorar }
}
