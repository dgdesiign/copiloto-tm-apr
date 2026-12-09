# Copiloto TM · Análise Preliminar de Risco (PWA Mobile)

Aplicativo móvel offline-first para planejamento e revisão de Análise Preliminar de Risco (DC-85 / DC-83 / DC-82).

## Como Publicar pelo Celular (Sem Usar Computador ou Terminal)

### Passo 1: Criar o Repositório no GitHub pelo Celular
1. Descompacte o arquivo `copiloto-tm-apr.zip` no gerenciador de arquivos do seu celular.
2. Abra o navegador do celular e acesse `https://github.com/new`.
3. Em **Repository name**, digite `copiloto-tm-apr`, deixe em **Public** ou **Private** e toque em **Create repository**.
4. Na tela seguinte, toque no link **uploading an existing file**.
5. Selecione todos os arquivos e pastas extraídos do ZIP e toque em **Commit changes**.

### Passo 2: Publicar Gratuitamente na Vercel (Link do Aplicativo)
1. No navegador do celular, acesse `https://vercel.com` e entre com sua conta do GitHub (**Continue with GitHub**).
2. Toque em **Add New... > Project**.
3. Escolha o repositório `copiloto-tm-apr` e toque em **Deploy**.
4. Aguarde cerca de 40 segundos. A Vercel gerará o link oficial do aplicativo (ex.: `https://copiloto-tm-apr.vercel.app`).

### Passo 3: Instalar no Celular dos TMs (1 Toque)
1. Envie o link gerado pela Vercel no WhatsApp dos Treinadores de Manutenção (TMs).
2. Ao abrir o link no Chrome ou Safari, toque no menu do navegador e selecione **Adicionar à tela inicial** (ou **Instalar aplicativo**).
3. O ícone será criado na tela do celular e passará a funcionar **100% offline**, salvando todo o histórico localmente.

## Formulários Oficiais em PDF (Opcional)
Para preencher diretamente sobre o layout oficial da organização, adicione os arquivos limpos `DC-85.pdf` e `DC-83.pdf` dentro da pasta `public/templates/` no GitHub. Caso a pasta não contenha os arquivos, o aplicativo gera automaticamente um PDF A4 Paisagem completo com todas as colunas oficiais.
