import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import CupomModal from '../../components/os/CupomModal';
import { FotoRemota } from '../../components/os/FotosOS';
import NotaFiscalCard from '../../components/os/NotaFiscalCard';
import Logo from '../../components/ui/Logo';
import { EMPRESA } from '../../config/empresa';
import { useAuth } from '../../hooks/useAuth';
import {
  atualizarStatusOrdemServico,
  buscarOrdemServico,
  listarFotos,
} from '../../services/ordensServicoService';
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../../utils/formatters';
import {
  getAvariaLabel,
  getPecaLabel,
  ITENS_PERTENCES,
  STATUS_OS_MAP,
  TIPOS_FOTO,
} from '../../utils/osConstants';
import { normalizarAvarias, normalizarChecklistItens } from '../../utils/osNormalizadores';
import {
  montarMensagemOS,
  normalizarTelefoneWhatsApp,
} from '../../utils/osComunicacao';
import { ROLES } from '../../utils/permissions';

function Cartao({ titulo, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {titulo && <h2 className="mb-4 font-extrabold text-slate-900">{titulo}</h2>}
      {children}
    </section>
  );
}

export default function OrdemServicoDetalhes() {
  const { id } = useParams();
  const { role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;
  const location = useLocation();

  const [os, setOs] = useState(null);
  const [fotos, setFotos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [erroAcao, setErroAcao] = useState('');
  const [mensagem, setMensagem] = useState(() => {
    if (location.state?.sucesso) return { tipo: 'sucesso', texto: location.state.sucesso };
    if (location.state?.aviso) return { tipo: 'aviso', texto: location.state.aviso };
    return null;
  });
  const [aba, setAba] = useState('resumo');
  const [cupomAberto, setCupomAberto] = useState(false);
  const [larguraPapel, setLarguraPapel] = useState(80);
  const [atualizandoStatus, setAtualizandoStatus] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');

    try {
      const [dadosOs, dadosFotos] = await Promise.all([
        buscarOrdemServico(id, isAdmin),
        listarFotos(id),
      ]);
      setOs(dadosOs);
      setFotos(dadosFotos);
    } catch {
      setErro(
        'Não foi possível carregar a OS. Execute o arquivo supabase/sql/00_setup_completo.sql no SQL Editor do Supabase.',
      );
    } finally {
      setCarregando(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const concluida = ['pronto', 'entregue'].includes(os?.status);

  useEffect(() => {
    if (!concluida) setAba('resumo');
  }, [concluida]);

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

  if (erro || !os) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">OS indisponível</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            {erro || 'Ordem de serviço não encontrada.'}
          </p>
          <Link to="/os" className="btn-primary mt-6">Voltar para as OS</Link>
        </div>
      </main>
    );
  }

  const cliente = os.veiculo?.cliente ?? null;
  const veiculo = os.veiculo ?? null;
  const avarias = normalizarAvarias(os.checklist_avarias);
  const checklistItens = normalizarChecklistItens(os.checklist_itens);
  const status = STATUS_OS_MAP[os.status] ?? STATUS_OS_MAP.entrada;
  const presentes = ITENS_PERTENCES.filter(
    (item) => item.id !== 'luz_injecao_acesa' && checklistItens[item.id],
  );

  async function avancarStatus() {
    const novoStatus = os.status === 'pronto' ? 'entregue' : 'pronto';

    if (
      novoStatus === 'entregue' &&
      !window.confirm('Confirmar a entrega do veículo ao cliente?')
    ) {
      return;
    }

    setAtualizandoStatus(true);
    setErroAcao('');

    try {
      await atualizarStatusOrdemServico({ id: os.id, status: novoStatus });
      const atualizado = await buscarOrdemServico(id, isAdmin);
      setOs(atualizado);
      setMensagem({
        tipo: 'sucesso',
        texto:
          novoStatus === 'pronto'
            ? 'OS marcada como pronta. A aba de dados para nota já está disponível.'
            : 'Entrega registrada com sucesso.',
      });
    } catch {
      setErroAcao('Não foi possível atualizar o status da OS.');
    } finally {
      setAtualizandoStatus(false);
    }
  }

  function abrirWhatsApp() {
    const telefone = normalizarTelefoneWhatsApp(cliente?.telefone);

    if (!telefone) {
      setErroAcao('O cliente não possui um telefone válido para WhatsApp.');
      return;
    }

    setErroAcao('');
    const texto = montarMensagemOS({
      os: { ...os, checklist_avarias: avarias },
      cliente,
      veiculo,
      mostrarValor: isAdmin,
    });
    const url = `https://wa.me/${telefone}?text=${encodeURIComponent(texto)}`;
    const janela = window.open(url, '_blank');

    if (janela) {
      janela.opener = null;
    } else {
      window.location.href = url;
    }
  }

  function abrirEmail() {
    setErroAcao('');
    const texto = montarMensagemOS({
      os: { ...os, checklist_avarias: avarias },
      cliente,
      veiculo,
      mostrarValor: isAdmin,
    });
    const assunto = `OS #${os.id.slice(0, 8)} — ${EMPRESA.nome}`;
    const destinatario = cliente?.email || '';

    if (!destinatario) {
      setMensagem({
        tipo: 'aviso',
        texto: 'Cliente sem e-mail cadastrado. O rascunho será aberto sem destinatário.',
      });
    }

    window.location.href = `mailto:${destinatario}?subject=${encodeURIComponent(
      assunto,
    )}&body=${encodeURIComponent(texto)}`;
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/os"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-600"
            aria-label="Voltar para ordens de serviço"
          >
            ←
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-600">
              OS #{os.id.slice(0, 8)}
            </p>
            <h1 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">
              Visualização e finalização
            </h1>
          </div>
          <Link to={`/os/${os.id}/editar`} className="btn-secondary hidden sm:inline-flex">
            Editar OS
          </Link>
          <div className="hidden md:block">
            <Logo compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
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

        {erroAcao && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {erroAcao}
          </div>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${status.className}`}>
              {status.label}
            </span>
            <span className="text-xs text-slate-500">
              Entrada: {formatarDataHora(os.data_entrada)}
            </span>
            {os.data_saida && (
              <span className="text-xs text-slate-500">
                Saída: {formatarDataHora(os.data_saida)}
              </span>
            )}
          </div>
          <Link to={`/os/${os.id}/editar`} className="btn-secondary sm:hidden">
            Editar OS
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div
              className={`mb-5 grid gap-2 rounded-2xl bg-slate-200 p-1 ${
                concluida ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              <button
                type="button"
                onClick={() => setAba('resumo')}
                className={`rounded-xl px-3 py-3 text-sm font-bold transition ${
                  aba === 'resumo' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Resumo da OS
              </button>
              {concluida && (
                <button
                  type="button"
                  onClick={() => setAba('nota')}
                  className={`rounded-xl px-3 py-3 text-sm font-bold transition ${
                    aba === 'nota' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Dados para Nota MEI
                </button>
              )}
            </div>

            {aba === 'nota' && concluida ? (
              <NotaFiscalCard
                os={os}
                cliente={cliente}
                isAdmin={isAdmin}
                onNotaAtualizada={(caminho) => {
                  setOs((atual) => ({ ...atual, nf_pdf_url: caminho }));
                  setMensagem({ tipo: 'sucesso', texto: 'PDF da nota anexado com sucesso.' });
                }}
              />
            ) : (
              <div className="space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <Cartao titulo="Cliente">
                    <p className="font-extrabold text-slate-900">{cliente?.nome}</p>
                    <p className="mt-2 text-sm text-slate-600">{cliente?.telefone}</p>
                    {cliente?.cpf_cnpj && (
                      <p className="mt-1 text-sm text-slate-500">{cliente.cpf_cnpj}</p>
                    )}
                    {cliente?.email && (
                      <p className="mt-1 break-all text-sm text-slate-500">{cliente.email}</p>
                    )}
                  </Cartao>

                  <Cartao titulo="Veículo">
                    <p className="text-lg font-extrabold uppercase text-slate-900">
                      {veiculo?.placa ? formatarPlaca(veiculo.placa) : 'Sem placa'}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">{veiculo?.marca_modelo}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {[veiculo?.cor, veiculo?.ano, veiculo?.km ? `${veiculo.km} km` : null]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  </Cartao>
                </div>

                <Cartao titulo="Serviço">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                    {os.descricao_servico}
                  </p>
                  {isAdmin && (
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-sm font-semibold text-slate-500">Valor total</span>
                      <span className="text-xl font-extrabold text-slate-900">
                        {formatarMoeda(os.valor_total)}
                      </span>
                    </div>
                  )}
                  {os.observacoes_internas && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        Observações internas
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                        {os.observacoes_internas}
                      </p>
                    </div>
                  )}
                </Cartao>

                <Cartao titulo="Resumo das avarias">
                  {avarias.length === 0 ? (
                    <p className="text-sm text-slate-500">Nenhuma avaria registrada.</p>
                  ) : (
                    <ul className="space-y-2">
                      {avarias.map((item) => (
                        <li
                          key={item.peca}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-orange-50 px-4 py-3"
                        >
                          <span className="text-sm font-bold text-slate-800">
                            {getPecaLabel(item.peca)}
                          </span>
                          <span className="flex flex-wrap gap-1.5">
                            {item.avarias.map((avaria) => (
                              <span
                                key={avaria}
                                className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-orange-700"
                              >
                                {getAvariaLabel(avaria)}
                              </span>
                            ))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Cartao>

                <Cartao titulo="Pertences e estado">
                  <p className="text-sm text-slate-600">
                    <strong>Itens presentes:</strong>{' '}
                    {presentes.map((item) => item.label).join(', ') || 'Nenhum item marcado'}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-400">Luz de injeção</p>
                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {checklistItens.luz_injecao_acesa ? 'Acesa' : 'Apagada'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-400">Combustível</p>
                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {checklistItens.nivel_combustivel}
                      </p>
                    </div>
                  </div>
                </Cartao>

                <Cartao titulo={`Fotos (${fotos.length})`}>
                  {fotos.length === 0 ? (
                    <p className="text-sm text-slate-500">Nenhuma foto anexada a esta OS.</p>
                  ) : (
                    <div className="space-y-5">
                      {TIPOS_FOTO.map((tipo) => {
                        const fotosTipo = fotos.filter((foto) => foto.tipo === tipo.id);
                        if (!fotosTipo.length) return null;

                        return (
                          <div key={tipo.id}>
                            <h3 className="mb-2 text-sm font-bold text-slate-700">
                              {tipo.label} ({fotosTipo.length})
                            </h3>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {fotosTipo.map((foto) => (
                                <FotoRemota key={foto.id} foto={foto} />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Cartao>
              </div>
            )}
          </div>

          <aside className="space-y-5">
            <Cartao titulo="Comunicação">
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={abrirWhatsApp}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                >
                  Enviar no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={abrirEmail}
                  className="btn-secondary min-h-12 w-full"
                >
                  Enviar por E-mail
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                WhatsApp: {cliente?.telefone || 'telefone não cadastrado'}
                <br />
                E-mail: {cliente?.email || 'será aberto sem destinatário'}
              </p>
            </Cartao>

            <Cartao titulo="Cupom não fiscal">
              <p className="text-sm leading-relaxed text-slate-500">
                Gere o cupom com avarias, serviço, termo de vistoria e assinatura.
              </p>
              <button
                type="button"
                onClick={() => setCupomAberto(true)}
                className="btn-secondary mt-4 min-h-12 w-full"
              >
                Visualizar e imprimir
              </button>
              <p className="mt-3 text-xs text-slate-500">
                Papel de 58 mm ou 80 mm, Bluetooth ou impressão do sistema.
              </p>
            </Cartao>

            <Cartao titulo="Finalização">
              {os.status === 'entregue' ? (
                <div className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                  Veículo entregue ao cliente.
                  {os.data_saida && (
                    <span className="mt-1 block text-xs font-normal">
                      {formatarDataHora(os.data_saida)}
                    </span>
                  )}
                </div>
              ) : os.status === 'cancelado' ? (
                <div className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                  Esta ordem de serviço está cancelada.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={avancarStatus}
                  disabled={atualizandoStatus}
                  className="btn-primary min-h-12 w-full"
                >
                  {atualizandoStatus
                    ? 'Atualizando…'
                    : os.status === 'pronto'
                      ? 'Registrar entrega'
                      : 'Marcar como pronto'}
                </button>
              )}

              <Link
                to={`/os/${os.id}/editar`}
                className="btn-secondary mt-3 min-h-12 w-full"
              >
                Editar dados e checklists
              </Link>
            </Cartao>
          </aside>
        </div>
      </main>

      <CupomModal
        aberto={cupomAberto}
        onFechar={() => setCupomAberto(false)}
        os={os}
        cliente={cliente}
        veiculo={veiculo}
        avarias={avarias}
        checklistItens={checklistItens}
        largura={larguraPapel}
        setLargura={setLarguraPapel}
        mostrarValor={isAdmin}
      />
    </div>
  );
}