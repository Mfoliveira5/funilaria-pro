import { EMPRESA } from '../config/empresa';
import { getAvariaLabel, getPecaLabel, STATUS_OS_MAP } from './osConstants';
import {
  formatarDataHora,
  formatarMoeda,
  formatarPlaca,
  somenteDigitos,
} from './formatters';

export function resumoAvariasTexto(avarias = []) {
  if (!Array.isArray(avarias) || avarias.length === 0) {
    return 'Nenhuma avaria registrada.';
  }

  return avarias
    .map(
      (item) =>
        `${getPecaLabel(item.peca)}: ${item.avarias
          .map((avaria) => getAvariaLabel(avaria))
          .join(', ')}`,
    )
    .join('\n');
}

export function montarMensagemOS({ os, cliente, veiculo, mostrarValor = false }) {
  const linhas = [
    `${EMPRESA.nome} — OS #${os.id.slice(0, 8)}`,
    `Status: ${STATUS_OS_MAP[os.status]?.label ?? os.status}`,
    `Cliente: ${cliente?.nome ?? 'Não informado'}`,
    `Telefone: ${cliente?.telefone ?? 'Não informado'}`,
    `Veículo: ${veiculo?.marca_modelo ?? 'Não informado'}`,
    `Placa: ${veiculo?.placa ? formatarPlaca(veiculo.placa) : 'Não informada'}`,
    `Entrada: ${formatarDataHora(os.data_entrada)}`,
    '',
    'Resumo do serviço:',
    os.descricao_servico,
    '',
    'Avarias registradas:',
    resumoAvariasTexto(os.checklist_avarias),
  ];

  if (mostrarValor) {
    linhas.push('', `Valor total: ${formatarMoeda(os.valor_total)}`);
  }

  linhas.push('', 'Mensagem enviada pelo sistema da oficina.');
  return linhas.join('\n');
}

export function normalizarTelefoneWhatsApp(telefone) {
  let digitos = somenteDigitos(telefone);

  if (!digitos) return '';
  if (digitos.startsWith('0')) digitos = digitos.replace(/^0+/, '');

  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    return digitos;
  }

  if (digitos.length === 10 || digitos.length === 11) {
    return `55${digitos}`;
  }

  return '';
}

export function montarDadosNota({ os, cliente }) {
  return [
    `CPF/CNPJ: ${cliente?.cpf_cnpj || 'Não informado'}`,
    `Cliente: ${cliente?.nome || 'Não informado'}`,
    `Descrição do serviço: Serviços de funilaria e pintura — ${os.descricao_servico}`,
    `Valor: ${formatarMoeda(os.valor_total)}`,
  ].join('\n');
}

export async function copiarTexto(texto) {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }

  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();

  const copiado = document.execCommand('copy');
  document.body.removeChild(area);

  if (!copiado) {
    throw new Error('Não foi possível copiar automaticamente.');
  }
}