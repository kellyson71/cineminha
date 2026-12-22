import {novidades} from './catalogo-sala.js'
import { desafios, feitos, cinema, registrarSessao } from './desafios.js'
import { JOGOS } from './jogos.js'
// Catálogo compartilhado entre a vitrine e a conta. Somente o servidor debita o saldo.
export const itens = novidades.concat([
  ['milho','Lanche','Pipoca de estreia',15,'#ffb060','Um balde listrado no braço da sua poltrona.'],
  ['refri','Lanche','Gelo e limão',20,'#51dad1','Um copo com canudo que balança quando você fala.'],
  ['gato','Companhia','Fubá',55,'#ffab58','Rouba pipoca e depois tira uma soneca no colo.'],
  ['fantasma','Companhia','Penadinho',70,'#b2befd','Esconde o rosto e desaparece quando você fala.'],
  ['coruja','Companhia','Insônia',95,'#ffd27a','Uma lua de bolso que brilha na madrugada.'],
  ['ouro-real','Acessório','Sua majestade',85,'#ffc74f','Uma coroa dourada acompanha sua cabeça.'],
  ['mago','Acessório','Abracadabra',60,'#cf85fe','Chapéu estrelado de mágico.'],
  ['bilhete','Entrada','Sessão VIP',35,'#ffa34b','Um ingresso dourado salta quando você chega.'],
  ['direcao','Entrada','Luz, câmera!',45,'#ff7870','Um megafone anuncia sua entrada com um toque duplo.'],
  ['camarote','Poltrona','Camarote',50,'#f8c564','Um pequeno tapete de veludo com borda dourada.'],
  ['orbital','Poltrona','Antigravidade',65,'#84dfff','Um anel de luz flutua sob a cadeira.'],
  ['letreiro','Placa','Em cartaz',45,'#ffcc82','Uma estrela iluminada na lateral da poltrona.'],
  ['aplauso','Reação','Bis!',40,'#ff959e','Libere a reação Bis! no menu de reações para pedir mais uma.'],
  ['chuva','Vitória','Pódio',80,'#ffda6d','Três estrelas de ouro aparecem quando você vence.'],
  ['fumaca','Derrota','Até a próxima',20,'#baa1ff','Uma nuvem de suspiros depois de perder.'],
  ['cometa','Saída','Fui!',35,'#8decff','Uma estrela cadente na despedida da call.'],
  ['mel','Moldura','Caramelo',30,'#ffbc4a','Fios de ouro e reflexos em sentidos opostos.'],
  ['neon','Moldura','Neon rosa',60,'#ff4774','Luz de neon pulsante com dois rastros brancos.'],
  ['gelo','Moldura','Aurora',80,'#36f8c9','Cristais de gelo com reflexos de luz verde.'],
  ['eclipse','Moldura','Eclipse',90,'#fd7540','Chamas solares em torno de um anel de luz.'],
  ['cosmos','Moldura','Órbita',120,'#9972ff','Dois grupos de satélites em órbitas opostas.'],
  ['filme','Moldura','35 mm',20,'#f7d5a7','Uma tira de filme que avança quadro a quadro.'],
  ['sakura','Moldura','Flor de cerejeira',75,'#ffa8cf','Uma guirlanda de pétalas com pontos de brilho.'],
  ['mar','Moldura','Maré alta',65,'#42dffc','Ondas e bolhas giram em direções opostas.'],
  ['radar','Moldura','Sinal secreto',85,'#54fd97','Um feixe verde varre os doze pontos do radar.'],
  ['pixel','Moldura','Arcade',95,'#ee77ea','Blocos coloridos avançam em passos de 8 bits.'],
  ['raio','Moldura','Alta tensão',110,'#8eb5ff','Raios azulados percorrem a borda em saltos.'],
  ['coroa','Moldura','Realeza',150,'#ffca55','Coroas cravejadas de rubis e reflexos dourados.'],
  ['confete','Moldura','Confete',70,'#ff7fc0','Papéis coloridos correm em volta da sua foto.'],
  ['vinil','Moldura','Lado B',85,'#ff7a59','Um disco girando, com o reflexo passando pelos sulcos.'],
  ['lava','Moldura','Vulcão',105,'#ff7a35','Lava derretida com línguas de fogo e fagulhas.'],
  ['holo','Moldura','Holográfica',170,'#9fe9ff','Muda de cor como figurinha rara contra a luz.'],
  ['rubi','Galeria','Veludo',50,'#ce425a','Poeira de ouro sobre a cortina do cinema.'],
  ['azul','Galeria','Meia-noite',70,'#7288fe','Estrelas cintilam sobre a floresta ao luar.'],
  ['lilas','Galeria','Ultravioleta',100,'#ce86ff','Janelas que acendem na cidade neon.'],
  ['mata','Galeria','Bosque mágico',80,'#43dca9','Vagalumes sobem entre as árvores.'],
  ['sol','Galeria','Última sessão',120,'#ff8d62','Reflexos do pôr do sol dançam sobre as ondas.'],
  ['saturno','Galeria','Além dos anéis',145,'#ff9464','Um planeta flutua entre as estrelas.'],
  ['templo','Galeria','Primavera',125,'#ff8198','Pétalas de cerejeira atravessam o portal.'],
  ['abismo','Galeria','Águas-vivas',130,'#8297ff','Águas-vivas flutuam entre bolhas no fundo do mar.'],
  ['nevada','Galeria','Primeira neve',90,'#9fd0f5','A neve cai sobre uma cabana com as luzes acesas.'],
  ['drivein','Galeria','Cine drive-in',135,'#ff8a72','Carros parados diante do telão ao anoitecer.'],
  ['synth','Galeria','Anos 80',150,'#ff62b8','Sol de neon e uma grade que corre até o horizonte.'],
].map(([id,tipo,nome,preco,a,efeito])=>({id,tipo,nome,preco,a,efeito})))

// Cada linha é uma família: a mesma estatística com metas crescentes (bronze, prata, ouro, platina).
export const categorias = [
  ['cinema','Filmes e séries',''], ['sessao','Sessão','🎬'], ['vitoria','Vitórias','🏆'], ['social','Turma','🤝'], ['maratona','Maratona','🍿'], ['explorar','Explorador','🗺️'],
  ['jogos','Por jogo','🎮'], ['im','Impostor','🕵️'], ['up','Uma Palavra','💬'], ['colecao','Coleção','💎'], ['mestre','Mestre','👑'],
].map(([id,nome,icone])=>({id,nome,icone}))
const familias = [
  ['social','presentes','🎁',[[1,'É por minha conta','Dê um presente a alguém da turma',10]]],
  ['maratona','turno','🌙',[[1,'Cadê o sol?','Termine uma partida entre 4h e 5h',35,true]]],
  ['im','camaleao','🎩',[[3,'Método de atuação','Vença três vezes como impostor sem precisar roubar a palavra',75]]],
  ['social','panelinha','🍿',[[10,'Os de sempre','Complete dez partidas seguidas com a mesma turma de três ou mais',100]]],
  ['vitoria','virada','👑',[[1,'A redenção','Vença depois de três derrotas seguidas',40,true]]],
  ['explorar','festival','🎟️',[[4,'Festival de bolso','Jogue quatro títulos diferentes no mesmo dia',45]]],
  ['cinema','projecoes','📣',[[10,'Corta!','Projete dez filmes ou episódios diferentes',55]]],
  ['sessao','empates','👻',[[2,'Créditos sem protagonista','Termine duas partidas seguidas sem vencedor',30,true]]],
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
    const ganhou=marcas?.venceu===true
    const neutra=!ganhou && marcas?.semVencedor===true
    if(agora.getUTCHours()===4)somar('turno')
    if(jogo==='im' && ganhou && marcas?.blefe && !marcas.roubo)somar('camaleao')
    const turma=JSON.stringify([...new Set(com)].sort())
    c.reencontros=new Set(com).size<2 ? 0 : turma===c.turma ? (c.reencontros||0)+1 : 1
    c.turma=turma
    c.stats.panelinha=Math.max(c.stats.panelinha||0,c.reencontros)
    if(ganhou && c.quedas>=3)somar('virada')
    c.quedas=ganhou || neutra ? 0 : (c.quedas||0)+1
    c.semGanhador=neutra ? (c.semGanhador||0)+1 : 0
    c.stats.empates=Math.max(c.stats.empates||0,c.semGanhador)
    if(c.hoje===1)c.cartaz=[]
    c.cartaz ||= []
    if(!c.cartaz.includes(jogo))c.cartaz.push(jogo)
    c.stats.festival=Math.max(c.stats.festival||0,c.cartaz.length)
    c.historico ||= []
    c.historico.unshift({jogo,ts:Date.now(),resultado:ganhou?'vitória':neutra?'sem vencedor':'derrota'})
    c.historico.length=Math.min(30,c.historico.length)
    if (ganhou) {
      somar('vitorias'); c.saldo += 5; somar('ganhas', 5)
      c.seq = (c.seq || 0) + 1
      c.stats.sequencia = Math.max(c.stats.sequencia || 0, c.seq)
      somar('v_' + jogo)
    } else if(neutra){somar('neutras');somar('neutra_'+jogo)}
    else { c.seq = 0; somar('derrotas') }
    if (jogo === 'im') for (const m of ['blefe','roubo','detetive','limpa','anon']) if (marcas?.[m]) somar(m)
    if (jogo === 'up') {
      if (marcas?.perfeita) somar('perfeita')
      if (Number.isInteger(marcas?.palavras)) somar('palavras',Math.max(0,Math.min(13,marcas.palavras)))
    }
  } else {
    const item = itens.find(i=>i.id === id)
    if (!item) return false
    if (tipo === 'comprar') {
      if(!item.preco)return false
      if (c.saldo < item.preco || c.compras.includes(id)) return false
      c.saldo -= item.preco
      somar('gastou', item.preco)
      c.compras.push(id)
      somar('compras')
    } else if (tipo !== 'equipar' || (item.preco && !c.compras.includes(id))) return false
    if(item.tipo==="Brincadeira" && tipo==="equipar")return false
    if(item.tipo!=="Brincadeira")c.usando[item.tipo] = c.usando[item.tipo] === id ? '' : id
  }
  premiar(c)
  return true
}
export function premiar(c){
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
  if (!['im','up','faixa'].includes(jogo) && ![v.vencedor ?? v.vencedores].flat().some(Boolean)) marcas.semVencedor=true
  if (jogo==='faixa' && !Object.values(v.placar||{}).some(x=>x>0)) marcas.semVencedor=true
  marcas.feitos = feitos(jogo,v,k,marcas.venceu)
  return {tipo:'fim', jogo, id, marcas}
}
