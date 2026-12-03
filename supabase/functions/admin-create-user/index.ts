import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function resposta(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function serializarUsuario(user) {
  const banidoAte = user?.banned_until ? new Date(user.banned_until).getTime() : 0;

  return {
    id: user.id,
    email: user.email,
    nome: user.user_metadata?.nome ?? '',
    role: user.app_metadata?.role ?? 'funcionario',
    ativo: !banidoAte || banidoAte <= Date.now(),
    created_at: user.created_at,
    last_sign_in_at: user.last_sign_in_at,
  };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return resposta({ error: 'Método não permitido.' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return resposta({ error: 'Configuração do servidor incompleta.' }, 500);
    }

    const authorization = request.headers.get('Authorization');
    if (!authorization) {
      return resposta({ error: 'Sessão não informada.' }, 401);
    }

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    const caller = callerData?.user;

    if (callerError || !caller) {
      return resposta({ error: 'Sessão inválida ou expirada.' }, 401);
    }

    const callerBanido =
      caller.banned_until && new Date(caller.banned_until).getTime() > Date.now();

    if (callerBanido) {
      return resposta({ error: 'Este acesso foi desativado.' }, 403);
    }

    if (caller.app_metadata?.role !== 'admin') {
      return resposta({ error: 'Apenas administradores podem gerenciar usuários.' }, 403);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const body = await request.json().catch(() => ({}));
    const action = body.action ?? 'create';

    if (action === 'list') {
      const { data, error } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });

      if (error) return resposta({ error: error.message }, 400);

      const users = (data?.users ?? [])
        .map(serializarUsuario)
        .sort((a, b) => {
          if (a.ativo !== b.ativo) return a.ativo ? -1 : 1;
          return String(a.nome || a.email).localeCompare(String(b.nome || b.email));
        });

      return resposta({ users });
    }

    if (action === 'setStatus') {
      const { userId, ativo } = body;

      if (!userId || typeof ativo !== 'boolean') {
        return resposta({ error: 'Dados para alterar o acesso são inválidos.' }, 400);
      }
      if (userId === caller.id && !ativo) {
        return resposta({ error: 'Você não pode desativar o seu próprio acesso.' }, 400);
      }

      const { data, error } = await adminClient.auth.admin.updateUserById(userId, {
        ban_duration: ativo ? 'none' : '876000h',
      });

      if (error) return resposta({ error: error.message }, 400);

      return resposta({ user: serializarUsuario(data.user) });
    }

    if (action !== 'create') {
      return resposta({ error: 'Ação inválida.' }, 400);
    }

    const { nome, email, senha, role } = body;
    const nomeLimpo = String(nome ?? '').trim();
    const emailLimpo = String(email ?? '').trim().toLowerCase();
    const roleFinal = role === 'admin' ? 'admin' : 'funcionario';

    if (nomeLimpo.length < 2) {
      return resposta({ error: 'Informe o nome completo.' }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      return resposta({ error: 'Informe um e-mail válido.' }, 400);
    }
    if (typeof senha !== 'string' || senha.length < 8) {
      return resposta({ error: 'A senha deve ter pelo menos 8 caracteres.' }, 400);
    }

    const { data, error } = await adminClient.auth.admin.createUser({
      email: emailLimpo,
      password: senha,
      email_confirm: true,
      app_metadata: { role: roleFinal },
      user_metadata: { nome: nomeLimpo },
    });

    if (error) {
      const mensagem = error.message.includes('already been registered')
        ? 'Já existe um usuário cadastrado com este e-mail.'
        : error.message;
      return resposta({ error: mensagem }, 400);
    }

    return resposta({ user: serializarUsuario(data.user) }, 201);
  } catch {
    return resposta({ error: 'Erro interno ao processar usuários.' }, 500);
  }
});