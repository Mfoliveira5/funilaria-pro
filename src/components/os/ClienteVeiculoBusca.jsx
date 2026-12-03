import { useEffect, useState } from 'react';
import {
  buscarClientes,
  buscarVeiculosPorPlaca,
  criarCliente,
  criarVeiculo,
  listarVeiculosDoCliente,
} from '../../services/ordensServicoService';
import {
  formatarCpfCnpj,
  formatarPlaca,
  formatarTelefone,
  normalizarPlaca,
} from '../../utils/formatters';

const clienteVazio = { nome: '', telefone: '', email: '', cpf_cnpj: '' };
const veiculoVazio = { placa: '', marca_modelo: '', cor: '', ano: '', km: '' };

function mensagemErro(error) {
  if (error?.code === '23505') {
    return 'Esta placa já está cadastrada. Use a busca por placa para localizar o veículo.';
  }
  return error?.message || 'Não foi possível concluir a operação.';
}

export default function ClienteVeiculoBusca({
  cliente,
  veiculo,
  onClienteChange,
  onVeiculoChange,
  disabled = false,
}) {
  const [alterando, setAlterando] = useState(false);
  const [modo, setModo] = useState('cliente');
  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscou, setBuscou] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState('');

  const [mostrarNovoCliente, setMostrarNovoCliente] = useState(false);
  const [novoCliente, setNovoCliente] = useState(clienteVazio);
  const [salvandoCliente, setSalvandoCliente] = useState(false);

  const [veiculosCliente, setVeiculosCliente] = useState([]);
  const [carregandoVeiculos, setCarregandoVeiculos] = useState(false);
  const [mostrarNovoVeiculo, setMostrarNovoVeiculo] = useState(false);
  const [novoVeiculo, setNovoVeiculo] = useState(veiculoVazio);
  const [salvandoVeiculo, setSalvandoVeiculo] = useState(false);

  const selecaoCompleta = Boolean(cliente && veiculo);
  const mostrarBusca = !cliente || alterando;

  useEffect(() => {
    if (!cliente?.id) {
      setVeiculosCliente([]);
      return undefined;
    }

    let ativo = true;
    setCarregandoVeiculos(true);

    listarVeiculosDoCliente(cliente.id)
      .then((dados) => {
        if (ativo) setVeiculosCliente(dados);
      })
      .catch(() => {
        if (ativo) setVeiculosCliente([]);
      })
      .finally(() => {
        if (ativo) setCarregandoVeiculos(false);
      });

    return () => {
      ativo = false;
    };
  }, [cliente?.id]);

  function alternarModo(novoModo) {
    setModo(novoModo);
    setTermo('');
    setResultados([]);
    setBuscou(false);
    setErro('');
  }

  async function buscar() {
    const texto = termo.trim();

    if (modo === 'cliente' && texto.length < 2) {
      setErro('Digite pelo menos 2 caracteres do nome ou CPF/CNPJ.');
      return;
    }
    if (modo === 'placa' && normalizarPlaca(texto).length < 2) {
      setErro('Digite pelo menos 2 caracteres da placa.');
      return;
    }

    setBuscando(true);
    setErro('');
    setBuscou(true);
    setMostrarNovoCliente(false);

    try {
      const dados =
        modo === 'cliente' ? await buscarClientes(texto) : await buscarVeiculosPorPlaca(texto);
      setResultados(dados);
    } catch (error) {
      setErro(mensagemErro(error));
      setResultados([]);
    } finally {
      setBuscando(false);
    }
  }

  function aoPressionarEnter(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      buscar();
    }
  }

  function selecionarCliente(novoClienteSelecionado) {
    onClienteChange(novoClienteSelecionado);
    onVeiculoChange(null);
    setResultados([]);
    setTermo('');
    setBuscou(false);
    setErro('');
    setAlterando(false);
    setMostrarNovoCliente(false);
    setMostrarNovoVeiculo(false);
  }

  function selecionarVeiculo(veiculoSelecionado) {
    if (veiculoSelecionado.cliente) {
      onClienteChange(veiculoSelecionado.cliente);
    }

    onVeiculoChange(veiculoSelecionado);
    setResultados([]);
    setTermo('');
    setBuscou(false);
    setErro('');
    setAlterando(false);
    setMostrarNovoVeiculo(false);
  }

  async function salvarNovoCliente() {
    if (novoCliente.nome.trim().length < 2) {
      setErro('Informe o nome do cliente.');
      return;
    }
    if (!novoCliente.telefone.trim()) {
      setErro('Informe o telefone do cliente.');
      return;
    }

    setSalvandoCliente(true);
    setErro('');

    try {
      const criado = await criarCliente({
        nome: novoCliente.nome.trim(),
        telefone: novoCliente.telefone.trim(),
        email: novoCliente.email.trim() || null,
        cpf_cnpj: novoCliente.cpf_cnpj.trim() || null,
      });

      setNovoCliente(clienteVazio);
      selecionarCliente(criado);
      setMostrarNovoVeiculo(true);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setSalvandoCliente(false);
    }
  }

  async function salvarNovoVeiculo() {
    if (!cliente?.id) {
      setErro('Selecione ou cadastre o cliente antes do veículo.');
      return;
    }

    const placa = normalizarPlaca(novoVeiculo.placa);
    if (placa.length !== 7) {
      setErro('Informe uma placa válida com 7 caracteres.');
      return;
    }
    if (!novoVeiculo.marca_modelo.trim()) {
      setErro('Informe a marca e o modelo do veículo.');
      return;
    }

    setSalvandoVeiculo(true);
    setErro('');

    try {
      const criado = await criarVeiculo({
        cliente_id: cliente.id,
        placa,
        marca_modelo: novoVeiculo.marca_modelo.trim(),
        cor: novoVeiculo.cor.trim() || null,
        ano: novoVeiculo.ano.trim() || null,
        km: novoVeiculo.km.trim() || null,
      });

      setVeiculosCliente((atuais) => [criado, ...atuais]);
      setNovoVeiculo(veiculoVazio);
      selecionarVeiculo(criado);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setSalvandoVeiculo(false);
    }
  }

  return (
    <div className="space-y-5">
      {selecaoCompleta && !alterando && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Cliente</p>
            <p className="mt-1 font-extrabold text-slate-900">{cliente.nome}</p>
            <p className="mt-1 text-sm text-slate-600">{cliente.telefone}</p>
            {cliente.cpf_cnpj && <p className="text-xs text-slate-500">{cliente.cpf_cnpj}</p>}
          </div>

          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Veículo</p>
            <p className="mt-1 font-extrabold uppercase text-slate-900">
              {formatarPlaca(veiculo.placa)}
            </p>
            <p className="mt-1 text-sm text-slate-600">{veiculo.marca_modelo}</p>
            <p className="text-xs text-slate-500">
              {[veiculo.cor, veiculo.ano, veiculo.km ? `${veiculo.km} km` : null]
                .filter(Boolean)
                .join(' • ')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAlterando(true)}
            disabled={disabled}
            className="btn-secondary sm:col-span-2 sm:justify-self-start"
          >
            Alterar cliente ou veículo
          </button>
        </div>
      )}

      {mostrarBusca && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-extrabold text-slate-900">
              {cliente ? 'Localizar outro cadastro' : 'Localizar cadastro'}
            </h3>
            {alterando && selecaoCompleta && (
              <button
                type="button"
                onClick={() => setAlterando(false)}
                className="text-sm font-semibold text-slate-500"
              >
                Cancelar
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-200 p-1">
            <button
              type="button"
              onClick={() => alternarModo('cliente')}
              className={`rounded-lg px-3 py-3 text-sm font-bold transition ${
                modo === 'cliente' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Cliente / CPF
            </button>
            <button
              type="button"
              onClick={() => alternarModo('placa')}
              className={`rounded-lg px-3 py-3 text-sm font-bold transition ${
                modo === 'placa' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Placa do veículo
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              value={termo}
              onChange={(event) =>
                setTermo(modo === 'placa' ? normalizarPlaca(event.target.value) : event.target.value)
              }
              onKeyDown={aoPressionarEnter}
              className="input flex-1 bg-white text-base"
              placeholder={
                modo === 'cliente' ? 'Nome, CPF ou CNPJ do cliente' : 'Ex.: ABC1D23'
              }
              inputMode={modo === 'placa' ? 'text' : 'search'}
              autoCapitalize={modo === 'placa' ? 'characters' : 'words'}
              disabled={disabled || buscando}
            />
            <button
              type="button"
              onClick={buscar}
              disabled={disabled || buscando}
              className="btn-primary min-h-12 sm:px-7"
            >
              {buscando ? 'Buscando…' : 'Buscar'}
            </button>
          </div>

          {resultados.length > 0 && (
            <ul className="mt-4 space-y-2">
              {resultados.map((resultado) => (
                <li key={resultado.id}>
                  {modo === 'cliente' ? (
                    <button
                      type="button"
                      onClick={() => selecionarCliente(resultado)}
                      className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-brand-500"
                    >
                      <span className="block font-bold text-slate-900">{resultado.nome}</span>
                      <span className="mt-1 block text-sm text-slate-500">
                        {resultado.telefone}
                        {resultado.cpf_cnpj ? ` • ${resultado.cpf_cnpj}` : ''}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selecionarVeiculo(resultado)}
                      className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-brand-500"
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold uppercase text-slate-900">
                          {formatarPlaca(resultado.placa)}
                        </span>
                        <span className="text-xs text-slate-500">
                          {resultado.cliente?.nome}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-slate-500">
                        {resultado.marca_modelo}
                        {resultado.cor ? ` • ${resultado.cor}` : ''}
                      </span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {buscou && !buscando && resultados.length === 0 && !erro && (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center">
              <p className="text-sm text-slate-600">
                {modo === 'cliente'
                  ? 'Nenhum cliente encontrado.'
                  : 'Nenhum veículo encontrado com esta placa.'}
              </p>
              {modo === 'cliente' ? (
                <button
                  type="button"
                  onClick={() => setMostrarNovoCliente(true)}
                  className="btn-primary mt-3"
                >
                  Cadastrar novo cliente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => alternarModo('cliente')}
                  className="btn-secondary mt-3"
                >
                  Primeiro localizar/cadastrar o cliente
                </button>
              )}
            </div>
          )}

          {modo === 'cliente' && !mostrarNovoCliente && !buscando && (
            <button
              type="button"
              onClick={() => setMostrarNovoCliente(true)}
              className="mt-4 text-sm font-bold text-brand-600 hover:text-brand-700"
            >
              + Cadastrar cliente sem buscar
            </button>
          )}
        </div>
      )}

      {mostrarNovoCliente && mostrarBusca && (
        <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-extrabold text-slate-900">Cadastro rápido de cliente</h3>
            <button
              type="button"
              onClick={() => setMostrarNovoCliente(false)}
              className="text-sm font-semibold text-slate-500"
            >
              Fechar
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="novo-cliente-nome" className="label">Nome *</label>
              <input
                id="novo-cliente-nome"
                value={novoCliente.nome}
                onChange={(event) =>
                  setNovoCliente((atual) => ({ ...atual, nome: event.target.value }))
                }
                className="input bg-white"
                placeholder="Nome completo"
                disabled={salvandoCliente}
              />
            </div>
            <div>
              <label htmlFor="novo-cliente-telefone" className="label">Telefone *</label>
              <input
                id="novo-cliente-telefone"
                value={novoCliente.telefone}
                onChange={(event) =>
                  setNovoCliente((atual) => ({
                    ...atual,
                    telefone: formatarTelefone(event.target.value),
                  }))
                }
                className="input bg-white"
                inputMode="tel"
                placeholder="(00) 00000-0000"
                disabled={salvandoCliente}
              />
            </div>
            <div>
              <label htmlFor="novo-cliente-cpf" className="label">CPF/CNPJ</label>
              <input
                id="novo-cliente-cpf"
                value={novoCliente.cpf_cnpj}
                onChange={(event) =>
                  setNovoCliente((atual) => ({
                    ...atual,
                    cpf_cnpj: formatarCpfCnpj(event.target.value),
                  }))
                }
                className="input bg-white"
                inputMode="numeric"
                placeholder="000.000.000-00"
                disabled={salvandoCliente}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="novo-cliente-email" className="label">E-mail</label>
              <input
                id="novo-cliente-email"
                type="email"
                value={novoCliente.email}
                onChange={(event) =>
                  setNovoCliente((atual) => ({ ...atual, email: event.target.value }))
                }
                className="input bg-white"
                placeholder="cliente@email.com"
                disabled={salvandoCliente}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={salvarNovoCliente}
            disabled={salvandoCliente}
            className="btn-primary mt-5 w-full sm:w-auto"
          >
            {salvandoCliente ? 'Salvando cliente…' : 'Salvar e continuar'}
          </button>
        </div>
      )}

      {cliente && !alterando && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Cliente selecionado
              </p>
              <h3 className="mt-1 font-extrabold text-slate-900">{cliente.nome}</h3>
              <p className="text-sm text-slate-500">{cliente.telefone}</p>
            </div>
            {!veiculo && (
              <button
                type="button"
                onClick={() => setAlterando(true)}
                className="text-sm font-bold text-brand-600"
              >
                Trocar cliente
              </button>
            )}
          </div>

          {!veiculo && (
            <div className="mt-5 border-t border-slate-100 pt-5">
              <h4 className="font-extrabold text-slate-900">Selecione o veículo</h4>

              {carregandoVeiculos ? (
                <p className="mt-3 text-sm text-slate-500">Carregando veículos do cliente…</p>
              ) : veiculosCliente.length > 0 ? (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {veiculosCliente.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => selecionarVeiculo(item)}
                        className="w-full rounded-xl border-2 border-slate-200 p-4 text-left transition hover:border-brand-500"
                      >
                        <span className="block font-extrabold uppercase text-slate-900">
                          {formatarPlaca(item.placa)}
                        </span>
                        <span className="mt-1 block text-sm text-slate-500">
                          {item.marca_modelo}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Nenhum veículo cadastrado para este cliente.
                </p>
              )}

              {!mostrarNovoVeiculo ? (
                <button
                  type="button"
                  onClick={() => setMostrarNovoVeiculo(true)}
                  className="btn-secondary mt-4 w-full sm:w-auto"
                >
                  + Cadastrar veículo
                </button>
              ) : (
                <div className="mt-4 rounded-2xl border-2 border-orange-200 bg-orange-50/50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="font-extrabold text-slate-900">Cadastro rápido de veículo</h4>
                    <button
                      type="button"
                      onClick={() => setMostrarNovoVeiculo(false)}
                      className="text-sm font-semibold text-slate-500"
                    >
                      Fechar
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="novo-veiculo-placa" className="label">Placa *</label>
                      <input
                        id="novo-veiculo-placa"
                        value={novoVeiculo.placa}
                        onChange={(event) =>
                          setNovoVeiculo((atual) => ({
                            ...atual,
                            placa: normalizarPlaca(event.target.value),
                          }))
                        }
                        className="input bg-white uppercase"
                        placeholder="ABC1D23"
                        maxLength={7}
                        autoCapitalize="characters"
                        disabled={salvandoVeiculo}
                      />
                    </div>
                    <div>
                      <label htmlFor="novo-veiculo-modelo" className="label">Marca / modelo *</label>
                      <input
                        id="novo-veiculo-modelo"
                        value={novoVeiculo.marca_modelo}
                        onChange={(event) =>
                          setNovoVeiculo((atual) => ({
                            ...atual,
                            marca_modelo: event.target.value,
                          }))
                        }
                        className="input bg-white"
                        placeholder="Ex.: Fiat Argo 1.0"
                        disabled={salvandoVeiculo}
                      />
                    </div>
                    <div>
                      <label htmlFor="novo-veiculo-cor" className="label">Cor</label>
                      <input
                        id="novo-veiculo-cor"
                        value={novoVeiculo.cor}
                        onChange={(event) =>
                          setNovoVeiculo((atual) => ({ ...atual, cor: event.target.value }))
                        }
                        className="input bg-white"
                        placeholder="Prata"
                        disabled={salvandoVeiculo}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="novo-veiculo-ano" className="label">Ano</label>
                        <input
                          id="novo-veiculo-ano"
                          value={novoVeiculo.ano}
                          onChange={(event) =>
                            setNovoVeiculo((atual) => ({ ...atual, ano: event.target.value }))
                          }
                          className="input bg-white"
                          inputMode="numeric"
                          maxLength={4}
                          placeholder="2024"
                          disabled={salvandoVeiculo}
                        />
                      </div>
                      <div>
                        <label htmlFor="novo-veiculo-km" className="label">KM</label>
                        <input
                          id="novo-veiculo-km"
                          value={novoVeiculo.km}
                          onChange={(event) =>
                            setNovoVeiculo((atual) => ({ ...atual, km: event.target.value }))
                          }
                          className="input bg-white"
                          inputMode="numeric"
                          placeholder="45000"
                          disabled={salvandoVeiculo}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={salvarNovoVeiculo}
                    disabled={salvandoVeiculo}
                    className="btn-primary mt-5 w-full sm:w-auto"
                  >
                    {salvandoVeiculo ? 'Salvando veículo…' : 'Salvar e usar neste veículo'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {erro && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {erro}
        </div>
      )}
    </div>
  );
}