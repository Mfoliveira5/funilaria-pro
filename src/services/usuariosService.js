import { supabase } from './supabaseClient';

async function invocarAdmin(body) {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body,
  });

  if (error) {
    let mensagem = 'Não foi possível processar a solicitação de usuários.';

    try {
      const resposta = await error.context?.json();
      mensagem = resposta?.error || mensagem;
    } catch {
      // Mantém a mensagem padrão quando a resposta não for JSON.
    }

    throw new Error(mensagem);
  }

  if (data?.error) throw new Error(data.error);
  return data;
}

export async function criarUsuario(dados) {
  const data = await invocarAdmin({ ...dados, action: 'create' });
  return data.user;
}

export async function listarUsuarios() {
  const data = await invocarAdmin({ action: 'list' });
  return data.users ?? [];
}

export async function alterarStatusUsuario({ userId, ativo }) {
  const data = await invocarAdmin({ action: 'setStatus', userId, ativo });
  return data.user;
}