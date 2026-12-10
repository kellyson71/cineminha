# Impostor e Uma Palavra — plano

Implementados (dez/2026). Testes: 4 navegadores, rodadas completas, saída de jogador e queda do host.

Dois jogos novos de palavras e conversa na call. Seguem o `JOGOS.md` (host autoritativo, módulo sob demanda,
convite, saída de quem cai, troca de host, tutorial animado na página inicial).

## Impostor (`im`)

Arquivos: `public/impostor.js`, `impostor.css`, `public/jogos/impostor/palavras.js`. Jogadores: 3 ou mais.

**Opções da mesa** (quem abre escolhe antes de começar):
- O que o impostor recebe: **só a categoria** (padrão), **nada**, ou **palavra parecida** (modo disfarçado: recebe outra
  palavra da mesma categoria e não sabe que é o impostor).
- Impostores: 1 até 6 jogadores, 2 a partir de 7 (padrão); quem abre pode mudar.
- Palavras da sala: campo para colar palavras próprias da galera (com categoria opcional).

**Rodada:**
1. Sorteio: todos recebem um envelope; segurar para espiar a palavra (ou "Você é o impostor" + categoria).
2. Perguntas em voz: a tela mostra "Fulano pergunta para Ciclano". Quem respondeu toca em "Minha vez" e escolhe a quem
   perguntar (não pode devolver para quem acabou de perguntar). Ordem inicial sorteada.
3. Votação: botão "Votar" fica disponível a qualquer momento; abre quando a maioria pede. Voto secreto até todos
   votarem (ou "pular"). Empate no topo: ninguém é acusado.
4. Resultado:
   - Acusado não é impostor → impostores vencem.
   - Acusado é impostor → ele tem uma chance de digitar a palavra. Acertou (ignorando acento/maiúscula) → impostor
     rouba a vitória; errou → grupo vence.
   - Com 2 impostores: uma votação por impostor. Pegou um, ele se revela (e pode chutar a palavra); o grupo continua
     perguntando e vota de novo. Um voto errado encerra: impostores vencem.
5. Pontos: grupo vence → +1 para cada inocente; impostor não pego → +2 para cada impostor; impostor pego mas acertou a
   palavra → +3 para ele. Placar acumulado entre rodadas; "Próxima rodada" troca palavra e impostores.

**Visual:** sala de interrogatório. Fichas de suspeito com a foto da poltrona (`ctx.pfp`), luz de abajur, envelope
pardo, carimbo "IMPOSTOR"/"INOCENTE" na revelação, voto como alfinete na ficha.

## Uma Palavra (`up`)

Arquivos: `public/umapalavra.js`, `umapalavra.css`, `public/jogos/umapalavra/cartas.js`. Jogadores: 3 ou mais.
Mecânica de jogo cooperativo de dicas únicas; cartas e nome próprios (nada copiado do jogo de mesa).

**Partida:** cooperativa, monte de 13 cartas, adivinhador gira a cada carta.
1. O adivinhador escolhe um número de 1 a 5 sem ver a carta. Os outros veem a carta com a palavra marcada.
2. Dicas: cada um digita **uma palavra** (com 3 jogadores, **duas** cada). Ninguém vê a dica dos outros ainda.
3. Anulação automática: iguais depois de normalizar (minúsculas, sem acento, sem plural simples `s`/`es`) caem.
4. Revisão: os que deram dica veem todas e podem riscar mais alguma (mesma família, parte da palavra, mais de uma
   palavra). Qualquer um risca com um toque (todos veem quem riscou) e outro toque desfaz. "Pronto" de todos libera.
5. Adivinhador vê só as dicas válidas (as plaquinhas riscadas aparecem viradas) e: **chuta** ou **passa**.
   - Acertou → carta vai para o lado dos acertos.
   - Passou → perde só essa carta.
   - Errou → perde essa carta e a do topo do monte (se for a última, só ela).
   - Acerto validado: igual normalizado, ou o grupo confirma ("valeu") quando for sinônimo/variação.
6. Fim: nota de 0 a 13 com uma frase de avaliação.

**Opções da mesa:** palavras próprias da sala (entram como cartas extras de 5 palavras, completadas pelo banco).

**Visual:** lousa e giz sobre mesa de madeira. Carta grande com as 5 palavras numeradas; dicas em plaquinhas de lousa em
pé; repetidas caem e somem com risco de giz.

## Comum aos dois

- Sem relógio: as fases avançam quando todos agem; botão de cutucar quem está demorando.
- Banco de palavras original: ~250 cartas de 5 palavras (Uma Palavra) e ~300 palavras com categoria (Impostor),
  com bastante coisa brasileira.
- Integração no `app.js` (`JOGOS`, roteamento, `LISTA_JOGOS`, `DESC_JOGO`, `ICONES_JOGO`, restauração `im.G`/`up.G`)
  e no `style.css` (ícones do menu e `.im-on`/`.up-on` no seletor das poltronas).
- Testes com 3–4 navegadores no servidor local (`node tools/dev.mjs`), rodadas completas, saída e queda do host.
- Não publicar sem pedido.
