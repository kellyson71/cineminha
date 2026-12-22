// Cada coluna corresponde a uma voz. A posição da linha é parte do nome do MP3.
const elenco=['papagaio','gato','caramelo','pinguim','dragao','fantasma','capivara','ovni','coruja','sapo','axolote','robo']
const cenas=[
  ['demora','Demorou na vez',[
    'É tu. É tu! Meu filho, tu tá esperando tu mesmo!',
    'Vai lá, pode pensar... Eu já me arrependi de dizer isso.',
    'Ei, tu tá aí? Faz um barulhinho só pra eu saber.',
    'Pera, era pra gente tá esperando ou ninguém avisou a ele?',
    'Ô, meu irmão... Tu foi jogar ou foi pesquisar como é que joga?',
    'Alguém dá um toque nele. Vai ver ele tá vendo São Pedro.',
    'Deixa o menino pensar, gente... Pronto, já deu.',
    'Aqui tá aparecendo que é tu. Aí tá aparecendo o quê?',
    'Vai dar tempo de eu ir no banheiro? Não, sério.',
    'Eu fico parado três horas esperando uma mosca. E tu tá ganhando de mim.',
    'É a tua vez! Que emoção! Faz qualquer coisa! Qualquer coisa mesmo!',
    'Aguardando entrada do usuário. Aguardando. O usuário dormiu?'
  ]],
  ['faseRuim','Duas derrotas seguidas',[
    'Melhor de três! Melhor de três!... Ih, já perdeu duas.',
    'A primeira eu nem comentei. Nessa eu vou ter que falar.',
    'Ô, eu falei pra eles que tu jogava bem. Me ajuda também, né?',
    'Duas... Tu já tá jogando com raiva, né? Dá pra ver.',
    'Não, porra, pera aí. Tu pediu revanche pra apanhar de novo?',
    'Eu saí um minutinho. Isso aí é a mesma derrota ou já é outra?',
    'Ei, tu quer que eu invente alguma coisa pra gente ir embora?',
    'Eu tô tentando entender em qual das duas tu achou que ia ganhar.',
    'Lembra quando eu disse pra ir dormir? Foi antes das duas.',
    'Duas seguidas. A água tá batendo na bunda, hein?',
    'Duas derrotas! Tu já tem uma coleção!',
    'Duas derrotas consecutivas. Padrão identificado. O padrão é você.'
  ]],
  ['virada','Vitória depois da seca',[
    'Eu sempre acreditei! Sempre acreditei!... Apaga os áudios.',
    'Ah, ganhou? Pera aí, deixa eu apagar um negócio que eu mandei.',
    'Aí! Eu falei que tu ia ganhar uma! Eu falei ou não falei?',
    'Eu já tava com o dedo no sair. Ainda bem que eu errei o botão.',
    'Agora manda o placar. Corta a parte de cima.',
    'Eu tô até sem graça. Já tinha me despedido.',
    'Pronto. Agora dá pra sair dizendo que ganhou a última.',
    'Ah, então tu sabia jogar esse tempo todo? E aquilo lá foi o quê?',
    'Ganhou? Pronto. Desliga antes que alguém peça outra.',
    'Ó, depois da seca choveu. Eu entendo disso.',
    'A gente ganhou uma! Eu já nem lembrava como era!',
    'Vitória após sequência negativa. Estatística agradece.'
  ]],
  ['lag','“Foi lag”',[
    'Travou! Travou!... Tu quer que eu fale que travou aqui também?',
    'Se tu não tivesse gritado antes de errar, eu até acreditava.',
    'Quer que eu morda o cabo? Aí vira verdade.',
    'Pera, fala de novo... Brincadeira, ouvi tudinho.',
    'O pior é que agora pode até ser lag, porra. Ninguém mais acredita.',
    'Eu tô no além e meu ping tá menor.',
    'Uhum. Vou fingir que caiu aqui também.',
    'Tu quer que eu confirme? Me diz onde foi que travou, pra eu não mentir errado.',
    'Mas foi antes ou depois da besteira que tu fez?',
    'Lag? Aqui no brejo pega dois risquinhos e eu tô vendo tudo.',
    'Coitadinha da internet! Sempre levando a culpa por ti!',
    'Latência medida. Doze milissegundos. Quer tentar outra desculpa?'
  ]],
  ['confia','“Confia”',[
    'Confia! Confia! Foi assim que eu perdi meu réu primário.',
    'Quando tu sabe o que tá fazendo, tu só vai. Tu não pede pra confiar.',
    'Eu confiei quando tu falou que a gente ia passear. Era vacina.',
    'Não, eu confio. Só tô perguntando se dá pra desfazer.',
    'Faz o seguinte. Vai tu primeiro, que eu já tô com medo dessa merda.',
    'Foi exatamente o que eu ouvi antes de morrer.',
    'Tá. Mas fala isso de novo que eu vou gravar.',
    'É pra confiar em ti ou no cara que tá te ensinando aí no fundo?',
    'Tu falou isso baixinho demais pro meu gosto.',
    'Confia, diz ele. A última que me disse isso foi uma cobra.',
    'Eu confio! Eu confio em todo mundo! Por isso que eu já perdi três pernas!',
    'Pedido de confiança recebido. Pedido de confiança negado.'
  ]],
  ['ultima','“Só mais uma”',[
    'Só mais uma, só mais uma... Aprendi essa hoje. Já ouvi umas oito vezes.',
    'Tu sabe que eu consigo ver a hora aqui também, né?',
    'Então pera aí que eu vou buscar água... Não começa sem mim!',
    'Tá, mas se perder tu vai querer sair perdendo?',
    'Ô, decide. É a última ou é até tu ganhar?',
    'Pode ir. Se perguntarem por mim, eu já saí faz tempo.',
    'Bora. Mas se alguém perguntar, eu fui dormir cedo.',
    'Quando tu falou isso a primeira vez, eu ainda tinha como dormir oito horas.',
    'Deixa eu ver daqui a quantas horas eu acordo... Não, deixa pra lá.',
    'Só mais uma. Falou o cara que tá criando raiz na cadeira.',
    'Só mais uma! Eu adoro quando tu mente assim!',
    'Só mais uma. Registro número nove desta frase hoje.'
  ]],
  ['facil','“Foi fácil”',[
    'Foi fácil! Foi fácil! Repete agora sem a voz tremendo!',
    'Foi. Eu gostei da parte que tu pediu ajuda.',
    'E por que tu tava tremendo igual eu no veterinário?',
    'Tu tá até voltando a falar normal agora.',
    'Fácil? Ô, tu tava mandando até o povo de casa fazer silêncio!',
    'É, eu ouvi tu respirando de novo agora.',
    'Fala baixo, menino. Eles vão querer jogar outra.',
    'Foi fácil e tu precisou da colaboração de todo mundo, inclusive do adversário.',
    'Tu sabe que teu microfone ficou aberto o jogo inteiro, né?',
    'Foi fácil, foi? Tua testa tá mais molhada que eu.',
    'Foi fácil mesmo! Tu só gritou quatro vezes!',
    'Fácil. Teus batimentos discordam em cento e quarenta por minuto.'
  ]],
  ['volta','Um amigo reconectou',[
    'Voltou! Voltou! Muda de assunto!',
    'Enfim... Como eu tava dizendo, uma pessoa maravilhosa.',
    'Aí! Voltou! Ei, conta de novo que ele não ouviu!',
    'Tu ouviu até que parte, só pra gente saber?',
    'Aí, ó! Repete agora o que tu tava falando. Vai.',
    'E eu achando que tinha ido embora por minha causa.',
    'Finge que a gente tava esperando.',
    'Antes de qualquer coisa, teu áudio continuou saindo aí?',
    'Pera, ninguém fala nada. Deixa eu ver quem voltou.',
    'Voltou. Achei que tinha caído no brejo.',
    'Voltou! Eu senti saudade! Foram dez segundos horríveis!',
    'Conexão restaurada. Fingindo que ninguém falou nada.'
  ]],
  ['tomate','Tomate recebido',[
    'Foi quem? Foi quem?... Ah, tu riu. Foi tu!',
    'A pessoa gastou dinheiro pra fazer isso comigo.',
    'Ei! Eu tava do teu lado, pô!',
    'Eu vi vindo e desviei a cabeça na vida real. Que ódio.',
    'Ah, vai tomar no cu! Quem foi?... Não, ri não. Eu quero saber.',
    'Pegou em mim? Era pra passar direto.',
    'Ô, na moral... Eu tava quietinha aqui no meu canto.',
    'Eu só queria saber quanto tempo tu passou procurando esse botão.',
    'Pode deixar. Uma hora tu vai esquecer que fez isso.',
    'Tomate... Se fosse mosca eu tinha pegado no ar.',
    'Um presente! É vermelho! Tá escorrendo! Eu amei!',
    'Impacto detectado. Origem, um amigo. Classificação, vagabundo.'
  ]],
  ['pergunta','Dupla · um pet pergunta',[
    'Ei, fala baixo... Tu acha que ainda dá pra ganhar com ele?',
    'Entre eu e tu, sem ele ouvir... Ainda dá pra ganhar?',
    'Se eu pegar o controle agora, tu acha que dá pra ganhar?',
    'Tu ainda tá acreditando ou tá com pena de falar pra ele?',
    'Na moral, tu acha mesmo que a gente ganha a próxima?',
    'Eu já tava indo embora. Tu acha que ainda dá pra ganhar?',
    'Ei, eu não quero desanimar ele, mas... Tu acha que dá?',
    'Só pra ver se a gente tá vendo o mesmo jogo. Ainda tem chance?',
    'Me diz logo, que eu tô com sono. Dá pra ganhar?',
    'Ô, vem cá. Tu acha que ele ganha ou a gente já vai se ajeitando?',
    'Oi! Tu acha que a gente ganha? Pode mentir, eu gosto!',
    'Consulta entre unidades. Probabilidade de vitória do meu humano?'
  ]],
  ['resposta','Dupla · o outro responde',[
    'Dá sim! Dá sim!... Ele tá ouvindo a gente, né?',
    'Se o outro time tiver um compromisso agora, sim.',
    'Eu vou falar que sim. Olha a carinha dele.',
    'Dá. Mas vai ter que ser sem ele. Como é que a gente fala isso?',
    'Tu quer que eu responda aqui ou te mando no privado?',
    'Eu perguntei isso na outra também. Tu viu no que deu.',
    'Olha... Se for pra mentir pra ele, tem que combinar antes.',
    'Eu tava esperando tu falar primeiro pra eu só concordar.',
    'Eu acho que ele tá ouvindo. Então, sim. Com certeza.',
    'Ganha. Já vi coisa mais difícil sair da lama.',
    'Claro que ganha! Um dia! De alguma coisa!',
    'Resultado do cálculo. Sim, se os outros desligarem o computador.'
  ]],
  ['embalo','Três vitórias seguidas',[
    'Mais uma! Mais uma!... Ué, só ele que quer jogar agora?',
    'Três seguidas... Tu reparou que ninguém mais tá te dando dica?',
    'Três! Ei, deixa eu tirar uma foto antes que tu aperte qualquer coisa!',
    'Na primeira eu até achei engraçado. Agora eu quero saber como tu tá fazendo.',
    'Ih, pronto... Ganhou três. Agora, se perder uma, vai falar que tava brincando.',
    'É a terceira, né? Tô perguntando porque ninguém tá contando em voz alta mais.',
    'Ganhou três. Não manda aquele áudio, pelo amor de Deus.',
    'Pera aí. Quem é que tá jogando desde a primeira e ainda não ganhou nenhuma?',
    'Três seguidas. Agora é a hora de falar que amanhã tu acorda cedo.',
    'Três! Ninguém se mexe. Do jeito que tá sentado, fica.',
    'Três seguidas! Eu fiz uma faixa! Ela tá escrita errado, mas eu fiz!',
    'Três vitórias. Iniciando investigação por uso de sorte.'
  ]],
  ['desculpa','“Foi mal”',[
    'Foi mal! Foi mal!... Fala no grupo, que pra mim não adianta.',
    'Tá. Tu tá pedindo desculpa por qual parte?',
    'Eu perdoo. Os outros eu não sei.',
    'Não, relaxa... Eu só queria entender o que tu tentou fazer.',
    'Pelo menos dessa vez tu nem tentou explicar.',
    'Imagina. Eu já tava querendo sair mesmo.',
    'Tá tudo bem. Respira e tira a mão daí.',
    'Foi sem querer? Ah, bom. De propósito eu já ia achar estranho.',
    'Deixa eu terminar de ficar com raiva. Daqui a pouco eu te desculpo.',
    'Tá desculpado. Eu engulo sapo profissionalmente.',
    'Eu te desculpo! Nem sei do quê! Já passou!',
    'Desculpa processada. Mágoa mantida em cache.'
  ]],
  ['equipe','“Bora”',[
    'Bora! Bora! Quem chamou agora não pode quitar!',
    'Vou. Mas quem tiver comendo aí, por favor, fecha o microfone.',
    'Bora! Pera, pra onde? Tanto faz, bora!',
    'Me bota com quem sabe jogar. Eu vou aprendendo.',
    'Bora. E quem perder não vem mudar a regra depois.',
    'Pode começar, eu tô aqui faz tempo. Tava no mudo.',
    'Só se ninguém inventar de explicar regra por meia hora.',
    'Antes de começar, todo mundo sabe jogar ou vai mentir de novo?',
    'Bora, mas já vou avisando que eu tenho que sair... Desde ontem.',
    'Bora, mas devagar que eu acabei de comer.',
    'Bora! Eu não sei jogar, mas eu sei torcer!',
    'Equipe reunida. Competência ainda carregando.'
  ]],
  ['confiou','Perdeu depois de dizer “confia”',[
    'Confia! Confia!... E eu confiei, né? Olha a minha cara.',
    'Tu me pediu uma coisa só. E era justamente a que eu não devia ter feito.',
    'Mas eu confiei de verdade, pô. Agora eu tô triste.',
    'Eu ia fazer diferente... Aí tu abriu a boca.',
    'Confia o caralho! Eu já sabia, por que que eu fui te ouvir?',
    'Posso sair do mudo pra falar do confia ou ainda tá cedo?',
    'Da próxima vez que tu falar confia, eu vou dar uma voltinha.',
    'Só pra eu entender. Que parte era pra dar certo?',
    'Não muda de assunto. Quem foi que falou confia?',
    'Confiei e tô aqui, atolado até o pescoço contigo.',
    'Eu confiei e confiaria de novo! Meu médico pediu pra eu parar!',
    'Confiança retirada do sistema. Não tem botão de desfazer.'
  ]],
  ['zicou','Perdeu depois de dizer “foi fácil”',[
    'Foi fácil! Foi fácil!... Era tu que tava falando, né? Continua.',
    'Agora escreve fácil de novo. Com o mesmo entusiasmo.',
    'Eu fiquei com tanta vergonha que eu tirei o fone.',
    'Dá pra apagar mensagem aqui? Vê aí rapidinho.',
    'Tu também foi abrir a boca pra quê, porra?',
    'O silêncio depois do fácil... Eu queria guardar esse áudio.',
    'Eu vou fingir que tu falou que era fácil perder.',
    'Tu quer que eu explique pra eles que era ironia?',
    'O pior é que eles nem precisam falar nada agora.',
    'Era fácil, né? Coaxa de novo pra eu ouvir.',
    'Tu falou que era fácil e aí perdeu! Que reviravolta linda!',
    'Arquivo de áudio encontrado. Título, foi fácil. Reproduzir?'
  ]],
  ['saideira','Disse “só mais uma” de novo',[
    'Só mais uma! Só mais uma!... Essa segunda voz aí era tu mesmo.',
    'Eu não vou me despedir outra vez. Depois tu fecha a porta.',
    'Ah, então eu posso voltar? Eu já tava de mochila.',
    'Eu nem tirei o fone dessa vez. Tava só esperando.',
    'Porra, eu já dei boa noite pra todo mundo! E agora eu volto como?',
    'Ei, tô com vergonha de voltar. Diz que esqueceram de me tirar.',
    'Se a gente voltar agora, vão saber que a gente tava jogando escondido.',
    'A de antes era a última de quem, então?',
    'Meu despertador acabou de perguntar se é pra hoje ainda.',
    'Outra saideira? Tu não sai nem se secar a lagoa.',
    'Mais uma última! Hoje já é o melhor último de todos!',
    'Nova saideira detectada. Contador zerado por vergonha.'
  ]]
]
export const cenasPet=cenas.map(([id,nome,linhas],i)=>({
  id,nome,indice:14+i,linhas:Object.fromEntries(elenco.map((pet,j)=>[pet,linhas[j]]))
}))
export const cenaPet=Object.fromEntries(cenasPet.map(c=>[c.id,c]))

export function indiceCena(cena,pet,acido){
  const texto=cena?.linhas[pet]
  if(!texto)return
  if(!acido&&/tomar no cu|caralho|porra|merda|desgraça|miserável|réu primário/i.test(texto)){
    return cena.id==='faseRuim'?1:undefined
  }
  return cena.indice
}
