// Catálogo compartilhado entre a vitrine e a conta. Somente o servidor debita o saldo.
export const itens = [
  ['mel','Moldura','Caramelo',30,'#ffbc4a','#fff6af'],
  ['neon','Moldura','Neon rosa',60,'#ff4774','#bc78ff'],
  ['gelo','Moldura','Aurora',80,'#36f8c9','#478aff'],
  ['rubi','Galeria','Veludo',50,'#822945','#190d18'],
  ['azul','Galeria','Meia-noite',70,'#224ba1','#0e1123'],
  ['lilas','Galeria','Ultravioleta',100,'#7749b9','#140d1f'],
].map(([id,tipo,nome,preco,a,b])=>({id,tipo,nome,preco,a,b}))

// Cada linha é uma família: a mesma estatística com metas crescentes (bronze, prata, ouro, platina).
export const categorias = [
  ['sessao','Sessão','🎬'], ['vitoria','Vitórias','🏆'], ['maratona','Maratona','🍿'], ['explorar','Explorador','🗺️'],
  ['im','Impostor','🕵️'], ['up','Uma Palavra','💬'], ['colecao','Coleção','💎'],
].map(([id,nome,icone])=>({id,nome,icone}))
const familias = [
  ['sessao','partidas','🎟️',[[1,'Estreia','Termine uma partida',10],[10,'Sessão dupla','Termine 10 partidas',30],[50,'Dono da sala','Termine 50 partidas',80],[200,'Lenda do Cineminha','Termine 200 partidas',200]]],
  ['vitoria','vitorias','🏆',[[1,'Papel principal','Vença pela primeira vez',15],[10,'Estrela da noite','Vença 10 vezes',45],[50,'Oscar da galera','Vença 50 vezes',150]]],
  ['vitoria','sequencia','🔥',[[3,'Embalado','Vença 3 partidas seguidas',35],[5,'Imparável','Vença 5 partidas seguidas',90]]],
  ['maratona','maratona','🍿',[[5,'Maratonista','Jogue 5 partidas no mesmo dia',25],[15,'Virou a noite','Jogue 15 partidas no mesmo dia',70]]],
  ['maratona','madrugada','🦉',[[1,'Coruja','Termine uma partida entre meia-noite e 5h',30,true]]],
  ['explorar','variedade','🗺️',[[3,'Explorador','Jogue 3 títulos diferentes',25],[6,'Turista da sala','Jogue 6 títulos diferentes',50],[12,'Catálogo completo','Jogue os 12 títulos',120]]],
  ['im','n_im','🚔',[[10,'Freguês da delegacia','Jogue 10 rodadas de Impostor',30],[50,'Delegado','Jogue 50 rodadas de Impostor',90]]],
  ['im','blefe','🎭',[[1,'Cara de pau','Vença como impostor',20],[5,'Mestre do disfarce','Vença 5 vezes como impostor',50],[15,'Lobo em pele de cordeiro','Vença 15 vezes como impostor',120]]],
  ['im','roubo','💼',[[1,'Virada de roteiro','Acerte a palavra depois de ser pego',35],[3,'Ladrão de cena','Roube a vitória 3 vezes',90]]],
  ['im','detetive','🔎',[[3,'Detetive da noite','Acerte 3 acusações como inocente',30],[10,'Faro fino','Acerte 10 acusações como inocente',80]]],
  ['im','limpa','🕊️',[[1,'Sem paranoia','Vote certo em uma rodada sem impostor',20,true]]],
  ['im','anon','✉️',[[3,'Correspondente secreto','Complete 3 rodadas anônimas',20]]],
  ['up','palavras','💡',[[5,'Na ponta da língua','Acerte 5 cartas em Uma Palavra',35],[25,'Dicionário ambulante','Acerte 25 cartas',80],[75,'Telepata','Acerte 75 cartas',180]]],
  ['up','perfeita','✨',[[1,'Sintonia perfeita','Complete Uma Palavra sem erros ou passes',50],[3,'Mente coletiva','Faça 3 partidas perfeitas',120]]],
  ['colecao','compras','🛍️',[[1,'Primeira compra','Compre um item',10],[3,'Colecionador','Compre 3 itens',20],[6,'Vitrine completa','Compre todos os itens',80]]],
  ['colecao','ganhas','🪙',[[100,'Pipoqueiro','Ganhe 100 pipocas',20],[500,'Barão da pipoca','Ganhe 500 pipocas',60]]],
]
export const NIVEIS = ['bronze','prata','ouro','platina']
export const trofeus = familias.flatMap(([cat,stat,icone,metas]) => metas.map(([meta,nome,desc,premio,secreto],i) =>
  ({ id:stat+meta, cat, stat, meta, nome, desc, premio, icone, nivel:NIVEIS[i], secreto:!!secreto })))
// XP vem dos troféus: o nível cresce mais devagar a cada etapa.
export const TITULOS = ['Figurante','Pipoqueiro','Cinéfilo','Crítico','Diretor','Estrela','Lenda']
export function nivel(c) {
  const xp = trofeus.reduce((n,t)=>n + (c.ganhos[t.id] ? t.premio : 0), 0)
  const n = Math.floor(Math.sqrt(xp / 15))
  const base = 15 * n * n, prox = 15 * (n + 1) * (n + 1)
  return { n: n + 1, xp, de: xp - base, ate: prox - base, titulo: TITULOS[Math.min(TITULOS.length - 1, Math.floor(n / 2))] }
}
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
    c.saldo += 5; somar('ganhas', 5)
    somar('n_' + jogo)
    // Dia e hora no fuso de Brasília, para maratona e madrugada.
    const agora = new Date(Date.now() - 3 * 36e5), dia = agora.toISOString().slice(0, 10)
    if (c.dia !== dia) { c.dia = dia; c.hoje = 0 }
    c.hoje++
    c.stats.maratona = Math.max(c.stats.maratona || 0, c.hoje)
    if (agora.getUTCHours() < 5) somar('madrugada')
    if (marcas?.venceu) {
      somar('vitorias'); c.saldo += 5; somar('ganhas', 5)
      c.seq = (c.seq || 0) + 1
      c.stats.sequencia = Math.max(c.stats.sequencia || 0, c.seq)
    } else c.seq = 0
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
    c.stats.ganhas = (c.stats.ganhas || 0) + t.premio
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
