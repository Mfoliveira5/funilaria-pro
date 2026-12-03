# Funilaria Pro — PWA

Base inicial do sistema de gestão para funilaria e pintura, com React, Tailwind CSS, Supabase Auth, PostgreSQL, Storage e controle de acesso para Administrador e Funcionário.

## Estrutura

```text
├── public/
│   ├── icons/                 # Ícones PNG/SVG do PWA
│   ├── manifest.json          # Configuração de instalação
│   └── sw.js                  # Service worker (cache somente do app)
├── src/
│   ├── components/
│   │   ├── auth/              # Rotas e conteúdo protegidos por permissão
│   │   ├── os/                # Busca, checklists, fotos, cupom e nota
│   │   ├── pwa/               # Botão/ajuda de instalação
│   │   └── ui/                # Logo e componentes visuais
│   ├── config/empresa.js      # Dados do cabeçalho do cupom
│   ├── hooks/
│   │   ├── useAuth.jsx        # Sessão, login, logout e perfil
│   │   └── usePwaInstall.js   # Evento de instalação do PWA
│   ├── pages/
│   │   ├── ordens/            # Listagem, abertura, edição e finalização
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Usuarios.jsx
│   │   └── AcessoNegado.jsx
│   ├── routes/AppRoutes.jsx
│   ├── services/
│   │   ├── supabaseClient.js
│   │   ├── authService.js
│   │   ├── imageCompression.js
│   │   ├── ordensServicoService.js
│   │   ├── thermalPrinterService.js
│   │   └── usuariosService.js
│   ├── utils/
│   │   ├── formatters.js
│   │   ├── osComunicacao.js
│   │   ├── osConstants.js
│   │   ├── osNormalizadores.js
│   │   └── permissions.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
└── supabase/
    ├── functions/admin-create-user/index.ts
    └── sql/
        └── 00_setup_completo.sql   # Execute este arquivo ÚNICO no SQL Editor
```

## 1. Executar o frontend

```bash
npm install
npm run dev
```

Para gerar e testar a versão de produção do PWA:

```bash
npm run build
npm run preview
```

O arquivo `.env` já contém a URL e a chave pública informadas. A URL foi normalizada para `https://vgwscnumtcbggkfiwpdr.supabase.co`, pois o Supabase JS não deve receber o sufixo `/rest/v1/`.

> A chave `anon`/`publishable` pode ser usada no navegador. Nunca coloque uma chave `service_role` no `.env` do frontend.

## 2. Configurar o banco de dados (OBRIGATÓRIO antes do primeiro uso)

Antes de fazer login, abra o painel do Supabase → **SQL Editor** → **New Query**, cole TODO o conteúdo do arquivo `supabase/sql/00_setup_completo.sql` e clique em **Run**.

Esse arquivo cria:
- Tabelas (`clientes`, `veiculos`, `ordens_servico`, `os_fotos`)
- Índices e triggers
- Funções de permissão
- Row Level Security (RLS)
- View operacional para funcionários
- Buckets de Storage (`os-fotos`, `os-documentos`)
- Políticas de acesso ao Storage

Sem esse SQL, o sistema não consegue carregar o pátio nem cadastrar OS.

## 3. Criar usuários e definir administrador

O sistema foi simplificado para funcionar sem telas extras de configuração inicial ou comandos de terminal.

1. No painel do Supabase, acesse **Authentication > Users**.
2. Crie os usuários com e-mail e senha.
3. Qualquer usuário criado já consegue entrar no sistema e usar as funções operacionais.
4. Para transformar um usuário em administrador, execute no **SQL Editor**:

```sql
UPDATE auth.users
SET raw_app_meta_data =
  COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
WHERE email = 'admin@suaoficina.com.br';
```

Se nenhum papel for definido em `app_metadata.role`, o sistema trata o usuário como funcionário automaticamente. O papel fica em `app_metadata`, e não em `user_metadata`, porque o usuário não pode alterar os próprios privilégios. Depois de mudar um papel, peça para sair e entrar novamente para renovar o token.

## 4. Publicar/atualizar a função de usuários

A criação, a listagem e a desativação de usuários exigem privilégios administrativos e não podem ser feitas com segurança apenas pelo navegador. A Edge Function valida o token do solicitante, confere se ele é administrador e só então usa a `service_role` no servidor. O nome `admin-create-user` foi mantido por compatibilidade, mas a função também atende às ações de listagem e ativação/desativação.

Com a CLI do Supabase:

```bash
npx supabase login
npx supabase link --project-ref vgwscnumtcbggkfiwpdr
npx supabase functions deploy admin-create-user
```

O `config.toml` desativa apenas a verificação automática do gateway para permitir o preflight CORS. A função continua protegida: ela valida o token com `auth.getUser()` e exige `app_metadata.role = "admin"` antes de qualquer operação.

Depois de atualizar o código da função, execute novamente o comando de deploy. A desativação usa o bloqueio do Supabase Auth (`ban_duration`): novos logins são impedidos imediatamente.

Para bloquear também as chamadas ao banco e ao Storage feitas com tokens de sessões antigas, execute `supabase/sql/03_bloqueio_usuarios.sql`. Sem esse script, uma sessão já aberta pode continuar operando até a expiração natural do JWT.

## 5. Segurança aplicada no banco

O script SQL incluído:

- ativa RLS em `clientes`, `veiculos`, `ordens_servico` e `os_fotos`;
- permite operação cotidiana a qualquer usuário autenticado;
- trata usuários sem papel definido como funcionários, para não travar o login;
- restringe exclusões e gerenciamento de equipe ao administrador;
- cria os buckets privados e suas políticas;
- impede que não administradores alterem `valor_total`;
- permite ao funcionário consultar somente a view `ordens_servico_operacional`, que não contém `valor_total`;
- permite ao administrador consultar `ordens_servico` completa.

Nos próximos módulos, o frontend deverá usar:

```js
// Administrador: tabela completa, incluindo valor_total.
supabase.from('ordens_servico').select('*');

// Funcionário: view operacional, sem valor_total.
supabase.from('ordens_servico_operacional').select('*');
```

As permissões visuais ficam centralizadas em `src/utils/permissions.js`. Elas melhoram a experiência, mas a barreira efetiva de segurança é o RLS.

## 6. Instalação como PWA

O projeto já possui `manifest.json`, ícones de 192/512 px, ícone maskable e service worker. O service worker é registrado somente no build de produção e não armazena respostas do Supabase.

- **Chrome/Edge no PC ou Android:** use o botão/ícone de instalação na barra de endereço.
- **iPhone/iPad:** Compartilhar → Adicionar à Tela de Início.
- A instalação exige HTTPS em produção; `localhost` é aceito durante o desenvolvimento.

## Módulo de Ordem de Serviço

Rotas disponíveis:

- `/os` — lista as últimas OS, com busca e filtro por status;
- `/os/nova` — abertura de OS;
- `/os/:id` — visualização, finalização, comunicação, impressão e nota;
- `/os/:id/editar` — edição, checklists e fotos.

A tela de abertura/edição inclui:

- busca de cliente por nome/CPF/CNPJ e de veículo por placa;
- cadastro rápido de cliente e veículo sem sair da OS;
- diagrama superior com sete áreas clicáveis e quatro tipos de avaria;
- checklist de pertences, luz de injeção e combustível;
- fotos separadas em `entrada`, `saida` e `avaria`, por câmera ou galeria;
- compressão no navegador para JPEG, limite aproximado de 800 KB e 1600 px;
- descrição do serviço, status e observações internas;
- valor total somente para administradores.

### Formato dos JSONs

`checklist_avarias` é salvo como um array contendo apenas as peças avariadas:

```json
[
  { "peca": "capo", "avarias": ["amassado", "riscado"] },
  { "peca": "porta_motorista", "avarias": ["riscado"] }
]
```

`checklist_itens` usa as chaves:

```json
{
  "estepe": true,
  "macaco_chave_roda": true,
  "radio_multimidia": false,
  "luz_injecao_acesa": false,
  "nivel_combustivel": "1/2"
}
```

### Fotos e Storage

O campo `os_fotos.url_imagem` armazena o **caminho do objeto** dentro do bucket privado `os-fotos`, e não uma URL pública permanente. A aplicação gera URLs assinadas temporárias para exibir as imagens.

O envio ocorre ao salvar a OS. Se uma foto falhar, a OS permanece salva e a tela informa quantas imagens precisam ser selecionadas/enviadas novamente.

Nenhuma tabela ou coluna nova é necessária para este módulo. O SQL de RLS apresentado anteriormente já cria a view operacional e as políticas do bucket.

## Visualização, finalização e comunicação

A rota `/os/:id` apresenta a OS e concentra:

- avanço rápido para **Pronto** e **Entregue**;
- envio por WhatsApp com telefone normalizado para `wa.me/55...`;
- envio por e-mail com `mailto:`, assunto e corpo preenchidos;
- cupom não fiscal para papel de **58 mm ou 80 mm**;
- impressão direta por Web Bluetooth ou fallback para `window.print()`;
- aba **Dados para Nota MEI** quando a OS está `pronto` ou `entregue`.

O cabeçalho do cupom usa os dados de `src/config/empresa.js`. Preencha CNPJ, telefone e endereço nesse arquivo para personalizar a impressão.

### Impressão Bluetooth

A Web Bluetooth API funciona em navegadores compatíveis, com HTTPS e impressoras **Bluetooth Low Energy (BLE)** que exponham um serviço GATT gravável. Muitas impressoras térmicas usam Bluetooth clássico/SPP e não podem ser acessadas diretamente pelo navegador; nesse caso, use **Imprimir / salvar PDF**, a impressão do sistema ou o aplicativo do fabricante.

O serviço tenta localizar automaticamente um canal de escrita entre os serviços BLE mais usados por impressoras térmicas e envia comandos ESC/POS com corte parcial.

### Nota MEI e PDF

Por conter o valor do serviço, a aba de nota e o PDF são restritos ao administrador. O botão **Copiar Dados** copia CPF/CNPJ, descrição e valor formatado, e o link abre o Portal Nacional da NFS-e.

Para habilitar o bucket privado `os-documentos` e a proteção da coluna `nf_pdf_url`, execute também:

```text
supabase/sql/02_nf_documentos.sql
```

Esse script deve ser executado depois do `01_auth_perfis_rls.sql`.

A coluna `nf_pdf_url` guarda o caminho do objeto no bucket privado `os-documentos`; a tela gera um link assinado temporário para abrir o PDF.

## Pátio e gerenciamento de equipe

A rota `/` é o **Dashboard Principal (Pátio)**:

- colunas para `Entrada`, `Em Execução`, `Pronto` e `Entregue`;
- filtro instantâneo por placa, cliente ou modelo;
- botão de avanço rápido em cada cartão;
- atualização do status e da data de saída pelo próprio pátio.

Para administradores, os cartões superiores mostram:

- **Faturamento no mês:** soma de `valor_total` das OS com status `entregue` e `data_saida` dentro do mês local atual;
- **Carros no pátio:** quantidade de veículos distintos com OS em `entrada`, `execucao` ou `pronto`.

A rota `/equipe` permite ao administrador:

- cadastrar nome, e-mail, senha temporária e perfil (`admin` ou `funcionario`);
- listar os acessos e consultar o último login;
- desativar ou reativar usuários.

A rota antiga `/usuarios` redireciona para `/equipe`.

## Perfis

| Recurso | Administrador | Funcionário |
|---|---:|---:|
| Abrir e editar OS | Sim | Sim |
| Preencher checklist e fotos | Sim | Sim |
| Visualizar valores | Sim | Não |
| Excluir registros | Sim | Não |
| Criar e desativar usuários | Sim | Não |
