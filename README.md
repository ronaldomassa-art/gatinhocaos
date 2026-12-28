<p align="center"><img src="icone-512.png" width="200" alt="Gatinho fugindo do guarda"></p>

# Gatinho do Caos

Jogo 3D de mundo aberto para celular. Você monta um gatinho, apronta pela Vila Bigode, foge dos guardas e abre um lugar novo a cada missão. São 12 missões com final, 7 fugas diferentes da cadeia e 5 jogos salvos.

## Como publicar no GitHub

1. Entre em [github.com](https://github.com) e crie um repositório novo (**New repository**). Nome sugerido: `gatinho-do-caos`. Deixe como **Public**.
2. Abra **Add file → Upload files**, selecione todos os arquivos deste pacote e envie. Não há pastas: tudo fica na raiz mesmo. Se preferir, envie só o `index.html`, que já traz o jogo inteiro.
3. Toque em **Commit changes**.
4. Vá em **Settings → Pages**. Em **Branch**, escolha `main` e `/ (root)` e toque em **Save**.
5. Espere um ou dois minutos. O jogo fica em `https://SEU-USUARIO.github.io/gatinho-do-caos/`.

Para atualizar, envie os arquivos novos por cima dos antigos.

## Tela cheia de verdade

Abra o link no celular e use **Adicionar à tela de início**. O jogo ganha o ícone do gatinho e abre sem a barra do navegador, inclusive no iPhone.

## Bom saber

- O progresso fica salvo no próprio aparelho, naquele navegador. Limpar os dados do navegador apaga os jogos salvos.
- O jogo não pede cadastro, não tem anúncio e não envia dados para lugar nenhum.
- `index.html` já tem tudo dentro (código, letras e biblioteca 3D).

## Para quem quiser mexer no código

O código organizado está dentro de `codigo-fonte.zip` (não precisa descompactar no GitHub). É JavaScript puro, sem instalação. Para testar, sirva a pasta com qualquer servidor local (por exemplo, `python3 -m http.server`) e abra no navegador. O `index.html` da raiz é essa mesma versão, junta em um arquivo só.

Créditos das ferramentas usadas: [CREDITOS.md](CREDITOS.md).
