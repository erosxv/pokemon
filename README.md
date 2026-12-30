# PokeGrid Seguro

Fork do [PokeGrid Ultra-Light](https://github.com/HugoGsilva/pokemon), de HugoGsilva. Abre até 4 contas do **Poke Idle World** (`https://poke.idleworld.online`) e uma live da Twitch em segundo plano, numa janela só, no Windows.

Projeto independente, sem ligação com o Poke Idle World ou a Twitch.

> **Atenção:** as [regras do jogo](https://poke.idleworld.online/rules) proíbem programas sem permissão da equipe. Peça autorização antes de usar. Nenhuma mudança deste fork elimina o risco de punição.

## O que mudou em relação ao original

| Original | Este fork |
| --- | --- |
| Entrava na primeira live de *Pokémon Community Game*, que é outro jogo | Abre só os canais que você cadastrar |
| Coletava pontos e drops sempre | Coleta opcional, **desligada por padrão** |
| Bloqueava anúncios da Twitch | Não bloqueia nem esconde anúncios |
| Encolhia o player para 1x1 pixel | A página fica em tamanho normal, fora da área visível |
| Oferecia guardar usuário e senha | Não pede nem guarda senhas |
| Desligava o SmartScreen e atualizações de componentes do WebView2 | Mantém os dois ligados |
| Sem limite de navegação | A janela da Twitch não sai de `twitch.tv`; o jogo só navega por HTTPS |

## Como usar

1. Entre na sua conta em cada quadro do jogo que for usar.
2. Clique em **Live da Twitch** e faça login na Twitch.
3. No jogo, veja quais são os canais oficiais no bônus de lives.
4. Em **Configurar lives**, cole esses canais, um por linha, e salve.
5. Clique de novo em **Live da Twitch** para deixá-la em segundo plano.

O app abre o primeiro canal da lista. Se ele estiver offline, tenta o próximo. É uma live por vez, sem som em segundo plano, e só canais da Twitch.

A coleta automática fica na mesma tela. Automatizar cliques pode contrariar os termos da Twitch.

## Compilar

**Pelo GitHub:** aba **Actions** > **Compilar para Windows** > **Run workflow**. Baixe o instalador em *Artifacts*. Ele não tem assinatura digital, então o Windows pode exibir um aviso.

**No PC:** com Node.js 22 e Rust instalados, `npm ci` e `npm run tauri build`.

## Limitações conhecidas

- O autor original relatou que os anúncios da Twitch acumulavam memória até travar a página. Como eles não são mais bloqueados, o app recarrega a live se a memória da página passar de 1 GB.
- A coleta depende do layout atual do site da Twitch e pode parar de funcionar se ele mudar.
