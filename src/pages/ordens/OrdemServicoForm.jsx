import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ChecklistAvarias from '../../components/os/ChecklistAvarias';
import ChecklistItens from '../../components/os/ChecklistItens';
import ClienteVeiculoBusca from '../../components/os/ClienteVeiculoBusca';
import FotosOS from '../../components/os/FotosOS';
import Logo from '../../components/ui/Logo';
import { useAuth } from '../../hooks/useAuth';
import {
  buscarOrdemServico,
  enviarFoto,
  listarFotos,
  salvarOrdemServico,
} from '../../services/ordensServicoService';
import { formatarDataHora, gerarUuid, parseMoeda, valorParaInput } from '../../utils/formatters';
import {
  CHECKLIST_ITENS_INICIAL,
  STATUS_OS,
  TIPOS_FOTO,
} from '../../utils/osConstants';
import { normalizarAvarias, normalizarChecklistItens } from '../../utils/osNormalizadores';
import { ROLES } from '../../utils/permissions';

const fotosVazias = { entrada: [], saida: [], avaria: [] };

function mensagemErroSalvamento(error) {
  if (error?.code === '42501' || error?.message?.toLowerCase().includes('row-level security')) {
    return 'Seu usuário não tem permissão para salvar a OS. Confira o perfil de acesso e execute o SQL de segurança no Supabase.';
  }

  return error?.message || 'Não foi possível salvar a ordem de serviço.';
}

function Secao({ numero, titulo, descricao, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-extrabold text-white">
          {numero}
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">{titulo}</h2>
          {descricao && <p className="mt-1 text-sm leading-relaxed text-slate-500">{descricao}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function OrdemServicoForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const { user, role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;
  const navigate = useNavigate();
  const location = useLocation();

  const [carregando, setCarregando] = useState(editando);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [progresso, setProgresso] = useState('');
  const [processandoFotos, setProcessandoFotos] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState(() => {
    if (location.state?.sucesso) return { tipo: 'sucesso', texto: location.state.sucesso };
    if (location.state?.aviso) return { tipo: 'aviso', texto: location.state.aviso };
    return null;
  });

  const [cliente, setCliente] = useState(null);
  const [veiculo, setVeiculo] = useState(null);
  const [status, setStatus] = useState('entrada');
  const [descricaoServico, setDescricaoServico] = useState('');
  const [valorTotal, setValorTotal] = useState('0,00');
  const [checklistItens, setChecklistItens] = useState(CHECKLIST_ITENS_INICIAL);
  const [checklistAvarias, setChecklistAvarias] = useState([]);
  const [observacoes, setObservacoes] = useState('');
  const [dataEntrada, setDataEntrada] = useState(null);
  const [dataSaida, setDataSaida] = useState(null);

  const [fotosExistentes, setFotosExistentes] = useState([]);
  const [fotosNovas, setFotosNovas] = useState(fotosVazias);
  const [mostrarVistoria, setMostrarVistoria] = useState(editando);

  useEffect(() => {
    if (!editando) return undefined;

    let ativo = true;
    setCarregando(true);
    setErroCarregamento('');

    Promise.all([buscarOrdemServico(id, isAdmin), listarFotos(id)])
      .then(([os, fotos]) => {
        if (!ativo) return;

        setCliente(os.veiculo?.cliente ?? null);
        setVeiculo(os.veiculo ?? null);
        setStatus(os.status || 'entrada');
        setDescricaoServico(os.descricao_servico ?? '');
        setChecklistItens(normalizarChecklistItens(os.checklist_itens));
        setChecklistAvarias(normalizarAvarias(os.checklist_avarias));
        setObservacoes(os.observacoes_internas ?? '');
        setDataEntrada(os.data_entrada);
        setDataSaida(os.data_saida);
        setFotosExistentes(fotos);

        if (isAdmin) setValorTotal(valorParaInput(os.valor_total));
      })
      .catch(() => {
        if (ativo) {
          setErroCarregamento(
            'Não foi possível carregar esta OS. Verifique se o SQL de segurança foi executado e se você tem permissão de acesso.',
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [editando, id, isAdmin]);

  function adicionarFotos(tipo, novas) {
    setFotosNovas((atuais) => ({ ...atuais, [tipo]: [...atuais[tipo], ...novas] }));
  }

  function removerFoto(tipo, fotoId) {
    setFotosNovas((atuais) => ({
      ...atuais,
      [tipo]: atuais[tipo].filter((foto) => foto.id !== fotoId),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (salvando || processandoFotos) return;

    setErro('');
    setMensagem(null);

    if (!cliente?.id || !veiculo?.id) {
      setErro('Selecione ou cadastre um cliente e um veículo para abrir a OS.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!descricaoServico.trim()) {
      setErro('Descreva o serviço de funilaria/pintura antes de salvar.');
      return;
    }

    setSalvando(true);

    const osId = editando ? id : gerarUuid();
    const agora = new Date().toISOString();
    const dados = {
      veiculo_id: veiculo.id,
      status,
      descricao_servico: descricaoServico.trim(),
      checklist_itens: normalizarChecklistItens(checklistItens),
      checklist_avarias: normalizarAvarias(checklistAvarias),
      observacoes_internas: observacoes.trim() || null,
      data_saida: status === 'entregue' ? dataSaida || agora : null,
      updated_at: agora,
    };

    if (!editando) {
      dados.data_entrada = agora;
      dados.criado_por = user.id;
    }

    // Funcionários não recebem nem enviam o campo de valor.
    if (isAdmin) dados.valor_total = parseMoeda(valorTotal);

    try {
      setProgresso('Salvando dados da OS…');
      await salvarOrdemServico({ id: osId, dados, nova: !editando });

      const filaFotos = TIPOS_FOTO.flatMap((tipo) =>
        (fotosNovas[tipo.id] ?? []).map((foto) => ({ tipo: tipo.id, foto })),
      );

      let falhas = 0;

      for (let indice = 0; indice < filaFotos.length; indice += 1) {
        const item = filaFotos[indice];
        setProgresso(`Enviando foto ${indice + 1} de ${filaFotos.length}…`);

        try {
          await enviarFoto({ osId, tipo: item.tipo, arquivo: item.foto.arquivo });
        } catch {
          falhas += 1;
        }
      }

      const sucessoTexto = editando
        ? 'Ordem de serviço atualizada com sucesso.'
        : 'Ordem de serviço aberta com sucesso.';

      const avisoTexto = `A OS foi salva, mas ${falhas} ${
        falhas === 1 ? 'foto não pôde ser enviada' : 'fotos não puderam ser enviadas'
      }. Selecione ${falhas === 1 ? 'a foto' : 'as fotos'} novamente e salve para tentar outra vez.`;

      if (!editando) {
        navigate(`/os/${osId}`, {
          replace: true,
          state: falhas ? { aviso: avisoTexto } : { sucesso: sucessoTexto },
        });
        return;
      }

      setFotosNovas(fotosVazias);
      setMensagem(
        falhas ? { tipo: 'aviso', texto: avisoTexto } : { tipo: 'sucesso', texto: sucessoTexto },
      );
      setDataSaida(dados.data_saida);

      try {
        setFotosExistentes(await listarFotos(osId));
      } catch {
        setMensagem({
          tipo: 'aviso',
          texto: `${sucessoTexto} As fotos foram processadas, mas a lista não pôde ser atualizada. Reabra a OS para conferir.`,
        });
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setErro(mensagemErroSalvamento(error));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSalvando(false);
      setProgresso('');
    }
  }

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-brand-500" />
          <p className="text-sm text-slate-500">Carregando ordem de serviço…</p>
        </div>
      </div>
    );
  }

  if (erroCarregamento) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">Não foi possível abrir a OS</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">{erroCarregamento}</p>
          <Link to="/os" className="btn-primary mt-6">Voltar para as OS</Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-28">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/os"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-600"
            aria-label="Voltar para ordens de serviço"
          >
            ←
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-600">
              Funilaria Pro
            </p>
            <h1 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">
              {editando ? 'Editar ordem de serviço' : 'Abertura de OS'}
            </h1>
          </div>
          {editando && (
            <Link to={`/os/${id}`} className="btn-secondary shrink-0 px-3 py-2 text-xs sm:text-sm">
              Ver OS
            </Link>
          )}
          <div className="hidden sm:block">
            <Logo compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
        {editando && (
          <p className="mb-4 text-xs text-slate-500">
            OS #{id.slice(0, 8)} • Entrada em {formatarDataHora(dataEntrada)}
          </p>
        )}

        {mensagem && (
          <div
            role="status"
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              mensagem.tipo === 'sucesso'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            {mensagem.texto}
          </div>
        )}

        {erro && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {erro}
          </div>
        )}

        <form id="form-os" onSubmit={handleSubmit} className="space-y-5">
          <Secao
            numero="1"
            titulo="Cliente e veículo"
            descricao="Busque por nome/CPF ou pela placa. Se não existir, cadastre sem sair da OS."
          >
            <ClienteVeiculoBusca
              cliente={cliente}
              veiculo={veiculo}
              onClienteChange={setCliente}
              onVeiculoChange={setVeiculo}
              disabled={salvando}
            />
          </Secao>

          <Secao
            numero="2"
            titulo="Serviço"
            descricao="Informe o essencial para abrir a OS. A vistoria e as fotos podem ficar para depois."
          >
            <div className="space-y-5">
              <div>
                <label htmlFor="descricao-servico" className="label">
                  O que precisa ser feito? *
                </label>
                <textarea
                  id="descricao-servico"
                  value={descricaoServico}
                  onChange={(event) => setDescricaoServico(event.target.value)}
                  className="input min-h-28 resize-y bg-white py-3"
                  placeholder="Ex.: Reparar e pintar o para-choque dianteiro e o capô."
                  required
                  disabled={salvando}
                />
              </div>

              <div className={`grid gap-5 ${editando && isAdmin ? 'sm:grid-cols-2' : ''}`}>
                {editando && (
                  <div>
                    <label htmlFor="status-os" className="label">Status da OS</label>
                    <select
                      id="status-os"
                      value={status}
                      onChange={(event) => setStatus(event.target.value)}
                      className="input bg-white"
                      disabled={salvando}
                    >
                      {STATUS_OS.map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                {isAdmin && (
                  <div>
                    <label htmlFor="valor-total" className="label">
                      Valor total (R$)
                      <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                        Somente admin
                      </span>
                    </label>
                    <input
                      id="valor-total"
                      value={valorTotal}
                      onChange={(event) => setValorTotal(event.target.value)}
                      onBlur={() => setValorTotal(valorParaInput(parseMoeda(valorTotal)))}
                      className="input bg-white text-right text-lg font-bold"
                      inputMode="decimal"
                      placeholder="0,00"
                      disabled={salvando}
                    />
                  </div>
                )}
              </div>

              <details className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-600">
                  Observações internas (opcional)
                </summary>
                <textarea
                  id="observacoes-internas"
                  value={observacoes}
                  onChange={(event) => setObservacoes(event.target.value)}
                  className="input mt-3 min-h-20 resize-y bg-white py-3"
                  placeholder="Anotações para a equipe da oficina"
                  disabled={salvando}
                />
              </details>
            </div>
          </Secao>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setMostrarVistoria((valor) => !valor)}
              className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-slate-50 sm:p-5"
              aria-expanded={mostrarVistoria}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-extrabold text-slate-700">
                3
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-extrabold text-slate-900">
                    Vistoria e fotos
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                    Opcional
                  </span>
                </span>
                <span className="mt-1 block text-sm text-slate-500">
                  {mostrarVistoria
                    ? 'Toque para recolher esta etapa.'
                    : 'Pode preencher agora ou depois de abrir a OS.'}
                </span>
              </span>
              <span className="text-2xl text-slate-400" aria-hidden="true">
                {mostrarVistoria ? '−' : '+'}
              </span>
            </button>

            {mostrarVistoria && (
              <div className="space-y-7 border-t border-slate-200 p-4 sm:p-6">
                <div>
                  <h3 className="font-extrabold text-slate-900">Checklist visual de avarias</h3>
                  <p className="mb-4 mt-1 text-sm text-slate-500">
                    Registre os danos por peça no diagrama do veículo.
                  </p>
                  <ChecklistAvarias
                    value={checklistAvarias}
                    onChange={setChecklistAvarias}
                    disabled={salvando}
                  />
                </div>

                <div className="border-t border-slate-200 pt-6">
                  <h3 className="font-extrabold text-slate-900">Pertences e estado do veículo</h3>
                  <p className="mb-4 mt-1 text-sm text-slate-500">
                    Marque os itens presentes e informe o nível de combustível.
                  </p>
                  <ChecklistItens
                    value={checklistItens}
                    onChange={setChecklistItens}
                    disabled={salvando}
                  />
                </div>

                <div className="border-t border-slate-200 pt-6">
                  <h3 className="font-extrabold text-slate-900">Fotos da OS</h3>
                  <p className="mb-4 mt-1 text-sm text-slate-500">
                    Use a câmera ou a galeria para registrar entrada, avarias e saída.
                  </p>
                  <FotosOS
                    fotosNovas={fotosNovas}
                    fotosExistentes={fotosExistentes}
                    onAdd={adicionarFotos}
                    onRemover={removerFoto}
                    onProcessandoChange={setProcessandoFotos}
                    disabled={salvando}
                  />
                </div>
              </div>
            )}
          </section>
        </form>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-8px_30px_-15px_rgba(15,23,42,0.35)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="hidden min-w-0 flex-1 sm:block">
            <p className="text-sm font-bold text-slate-800">
              {editando ? 'Salvar alterações da OS' : 'Abrir nova ordem de serviço'}
            </p>
            <p className="truncate text-xs text-slate-500">
              {veiculo
                ? `${veiculo.marca_modelo} • ${veiculo.placa?.toUpperCase()}`
                : 'Selecione o veículo para continuar'}
            </p>
          </div>
          <Link to="/os" className="btn-secondary hidden sm:inline-flex">
            Cancelar
          </Link>
          <button
            type="submit"
            form="form-os"
            disabled={salvando || processandoFotos}
            className="btn-primary min-h-12 w-full px-7 text-base sm:w-auto"
          >
            {salvando ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                {progresso || 'Salvando…'}
              </>
            ) : processandoFotos ? (
              'Comprimindo fotos…'
            ) : editando ? (
              'Salvar alterações'
            ) : (
              'Abrir OS'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export { TIPOS_FOTO };