# Dados do Cineminha

## Como acompanhar o mês

Abra Clube da Pipoca → Dados. O painel soma o cabeçalho X-Cine-Redis das respostas lidas pelas funções api e apiStatus neste navegador desde a atualização. Armazena só o mês UTC e números por grupo no armazenamento local, sem criar chaves no Redis. O total é do navegador, inclusive se trocar de conta. Limpar os dados do site zera o contador.

O painel mede tentativas de chamar o cliente Redis no servidor. Não inclui respostas perdidas, imagens carregadas diretamente, saída via beacon, outras pessoas ou outros dispositivos. Um script EVAL aparece como uma chamada externa. Abas simultâneas podem perder incrementos locais. Para conferir uso mensal real, consulte o gráfico de comandos do banco ativo no Upstash. O campo total_commands_processed do INFO não identifica o ciclo de faturamento.

## Como estimar

Para cada grupo, multiplique comandos por ação, ações por hora e horas por pessoa. Some as pessoas e compare com a cota do plano. O teste em tests/dados.mjs usa Redis em memória.

| Ação | Chamadas externas esperadas |
| --- | --- |
| Presença com diário, estável | 5 por renovação, mais uma expiração aproximadamente a cada 10 minutos |
| Projeção ou mesa de jogo | mais 2 por título ou jogo ativo em cada renovação do participante |
| Lista de salas | 1 mais uma leitura por sala e uma por sala ocupada. Zero quando a instância reutiliza o cache |
| Consulta de novas mensagens | 1 por consulta. Nos canais de texto, o intervalo vai de 5 para 15 segundos depois de quatro respostas vazias e para 30 segundos quando oculto. A conversa da call usa a rede direta e consulta o servidor quando há pessoas sem ligação direta |
| Histórico do chat | 1 se vazio, 2 com reações dos IDs exibidos |
| Mensagem comum | 1 até 500 mensagens, depois 2 para cortar o excesso |
| Leitura do Clube | 2, incluindo validação da conta |
| Atualização do Clube | 3 sem disputa, com nova tentativa em caso de concorrência |
| Avaliar episódio no diário | 3 sem disputa, fora o eventual registro no Clube |
| Histórico de séries | índice de chamadas, diários fora do cache e notas por série. Diários recentes ficam em memória por 15 segundos, antigos por até 5 minutos na mesma instância |

Com LiveKit conectado, a renovação é a cada 30 segundos. Sem ele, inclusive em Só jogar, é a cada 15 segundos. Para cinco pessoas por três horas, com todas no LiveKit, a base passa de 21.600 para 9.000 chamadas. A estimativa não inclui entradas, expiração, eventos, jogos, projeções e demais rotas. O ganho depende de cada sessão.

## O que fica guardado

- **Presença** — O LiveKit recebe o nome de exibição e a chave pública do perfil. Os eventos atualizam a sala atual. A identidade de transporte é aleatória. A conta, sua senha e o token de login não são enviados nos metadados. O Redis mantém presença para os outros canais e a conexão direta. Uma pessoa deixa de ser exibida pelo servidor após 75 segundos com LiveKit ou 45 segundos sem ele. O hash da sala expira uma hora após sua última renovação. Comandos administrativos podem levar até a próxima renovação.
- **Diagnóstico** — A presença pode incluir estado técnico de conexão. O buffer de eventos da sala mantém até 400 eventos por até dois dias desde a última gravação. O registro geral de diagnóstico mantém até 300 entradas.
- **Diário compartilhado** — O hash da chamada dura 180 dias. Guarda participantes, jogos, intervalos, títulos de projeção, metadados disponíveis e notas. O título pode vir do arquivo. O tempo de projeção é estimado pelo intervalo das atualizações e pode incluir pausas. Não prova que alguém assistiu. O índice de chamadas, sessões planejadas e notas por série não têm a mesma expiração. Episódios novos são separados pelo título da série, temporada e episódio. Homônimos podem coincidir. Registros antigos já sobrescritos não são reconstruídos.
- **Clube** — Cada conta mantém saldo, compras, itens equipados, troféus, estatísticas, parceiros, os últimos 500 IDs de partida e até 1.500 identificadores de eventos de cinema. O Clube usa hashes por pessoa para o título e episódio, sem salvar títulos nesse registro. Isso não anonimiza o diário compartilhado. Cinco minutos ativos em primeiro plano dão crédito por filme ou episódio identificado. Nota, projeção e visualização contam separadamente. O contador de séries distintas usa até 100 identificadores.
- **Partidas** — Os jogos comunicam o resultado ao cliente e o servidor valida o tipo, aplica as regras do Clube e evita repetições recentes. Não é uma validação independente do placar. O Impostor registra rodadas. Uma Palavra considera vitória coletiva acima de metade das cartas. Os 30 resultados mais recentes guardam jogo, resultado e horário de registro, sem reconstruir o passado nem reajustar troféus. O painel mostra os seis últimos.
- **Chat** — Até 500 mensagens por conversa. A abertura carrega até 80, e a busca é local. O registro inclui autor, horário e, quando enviados, resposta, texto, enquete, mídia e marca de tempo. Reações ficam em um hash separado e podem permanecer após o corte das mensagens antigas. Imagens enviadas expiram em 60 dias. Memes adicionados à galeria não seguem esse prazo. Os rascunhos por conversa ficam em memória. Ao recarregar, a conversa da sala pode ser restaurada pelo armazenamento da aba.
- **Contas** — O login no Redis é renovado por 180 dias. Não há migração de contas nem novo serviço de armazenamento.

## Admin → Consumo da turma

A medição da turma fica no servidor e usa o mês UTC. O acesso aos totais e à correção exige a senha de admin. O site envia apenas a faixa de alerta a quem participa. Não é necessário deixar um computador específico ligado.

- Uma chamada EVAL adicional por resposta que usou Redis soma as operações externas da API, incluindo a própria medição. O quadro anterior descreve os comandos de negócio antes desse acréscimo. Num intervalo de 30 s, a base de 5 passa a 6, ou cerca de 720 por hora, fora expirações e operações adicionais. A contagem não mede outros clientes do banco, operações internas, nem medições que falharam. O tráfego é estimado pelo tamanho da carga JSON. O espaço atual vem do INFO e não é uma franquia mensal.
- A sala mede segundos conectados no LiveKit e bytes recebidos das faixas WebRTC. As amostras vão junto com a presença e na saída. Um recibo assinado pelo servidor vincula a amostra a uma conexão. A soma usa o maior acumulado por conexão, inclusive se a saída chegar em duplicidade. A chave do mês contém números e IDs aleatórios, expira em 40 dias desde a criação e não guarda áudio ou nomes. Pausas do navegador, pacotes de controle, encerramentos abruptos e arredondamento do provedor podem alterar o saldo real. Não é auditoria de faturamento.
- Para reconciliar com o provedor, informe em Atualizar com os totais oficiais o uso acumulado até agora. A diferença vira uma referência só para o mês atual. O contador continua somando novas operações. Campos vazios não alteram a referência.
- Os avisos aparecem a partir de 80% e 95% durante o uso. Em 100% do limite mensal medido, o site retorna à conexão direta. Se o Redis atingir a cota, a conversa entre pares fica temporária, preferências locais permanecem, novos resultados do Clube entram na fila local existente e recursos que dependem da conta podem ficar indisponíveis. A conexão entre pares depende das redes dos participantes. A perda de acesso ao Redis impede consultar o painel atualizado. Não há troca de plano automática.

## Conquistas da turma

A página de conquistas de cada jogo mostra quem da turma já ganhou cada uma. Para isso, `POST /api/conta` com `op: 'pipocas'` e pedido `turma` devolve, só para contas fixas, os identificadores das conquistas, o nível e o XP de cada pessoa. Saldo, compras e histórico de partidas não saem da conta de cada um. É uma leitura (`MGET`) por abertura do clube.
