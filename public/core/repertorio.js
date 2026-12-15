// Cada coluna corresponde a uma voz. A posição da linha é parte do nome do MP3.
const elenco=['papagaio','gato','caramelo','pinguim','dragao','fantasma','capivara','ovni','coruja']
const cenas=[
  ['demora','Demorou na vez',[
    'É tua vez! É tua vez! Quer que eu desenhe?',
    'Eu já dormi, acordei e ainda sou eu que tô esperando.',
    'Passear? Não? Então joga.',
    'Tá baixando a jogada por Bluetooth?',
    'Vai jogar ou tá esperando o inimigo morrer de velho?',
    'Se tiver vivo, dá dois cliques.',
    'Até eu tô achando devagar.',
    'A sua jogada chega em quantos anos-luz?',
    'Vai amanhecer. Eu tenho expediente à noite.'
  ]],
  ['faseRuim','Duas derrotas seguidas',[
    'Perdi de novo! Perdi de novo! Porra, agora sou eu que tô te imitando?',
    'Duas seguidas. Empurra o mouse da mesa que eu empurro o resto.',
    'Sabe aquele papo de amor incondicional? Tô revendo.',
    'Duas já. Tá tentando bater a meta de quem?',
    'Tá farmando derrota, desgraça?',
    'Mais uma dessas e vou pedir pra nascer de novo em outra conta.',
    'O importante é participar. Tu já participou bastante.',
    'Repetimos o experimento. A conclusão continua uma merda.',
    'Era melhor ter ido dormir duas partidas atrás.'
  ]],
  ['virada','Vitória depois da seca',[
    'Ganhou! Ganhou! Pera, eu falei certo?',
    'Finalmente. Já tava pesquisando como trocar de humano.',
    'Voltou! Eu sabia que o jogador de verdade ia voltar!',
    'Descongelou. Agora ninguém mexe em nada.',
    'Agora manda o placar. Corta a parte de cima.',
    'Ressuscitou! Me ensina esse negócio aí.',
    'Pronto. Agora dá pra sair dizendo que ganhou a última.',
    'Sinal de inteligência recuperado.',
    'Aí. Valeu a pena ficar acordada.'
  ]],
  ['lag','“Foi lag”',[
    'Foi lag! Foi lag! Engraçado que a desculpa veio sem atraso.',
    'A internet tá ótima. Acabei de ver teu vexame em alta definição.',
    'Quer que eu morda o cabo? Aí vira verdade.',
    'A conexão caiu ou foi só o nível?',
    'O lag tá entre a cadeira e o teclado, porra.',
    'Eu tô no além e meu ping tá menor.',
    'Uhum. Vou fingir que caiu aqui também.',
    'Meu sinal vem de Saturno. Quer comparar?',
    'Vou anotar. Hoje a culpa é da internet.'
  ]],
  ['confia','“Confia”',[
    'Confia! Confia! Foi assim que eu perdi meu réu primário.',
    'Confio. Inclusive já saí de perto do copo.',
    'Eu confiei quando tu falou que a gente ia passear. Era vacina.',
    'Vou ficar aqui no gelo firme, tá?',
    'Última vez que eu confiei deu uma merda histórica.',
    'Foi exatamente o que eu ouvi antes de morrer.',
    'Tá. Mas fala isso de novo que eu vou gravar.',
    'Tradutor universal detectou uma mentira.',
    'Eu vi o que aconteceu da última vez.'
  ]],
  ['ultima','“Só mais uma”',[
    'Só mais uma! Só mais uma! Já decorei a música.',
    'Me acorda na última de verdade.',
    'Tá, mas o passeio de amanhã já é hoje.',
    'Mais uma e eu volto nadando.',
    'Tu tá parcelando essa despedida em doze vezes?',
    'Eu também achei que tinha mais tempo.',
    'Bora. Amanhã a gente sofre em grupo.',
    'Registrando a quinta última partida da noite.',
    'Eu sou noturna. Qual é a tua desculpa?'
  ]],
  ['facil','“Foi fácil”',[
    'Fácil! Fácil! Agora mostra o histórico, covarde!',
    'Fácil pra quem tava te carregando.',
    'E por que tu tava tremendo igual eu no veterinário?',
    'Então por que a mão tá suando?',
    'Ah, pronto. Deu uma certa e virou treinador.',
    'Eu morri de nervoso e tu me vem com essa?',
    'Humildade saiu da sala.',
    'Detectamos um ego visível do espaço.',
    'Vi tu pesquisando a regra agora mesmo.'
  ]],
  ['volta','Um amigo reconectou',[
    'Voltou! Voltou! Muda de assunto!',
    'A visita voltou. Esconde o sachê.',
    'Voltou! Foram os piores dez segundos da minha vida.',
    'Descongelou mais um.',
    'A internet perdoou. O placar, não sei.',
    'Tá vendo? Tem volta, sim.',
    'Finge que a gente tava esperando.',
    'Contato restabelecido com o planeta vizinho.',
    'Olha quem voltou bem na hora da fofoca.'
  ]],
  ['tomate','Tomate recebido',[
    'Tomate! Tomate! Cadê a pizza, miserável?',
    'Agora limpa. Eu não vou lamber isso.',
    'Se for jogar comida, joga uma carne.',
    'Com gelo e sal dá pra vender caro.',
    'Joga um alho aí que eu faço o molho.',
    'Pelo menos dessa vez não é sangue.',
    'Obrigada. Tava faltando salada.',
    'Projétil identificado. Fruta. Sim, fruta.',
    'Eu vi de onde veio. Quer o endereço?'
  ]],
  ['pergunta','Dupla · um pet pergunta',[
    'Fala pra mim. A gente ainda tem chance?',
    'Entre nós dois, dá pra salvar esse time?',
    'Se eu pegar o controle agora, dá pra ganhar?',
    'Tu acha que ainda dá pra virar?',
    'Manda a real. Ainda tem salvação?',
    'Dá pra ressuscitar essa partida?',
    'Na tua opinião, ainda tem jeito?',
    'Qual a probabilidade de vitória dessa turma?',
    'Você que tá vendo daí, ainda dá tempo?'
  ]],
  ['resposta','Dupla · o outro responde',[
    'Dá sim! Dá sim! Mentira, aprendi com ele.',
    'Se o outro time tiver um compromisso agora, sim.',
    'Eu acredito. Também acredito que a bolinha sumiu na tua mão.',
    'Só se congelar o placar e editar depois.',
    'Com esses dois jogando? Nem com reza brava.',
    'Tem. Mas eu vou ter que levar alguém comigo.',
    'Dá pra salvar a amizade. Já é bastante.',
    'Arredondando pra cima, zero.',
    'Eu consigo virar o pescoço. A partida é mais difícil.'
  ]],
  ['embalo','Três vitórias seguidas',[
    'Três seguidas! Três seguidas! Alguém printa antes que ele acorde!',
    'Três vitórias. Vou deixar você usar minha cadeira.',
    'Três! Hoje quem ganha petisco é você!',
    'Três seguidas e nem escorregou.',
    'Três já. Tem gente abrindo o menu de denunciar.',
    'Três vitórias. Quem tá possuindo esse corpo?',
    'Três seguidas. Hora de sair no auge.',
    'Três vitórias. Suspendam a abdução.',
    'Três seguidas. Já dá pra contar amanhã sem mentir.'
  ]],
  ['desculpa','“Foi mal”',[
    'Foi mal! Foi mal! Desculpa aceita, controle confiscado.',
    'Tá perdoado. Vou derrubar uma coisa tua e fica tudo certo.',
    'Eu perdoo. Os outros eu não sei.',
    'Relaxa. O chão tava escorregando.',
    'Pede desculpa olhando pra câmera.',
    'Eu te perdoo. Vim do além só pra isso.',
    'Tá tudo bem. Respira e tira a mão daí.',
    'Pedido recebido. Prazo de análise, noventa dias úteis.',
    'Anotei. De novo.'
  ]],
  ['equipe','“Bora”',[
    'Bora! Bora! Quem chamou agora não pode quitar!',
    'Me convence. Tem comida?',
    'Bora! Já tô na porta!',
    'Vou deslizando. Guarda meu lugar.',
    'Bora. Hoje eu quero ver o circo pegar fogo.',
    'Pode começar. Eu atravesso a porta depois.',
    'Só se ninguém inventar de explicar regra por meia hora.',
    'Tripulação pronta. Piloto em observação.',
    'Bora que a noite é curta.'
  ]]
]
export const cenasPet=cenas.map(([id,nome,linhas],i)=>({
  id,nome,indice:14+i,linhas:Object.fromEntries(elenco.map((pet,j)=>[pet,linhas[j]]))
}))
export const cenaPet=Object.fromEntries(cenasPet.map(c=>[c.id,c]))

export function indiceCena(cena,pet,acido){
  const texto=cena?.linhas[pet]
  if(!texto)return
  if(!acido&&/porra|merda|desgraça|miserável|réu primário/i.test(texto)){
    return cena.id==='faseRuim'?1:undefined
  }
  return cena.indice
}
