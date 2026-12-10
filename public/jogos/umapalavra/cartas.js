// Uma Palavra: banco de palavras (texto original do Cineminha). Cada carta da partida sorteia 5 delas.
export const PALAVRAS = `
abacaxi abelha abraço academia açúcar advogado aeroporto agulha água-viva alface alho alicate almofada alvo amendoim ampulheta âncora anel anjo antena apito aquário arame aranha arco árvore asa aspirador astronauta atleta avental avião avó azeite
bacon baleia balão balde bambu banana bandeira banheira barba barco barraca barril batata bateria baú bebê beijo berço bexiga biblioteca bicicleta bigode bilhete binóculo biscoito bola bolo bolsa bombeiro boneca borboleta borracha bota botão braço bruxa bússola buzina
cabelo cabide cacau cachecol cacto cadeado cadeira café caixa calçada calendário cama camaleão camelo caminhão camisa canguru caneta canoa cantor capacete capivara caracol caranguejo carimbo carnaval carro carta carteira casamento castelo cavalo caverna cebola cenoura cereja chapéu chave chiclete chinelo chocolate chuva chuveiro cinema circo cobra coco coelho cofre cogumelo colher cometa computador concha coração coroa corrente coruja cozinha cravo crocodilo cubo cupim
dado dama dança dente deserto detetive diamante dicionário dinheiro dinossauro diploma disco dominó dragão ducha
elefante elevador envelope escada escola escorpião escova esmalte espada espantalho espelho esponja esqueleto estátua estrela estetoscópio
faca fada fantasma farol farinha fazenda feijão ferradura ferro festa fita flauta flecha floresta foguete fogueira folha fone fone formiga fósforo freira frigideira fumaça funil futebol
galinha garfo garrafa gato gelo geladeira gêmeos gigante girafa girassol globo goiaba golfinho gorila gota gravata grilo guarda-chuva guitarra
helicóptero hipopótamo horta hospital hotel
ilha ímã imperador inverno ioiô iogurte isqueiro
jacaré janela jardim jaula joaninha joelho jogo jornal jóia juiz
labirinto lâmpada lanterna lápis laranja lareira lata leão lego leite leque lesma limão língua livro lixo lobo lousa lua luva
maçã macaco madeira mágico mala mamão manteiga mapa máquina mar marionete martelo máscara medalha mel melancia menta mesa microfone milho mochila moeda moinho montanha morango morcego mosquito moto múmia museu música
nariz navio neve ninho noiva novela nuvem
óculos onda ônibus orelha osso ostra ouro ovelha ovo
padaria pá palhaço panela pão papagaio paraquedas parafuso pássaro pato pedra peixe pena pente pepino pera perfume peruca pião pijama pilha pimenta pincel pinguim pipa pipoca pirata piscina pizza planeta pneu polvo pomba ponte porco porta praia presente princesa professor pulga pulseira
queijo quadro quiabo
rabo radar rádio raio rainha raiz raposa rato rede relógio remédio remo rinoceronte robô roda rosa rua
sabão sacola sal salsicha sanduíche sapato sapo satélite semáforo serpente serrote sino sofá sol soldado sombra sopa sorvete submarino suco
tambor tapete tartaruga taça teia telefone telescópio televisão terremoto tesoura tigre tijolo tinta toalha tomate tornado torre torrada trator trem trevo trompete tubarão tucano túnel
unicórnio universo urso urubu uva
vaca vampiro varal vassoura vela veleiro ventilador verão vestido vidro vinho violão violino vulcão
xadrez xícara zebra zíper zumbi
açaí acarajé brigadeiro capoeira cuscuz coxinha farofa feijoada forró frevo jangada maracujá paçoca pamonha pastel pequi quentão rapadura samba saci sertão tapioca berimbau chimarrão churrasco cordel caju carranca boto mandacaru
`.trim().split(/\s+/).filter((p, i, a) => a.indexOf(p) === i)

// frases da nota final (de 0 a 13 acertos)
export const NOTAS = [
  [13, 'Perfeito! Vocês leem mentes.'],
  [12, 'Quase perfeito. Que sintonia!'],
  [11, 'Mandaram muito bem.'],
  [9, 'Muito bom! A galera se entende.'],
  [7, 'Na média. Dá pra melhorar.'],
  [4, 'Começo promissor… bora treinar.'],
  [0, 'Vamos fingir que foi aquecimento.'],
]
