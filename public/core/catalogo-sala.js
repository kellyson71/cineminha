// Descrição, preço em pipocas e cor. Compartilhado pelo servidor e a vitrine.
const grupos={
  Poltrona:[
    ['racer','Setup',220,'#ff5a62','Concha de corrida preta e vermelha, com almofada de pescoço e rodinhas.'],
    ['streamer','Setup rosa',220,'#ffb0d0','A cadeira gamer toda branca com faixas rosa.'],
    ['lounge','Lounge 56',420,'#c98a5c','Casca de madeira, couro preto e base de alumínio. Clássica.'],
    ['papai','Cadeira do papai',300,'#c0745a','Couro gordo, três gomos e a alavanca que ninguém mais pode tocar.'],
    ['puff','Puff',180,'#ffbe55','Afunda e não levanta mais.'],
    ['balanco','Balanço da varanda',280,'#d99a62','Madeira de verdade com uma manta de crochê no encosto.'],
    ['boucle','Bouclê',240,'#f3e6cc','Redonda, creme e macia, com pés de madeira.'],
    ['bergere','Bergère',260,'#5fae98','Encosto alto, braço enrolado e tachinhas douradas.'],
    ['capitone','Couro capitonê',160,'#dd965a','Couro caramelo com botões e pés de madeira.'],
    ['noir','Noir',90,'#cfc6b4','Couro preto com vivo creme.'],
    ['esmeralda','Veludo esmeralda',90,'#4fc49b','Veludo verde com pés de latão.'],
    ['marinho','Veludo marinho',90,'#6f96dd','Azul profundo com pés de latão.'],
    ['blush','Veludo rosé',90,'#f7b3c1','Rosa queimado com pés de latão.'],
    ['lavanda','Lavanda',90,'#c4aef0','Lilás com pés claros.'],
    ['jeans','Jeans',130,'#7fa8dc','Brim com costura laranja e bolso atrás.'],
    ['vaquinha','Vaquinha',120,'#f3ece0','Branca de manchas pretas. Um clássico.'],
    ['oncinha','Oncinha',120,'#efb974','Estampa de onça do encosto ao braço.'],
    ['camisa10','Camisa 10',100,'#ffdb45','Verde e amarela, com o número nas costas.'],
    ['rubronegra','Rubro-negra',70,'#ff5963','Listras deitadas em vermelho e preto.'],
    ['alvinegra','Alvinegra',70,'#e9e6df','Listras em pé, preto e branco.'],
    ['diretor','Corta!',110,'#fed29a','Cadeira de diretor com claquete e lona preta.'],
    ['tubarao','Mordida VIP',240,'#83c9ff','Sente entre os dentes de um tubarão.'],
    ['fliper','Ficha extra',275,'#ff8cbe','Um gabinete retrô com joystick e pixel art.'],
    ['sushi','Salmão executivo',315,'#ff9a7f','Arroz, salmão e uma faixa de alga no encosto.'],
    ['vo','Sofá de vó',80,'#ffc283','Veludo floral, pés de madeira e uma almofada de crochê.'],
    ['praia','Fim de praia',120,'#5bf4dc','Madeira e lona listrada, com o braço no lugar certo.'],
    ['gamer','Modo turbo',200,'#87afff','A luz RGB acelera com sua voz.'],
    ['vip','Primeira classe',250,'#ff927d','Couro vinho, frisos dourados e porta-copo. Reclina na projeção.'],
    ['nuvem','Nas nuvens',350,'#9bdfff','Você flutua com a cadeira entre pequenas estrelas.'],
    ['trono','Trono da sessão',500,'#ffcb47','Veludo real, bandeiras e uma coroa de ouro.'],
    ['disco','Disco voador',750,'#65ffcb','Na despedida, um feixe leva você para a nave.'],
    ['banheira','Banho de espuma',900,'#89ebff','Com pés dourados, patinho e bolhas de sabão.'],
    ['baldao','Balde família',160,'#ff6b61','Sente dentro de um balde listrado com pipoca até a borda.'],
    ['cogumelo','Cogumelo',220,'#ff7c6e','Chapéu vermelho de bolinhas e um caule que balança.'],
    ['treno','Trenó',280,'#ff8a5c','Madeira pintada, patins dourados e um saco de presentes.'],
    ['ovo','Ovo retrô',380,'#ffb14a','A poltrona suspensa dos anos 70, com almofada laranja.'],
    ['conversivel','Drive-in',650,'#54d8e8','Um conversível turquesa com faróis que acendem.']
  ],
  Companhia:[
    ['caramelo','Caramelo',60,'#ffc078','Abana o rabo para dar boas-vindas a quem chega.'],
    ['papagaio','Louro',85,'#7beb94','Imita as suas reações com um pequeno atraso.'],
    ['pinguim','Picolé',100,'#73caff','Desliza de barriga até a poltrona vizinha.'],
    ['dragao','Brasa',180,'#7affce','Um filhote de dragão que cospe fogo nas vitórias.'],
    ['capivara','Cacau',125,'#fec18d','Passeia pela fileira e para para visitar os amigos.'],
    ['ovni','Órbita Jr.',155,'#bb9cff','Abduz uma pipoca da plateia e devolve depois.'],
    ['sapo','Brejo',110,'#7fd66f','Pula para comemorar e engole tudo calado. Quase tudo.'],
    ['axolote','Axé',165,'#ff9dbb','Acha tudo lindo, inclusive a sua derrota.'],
    ['robo','Bip',210,'#8fd8ff','Registra as suas jogadas e a antena pisca quando ele julga.']
  ],
  Brincadeira:[
    ['balde','Chuva de pipoca',35,'#ffd280','O balde vira em cima da pessoa, a pipoca quica nela e o balde fica de chapéu.'],
    ['rosa','Uma rosa',25,'#ff7998','Uma rosa vai flutuando, solta pétalas e derrete quem recebe.'],
    ['lanterna','Na mira da luz',55,'#ffe690','A sala escurece e a lanterna procura até achar a pessoa.'],
    ['tomate','Tomatada',40,'#ff795f','Estoura na cabeça, respinga e fica escorrendo. Repita para fazer sequência.'],
    ['ursinho','Passa o urso',60,'#ffb577','O ursinho vai pulando e fica abraçado com a pessoa, que pode passar adiante.'],
    ['foto','Foto da turma',80,'#f7a7d0','Flash na cara, polaroid da pessoa na sala e a foto da turma para você salvar. Sem câmera.'],
    ['campainha','Serviço de quarto',30,'#ffbd3b','O sino pousa em cima da pessoa e toca três vezes. Ela pula em todas.'],
    ['microfone','Palco livre',70,'#ffd76b','Holofote, confete e palmas: a pessoa vira a estrela da sala.'],
    ['varinha','Passe de mágica',100,'#cc9dff','Puf! A pessoa vira um bicho por alguns segundos.'],
    ['brinde','Tim-tim',45,'#7cecdf','Os copos batem no meio do caminho, espirra tudo e os dois bebem.'],
    ['neve','Bola de neve',40,'#bfe6ff','Estoura em neve, deixa um gorro gelado e a pessoa tremendo.'],
    ['aviao','Aviãozinho',30,'#cfd9ee','Dá um looping pela sala e fica espetado no cabelo da pessoa.'],
    ['bigorna','Bigorna',65,'#9fb0c6','Cai do teto e achata a pessoa, que volta feito sanfona. Repita e ela cai de mais alto.'],
    ['carimbo','Carimbo',45,'#ff6b6b','Um veredito oficial na testa: CRINGE, LENDA, SUS e outros. Nunca dá para saber qual sai.'],
    ['dinheiro','Chuva de dinheiro',75,'#7ddc8b','Notas e moedas caem sem parar. A pessoa fica se achando.'],
    ['oculos','Lidou com isso',60,'#c3c9d6','Os óculos escuros descem devagar, encaixam e o mundo para por um segundo.'],
    ['abducao','Abdução',95,'#8dffcf','O disco puxa a pessoa no feixe, chacoalha e devolve no lugar. Mais ou menos no lugar.']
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
    ['louros','Volta olímpica',145,'#aaff99','Dois ramos de louro crescem até formar uma coroa.'],
    ['taca','A taça é nossa',190,'#ffcb45','Uma taça sobe girando e solta faíscas.']
  ],
  Derrota:[
    ['garoa','Choveu',40,'#8dd6ff','Uma nuvem acompanha você até a chuva passar.'],
    ['bandeira','Eu me rendo',55,'#ffbaca','Uma bandeirinha branca se desenrola com um suspiro.'],
    ['lapide','F no chat',65,'#b7bfd2','Uma lápide cai ao seu lado. Descanse em paz.']
  ],
  Lanche:[
    ['hotdog','Dogão',25,'#ffb35c','Cachorro-quente com mostarda na sua mão.'],
    ['nachos','Nachos',30,'#ffd24d','Uma caixinha com queijo escorrendo.'],
    ['pizza','Fatia de ontem',30,'#ff9a5c','Pepperoni. Fria também serve.'],
    ['algodao','Algodão-doce',35,'#ff9fd0','Uma nuvem rosa no palito.'],
    ['cha','Chá de bolhas',45,'#e8b98a','Tapioca no fundo e canudo largo.']
  ],
  Acessório:[
    ['orelhas','Gatinho',50,'#ff93ad','Tiara com orelhas de gato.'],
    ['flores','Coroa de flores',55,'#b58bff','Cinco flores coloridas em volta da cabeça.'],
    ['gorro','Gorro de Natal',45,'#ff7a7d','Vermelho, com pompom.'],
    ['viking','Viking',90,'#c5d0de','Capacete de ferro com dois chifres.'],
    ['aureola','Anjinho',110,'#ffe07a','Uma auréola que brilha sobre a cabeça.']
  ],
  Placa:[
    ['noar','No ar',55,'#ff6a6f','A luz vermelha de estúdio ao lado da poltrona.'],
    ['claquete','Cena 1',50,'#aeb4cc','Uma claquete apoiada na poltrona.'],
    ['coracao','Neon coração',70,'#ff7fb2','Um coração de neon que pulsa devagar.']
  ],
  Entrada:[
    ['portal','Portal',95,'#b48bff','Você chega por um portal roxo que gira e fecha.'],
    ['estrelato','Calçada da fama',75,'#ffd552','Uma estrela se acende no chão quando você chega.']
  ],
  Saída:[
    ['foguete','Decolagem',80,'#ff9a3c','Um foguete leva você embora da call.']
  ]
}
export const novidades=Object.entries(grupos).flatMap(([tipo,linhas])=>linhas.map(([id,nome,preco,a,efeito])=>({tipo,id,nome,preco,a,efeito})))
const ids=tipo=>grupos[tipo].map(([id])=>id)
export const cadeiras=ids('Poltrona'), pets=[...ids('Companhia'),'gato','fantasma','coruja']
export const lanches=ids('Lanche')
export const chegadas=['bilhete','direcao',...ids('Entrada')], despedidas=['cometa',...ids('Saída')]
export const brincadeiras=ids('Brincadeira')
export const entradas=ids('SomEntrada'), saidas=ids('SomSaida')
export const vitorias=[...ids('Vitória'),'chuva'], derrotas=[...ids('Derrota'),'fumaca']
export const sons=[...entradas,...saidas]
export const artefatos=novidades.map(i=>i.id)
export const nomeItem=id=>id==='cutucao'?'Cutucar':novidades.find(i=>i.id===id)?.nome
// Cutucar é de todos: a roleta nunca abre vazia.
export const gratis=['cutucao']
export function podeBrincar(id,itens,comUrso=false){
  return gratis.includes(id) || brincadeiras.includes(id) && (itens.includes(id) || (id==='ursinho' && comUrso))
}

export const gravacoes=Object.fromEntries(novidades.filter(i=>sons.includes(i.id)&&!i.preco).map(({id})=>[
  id,({'entrada-slack':'eu-entrei','saida-slack':'eu-sai'})[id]||'sala/'+id
]))

// Itens da última leva, para a fileira "Chegaram agora" da loja.
export const estreias=['bigorna','abducao','carimbo','dinheiro','oculos','racer','axolote','lounge','streamer','balanco','capitone','puff','vaquinha','papai','jeans','boucle','bergere','oncinha','camisa10','conversivel','holo','drivein','robo','viking','synth','sapo','cogumelo','cha','portal','taca','ovo','neve','coracao','vinil','treno','aureola','pizza','lapide','nevada','baldao','flores','foguete','aviao','lava','nachos','noar','orelhas','estrelato','confete','algodao','claquete','hotdog','gorro']
// O jeito de cada pet e o que ele faz na sala.
export const perfilPets={
  caramelo:['Late primeiro, pergunta depois','Abana o rabo quando alguém chega'],
  papagaio:['Repete tudo, principalmente o que não devia','Imita as reações que você manda'],
  pinguim:['Sincero e gelado','Desliza de barriga até o vizinho'],
  dragao:['Estourado e fiel','Cospe fogo quando você vence'],
  capivara:['Calma que chega a irritar','Passeia pela fileira visitando a turma'],
  ovni:['Observa a espécie humana, sem entender','Abduz uma pipoca e devolve'],
  gato:['Te julga em silêncio. E em voz alta','Rouba pipoca e cochila no colo'],
  fantasma:['Tímido, com ótimos comentários','Some enquanto você fala'],
  coruja:['Cansada, mas presente','Brilha na madrugada'],
  sapo:['Já viu coisa pior no brejo','Pula nas vitórias e visita o vizinho'],
  axolote:['Otimismo sem nenhum fundamento','Balança com qualquer novidade'],
  robo:['Debochado com precisão de duas casas','Pisca a antena e trava nos resultados'],
}
