# Revisão da call e da projeção

## Como investigar a duplicação

Na captura, Kellyson usa o avatar de perfil e kel aparece com a silhueta de convidado. O Cineminha trata uma conta e um convidado como identidades diferentes. O nome visível sozinho não permite concluir que são a mesma pessoa. A fileira agrupa pela chave de identidade, mas antes o mixer reproduzia cada conexão separadamente. O servidor também pode manter por até 45 segundos uma presença sem conexão direta. Essa presença sozinha não produz eco.

A revisão limita a um canal audível por identidade e impede duas abas do mesmo perfil de navegador de entrar na mesma sala quando há suporte a [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API). A proteção vale inclusive para apelidos distintos. Perfis de navegador, dispositivos e origens diferentes não compartilham esse bloqueio. A próxima etapa é um painel “Meus dispositivos”, com identidade verificada pelo servidor, hora da última atividade e a opção “Transferir a call para cá”. Não juntar usuários por semelhança de nomes.

## Como comparar a voz

1. Com o mesmo fone e microfone, grave a mesma frase no teste de três segundos. Comece falando baixo e termine com um som de S. Compare Preservar voz e Nativo. Reaplique o perfil Ruído intenso para carregar os novos parâmetros se já tinha uma configuração salva.
2. Repita com ventilador ou teclado. Ouça o começo das palavras, a respiração entre frases e o volume do ruído durante a fala. Com caixas de som, mantenha o cancelamento de eco.
3. Compare com o que outra pessoa escuta. A prévia local compartilha a cadeia de filtros, mas não simula os pacotes perdidos, o codec remoto nem o alto-falante do interlocutor. Se a prévia estiver boa e a chamada picotar, investigue primeiro a rede.
4. Compare sem transmissão e com uma projeção ativa. Nenhuma gravação de teste deve ser enviada à sala. Use somente contadores técnicos no diagnóstico.

## Próximas entregas recomendadas

| Prioridade | Recurso | Implementação e validação |
| --- | --- | --- |
| 1 | Prévia antes de entrar | Escolher dispositivo, ouvir a própria voz, ver o nível e avisar sobre saturação. Permitir entrar mudo ou só jogar. Confirmar que nenhuma faixa sai antes de entrar. |
| 1 | Diagnóstico por pessoa | Usar deltas de [getStats](https://developer.mozilla.org/en-US/docs/Web/API/RTCInboundRtpStreamStats) a cada 2 s para perda, jitter, áudio reconstruído, quadros congelados e atraso do buffer. Separar microfone, rede e reprodução. Exibir “sem dados” se faltar uma métrica. |
| 1 | Continuidade de áudio | Testar troca de fone Bluetooth, suspensão do Mac, retorno de aba oculta e remoção de microfone. Oferecer retomar com um clique, preservando o mudo e sem abrir outro microfone automaticamente. |
| 1 | Voz em segundo plano | Levar a decisão de abertura e o tempo de espera do portão para [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet). Hoje ainda há uma leitura de nível na página a cada 20 ms, sujeita a atrasos. Medir cortes no início de frases enquanto um jogo está renderizando. |
| 2 | Calibração opcional | Medir alguns segundos de silêncio e fala para sugerir o limiar. Comparar a detecção por energia com [Silero VAD via vad-web](https://github.com/ricky0123/vad). Usar primeiro para o indicador de fala e a redução do filme, sem bloquear sílabas com uma classificação incerta. |
| 2 | Supressão comparável | O projeto já integra [RNNoise e GTCRN](https://github.com/sapphi-red/web-noise-suppressor). Avaliar cada opção isoladamente em voz baixa, vento, teclado e conversa ao fundo. Comparar inteligibilidade, atraso e CPU com o navegador. Testar [Krisp via LiveKit](https://docs.livekit.io/transport/media/noise-cancellation/) apenas após avaliar custo e compatibilidade. |
| 2 | Perfis de projeção | Texto prioriza resolução e poucos quadros. Filme mantém cadência e estéreo. Jogo prioriza movimento e atraso baixo. Configurar a negociação Opus por faixa, pois o ajuste de estéreo atual alcança também a voz. Testar Safari ↔ Chrome nos dois sentidos. |
| 2 | Orçamento de upload | Somar o envio de todos os destinatários, reservar margem para voz e reduzir vídeo quando o emissor sofre. Hoje o painel do emissor usa só a primeira conexão como amostra. Mostrar total e pior receptor separadamente. |
| 3 | Salas maiores | Comparar a malha atual com [LiveKit SFU](https://docs.livekit.io/reference/internals/livekit-sfu/) e [simulcast](https://docs.livekit.io/transport/media/advanced/). Com vídeo a 6 Mb/s e quatro espectadores, o teto teórico é 24 Mb/s na origem antes de áudio e protocolos. Um servidor de encaminhamento pode reduzir esse custo no emissor, mas acrescenta infraestrutura e tráfego pago. Medir com 2, 4 e 8 participantes antes de migrar. |

## Verificação no Safari

Ajustei o tamanho da caixa da imagem para ficar estável durante a troca das poses e removi filtros aninhados no WebKit. Em WebKit automatizado e Chromium, os avatares de Otávio e Kellyson ocuparam caixas de 64 × 56 px no layout de referência. O recorte original não se repetiu no teste local. Ainda é preciso conferir no Safari real com projeção, escala Retina, chat aberto e troca entre janela e tela cheia.
