import { CHECKLIST_ITENS_INICIAL, PECAS_VEICULO } from './osConstants';

export function normalizarAvarias(valor) {
  const pecasValidas = PECAS_VEICULO.map((peca) => peca.id);

  if (Array.isArray(valor)) {
    return valor
      .filter(
        (item) => pecasValidas.includes(item?.peca) && Array.isArray(item?.avarias),
      )
      .map((item) => ({
        peca: item.peca,
        avarias: [...new Set(item.avarias)],
      }))
      .filter((item) => item.avarias.length > 0);
  }

  if (valor && typeof valor === 'object') {
    return Object.entries(valor)
      .filter(([peca]) => pecasValidas.includes(peca))
      .map(([peca, avarias]) => ({
        peca,
        avarias: Array.isArray(avarias) ? [...new Set(avarias)] : [],
      }))
      .filter((item) => item.avarias.length > 0);
  }

  return [];
}

export function normalizarChecklistItens(valor) {
  const dados = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  return { ...CHECKLIST_ITENS_INICIAL, ...dados };
}