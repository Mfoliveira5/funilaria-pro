import { supabase } from './supabaseClient';
import {
  formatarCpfCnpj,
  formatarPlaca,
  gerarUuid,
  normalizarPlaca,
  somenteDigitos,
} from '../utils/formatters';

function fonteOrdens(isAdmin) {
  return isAdmin ? 'ordens_servico' : 'ordens_servico_operacional';
}

export async function buscarClientes(termo) {
  const busca = termo
    .trim()
    .replace(/[%,()]/g, ' ')
    .replace(/\s+/g, ' ');
  const digitos = somenteDigitos(termo);
  const filtros = [
    `nome.ilike.%${busca}%`,
    `cpf_cnpj.ilike.%${busca}%`,
  ];

  if ([11, 14].includes(digitos.length)) {
    filtros.push(`cpf_cnpj.eq.${formatarCpfCnpj(digitos)}`);
  }

  const { data, error } = await supabase
    .from('clientes')
    .select('*')
    .or([...new Set(filtros)].join(','))
    .order('nome')
    .limit(12);

  if (error) throw error;
  return data ?? [];
}

export async function criarCliente(dados) {
  const { data, error } = await supabase
    .from('clientes')
    .insert(dados)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function buscarVeiculosPorPlaca(termo) {
  const placa = normalizarPlaca(termo);
  if (!placa) return [];

  const variantes = new Set([placa, formatarPlaca(placa)]);
  const filtros = [...variantes].map((valor) => `placa.ilike.%${valor}%`);

  const { data, error } = await supabase
    .from('veiculos')
    .select('*, cliente:clientes(*)')
    .or(filtros.join(','))
    .order('placa')
    .limit(12);

  if (error) throw error;
  return data ?? [];
}

export async function listarVeiculosDoCliente(clienteId) {
  const { data, error } = await supabase
    .from('veiculos')
    .select('*')
    .eq('cliente_id', clienteId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function criarVeiculo(dados) {
  const { data, error } = await supabase
    .from('veiculos')
    .insert(dados)
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function anexarVeiculos(ordens) {
  if (!ordens?.length) return [];

  const veiculoIds = [...new Set(ordens.map((os) => os.veiculo_id).filter(Boolean))];
  const { data: veiculos, error } = await supabase
    .from('veiculos')
    .select('*, cliente:clientes(*)')
    .in('id', veiculoIds);

  if (error) throw error;

  const veiculosPorId = Object.fromEntries(
    (veiculos ?? []).map((veiculo) => [veiculo.id, veiculo]),
  );

  return ordens.map((os) => ({
    ...os,
    veiculo: veiculosPorId[os.veiculo_id] ?? null,
  }));
}

export async function listarOrdensServico(isAdmin) {
  const { data: ordens, error } = await supabase
    .from(fonteOrdens(isAdmin))
    .select('*')
    .order('data_entrada', { ascending: false })
    .limit(60);

  if (error) throw error;
  return anexarVeiculos(ordens);
}

export async function listarOrdensPatio(isAdmin) {
  const fonte = fonteOrdens(isAdmin);

  const [ativasResultado, entreguesResultado] = await Promise.all([
    supabase
      .from(fonte)
      .select('*')
      .in('status', ['entrada', 'execucao', 'pronto'])
      .order('updated_at', { ascending: false }),
    supabase
      .from(fonte)
      .select('*')
      .eq('status', 'entregue')
      .order('updated_at', { ascending: false }),
  ]);

  if (ativasResultado.error) throw ativasResultado.error;
  if (entreguesResultado.error) throw entreguesResultado.error;

  const ordens = [...(ativasResultado.data ?? []), ...(entreguesResultado.data ?? [])].sort(
    (a, b) => new Date(b.updated_at) - new Date(a.updated_at),
  );

  return anexarVeiculos(ordens);
}

export async function obterResumoPatioAdmin() {
  const agora = new Date();
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const inicioProximoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 1);

  const [entreguesResultado, ativasResultado] = await Promise.all([
    supabase
      .from('ordens_servico')
      .select('valor_total')
      .eq('status', 'entregue')
      .gte('data_saida', inicioMes.toISOString())
      .lt('data_saida', inicioProximoMes.toISOString()),
    supabase
      .from('ordens_servico')
      .select('veiculo_id')
      .in('status', ['entrada', 'execucao', 'pronto']),
  ]);

  if (entreguesResultado.error) throw entreguesResultado.error;
  if (ativasResultado.error) throw ativasResultado.error;

  const faturamentoMes = (entreguesResultado.data ?? []).reduce(
    (total, os) => total + (Number(os.valor_total) || 0),
    0,
  );
  const carrosPatio = new Set(
    (ativasResultado.data ?? []).map((os) => os.veiculo_id).filter(Boolean),
  ).size;

  return { faturamentoMes, carrosPatio };
}

export async function buscarOrdemServico(id, isAdmin) {
  const { data: os, error } = await supabase
    .from(fonteOrdens(isAdmin))
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;

  const { data: veiculo, error: veiculoError } = await supabase
    .from('veiculos')
    .select('*, cliente:clientes(*)')
    .eq('id', os.veiculo_id)
    .single();

  if (veiculoError) throw veiculoError;

  return { ...os, veiculo };
}

export async function salvarOrdemServico({ id, dados, nova }) {
  if (nova) {
    const { error } = await supabase
      .from('ordens_servico')
      .insert({ id, ...dados });

    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from('ordens_servico')
    .update(dados)
    .eq('id', id);

  if (error) throw error;
}

export async function atualizarStatusOrdemServico({ id, status }) {
  const agora = new Date().toISOString();
  const dados = { status, updated_at: agora };

  if (status === 'entregue') dados.data_saida = agora;
  if (['entrada', 'execucao', 'pronto'].includes(status)) dados.data_saida = null;

  const { error } = await supabase
    .from('ordens_servico')
    .update(dados)
    .eq('id', id);

  if (error) throw error;
}

export async function enviarNotaFiscal({ osId, arquivo }) {
  if (arquivo.type !== 'application/pdf') {
    throw new Error('Selecione um arquivo PDF.');
  }
  if (arquivo.size > 15 * 1024 * 1024) {
    throw new Error('O PDF deve ter no máximo 15 MB.');
  }

  const caminho = `${osId}/nota-${Date.now()}-${gerarUuid()}.pdf`;

  const { error: uploadError } = await supabase.storage
    .from('os-documentos')
    .upload(caminho, arquivo, {
      cacheControl: '3600',
      contentType: 'application/pdf',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { error } = await supabase
    .from('ordens_servico')
    .update({ nf_pdf_url: caminho, updated_at: new Date().toISOString() })
    .eq('id', osId);

  if (error) throw error;
  return caminho;
}

export async function criarUrlAssinadaDocumento(caminho) {
  if (/^https?:\/\//i.test(caminho)) return caminho;

  const { data, error } = await supabase.storage
    .from('os-documentos')
    .createSignedUrl(caminho, 60 * 60);

  if (error) throw error;
  return data.signedUrl;
}

export async function listarFotos(osId) {
  const { data, error } = await supabase
    .from('os_fotos')
    .select('*')
    .eq('os_id', osId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function enviarFoto({ osId, tipo, arquivo }) {
  const caminho = `${osId}/${tipo}/${Date.now()}-${gerarUuid()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('os-fotos')
    .upload(caminho, arquivo, {
      cacheControl: '3600',
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from('os_fotos')
    .insert({
      os_id: osId,
      tipo,
      url_imagem: caminho,
      descricao_foto: null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function criarUrlAssinadaFoto(caminho) {
  if (/^https?:\/\//i.test(caminho)) return caminho;

  const { data, error } = await supabase.storage
    .from('os-fotos')
    .createSignedUrl(caminho, 60 * 60);

  if (error) throw error;
  return data.signedUrl;
}