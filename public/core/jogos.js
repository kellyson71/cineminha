/* Jogos do Cineminha: cada um é um módulo à parte em public/, baixado só quando alguém abre
   ou quando chega a primeira mensagem dele. Usado pelo site e pelo app desktop. */
export const FONTES = 'https://fonts.googleapis.com/css2?'
export const JOGOS = {
  faixa: { capa: 'jogos/capas/faixa.webp', nome: 'Faixa a Faixa', mod: './faixa.js', cria: 'criaFaixa', tela: 'faixa', on: 'jogo-on', css: ['faixa.css'], fontes: 'family=Bebas+Neue&family=Permanent+Marker' },
  coup: { capa: 'jogos/capas/coup.webp', nome: 'Coup', mod: './coup.js', cria: 'criaCoup', tela: 'coup', on: 'coup-on', css: ['aula.css', 'coup.css'], fontes: 'family=Pinyon+Script&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500' },
  dc: { capa: 'jogos/capas/dc.webp', nome: 'Uno', mod: './descarte.js', cria: 'criaDescarte', tela: 'dc', on: 'dc-on', css: ['cartas-mesa.css', 'descarte.css'], fontes: 'family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800' },
  pp: { capa: 'jogos/capas/pp.webp', nome: 'Red Flags', mod: './parperfeito.js', cria: 'criaParPerfeito', tela: 'pp', on: 'pp-on', css: ['parperfeito.css'], fontes: 'family=Roboto+Condensed:wght@500;600;700;900' },
  ab: { capa: 'jogos/capas/ab.webp', nome: 'Amigos de Merda', mod: './amigosdebosta.js', cria: 'criaAmigosDeBosta', tela: 'ab', on: 'ab-on', css: ['amigosdebosta.css'], fontes: 'family=Bebas+Neue&family=Roboto+Condensed:wght@500;600;700;900' },
  db: { capa: 'jogos/capas/db.webp', nome: 'Dobro', mod: './dobradinha.js', cria: 'criaDobradinha', tela: 'db', on: 'db-on', css: ['aula.css', 'cartas-mesa.css', 'dobradinha.css'], fontes: 'family=Alfa+Slab+One&family=Caveat+Brush&family=Barlow+Semi+Condensed:wght@500;600;700' },
  du: { capa: 'jogos/capas/du.webp', nome: 'Dou-lhe Uma', mod: './doulheuma.js', cria: 'criaDouLheUma', tela: 'du', on: 'du-on', css: ['doulheuma.css'], fontes: 'family=Bowlby+One+SC&family=Archivo+Narrow:wght@500;600;700' },
  qq: { capa: 'jogos/capas/qq.webp', nome: 'Quadro a Quadro', mod: './quadro.js', cria: 'criaQuadro', tela: 'qq', on: 'qq-on', css: ['quadro.css'], fontes: 'family=Bebas+Neue&family=DM+Sans:wght@400;500;600;700' },
  ag: { capa: 'jogos/capas/ag.webp', nome: 'Codnames', mod: './agentes.js', cria: 'criaAgentes', tela: 'ag', on: 'ag-on', css: ['agentes.css'], fontes: 'family=Alfa+Slab+One&family=Barlow+Condensed:wght@500;600;700;800' },
  im: { capa: 'jogos/impostor/capa.webp', nome: 'Impostor', mod: './impostor.js', cria: 'criaImpostor', tela: 'im', on: 'im-on', css: ['impostor.css', 'preparar.css'], fontes: 'family=Special+Elite&family=Oswald:wght@500;600;700' },
  up: { capa: 'jogos/umapalavra/capa.webp', nome: 'Uma Palavra', mod: './umapalavra.js', cria: 'criaUmaPalavra', tela: 'up', on: 'up-on', css: ['umapalavra.css', 'preparar.css'], fontes: 'family=Cabin+Sketch:wght@400;700&family=Patrick+Hand&family=Nunito:wght@500;700;800' },
  nt: { capa: 'jogos/capas/nt.webp', nome: 'Na Testa', mod: './natesta.js', cria: 'criaNaTesta', tela: 'nt', on: 'nt-on', css: ['natesta.css'], fontes: 'family=Gochi+Hand&family=Lilita+One&family=Outfit:wght@400;600;700;800' },
}

// mensagem da ação "jogo" → [id do jogo, conteúdo]. O Faixa a Faixa manda sem envelope.
export const jogoDaMsg = d => d?.coup ? ['coup', d.coup] : d?.dc ? ['dc', d.dc] : d?.pp ? ['pp', d.pp] : d?.ab ? ['ab', d.ab] : d?.db ? ['db', d.db] : d?.du ? ['du', d.du] : d?.nt ? ['nt', d.nt] : d?.qq ? ['qq', d.qq] : d?.ag ? ['ag', d.ag] : d?.im ? ['im', d.im] : d?.up ? ['up', d.up] : ['faixa', d]
