# Guia rápido para colocar online e testar no celular

Siga estes passos na ordem, uma única vez.

---

## ✅ Passo 0 — Confirmar no seu computador

Você precisa ter:
- Node.js instalado (versão 18+)
- Git instalado
- Uma conta no GitHub
- Uma conta na Vercel (gratuita)
- Acesso ao painel do Supabase do projeto

---

## ✅ Passo 1 — Aplicar o banco no Supabase

1. Abra o painel do Supabase → projeto **vgwscnumtcbggkfiwpdr**
2. Vá em **SQL Editor** → **New query**
3. Abra o arquivo `supabase/sql/00_setup_completo.sql` do projeto
4. Copie TODO o conteúdo e cole no editor
5. Clique em **Run**

Execute também para promover seu usuário a admin (troque o e-mail):

```sql
UPDATE auth.users
SET raw_app_meta_data =
  COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
WHERE email = 'seu-email@exemplo.com';
```

---

## ✅ Passo 2 — Publicar a Edge Function

Abra o terminal na pasta do projeto e rode:

```bash
npm install
npx supabase login
npx supabase link --project-ref vgwscnumtcbggkfiwpdr
npx supabase functions deploy admin-create-user
```

Quando pedir, use a senha do banco de dados do Supabase.

---

## ✅ Passo 3 — Subir o código para o GitHub

1. Crie um repositório novo no GitHub (ex: `funilaria-pro`)
2. Na pasta do projeto, abra o terminal e rode:

```bash
git init
git add .
git commit -m "Funilaria Pro - primeira versão"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/funilaria-pro.git
git push -u origin main
```

> Troque `SEU-USUARIO` pelo seu nome de usuário do GitHub.

---

## ✅ Passo 4 — Publicar na Vercel

1. Acesse [vercel.com](https://vercel.com) e entre com GitHub
2. Clique em **Add New... → Project**
3. Selecione o repositório `funilaria-pro`
4. Expanda **Environment Variables** e adicione estas 2 variáveis:

| Nome | Valor |
|---|---|
| `VITE_SUPABASE_URL` | `https://vgwscnumtcbggkfiwpdr.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_WwbG-8HcY1vTuphBr9Qcmw_i77zPebC` |

5. Clique em **Deploy**

Em 30–60 segundos ele te dá uma URL tipo:
`https://funilaria-pro-xxxx.vercel.app`

---

## ✅ Passo 5 — Liberar a URL no Supabase Auth

No painel do Supabase:

1. Vá em **Authentication → URL Configuration**
2. Na seção **Redirect URLs**, adicione:
   ```
   https://SEU-DOMINIO.vercel.app/**
   ```
3. Salve.

> Troque `SEU-DOMINIO` pelo domínio real que a Vercel gerou.

---

## ✅ Passo 6 — Testar no celular

1. Abra o Chrome/Safari no celular
2. Acesse a URL da Vercel
3. Faça login
4. (Opcional) Para instalar como app:
   - **Android/Chrome**: menu ⋮ → Instalar aplicativo
   - **iPhone/Safari**: botão Compartilhar → Adicionar à Tela de Início

---

## 📱 Arquivos já prontos no projeto

- `vercel.json` — configura SPA routing (todas rotas funcionam após refresh)
- `.env.example` — exemplo das variáveis de ambiente
- `supabase/sql/00_setup_completo.sql` — SQL único para criar tudo
- `public/manifest.json` + ícones — PWA pronto para instalar
- `supabase/config.toml` — CORS da Edge Function já configurado

---

## 🚀 Atualizar o sistema depois

Depois, para mandar uma nova versão:

```bash
git add .
git commit -m "Descrição da alteração"
git push
```

A Vercel detecta automaticamente e publica a nova versão.

---

## ❌ Problemas comuns

| Problema | Causa | Solução |
|---|---|---|
| "Não foi possível carregar o pátio" | SQL não foi executado | Rodar `00_setup_completo.sql` no SQL Editor |
| Tela de Equipe não carrega | Edge Function não foi deployada | Rodar `npx supabase functions deploy admin-create-user` |
| Login volta para tela de login | URL não está nos Redirect URLs | Adicionar domínio da Vercel no Supabase Auth |
| PWA não atualiza | Cache do service worker | Desinstalar e reinstalar o app |
