// As coordenadas são células de uma ilustração 6 × 6, em ordem de leitura.
export const capas = { coup:0, dc:1, pp:2, ab:3, db:4, du:5, nt:6, im:7, up:8, ag:9, qq:10, faixa:11 }
const simbolos = { partidas:14,vitorias:18,derrotas:2,sequencia:19,maratona:12,madrugada:20,dias:21,sextou:33,amigos:22,mesa:17,variedade:23,blefe:26,roubo:27,detetive:24,limpa:28,anon:25,palavras:29,perfeita:8,compras:30,ganhas:31,gastou:12,trofeus:32 }
export const arteDe = t => t.arte ?? simbolos[t.stat] ?? (t.stat.startsWith('v_') ? 18 : capas[t.jogo]) ?? 14

// Desafios baseados no placar final, sem guardar mãos, mensagens ou respostas na conta.
const regras = {
  coup: [
    ['Intocável','Vença com as duas influências vivas','epica',({j,w})=>w && j.cartas?.filter(c=>c.viva).length===2],
    ['Cofre da corte','Termine com pelo menos 5 moedas','incomum',({j})=>j.moedas>=5],
    ['Por um fio','Vença com uma única influência','rara',({j,w})=>w && j.cartas?.filter(c=>c.viva).length===1]],
  dc: [
    ['Sem piedade','Vença no modo Sem Piedade','rara',({v,w})=>w && v.op?.semPiedade],
    ['Contra o relógio','Vença com limite de tempo','rara',({v,w})=>w && v.op?.tempo>0],
    ['Foto de chegada','Vença com um rival a uma carta do fim','epica',({v,k,w})=>w && v.js.some(x=>x.key!==k && x.n===1)]],
  pp: [
    ['Amor à primeira vista','Ganhe o último encontro','comum',({v,k})=>v.vencRodada===k],
    ['Ímã de encontros','Faça 3 pontos numa partida','incomum',({j})=>j.pontos>=3],
    ['Sem concorrência','Vença com 2 pontos de vantagem','epica',({j,v,k,w})=>w && v.js.some(x=>x.key!==k) && v.js.every(x=>x.key===k || j.pontos>=x.pontos+2)]],
  ab: [
    ['Sem defesa','Receba a última carta por unanimidade','rara',({v,k})=>v.unanime && v.vencRodada===k],
    ['Ficha limpa','Termine sem receber nenhuma carta','epica',({j})=>j.cartas?.length===0],
    ['Dossiê completo','Acumule 3 cartas em uma partida','incomum',({j})=>j.cartas?.length>=3]],
  db: [
    ['Na frente','Marque 3 ou mais em uma rodada','incomum',({j})=>j.pts?.some(x=>x>=3)],
    ['Dois dígitos','Some pelo menos 10 pontos','rara',({j})=>j.tot>=10],
    ['Mão leve','Vença sem cartas na mão ao final','epica',({j,w})=>w && j.n===0]],
  du: [
    ['Arrematado','Cumpra o lance do lote final','incomum',({v,k})=>v.res?.key===k && v.res.ganhou],
    ['Lista de respeito','Cite 5 itens válidos no último lote','rara',({v,k})=>v.res?.key===k && v.res.ok>=5],
    ['Sem dividir o pódio','Vença sozinho no leilão','rara',({v,w})=>w && v.vencedor?.length===1]],
  nt: [
    ['Eu sei quem sou','Descubra sua identidade','comum',({j})=>j.acertou>0],
    ['Antes de todo mundo','Seja o primeiro a acertar','rara',({j})=>j.acertou===1],
    ['Piada interna','Acerte um nome escrito pela turma','incomum',({j,v})=>j.acertou && v.op?.quem==='galera']],
  im: [
    ['Cúmplices','Vença com outro impostor na equipe','rara',({v,k,w})=>w && v.r.imps.length>1 && v.r.imps.includes(k)],
    ['Sob pressão','Vença no modo Todos respondem','incomum',({v,w})=>w && v.op?.todos],
    ['Pista falsa','Vença como impostor com palavra parecida','epica',({v,k,w})=>w && v.r.modo==='parecida' && v.r.imps.includes(k)]],
  up: [
    ['Na mesma página','Acerte 2 palavras pessoais na mesma partida','rara',({v,k})=>v.feitas.filter(f=>f.quem===k && f.res==='acertou').length>=2],
    ['Capítulo final','Acerte a última carta jogada','incomum',({v,k})=>v.feitas.at(-1)?.quem===k && v.feitas.at(-1).res==='acertou'],
    ['Romance longo','Acerte 10 cartas em equipe na partida de 13','epica',({v})=>v.total===13 && v.feitas.filter(f=>f.res==='acertou').length>=10]],
  ag: [
    ['Chefe de operações','Vença como mestre da equipe','rara',({v,k,w})=>w && v.chefe?.[v.times[k]]===k],
    ['Agente de campo','Revele 3 agentes da sua equipe','incomum',({v,k})=>v.cartas?.filter(c=>c.rev && c.por===k && c.cor===v.times[k]).length>=3],
    ['Contra-ataque','Vença com a equipe que começou em segundo','rara',({v,k,w})=>w && v.comeca && v.comeca!==v.times[k]]],
  qq: [
    ['Olho de diretor','Reconheça 3 filmes na mesma partida','rara',({j})=>j.acertos>=3],
    ['Sem cortes','Acerte todos os filmes de uma partida com 3 ou mais','lendaria',({v,j})=>v.total>=3 && j.acertos===v.total],
    ['Sessão coletiva','Acerte um filme no cooperativo','comum',({v,j})=>v.op?.modo==='coop' && j.acertos>0]],
  faixa: [
    ['Som na caixa','Marque 10 pontos em uma sessão','rara',({v,k})=>v.placar?.[k]>=10],
    ['Banda reunida','Pontue no modo coletivo','comum',({v,k})=>v.modo==='coletivo' && v.placar?.[k]>0],
    ['Bis','Acerte a última faixa na primeira tentativa','rara',({v,k})=>v.jog[k].ok===1]],
}
export const desafios = Object.entries(regras).flatMap(([jogo,lista])=>lista.map(([nome,desc,raridade,teste],i)=>({
  jogo, nome, desc, raridade, arte:capas[jogo]*3+i, teste, stat:'feito_'+jogo+'_'+i, cat:'jogos', nivel:['prata','ouro','platina'][i], premio:[25,40,65][i], meta:1,
})))
export function feitos(jogo,v,k,w) {
  const dados = {v,k,w,j:v.js?.find(x=>x.key===k)}
  return desafios.filter(d=>d.jogo===jogo && d.teste(dados)).map(d=>d.stat)
}
export const cinema = [
  ['episodios',13,[1,5,15,50],['Piloto','A trama engrossa','Só mais um','Até os créditos']],
  ['series',16,[2,5,10],['Troca de canal','Catálogo aberto','Multiverso']],
  ['seguidos',12,[2,3,5],['Emenda aí','Trilogia','Sofá cativo']],
  ['filmes',10,[1,5,20,50],['Primeira sessão','Clube do filme','Cinemateca','Festival particular']],
  ['criticas',29,[1,5,20],['Minha nota','Voz da plateia','Crítico residente']],
  ['projecoes',17,[1,5,15],['Na cabine','Projecionista','Direção geral']],
].flatMap(([stat,arte,metas,nomes])=>metas.map((meta,i)=>({
  stat, meta, arte, nome:nomes[i], cat:'cinema', nivel:['bronze','prata','ouro','platina'][i], premio:[15,35,70,150][i],
  desc:({
    episodios:'Assista a '+meta+(meta===1?' episódio':' episódios'),
    series:'Conheça '+meta+' séries diferentes',
    seguidos:'Veja '+meta+' episódios da mesma série em um dia',
    filmes:'Assista a '+meta+(meta===1?' filme':' filmes'),
    criticas:'Avalie '+meta+(meta===1?' episódio':' episódios'),
    projecoes:'Projete '+meta+(meta===1?' filme ou episódio':' filmes ou episódios'),
  })[stat],
})))
export function registrarSessao(c,p,dia,somar) {
  if (!/^[a-f0-9]{32}$/.test(p.id) || !['filme','serie','nota','projetor'].includes(p.modo)) return false
  const serie = p.modo==='serie'
  if (serie && !/^[a-f0-9]{32}$/.test(p.serie)) return false
  const ids = c.sessoes ||= []
  const id = p.modo+':'+p.id
  if (ids.includes(id)) return false
  ids.unshift(id); ids.length=Math.min(ids.length,1500)
  somar(({filme:'filmes',serie:'episodios',nota:'criticas',projetor:'projecoes'})[p.modo])
  if (serie) {
    c.series ||= []
    if (!c.series.includes(p.serie) && c.series.length<100) c.series.push(p.serie)
    c.stats.series=c.series.length
    if (c.exibicao?.dia!==dia) c.exibicao={dia,contagem:{}}
    const qtd = c.exibicao.contagem[p.serie]=(c.exibicao.contagem[p.serie]||0)+1
    c.stats.seguidos=Math.max(c.stats.seguidos||0,qtd)
  }
  return true
}
