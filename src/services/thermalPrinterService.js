import { EMPRESA } from '../config/empresa';
import {
  getAvariaLabel,
  getPecaLabel,
  ITENS_PERTENCES,
  STATUS_OS_MAP,
} from '../utils/osConstants';
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../utils/formatters';

// Serviços BLE usados por modelos comuns de impressoras térmicas.
// Impressoras Bluetooth Classic/SPP não são acessíveis pela Web Bluetooth API.
const SERVICOS_BLUETOOTH = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fff0-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
  '0000af30-0000-1000-8000-00805f9b34fb',
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
];

function quebrarLinha(texto, colunas) {
  // Espaços comuns separam palavras; NBSP mantém rótulo e valor juntos.
  const palavras = String(texto ?? '').split(/[ \t]+/).filter(Boolean);
  if (!palavras.length) return [''];

  const linhas = [];
  let atual = '';

  for (const palavra of palavras) {
    if (palavra.length > colunas) {
      if (atual) {
        linhas.push(atual);
        atual = '';
      }

      for (let indice = 0; indice < palavra.length; indice += colunas) {
        linhas.push(palavra.slice(indice, indice + colunas));
      }
      continue;
    }

    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (tentativa.length <= colunas) {
      atual = tentativa;
    } else {
      linhas.push(atual);
      atual = palavra;
    }
  }

  if (atual) linhas.push(atual);
  return linhas;
}

export function gerarCupomTexto({
  os,
  cliente,
  veiculo,
  avarias = [],
  checklistItens = {},
  largura = 80,
  mostrarValor = false,
}) {
  const colunas = Number(largura) === 58 ? 32 : 48;
  const linhas = [];

  const adicionar = (texto = '') => {
    String(texto).split('\n').forEach((linha) => {
      linhas.push(...quebrarLinha(linha, colunas));
    });
  };

  const centralizar = (texto) => {
    quebrarLinha(texto, colunas).forEach((linha) => {
      const esquerda = Math.max(0, Math.floor((colunas - linha.length) / 2));
      linhas.push(`${' '.repeat(esquerda)}${linha}`);
    });
  };

  const separador = () => linhas.push('-'.repeat(colunas));

  const dupla = (esquerda, direita) => {
    const a = String(esquerda);
    const b = String(direita);

    if (a.length + b.length + 1 <= colunas) {
      linhas.push(`${a}${' '.repeat(colunas - a.length - b.length)}${b}`);
    } else {
      adicionar(a);
      linhas.push(b.padStart(colunas));
    }
  };

  centralizar(EMPRESA.nome.toUpperCase());
  if (EMPRESA.subtitulo) centralizar(EMPRESA.subtitulo);
  if (EMPRESA.cnpj) centralizar(`CNPJ: ${EMPRESA.cnpj}`);
  if (EMPRESA.telefone) centralizar(`Tel: ${EMPRESA.telefone}`);
  if (EMPRESA.endereco) centralizar(EMPRESA.endereco);

  separador();
  dupla(`OS: #${os.id.slice(0, 8)}`, formatarDataHora(os.data_entrada));
  adicionar(`Status: ${STATUS_OS_MAP[os.status]?.label ?? os.status}`);

  separador();
  adicionar('CLIENTE');
  adicionar(`Nome: ${cliente?.nome ?? 'Não informado'}`);
  adicionar(`Telefone: ${cliente?.telefone ?? 'Não informado'}`);
  adicionar(`CPF/CNPJ: ${cliente?.cpf_cnpj ?? 'Não informado'}`);

  separador();
  adicionar('VEÍCULO');
  adicionar(`Placa: ${veiculo?.placa ? formatarPlaca(veiculo.placa) : 'Não informada'}`);
  adicionar(`Modelo: ${veiculo?.marca_modelo ?? 'Não informado'}`);
  adicionar(
    [
      veiculo?.cor ? `Cor:\u00a0${veiculo.cor}` : null,
      veiculo?.ano ? `Ano:\u00a0${veiculo.ano}` : null,
      veiculo?.km ? `KM:\u00a0${veiculo.km}` : null,
    ]
      .filter(Boolean)
      .join(' | ') || 'Dados complementares não informados',
  );

  separador();
  adicionar('AVARIAS');
  if (!avarias.length) {
    adicionar('Nenhuma avaria registrada.');
  } else {
    avarias.forEach((item) => {
      adicionar(
        `${getPecaLabel(item.peca)}: ${item.avarias
          .map((avaria) => getAvariaLabel(avaria))
          .join(', ')}`,
      );
    });
  }

  separador();
  adicionar('PERTENCES E ESTADO');
  const presentes = ITENS_PERTENCES.filter(
    (item) => item.id !== 'luz_injecao_acesa' && checklistItens[item.id],
  ).map((item) => item.label);
  adicionar(`Itens: ${presentes.join(', ') || 'Nenhum item marcado'}`);
  adicionar(`Luz de injeção: ${checklistItens.luz_injecao_acesa ? 'Acesa' : 'Apagada'}`);
  adicionar(`Combustível: ${checklistItens.nivel_combustivel ?? 'Não informado'}`);

  separador();
  adicionar('DESCRIÇÃO DO SERVIÇO');
  adicionar(os.descricao_servico);

  if (mostrarValor) {
    separador();
    dupla('VALOR TOTAL', formatarMoeda(os.valor_total));
  }

  separador();
  adicionar('TERMO DE VISTORIA');
  adicionar(
    'O cliente declara ter conferido o veículo e estar de acordo com as avarias, os pertences e as condições registrados nesta ordem de serviço.',
  );

  linhas.push('');
  linhas.push('');
  linhas.push('_'.repeat(colunas));
  centralizar('Assinatura do cliente');
  centralizar(cliente?.nome ?? '');
  if (cliente?.cpf_cnpj) centralizar(cliente.cpf_cnpj);

  return linhas.join('\n');
}

function normalizarAscii(texto) {
  return String(texto)
    .replace(/\u00a0/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '?');
}

export function gerarEscPos(dados) {
  const texto = gerarCupomTexto(dados);
  const bytes = [
    0x1b, 0x40, // Inicializa a impressora.
    0x1b, 0x74, 0x02, // Página de código PC850 (o texto é enviado em ASCII).
    0x1b, 0x61, 0x00, // Alinhamento à esquerda.
  ];

  texto.split('\n').forEach((linha) => {
    const ascii = normalizarAscii(linha);
    for (let indice = 0; indice < ascii.length; indice += 1) {
      bytes.push(ascii.charCodeAt(indice));
    }
    bytes.push(0x0a);
  });

  bytes.push(
    0x1b, 0x64, 0x04, // Avança o papel.
    0x1d, 0x56, 0x01, // Corte parcial, quando suportado.
  );

  return new Uint8Array(bytes);
}

export function webBluetoothDisponivel() {
  return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth);
}

async function encontrarCaracteristicaGravavel(server) {
  let servicos = [];

  try {
    servicos = await server.getPrimaryServices();
  } catch {
    // O erro detalhado será apresentado abaixo.
  }

  for (const servico of servicos) {
    try {
      const caracteristicas = await servico.getCharacteristics();
      const gravavel = caracteristicas.find(
        (caracteristica) =>
          caracteristica.properties.write ||
          caracteristica.properties.writeWithoutResponse,
      );

      if (gravavel) return gravavel;
    } catch {
      // Tenta o próximo serviço autorizado.
    }
  }

  throw new Error(
    'A impressora conectou, mas nenhum canal de escrita compatível foi encontrado.',
  );
}

async function escreverEmPartes(caracteristica, dados) {
  const tamanhoParte = 100;

  for (let inicio = 0; inicio < dados.length; inicio += tamanhoParte) {
    const parte = dados.slice(inicio, inicio + tamanhoParte);

    if (
      caracteristica.properties.writeWithoutResponse &&
      caracteristica.writeValueWithoutResponse
    ) {
      await caracteristica.writeValueWithoutResponse(parte);
    } else if (caracteristica.writeValue) {
      await caracteristica.writeValue(parte);
    } else {
      throw new Error('A característica Bluetooth não permite escrita.');
    }

    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

export async function imprimirCupomBluetooth(dados) {
  if (!webBluetoothDisponivel()) {
    throw new Error(
      'Web Bluetooth não está disponível neste navegador. Use a impressão do sistema.',
    );
  }

  // Esta chamada precisa acontecer diretamente a partir do clique do usuário.
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: SERVICOS_BLUETOOTH,
  });

  if (!device?.gatt) {
    throw new Error('O dispositivo selecionado não oferece conexão GATT.');
  }

  const server = await device.gatt.connect();

  try {
    const caracteristica = await encontrarCaracteristicaGravavel(server);
    await escreverEmPartes(caracteristica, gerarEscPos(dados));
    await new Promise((resolve) => setTimeout(resolve, 150));
    return device.name || 'Impressora Bluetooth';
  } finally {
    if (device.gatt.connected) device.gatt.disconnect();
  }
}

export { SERVICOS_BLUETOOTH };