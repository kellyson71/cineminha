import { carteira, itens, resultado, trofeus } from './pipocas.js'

export function criarClube({ me, el, loja, toast, chamar, rosto }) {
  let c = carteira(), chave, fila = Promise.resolve(), janela, aba = 'Loja', sincronizado = false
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
      if (novos.length || pedido.tipo === 'fim') toast((novos.length ? '🏆 ' + novos.map(t=>t.nome).join(' · ') + '   ' : '') + (c.saldo > antes.saldo ? '+' + (c.saldo - antes.saldo) + ' 🍿' : ''), 4800)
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
  function trofeu(trof) {
    const ganho = c.ganhos[trof.id], n = Math.min(trof.meta,c.stats[trof.stat] || 0)
    return el('article', { className:'clube-trofeu' + (ganho ? ' ganho' : '') },
      t('strong', ganho ? '🏆' : '☆'), t('b',trof.nome), t('span',trof.desc),
      el('progress',{ max:trof.meta, value:n, ariaLabel:trof.nome }),
      t('small',(ganho ? 'Conquistado' : n + ' / ' + trof.meta) + ' · ' + trof.premio + ' 🍿'))
  }
  function render() {
    const ganhou = Object.keys(c.ganhos).length
    const tabs = ['Loja','Troféus','Coleção'].map(nome=>{
      const b = btn(nome,()=>{ aba=nome; render(); janela.scrollTop=0 })
      b.setAttribute('aria-pressed',String(aba===nome))
      return b
    })
    const cards = aba === 'Troféus' ? trofeus.map(trofeu) : itens.filter(i=>aba==='Loja'||c.compras.includes(i.id)).map(produto)
    const y = janela.scrollTop
    const n = c.stats.partidas || 0, v = c.stats.vitorias || 0
    janela.replaceChildren(el('header',{},t('h2','Clube da Pipoca'),t('strong','🍿 '+c.saldo),btn('Fechar',()=>janela.close())),
      t('p', n + (n === 1 ? ' partida' : ' partidas') + '  ·  ' + v + (v === 1 ? ' vitória' : ' vitórias') + '  ·  ' + ganhou + '/' + trofeus.length + ' troféus'),
      el('nav',{},...tabs), t('p', sincronizado ? 'Ganhe 5 pipocas por partida e mais 5 por vitória. No Impostor, cada rodada vale uma partida.' : 'Aguardando conexão com a conta…'),
      cards.length ? el('section',{},...cards) : t('p','Os itens que você comprar vão aparecer aqui.'))
    janela.scrollTop = y
  }
  function abrir() {
    if (janela?.open) return
    janela = el('dialog',{className:'clube', ariaLabel:'Clube da Pipoca'})
    janela.onclose = () => janela.remove()
    ;(document.fullscreenElement || document.body).append(janela)
    render()
    janela.showModal()
    sincronizar()
  }
  return { iniciar, abrir, premiar, saldo:()=>c.saldo }
}
