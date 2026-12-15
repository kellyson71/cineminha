import { desafios, feitos, cinema, registrarSessao } from './desafios.js'
import { JOGOS } from './jogos.js'
// Catálogo compartilhado entre a vitrine e a conta. Somente o servidor debita o saldo.
export const itens = [
  ['mel','Moldura','Caramelo',30,'#ffbc4a','#fff6af'],
  ['neon','Moldura','Neon rosa',60,'#ff4774','#bc78ff'],
  ['gelo','Moldura','Aurora',80,'#36f8c9','#478aff'],
  ['eclipse','Moldura','Eclipse',90,'#fd7540','#ffe875'],
  ['cosmos','Moldura','Órbita',120,'#9972ff','#95dfff'],
  ['rubi','Galeria','Veludo',50,'#822945','#190d18'],
  ['azul','Galeria','Meia-noite',70,'#224ba1','#0e1123'],
  ['lilas','Galeria','Ultravioleta',100,'#7749b9','#140d1f'],
  ['mata','Galeria','Bosque mágico',80,'#43dca9','#08383d'],
  ['sol','Galeria','Última sessão',120,'#ff8d62','#592e79'],
].map(([id,tipo,nome,preco,a,b])=>({id,tipo,nome,preco,a,b}))

// Cada linha é uma família: a mesma estatística com metas crescentes (bronze, prata, ouro, platina).
export const categorias = [
  ['cinema','Filmes e séries',''], ['sessao','Sessão','🎬'], ['vitoria','Vitórias','🏆'], ['social','Turma','🤝'], ['maratona','Maratona','🍿'], ['explorar','Explorador','🗺️'],
  ['jogos','Por jogo','🎮'], ['im','Impostor','🕵️'], ['up','Uma Palavra','💬'], ['colecao','Coleção','💎'], ['mestre','Mestre','👑'],
].map(([id,nome,icone])=>({id,nome,icone}))
const familias = [
  ['sessao','partidas','🎟️',[[1,'Estreia','Termine uma partida',10],[10,'Sessão dupla','Termine 10 partidas',30],[50,'Dono da sala','Termine 50 partidas',80],[200,'Lenda do Cineminha','Termine 200 partidas',200]]],
  ['vitoria','vitorias','🏆',[[1,'Papel principal','Vença pela primeira vez',15],[10,'Estrela da noite','Vença 10 vezes',45],[50,'Oscar da galera','Vença 50 vezes',150]]],
  ['sessao','derrotas','🫠',[[10,'Faz parte','Perca 10 partidas e continue jogando',15],[50,'Perder é uma arte','Perca 50 partidas',50]]],
  ['vitoria','sequencia','🔥',[[3,'Embalado','Vença 3 partidas seguidas',35],[5,'Imparável','Vença 5 partidas seguidas',90]]],
  ['maratona','maratona','🍿',[[5,'Maratonista','Jogue 5 partidas no mesmo dia',25],[15,'Virou a noite','Jogue 15 partidas no mesmo dia',70]]],
  ['maratona','madrugada','🦉',[[1,'Coruja','Termine uma partida entre meia-noite e 5h',30,true]]],
  ['maratona','dias','📅',[[3,'Freguês','Jogue em 3 dias diferentes',20],[7,'Semana de cinema','Jogue em 7 dias diferentes',50],[30,'Morador do Cineminha','Jogue em 30 dias diferentes',150]]],
  ['maratona','sextou','🎉',[[1,'Sextou','Jogue numa sexta à noite',25,true]]],
  ['social','amigos','🤝',[[3,'Turma reunida','Jogue com 3 pessoas diferentes',15],[10,'Popular','Jogue com 10 pessoas diferentes',50],[25,'Prefeito da sala','Jogue com 25 pessoas diferentes',120]]],
  ['social','mesa','🪑',[[5,'Mesa cheia','Jogue numa mesa com 5 pessoas',20],[8,'Casa lotada','Jogue numa mesa com 8 pessoas',60]]],
  ['explorar','variedade','🗺️',[[3,'Explorador','Jogue 3 títulos diferentes',25],[6,'Turista da sala','Jogue 6 títulos diferentes',50],[12,'Catálogo completo','Jogue os 12 títulos',120]]],
  ['im','blefe','🎭',[[1,'Cara de pau','Vença como impostor',20],[5,'Mestre do disfarce','Vença 5 vezes como impostor',50],[15,'Lobo em pele de cordeiro','Vença 15 vezes como impostor',120]]],
  ['im','roubo','💼',[[1,'Virada de roteiro','Acerte a palavra depois de ser pego',35],[3,'Ladrão de cena','Roube a vitória 3 vezes',90]]],
  ['im','detetive','🔎',[[3,'Detetive da noite','Acerte 3 acusações como inocente',30],[10,'Faro fino','Acerte 10 acusações como inocente',80]]],
  ['im','limpa','🕊️',[[1,'Sem paranoia','Vote certo em uma rodada sem impostor',20,true]]],
  ['im','anon','✉️',[[3,'Correspondente secreto','Complete 3 rodadas anônimas',20]]],
  ['up','palavras','💡',[[5,'Na ponta da língua','Acerte 5 cartas em Uma Palavra',35],[25,'Dicionário ambulante','Acerte 25 cartas',80],[75,'Telepata','Acerte 75 cartas',180]]],
  ['up','perfeita','✨',[[1,'Sintonia perfeita','Complete Uma Palavra sem erros ou passes',50],[3,'Mente coletiva','Faça 3 partidas perfeitas',120]]],
  ['colecao','compras','🛍️',[[1,'Primeira compra','Compre um item',10],[3,'Colecionador','Compre 3 itens',20],[6,'Vitrine completa','Compre 6 itens',80]]],
  ['colecao','ganhas','🪙',[[100,'Pipoqueiro','Ganhe 100 pipocas',20],[500,'Barão da pipoca','Ganhe 500 pipocas',60],[2000,'Magnata do milho','Ganhe 2000 pipocas',200]]],
  ['colecao','gastou','💸',[[100,'Gastador','Gaste 100 pipocas na loja',15],[300,'Cliente VIP','Gaste 300 pipocas na loja',50]]],
  ['mestre','trofeus','🏅',[[10,'Caçador de troféus','Conquiste 10 troféus',30],[30,'Estante cheia','Conquiste 30 troféus',90],[60,'Hall da fama','Conquiste 60 troféus',250],[100,'Lenda viva','Conquiste 100 troféus',500]]],
  // Uma trilha para cada título do catálogo, com a capa do jogo na sala de troféus.
  ...Object.entries(JOGOS).flatMap(([id, j]) => [
    ['jogos','n_' + id,'🎟️',[[1,'Estreia: ' + j.nome,'Termine uma partida de ' + j.nome,5],[10,'Freguês: ' + j.nome,'Termine 10 partidas de ' + j.nome,20],[50,'Veterano: ' + j.nome,'Termine 50 partidas de ' + j.nome,60]],id],
    ['jogos','v_' + id,'👑',[[5,'Craque: ' + j.nome,'Vença 5 vezes em ' + j.nome,25],[25,'Lenda: ' + j.nome,'Vença 25 vezes em ' + j.nome,80]],id],
  ]),
]
export const NIVEIS = ['bronze','prata','ouro','platina']
export const RARIDADES = { comum:'Comum', incomum:'Incomum', rara:'Rara', epica:'Épica', lendaria:'Lendária' }
// Os desafios têm dificuldade própria. Nos marcos cumulativos usamos a recompensa como base.
function raridadeDe(t) {
  if (t.raridade) return t.raridade
  if (t.premio >= 120 || t.stat === 'sequencia' && t.meta >= 5) return 'lendaria'
  if (t.premio >= 60 || t.stat === 'perfeita') return 'epica'
  if (t.premio >= 30) return 'rara'
  return t.premio >= 20 ? 'incomum' : 'comum'
}
export const trofeus = familias.flatMap(([cat,stat,icone,metas,jogo]) => metas.map(([meta,nome,desc,premio,secreto],i) =>
  ({ id:stat+meta, cat, stat, meta, nome, desc, premio, icone, nivel:NIVEIS[i], secreto:!!secreto, jogo: jogo || (['im','up'].includes(cat) ? cat : undefined) }))).concat([...desafios,...cinema].map(t=>({...t,id:t.stat+'_'+t.meta})))
  .map(t=>({...t,raridade:raridadeDe(t)}))
// XP vem dos troféus: o nível cresce mais devagar a cada etapa.
export const TITULOS = ['Figurante','Pipoqueiro','Cinéfilo','Crítico','Diretor','Estrela','Lenda']
export function nivel(c) {
  const xp = trofeus.reduce((n,t)=>n + (c.ganhos[t.id] ? t.premio : 0), 0)
  const n = Math.floor(Math.sqrt(xp / 15))
  const base = 15 * n * n, prox = 15 * (n + 1) * (n + 1)
  return { n: n + 1, xp, de: xp - base, ate: prox - base, titulo: TITULOS[Math.min(TITULOS.length - 1, Math.floor(n / 2))] }
}
export const carteira = () => ({ saldo: 20, stats: {}, jogos: [], recentes: [], ganhos: {}, compras: [], usando: {}, amigos: [] })
export function atualizar(c, pedido) {
  const {tipo, id, jogo, marcas} = pedido
  const somar = (stat,n=1) => { c.stats[stat] = (c.stats[stat] || 0) + n }
  const agora = new Date(Date.now() - 3 * 36e5), dia = agora.toISOString().slice(0, 10)
  if (tipo === 'sessao') {
    if (!registrarSessao(c,pedido,dia,somar)) return false
  } else if (tipo === 'fim') {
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
    if (Array.isArray(marcas?.feitos)) for (const d of desafios) {
      if (d.jogo === jogo && marcas.feitos.includes(d.stat)) somar(d.stat)
    }
    if (c.dia !== dia) { c.dia = dia; c.hoje = 0; somar('dias') }
    if (agora.getUTCDay() === 5 && agora.getUTCHours() >= 18) somar('sextou')
    c.amigos ||= []
    const com = Array.isArray(marcas?.com) ? marcas.com.filter(k => typeof k === 'string' && k && k.length <= 40).slice(0, 20) : []
    for (const k of com) if (!c.amigos.includes(k) && c.amigos.length < 500) c.amigos.push(k)
    c.stats.amigos = c.amigos.length
    c.stats.mesa = Math.max(c.stats.mesa || 0, Math.min(20, com.length + 1))
    c.hoje++
    c.stats.maratona = Math.max(c.stats.maratona || 0, c.hoje)
    if (agora.getUTCHours() < 5) somar('madrugada')
    if (marcas?.venceu) {
      somar('vitorias'); c.saldo += 5; somar('ganhas', 5)
      c.seq = (c.seq || 0) + 1
      c.stats.sequencia = Math.max(c.stats.sequencia || 0, c.seq)
      somar('v_' + jogo)
    } else { c.seq = 0; somar('derrotas') }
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
      somar('gastou', item.preco)
      c.compras.push(id)
      somar('compras')
    } else if (tipo !== 'equipar' || !c.compras.includes(id)) return false
    c.usando[item.tipo] = c.usando[item.tipo] === id ? '' : id
  }
  // Repete porque um troféu pode completar outro (pipocas ganhas, total de troféus).
  for (let novo = true; novo;) {
    novo = false
    for (const t of trofeus) if (!c.ganhos[t.id] && c.stats[t.stat] >= t.meta) {
      c.ganhos[t.id] = Date.now()
      c.saldo += t.premio
      c.stats.ganhas = (c.stats.ganhas || 0) + t.premio
      novo = true
    }
    c.stats.trofeus = Object.keys(c.ganhos).length
  }
  return true
}

export function resultado(jogo, v, k) {
  if (!v?.id || v.cancelada || v.fase !== (jogo === 'im' ? 'resultado' : 'fim')) return
  if (jogo === 'ag' ? !v.times?.[k] : jogo === 'faixa' ? !v.jog?.[k] : !v.js?.some(j=>j.key === k && !j.fora)) return
  const id = String(v.id) + (jogo === 'im' ? '-' + v.rodada : '')
  const todos = jogo === 'ag' ? Object.keys(v.times) : jogo === 'faixa' ? Object.keys(v.jog) : v.js.filter(j => !j.fora).map(j => j.key)
  const marcas = { venceu: [v.vencedor ?? v.vencedores].flat().includes(k), com: todos.filter(x => x !== k).slice(0, 20) }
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
  marcas.feitos = feitos(jogo,v,k,marcas.venceu)
  return {tipo:'fim', jogo, id, marcas}
}
