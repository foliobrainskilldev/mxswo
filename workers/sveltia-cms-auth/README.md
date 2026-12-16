# Autenticação OAuth do Sveltia CMS no Cloudflare Workers

O Sveltia CMS grava alterações diretamente no GitHub via API. Para permitir o login com botão **"Entrar com GitHub"** no painel `/admin/`, utilize o Worker oficial [`sveltia/sveltia-cms-auth`](https://github.com/sveltia/sveltia-cms-auth) no Cloudflare Workers (plano gratuito atende com folga).

---

## Opção 1 (Recomendada para equipe): GitHub OAuth App + Cloudflare Worker

### Passo 1 — Criar o GitHub OAuth App
1. Acesse no GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Preencha os campos:
   - **Application name:** `CMS Guia Apuestas MX`
   - **Homepage URL:** `https://SEU-DOMINIO.mx`
   - **Authorization callback URL:** `https://SEU-WORKER.workers.dev/callback`
     *(substitua `SEU-WORKER.workers.dev` pela URL real que o Cloudflare atribuir ao seu Worker no Passo 2; você pode voltar aqui e editar se o subdomínio mudar).*
3. Clique em **Register application**.
4. Copie o **Client ID** e clique em **Generate a new client secret** para gerar e copiar o **Client Secret**.

### Passo 2 — Fazer deploy do `sveltia-cms-auth` no Cloudflare Workers
Em uma pasta temporária fora deste projeto, execute:

```bash
git clone https://github.com/sveltia/sveltia-cms-auth.git
cd sveltia-cms-auth
npm install
npx wrangler login