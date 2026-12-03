import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RoleGate from '../components/auth/RoleGate';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import {
  alterarStatusUsuario,
  criarUsuario,
  listarUsuarios,
} from '../services/usuariosService';
import { formatarDataHora } from '../utils/formatters';
import {
  normalizeRole,
  PERMISSIONS,
  ROLE_LABELS,
  ROLES,
} from '../utils/permissions';
import AcessoNegado from './AcessoNegado';

const estadoInicial = {
  nome: '',
  email: '',
  senha: '',
  role: ROLES.FUNCIONARIO,
};

function iniciais(nome, email) {
  const texto = nome?.trim() || email || '?';
  return texto
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase();
}

function GerenciamentoEquipe() {
  const { user } = useAuth();
  const [formulario, setFormulario] = useState(estadoInicial);
  const [usuarios, setUsuarios] = useState([]);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroFormulario, setErroFormulario] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [acaoUserId, setAcaoUserId] = useState(null);

  const carregarUsuarios = useCallback(async () => {
    setCarregandoLista(true);
    setErroLista('');

    try {
      const dados = await listarUsuarios();
      setUsuarios(dados);
    } catch (error) {
      setErroLista(
        `${error.message} Confira se a Edge Function admin-create-user foi atualizada e publicada.`,
      );
    } finally {
      setCarregandoLista(false);
    }
  }, []);

  useEffect(() => {
    carregarUsuarios();
  }, [carregarUsuarios]);

  function atualizarCampo(event) {
    const { name, value } = event.target;
    setFormulario((atual) => ({ ...atual, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErroFormulario('');
    setMensagem('');

    if (formulario.senha.length < 8) {
      setErroFormulario('A senha temporária deve ter pelo menos 8 caracteres.');
      return;
    }

    setEnviando(true);

    try {
      const criado = await criarUsuario(formulario);
      setMensagem(`Acesso de ${criado.email} criado com sucesso.`);
      setFormulario(estadoInicial);
      await carregarUsuarios();
    } catch (error) {
      setErroFormulario(error.message);
    } finally {
      setEnviando(false);
    }
  }

  async function alternarAcesso(usuario) {
    const desativando = usuario.ativo;
    const confirmacao = desativando
      ? `Desativar o acesso de ${usuario.nome || usuario.email}? O usuário não poderá mais entrar.`
      : `Reativar o acesso de ${usuario.nome || usuario.email}?`;

    if (!window.confirm(confirmacao)) return;

    setAcaoUserId(usuario.id);
    setMensagem('');
    setErroLista('');

    try {
      await alterarStatusUsuario({ userId: usuario.id, ativo: !usuario.ativo });
      setMensagem(
        desativando
          ? `Acesso de ${usuario.email} desativado.`
          : `Acesso de ${usuario.email} reativado.`,
      );
      await carregarUsuarios();
    } catch (error) {
      setErroLista(error.message);
    } finally {
      setAcaoUserId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/" aria-label="Ir para o pátio">
            <Logo />
          </Link>
          <Link to="/" className="btn-secondary">
            Voltar ao pátio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
        <div className="mb-7">
          <p className="text-sm font-semibold text-brand-600">Administração</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Gerenciamento de equipe
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Cadastre acessos e desative logins de antigos colaboradores.
          </p>
        </div>

        {mensagem && (
          <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {mensagem}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900">Novo acesso</h2>
            <p className="mt-1 text-sm text-slate-500">
              O usuário poderá entrar imediatamente com a senha temporária.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="nome" className="label">Nome completo</label>
                <input
                  id="nome"
                  name="nome"
                  required
                  value={formulario.nome}
                  onChange={atualizarCampo}
                  className="input"
                  placeholder="Nome do colaborador"
                  disabled={enviando}
                />
              </div>

              <div>
                <label htmlFor="email" className="label">E-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formulario.email}
                  onChange={atualizarCampo}
                  className="input"
                  placeholder="colaborador@oficina.com.br"
                  disabled={enviando}
                />
              </div>

              <div>
                <label htmlFor="senha" className="label">Senha temporária</label>
                <input
                  id="senha"
                  name="senha"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={formulario.senha}
                  onChange={atualizarCampo}
                  className="input"
                  placeholder="Mínimo de 8 caracteres"
                  disabled={enviando}
                />
              </div>

              <div>
                <label htmlFor="role" className="label">Nível de permissão</label>
                <select
                  id="role"
                  name="role"
                  value={formulario.role}
                  onChange={atualizarCampo}
                  className="input bg-white"
                  disabled={enviando}
                >
                  <option value={ROLES.FUNCIONARIO}>Funcionário</option>
                  <option value={ROLES.ADMIN}>Admin</option>
                </select>
              </div>

              {erroFormulario && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {erroFormulario}
                </div>
              )}

              <button type="submit" disabled={enviando} className="btn-primary min-h-12 w-full">
                {enviando ? 'Criando acesso…' : 'Cadastrar acesso'}
              </button>
            </form>
          </section>

          <section className="min-w-0">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Acessos cadastrados</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {usuarios.length} {usuarios.length === 1 ? 'usuário' : 'usuários'}
                </p>
              </div>
              <button
                type="button"
                onClick={carregarUsuarios}
                disabled={carregandoLista}
                className="btn-secondary"
              >
                Atualizar
              </button>
            </div>

            {erroLista && (
              <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700">
                {erroLista}
              </div>
            )}

            {carregandoLista ? (
              <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-16">
                <span className="h-9 w-9 animate-spin rounded-full border-4 border-slate-300 border-t-brand-500" />
              </div>
            ) : usuarios.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Nenhum usuário encontrado.
              </div>
            ) : (
              <ul className="space-y-3">
                {usuarios.map((usuario) => {
                  const ehUsuarioAtual = usuario.id === user?.id;
                  const perfil = normalizeRole(usuario.role);

                  return (
                    <li
                      key={usuario.id}
                      className={`rounded-2xl border bg-white p-4 shadow-sm sm:p-5 ${
                        usuario.ativo ? 'border-slate-200' : 'border-slate-200 opacity-70'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-extrabold text-white">
                          {iniciais(usuario.nome, usuario.email)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-extrabold text-slate-900">
                              {usuario.nome || 'Sem nome'}
                            </p>
                            {ehUsuarioAtual && (
                              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                                Você
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 break-all text-sm text-slate-500">{usuario.email}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            perfil === ROLES.ADMIN
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {ROLE_LABELS[perfil] || 'Sem perfil'}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            usuario.ativo
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {usuario.ativo ? 'Ativo' : 'Desativado'}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-1 text-xs text-slate-500 sm:grid-cols-2">
                        <p>Último acesso: {formatarDataHora(usuario.last_sign_in_at)}</p>
                        <p>Criado em: {formatarDataHora(usuario.created_at)}</p>
                      </div>

                      {!ehUsuarioAtual && (
                        <button
                          type="button"
                          onClick={() => alternarAcesso(usuario)}
                          disabled={acaoUserId === usuario.id}
                          className={`mt-4 min-h-11 w-full rounded-xl border px-4 py-2.5 text-sm font-bold transition disabled:opacity-60 ${
                            usuario.ativo
                              ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {acaoUserId === usuario.id
                            ? 'Atualizando…'
                            : usuario.ativo
                              ? 'Desativar acesso'
                              : 'Reativar acesso'}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              A desativação bloqueia novos logins. Execute o script 03_bloqueio_usuarios.sql
              para aplicar o bloqueio também às chamadas de sessões antigas.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function Usuarios() {
  return (
    <RoleGate permission={PERMISSIONS.USUARIOS_CRIAR} fallback={<AcessoNegado />}>
      <GerenciamentoEquipe />
    </RoleGate>
  );
}