import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import InstallPwaButton from '../components/pwa/InstallPwaButton';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import {
  atualizarStatusOrdemServico,
  listarOrdensPatio,
  obterResumoPatioAdmin,
} from '../services/ordensServicoService';
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../utils/formatters';
import { STATUS_OS_MAP } from '../utils/osConstants';
import { hasPermission, PERMISSIONS, ROLE_LABELS, ROLES } from '../utils/permissions';

const COLUNAS = [
  {
    id: 'entrada',
    titulo: 'Entrada',
    descricao: 'Aguardando início',
    borda: 'border-t-sky-500',
    acao: { label: 'Iniciar execução', status: 'execucao' },
  },
  {
    id: 'execucao',
    titulo: 'Em Execução',
    descricao: 'Em reparo ou pintura',
    borda: 'border-t-amber-500',
    acao: { label: 'Marcar como pronto', status: 'pronto' },
  },
  {
    id: 'pronto',
    titulo: 'Pronto',
    descricao: 'Aguardando retirada',
    borda: 'border-t-emerald-500',
    acao: { label: 'Registrar entrega', status: 'entregue' },
  },
  {
    id: 'entregue',
    titulo: 'Entregue',
    descricao: 'Entregas recentes',
    borda: 'border-t-slate-400',
    acao: { label: 'Reabrir em execução', status: 'execucao' },
  },
];

function CartaoOS({ os, coluna, isAdmin, atualizando, onMudarStatus }) {
  const status = STATUS_OS_MAP[os.status] ?? STATUS_OS_MAP.entrada;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/os/${os.id}`}
          className="text-base font-extrabold uppercase tracking-wide text-slate-900 hover:text-brand-600"
        >
          {os.veiculo?.placa ? formatarPlaca(os.veiculo.placa) : 'Sem placa'}
        </Link>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${status.className}`}>
          {status.label}
        </span>
      </div>

      <p className="mt-2 text-sm font-semibold text-slate-700">
        {os.veiculo?.cliente?.nome || 'Cliente não localizado'}
      </p>
      <p className="text-xs text-slate-500">{os.veiculo?.marca_modelo || 'Veículo'}</p>
      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
        {os.descricao_servico}
      </p>

      <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="text-[10px] text-slate-400">
          Atualizada em {formatarDataHora(os.updated_at)}
        </span>
        {isAdmin && (
          <span className="text-xs font-extrabold text-slate-800">
            {formatarMoeda(os.valor_total)}
          </span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <button
          type="button"
          onClick={() => onMudarStatus(os, coluna.acao.status)}
          disabled={atualizando}
          className="btn-primary min-h-11 px-3 text-xs"
        >
          {atualizando ? 'Atualizando…' : coluna.acao.label}
        </button>
        <Link to={`/os/${os.id}`} className="btn-secondary min-h-11 px-3 text-xs">
          Abrir
        </Link>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { user, role, signOut } = useAuth();
  const isAdmin = role === ROLES.ADMIN;

  const [ordens, setOrdens] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [filtro, setFiltro] = useState('');
  const [atualizandoId, setAtualizandoId] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');

    try {
      const [lista, resumoAdmin] = await Promise.all([
        listarOrdensPatio(isAdmin),
        isAdmin ? obterResumoPatioAdmin() : Promise.resolve(null),
      ]);

      setOrdens(lista);
      setResumo(resumoAdmin);
    } catch {
      setErro(
        'Não foi possível carregar o pátio. Execute o arquivo supabase/sql/00_setup_completo.sql no SQL Editor do Supabase para criar as tabelas, permissões e buckets.',
      );
    } finally {
      setCarregando(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const ordensFiltradas = useMemo(() => {
    const termo = filtro.trim().toLowerCase();
    if (!termo) return ordens;

    return ordens.filter((os) =>
      [
        os.veiculo?.placa,
        os.veiculo?.cliente?.nome,
        os.veiculo?.marca_modelo,
      ].some((campo) => campo?.toLowerCase().includes(termo)),
    );
  }, [filtro, ordens]);

  const ordensPorStatus = useMemo(
    () =>
      Object.fromEntries(
        COLUNAS.map((coluna) => [
          coluna.id,
          ordensFiltradas.filter((os) => os.status === coluna.id),
        ]),
      ),
    [ordensFiltradas],
  );

  async function mudarStatus(os, novoStatus) {
    if (novoStatus === os.status) return;

    if (
      novoStatus === 'entregue' &&
      !window.confirm('Confirmar a entrega do veículo ao cliente?')
    ) {
      return;
    }

    setAtualizandoId(os.id);
    setErro('');
    setMensagem('');

    try {
      await atualizarStatusOrdemServico({ id: os.id, status: novoStatus });
      const agora = new Date().toISOString();

      setOrdens((atuais) =>
        atuais.map((item) =>
          item.id === os.id
            ? {
                ...item,
                status: novoStatus,
                data_saida: novoStatus === 'entregue' ? agora : null,
                updated_at: agora,
              }
            : item,
        ),
      );
      setMensagem(
        `OS #${os.id.slice(0, 8)} movida para ${STATUS_OS_MAP[novoStatus]?.label ?? novoStatus}.`,
      );

      if (isAdmin) {
        try {
          setResumo(await obterResumoPatioAdmin());
        } catch {
          // O status já foi atualizado; o resumo será recarregado na próxima visita.
        }
      }
    } catch {
      setErro('Não foi possível alterar o status. Tente novamente.');
    } finally {
      setAtualizandoId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/" aria-label="Pátio da oficina">
              <Logo />
            </Link>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <InstallPwaButton />
              <div className="hidden text-right sm:block">
                <p className="max-w-48 truncate text-sm font-semibold text-slate-800">
                  {user?.user_metadata?.nome || user?.email}
                </p>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isAdmin ? 'bg-orange-100 text-orange-700' : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  {ROLE_LABELS[role] || 'Perfil não configurado'}
                </span>
              </div>
              <button type="button" onClick={signOut} className="btn-secondary">
                Sair
              </button>
            </div>
          </div>

          <nav className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <Link
              to="/"
              className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white"
            >
              Pátio
            </Link>
            <Link
              to="/os"
              className="shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Ordens de serviço
            </Link>
            {hasPermission(role, PERMISSIONS.USUARIOS_CRIAR) && (
              <Link
                to="/equipe"
                className="shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Equipe
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-brand-600">Dashboard principal</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Pátio da oficina
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Acompanhe os veículos e mova as OS conforme o trabalho avança.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {hasPermission(role, PERMISSIONS.OS_CRIAR) && (
              <Link to="/os/nova" className="btn-primary min-h-12 px-6 text-base">
                <span className="text-xl leading-none">+</span>
                Nova OS
              </Link>
            )}
            <Link to="/os" className="btn-secondary min-h-12 px-6">
              Lista completa
            </Link>
          </div>
        </div>

        {isAdmin && (
          <section className="mt-6 grid gap-4 sm:grid-cols-2">
            <article className="relative overflow-hidden rounded-2xl bg-slate-900 p-5 text-white shadow-sm sm:p-6">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-500/20 blur-2xl" />
              <div className="relative">
                <p className="text-sm font-medium text-slate-300">Faturamento no mês</p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight">
                  {resumo ? formatarMoeda(resumo.faturamentoMes) : '—'}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Soma das OS entregues com saída no mês atual.
                </p>
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-sm font-medium text-slate-500">Carros no pátio</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                {resumo ? resumo.carrosPatio : '—'}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Veículos distintos em entrada, execução ou pronto.
              </p>
            </article>
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <label htmlFor="filtro-patio" className="label">
            Filtro rápido
          </label>
          <div className="relative">
            <input
              id="filtro-patio"
              value={filtro}
              onChange={(event) => setFiltro(event.target.value)}
              className="input bg-slate-50 pr-12"
              placeholder="Digite a placa ou o nome do cliente"
              inputMode="search"
            />
            {filtro && (
              <button
                type="button"
                onClick={() => setFiltro('')}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-xl text-slate-400"
                aria-label="Limpar filtro"
              >
                ×
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {ordensFiltradas.length} {ordensFiltradas.length === 1 ? 'OS exibida' : 'OS exibidas'}
          </p>
        </section>

        {mensagem && (
          <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {mensagem}
          </div>
        )}

        {erro && (
          <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {erro}
            <button type="button" onClick={carregar} className="ml-2 font-bold underline">
              Tentar novamente
            </button>
          </div>
        )}

        {carregando ? (
          <div className="flex justify-center py-20">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-brand-500" />
          </div>
        ) : (
          <section className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
            {COLUNAS.map((coluna) => {
              const lista = ordensPorStatus[coluna.id] ?? [];

              return (
                <div
                  key={coluna.id}
                  className={`rounded-2xl border border-slate-200 border-t-4 bg-slate-50 ${coluna.borda}`}
                >
                  <header className="flex items-start justify-between gap-3 p-4">
                    <div>
                      <h2 className="font-extrabold text-slate-900">{coluna.titulo}</h2>
                      <p className="mt-0.5 text-xs text-slate-500">{coluna.descricao}</p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-slate-600 shadow-sm">
                      {lista.length}
                    </span>
                  </header>

                  <div className="space-y-3 p-3 pt-0">
                    {lista.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-400">
                        Nenhuma OS nesta etapa.
                      </p>
                    ) : (
                      lista.map((os) => (
                        <CartaoOS
                          key={os.id}
                          os={os}
                          coluna={coluna}
                          isAdmin={isAdmin}
                          atualizando={atualizandoId === os.id}
                          onMudarStatus={mudarStatus}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}