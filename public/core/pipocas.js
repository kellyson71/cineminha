// Catálogo compartilhado entre a vitrine e a conta. Somente o servidor debita o saldo.
export const itens = [
  ['mel','Moldura','Caramelo',30,'#ffbc4a','#fff6af'],
  ['neon','Moldura','Neon rosa',60,'#ff4774','#bc78ff'],
  ['gelo','Moldura','Aurora',80,'#36f8c9','#478aff'],
  ['rubi','Galeria','Veludo',50,'#822945','#190d18'],
  ['azul','Galeria','Meia-noite',70,'#224ba1','#0e1123'],
  ['lilas','Galeria','Ultravioleta',100,'#7749b9','#140d1f'],
].map(([id,tipo,nome,preco,a,b])=>({id,tipo,nome,preco,a,b}))

export const trofeus = [
  ['partidas',1,'Estreia','Termine uma partida',10],
  ['partidas',10,'Sessão dupla','Termine 10 partidas',30],
  ['partidas',50,'Dono da sala','Termine 50 partidas',80],
  ['vitorias',1,'Papel principal','Vença pela primeira vez',15],
  ['vitorias',10,'Estrela da noite','Vença 10 vezes',45],
  ['variedade',3,'Explorador','Jogue 3 títulos diferentes',25],
  ['variedade',12,'Catálogo completo','Jogue os 12 títulos',120],
  ['blefe',1,'Cara de pau','Vença como impostor',20],
  ['blefe',5,'Mestre do disfarce','Vença 5 vezes como impostor',50],
  ['roubo',1,'Virada de roteiro','Acerte a palavra depois de ser pego',35],
  ['detetive',3,'Detetive da noite','Acerte 3 acusações como inocente',30],
  ['limpa',1,'Sem paranoia','Vote certo em uma rodada sem impostor',20],
  ['anon',3,'Correspondente secreto','Complete 3 rodadas anônimas',20],
  ['palavras',5,'Na ponta da língua','Acerte 5 cartas em Uma Palavra',35],
  ['perfeita',1,'Sintonia perfeita','Complete Uma Palavra sem erros ou passes',50],
  ['compras',3,'Colecionador','Compre 3 itens',20],
].map(([stat,meta,nome,desc,premio])=>({id:stat+meta,stat,meta,nome,desc,premio}))
export const carteira = () => ({ saldo: 20, stats: {}, jogos: [], recentes: [], ganhos: {}, compras: [], usando: {} })
export function atualizar(c, pedido) {
  const {tipo, id, jogo, marcas} = pedido
  const somar = (stat,n=1) => { c.stats[stat] = (c.stats[stat] || 0) + n }
  if (tipo === 'fim') {
    if (!['im','up','coup','dc','pp','ab','db','du','qq','ag','nt','faixa'].includes(jogo) ||
      typeof id !== 'string' || !id || id.length > 96 || c.recentes.includes(jogo + ':' + id)) return false
    c.recentes.unshift(jogo + ':' + id)
    c.recentes.length = Math.min(c.recentes.length, 500)
    somar('partidas')
    if (!c.jogos.includes(jogo)) c.jogos.push(jogo)
    c.stats.variedade = c.jogos.length
    c.saldo += 5
    if (marcas?.venceu) { somar('vitorias'); c.saldo += 5 }
    if (jogo === 'im') for (const m of ['blefe','roubo','detetive','limpa','anon']) if (marcas?.[m]) somar(m)
    if (jogo === 'up') {
      if (marcas?.perfeita) somar('perfeita')
      if (Number.isInteger(marcas?.palavras)) somar('palavras',Math.max(0,Math.min(13,marcas.palavras)))
    }
  } else {
    const item = itens.find(i=>i.id === id)
    if (!item) return false
    if (tipo === 'comprar') {
      if (c.saldo < item.preco || c.compras.includes(id)) return false
      c.saldo -= item.preco
      c.compras.push(id)
      somar('compras')
    } else if (tipo !== 'equipar' || !c.compras.includes(id)) return false
    c.usando[item.tipo] = c.usando[item.tipo] === id ? '' : id
  }
  for (const t of trofeus) if (!c.ganhos[t.id] && c.stats[t.stat] >= t.meta) {
    c.ganhos[t.id] = Date.now()
    c.saldo += t.premio
  }
  return true
}

export function resultado(jogo, v, k) {
  if (!v?.id || v.cancelada || v.fase !== (jogo === 'im' ? 'resultado' : 'fim')) return
  if (jogo === 'ag' ? !v.times?.[k] : jogo === 'faixa' ? !v.jog?.[k] : !v.js?.some(j=>j.key === k && !j.fora)) return
  const id = String(v.id) + (jogo === 'im' ? '-' + v.rodada : '')
  const marcas = { venceu: [v.vencedor ?? v.vencedores].flat().includes(k) }
  if (jogo === 'ag') marcas.venceu = v.times[k] === v.vencedor
  if (jogo === 'faixa') marcas.venceu = v.placar?.[k] > 0 && v.placar[k] === Math.max(...Object.values(v.placar))
  if (jogo === 'im') {
    const r = v.r
    if (!['grupo','imp','roubou','limpa','injustica'].includes(r.res)) return
    const voto = r.ultVoto?.votos[k]
    marcas.venceu = !!r.ganhos[k]
    marcas.blefe = marcas.venceu && r.imps.includes(k)
    marcas.roubo = r.res === 'roubou' && r.quem === k
    marcas.detetive = !r.imps.includes(k) && r.imps.includes(voto)
    marcas.limpa = r.res === 'limpa' && voto === 'nenhum'
    marcas.anon = !!v.op.anon
  }
  if (jogo === 'up') {
    const certas = v.feitas.filter(f=>f.res === 'acertou')
    marcas.palavras = certas.filter(f=>f.quem === k).length
    marcas.perfeita = certas.length === v.total
    marcas.venceu = certas.length > v.total / 2
  }
  return {tipo:'fim', jogo, id, marcas}
}
