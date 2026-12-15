// Descrição, preço em pipocas e cor. Compartilhado pelo servidor e a vitrine.
const grupos={
  Poltrona:[
    ['diretor','Corta!',110,'#fed29a','Cadeira de diretor com claquete e lona preta.'],
    ['tubarao','Mordida VIP',240,'#83c9ff','Sente entre os dentes de um tubarão.'],
    ['fliper','Ficha extra',275,'#ff8cbe','Um gabinete retrô com joystick e pixel art.'],
    ['sushi','Salmão executivo',315,'#ff9a7f','Arroz, salmão e uma faixa de alga no encosto.'],
    ['vo','Sofá de vó',80,'#ffc283','Veludo floral, pés de madeira e uma almofada de crochê.'],
    ['praia','Fim de praia',120,'#5bf4dc','Lona listrada, chinelos e água de coco com canudo.'],
    ['gamer','Modo turbo',200,'#87afff','A luz RGB acelera com sua voz.'],
    ['vip','Primeira classe',250,'#ff927d','Couro vinho, frisos dourados e porta-copo. Reclina na projeção.'],
    ['nuvem','Nas nuvens',350,'#9bdfff','Você flutua com a cadeira entre pequenas estrelas.'],
    ['trono','Trono da sessão',500,'#ffcb47','Veludo real, bandeiras e uma coroa de ouro.'],
    ['disco','Disco voador',750,'#65ffcb','Na despedida, um feixe leva você para a nave.'],
    ['banheira','Banho de espuma',900,'#89ebff','Com pés dourados, patinho e bolhas de sabão.']
  ],
  Companhia:[
    ['caramelo','Caramelo',60,'#ffc078','Abana o rabo para dar boas-vindas a quem chega.'],
    ['papagaio','Louro',85,'#7beb94','Imita as suas reações com um pequeno atraso.'],
    ['pinguim','Picolé',100,'#73caff','Desliza de barriga até a poltrona vizinha.'],
    ['dragao','Brasa',180,'#7affce','Um filhote de dragão que cospe fogo nas vitórias.'],
    ['capivara','Cacau',125,'#fec18d','Passeia pela fileira e para para visitar os amigos.'],
    ['ovni','Órbita Jr.',155,'#bb9cff','Abduz uma pipoca da plateia e devolve depois.']
  ],
  Brincadeira:[
    ['balde','Chuva de pipoca',35,'#ffd280','Vire o balde e veja os grãos quicarem na poltrona.'],
    ['rosa','Uma rosa',25,'#ff7998','Envie uma rosa com uma trilha de pétalas.'],
    ['lanterna','Na mira da luz',55,'#ffe690','O facho atravessa a sala e ilumina um amigo.'],
    ['tomate','Tomatada',40,'#ff795f','Arremesse um tomate que estoura e escorre no impacto.'],
    ['ursinho','Passa o urso',60,'#ffb577','Mande o ursinho para alguém. Quem recebe pode passar adiante.'],
    ['foto','Foto da turma',80,'#f7a7d0','Revele uma lembrança em PNG só com os bonecos. Sem câmera.'],
    ['campainha','Serviço de quarto',30,'#ffbd3b','Chame alguém com um toque de sino.'],
    ['microfone','Palco livre',70,'#ffd76b','Entregue o microfone de ouro e apresente a estrela da sala.'],
    ['varinha','Passe de mágica',100,'#cc9dff','Transforme a poltrona de um amigo por alguns segundos.'],
    ['brinde','Tim-tim',45,'#7cecdf','Dois copos se encontram no meio do caminho.']
  ],
  SomEntrada:[
    ['entrada-slack','Slack · entrada',0,'#73e2bb','Som de entrada de Slack.'],
    ['entrada-discord','Discord · entrada',0,'#97a1ff','Som de entrada de Discord.'],
    ['entrada-xp','Windows XP · entrada',0,'#72c8ff','Som de entrada de Windows XP.'],
    ['entrada-boom','Vine Boom · entrada',0,'#fb9f75','Som de entrada de Vine Boom.'],

    ['entrada-arcade','Player 1',35,'#7eeabf','Entrada com quatro notas de fliperama.'],
    ['entrada-sinos','Portas abertas',50,'#fac980','Uma cascata de sinos ao chegar.'],
    ['entrada-jazz','Tapete vermelho',70,'#e99dff','Um acorde de jazz para abrir a sessão.']
  ],
  SomSaida:[
    ['saida-slack','Slack · saída',0,'#73e2bb','Som de saída de Slack.'],
    ['saida-discord','Discord · saída',0,'#97a1ff','Som de saída de Discord.'],
    ['saida-xp','Windows XP · saída',0,'#72c8ff','Som de saída de Windows XP.'],
    ['saida-bruh','Bruh · saída',0,'#fb9f75','Som de saída de Bruh.'],

    ['saida-arcade','Fim de ficha',35,'#99caff','Uma despedida de 8 bits.'],
    ['saida-ceu','Boa noite',50,'#b2a4ff','Notas suaves que se apagam na distância.'],
    ['saida-jazz','Última faixa',70,'#ffaa85','Uma cadência de jazz para fechar a noite.']
  ],
  Vitória:[
    ['fogos','Festival de luz',100,'#ffbf56','Fogos dourados explodem acima de você.'],
    ['louros','Volta olímpica',145,'#aaff99','Dois ramos de louro crescem até formar uma coroa.']
  ],
  Derrota:[
    ['garoa','Choveu',40,'#8dd6ff','Uma nuvem acompanha você até a chuva passar.'],
    ['bandeira','Eu me rendo',55,'#ffbaca','Uma bandeirinha branca se desenrola com um suspiro.']
  ]
}
export const novidades=Object.entries(grupos).flatMap(([tipo,linhas])=>linhas.map(([id,nome,preco,a,efeito])=>({tipo,id,nome,preco,a,efeito})))
const ids=tipo=>grupos[tipo].map(([id])=>id)
export const cadeiras=ids('Poltrona'), pets=[...ids('Companhia'),'gato','fantasma']
export const brincadeiras=ids('Brincadeira')
export const entradas=ids('SomEntrada'), saidas=ids('SomSaida')
export const vitorias=[...ids('Vitória'),'chuva'], derrotas=[...ids('Derrota'),'fumaca']
export const sons=[...entradas,...saidas]
export const artefatos=novidades.map(i=>i.id)
export const nomeItem=id=>novidades.find(i=>i.id===id)?.nome
export function podeBrincar(id,itens,comUrso=false){
  return brincadeiras.includes(id) && (itens.includes(id) || (id==='ursinho' && comUrso))
}

export const gravacoes=Object.fromEntries(novidades.filter(i=>sons.includes(i.id)&&!i.preco).map(({id})=>[
  id,({'entrada-slack':'eu-entrei','saida-slack':'eu-sai'})[id]||'sala/'+id
]))
