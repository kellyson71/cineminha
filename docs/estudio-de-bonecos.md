# Estúdio de bonecos

Na sala, clique na sua poltrona e em **Editar boneco**. Também dá para abrir pelo menu do perfil ou em **Configurações → Sala**.

- Escolha um objeto e arraste até o punho. Ajuste tamanho, inclinação e tom da mão. **Salvar na sala** grava o encaixe e o modo do seu perfil. A turma recebe os parâmetros junto com a presença.
- **Automático** usa o celular ao digitar ou esconder a aba, o controle nos jogos e a pipoca ao assistir. O lanche equipado também aparece no automático. **Mãos livres** retira o objeto habitual. Palmas, reação de pipoca e ausência têm prioridade.
- Ao testar outro perfil, o ajuste só vale para a exportação. Os arquivos importados ficam na memória desta janela. A turma não recebe imagens enviadas pelo editor.
- **Baixar PNG** exporta um quadro. **Baixar turma** aplica o mesmo objeto a cada pessoa da lista. **Todas as poses** aplica os objetos ao boneco selecionado. As folhas têm até quatro colunas de 440 × 440 px por quadro e fundo transparente.
- **Baixar encaixes** guarda o mapa dos ajustes. Para fixar um ajuste padrão, copie os valores do perfil para o campo `mao` em `public/config.js`. O ajuste pessoal salvo tem precedência.

## Cadastrar uma pessoa

Use uma arte em PNG ou WebP com transparência, sentada em três quartos de costas e com a mão direita no apoio. A imagem deve ocupar quase toda a altura. Em `public/config.js`, adicione a pessoa com `id`, `nome`, `foto`, `cor` e `boneco`. A pasta `poses` é opcional. Os perfis antigos ainda usam as artes de palmas e sono quando disponíveis. As cenas de cartas usam uma pose de corpo diferente.

## Cadastrar um objeto para todos

Em **Importar e exportar sprites**, teste o arquivo em **Importar objeto** e confira a folha da turma. Para incorporá-lo ao catálogo permanente, salve o arquivo transparente em `public/assets/` e adicione uma entrada a `objetosExtras` em `public/objetos.js` conforme o exemplo no arquivo.

O tamanho é uma porcentagem da altura do boneco. O ângulo é medido em graus. O par `pega` indica onde a mão deve segurar a imagem, em frações da largura e altura a partir do canto superior esquerdo. Um único objeto atende às bases antigas e futuras.
