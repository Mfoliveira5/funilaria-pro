export const STATUS_OS = [
  { id: 'entrada', label: 'Entrada', className: 'bg-sky-100 text-sky-700' },
  { id: 'execucao', label: 'Em execução', className: 'bg-amber-100 text-amber-800' },
  { id: 'pronto', label: 'Pronto', className: 'bg-emerald-100 text-emerald-700' },
  { id: 'entregue', label: 'Entregue', className: 'bg-slate-200 text-slate-700' },
  { id: 'cancelado', label: 'Cancelado', className: 'bg-red-100 text-red-700' },
];

export const STATUS_OS_MAP = Object.fromEntries(
  STATUS_OS.map((status) => [status.id, status]),
);

export const TIPOS_AVARIA = [
  { id: 'amassado', label: 'Amassado' },
  { id: 'riscado', label: 'Riscado' },
  { id: 'quebrado', label: 'Quebrado' },
  { id: 'faltando', label: 'Faltando' },
];

export const PECAS_VEICULO = [
  { id: 'para_choque_dianteiro', label: 'Para-choque dianteiro' },
  { id: 'capo', label: 'Capô' },
  { id: 'porta_motorista', label: 'Porta motorista' },
  { id: 'porta_passageiro', label: 'Porta passageiro' },
  { id: 'laterais', label: 'Laterais' },
  { id: 'teto', label: 'Teto' },
  { id: 'traseira', label: 'Traseira' },
];

export const CHECKLIST_ITENS_INICIAL = {
  estepe: false,
  macaco_chave_roda: false,
  radio_multimidia: false,
  luz_injecao_acesa: false,
  nivel_combustivel: '1/2',
};

export const ITENS_PERTENCES = [
  {
    id: 'estepe',
    label: 'Estepe',
    descricao: 'Pneu estepe presente no veículo',
  },
  {
    id: 'macaco_chave_roda',
    label: 'Macaco / chave de roda',
    descricao: 'Ferramentas para troca de pneu',
  },
  {
    id: 'radio_multimidia',
    label: 'Rádio / multimídia',
    descricao: 'Equipamento presente no painel',
  },
  {
    id: 'luz_injecao_acesa',
    label: 'Luz de injeção acesa',
    descricao: 'Marque se o aviso estiver aceso no painel',
  },
];

export const NIVEIS_COMBUSTIVEL = [
  { id: 'reserva', label: 'Reserva' },
  { id: '1/4', label: '1/4' },
  { id: '1/2', label: '1/2' },
  { id: '3/4', label: '3/4' },
  { id: 'cheio', label: 'Cheio' },
];

export const TIPOS_FOTO = [
  {
    id: 'entrada',
    label: 'Fotos de entrada',
    descricao: 'Estado geral do veículo no recebimento',
  },
  {
    id: 'avaria',
    label: 'Fotos de avarias',
    descricao: 'Detalhes dos danos e das peças afetadas',
  },
  {
    id: 'saida',
    label: 'Fotos de saída',
    descricao: 'Registro do veículo após a conclusão',
  },
];

export function getPecaLabel(id) {
  return PECAS_VEICULO.find((peca) => peca.id === id)?.label ?? id;
}

export function getAvariaLabel(id) {
  return TIPOS_AVARIA.find((tipo) => tipo.id === id)?.label ?? id;
}