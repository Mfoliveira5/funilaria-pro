import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../../components/ui/Logo';
import { useAuth } from '../../hooks/useAuth';
import { listarOrdensServico } from '../../services/ordensServicoService';
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../../utils/formatters';
import { STATUS_OS, STATUS_OS_MAP } from '../../utils/osConstants';
import { ROLES } from '../../utils/permissions';

export default function OrdensServico() {
  const { role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;

  const [ordens, setOrdens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('todos');

  useEffect(() => {
    let ativo = true;
    setCarregando(true);

    listarOrdensServico(isAdmin)
      .then((dados) => {
        if (ativo) setOrdens(dados);
      })
      .catch(() => {
        if (ativo) {
          setErro(
            'Não foi possível carregar as ordens de serviço. Verifique se o SQL de segurança foi executado no Supabase.',
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [isAdmin]);

  const ordensFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return ordens.filter((os) => {
      const combinaStatus = statusFiltro === 'todos' || os.status === statusFiltro;
      if (!combinaStatus) return false;
      if (!termo) return true;

      const campos = [
        os.veiculo?.placa,
        os.veiculo?.marca_modelo,
        os.veiculo?.cliente?.nome,
        os.descricao_servico,
      ];

      return campos.some((campo) => campo?.toLowerCase().includes(termo));
    });
  }, [busca, ordens, statusFiltro]);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/" aria-label="Ir para o painel">
            <Logo />
          </Link>
          <Link to="/" className="btn-secondary hidden sm:inline-flex">
            Voltar ao painel
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-brand-600">Módulo operacional</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Ordens de serviço
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Abra uma nova OS ou toque em um registro para editar.
            </p>
          </div>
          <Link to="/os/nova" className="btn-primary min-h-12 px-6 text-base">
            <span className="text-xl leading-none">+</span>
            Nova OS
          </Link>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <label htmlFor="busca-os" className="sr-only">Buscar ordens de serviço</label>
          <input
            id="busca-os"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            className="input bg-slate-50"
            placeholder="Buscar por placa, cliente, veículo ou serviço"
            inputMode="search"
          />

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setStatusFiltro('todos')}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${
                statusFiltro === 'todos'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              Todas
            </button>
            {STATUS_OS.map((status) => (
              <button
                key={status.id}
                type="button"
                onClick={() => setStatusFiltro(status.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${
                  statusFiltro === status.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>

        {carregando ? (
          <div className="flex justify-center py-20">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-brand-500" />
          </div>
        ) : erro ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm leading-relaxed text-red-700">
            {erro}
          </div>
        ) : ordensFiltradas.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-2xl">
              🚗
            </div>
            <h2 className="mt-4 font-extrabold text-slate-900">
              {ordens.length === 0 ? 'Nenhuma OS cadastrada' : 'Nenhuma OS encontrada'}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {ordens.length === 0
                ? 'Comece abrindo a primeira ordem de serviço da oficina.'
                : 'Tente alterar a busca ou o filtro de status.'}
            </p>
            {ordens.length === 0 && (
              <Link to="/os/nova" className="btn-primary mt-5">
                Abrir primeira OS
              </Link>
            )}
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {ordensFiltradas.map((os) => {
              const status = STATUS_OS_MAP[os.status] ?? STATUS_OS_MAP.entrada;

              return (
                <li key={os.id}>
                  <Link
                    to={`/os/${os.id}`}
                    className="block h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-extrabold uppercase tracking-wide text-slate-900">
                          {os.veiculo ? formatarPlaca(os.veiculo.placa) : 'Veículo não localizado'}
                        </p>
                        <p className="mt-0.5 text-sm text-slate-500">
                          {os.veiculo?.marca_modelo || 'Cadastro de veículo indisponível'}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status.className}`}>
                        {status.label}
                      </span>
                    </div>

                    <p className="mt-4 text-sm font-semibold text-slate-700">
                      {os.veiculo?.cliente?.nome || 'Cliente não localizado'}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">
                      {os.descricao_servico}
                    </p>

                    <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-400">
                        Entrada: {formatarDataHora(os.data_entrada)}
                      </span>
                      {isAdmin && (
                        <span className="text-sm font-extrabold text-slate-900">
                          {formatarMoeda(os.valor_total)}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}

export { STATUS_OS };