import { EMPRESA } from '../../config/empresa';
import {
  getAvariaLabel,
  getPecaLabel,
  ITENS_PERTENCES,
  STATUS_OS_MAP,
} from '../../utils/osConstants';
import { formatarDataHora, formatarMoeda, formatarPlaca } from '../../utils/formatters';

function Linha({ rotulo, children }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="shrink-0 font-bold">{rotulo}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

export default function CupomTermico({
  os,
  cliente,
  veiculo,
  avarias = [],
  checklistItens = {},
  largura = 80,
  mostrarValor = false,
}) {
  const presentes = ITENS_PERTENCES.filter(
    (item) => item.id !== 'luz_injecao_acesa' && checklistItens[item.id],
  );

  return (
    <div
      id="cupom-termico"
      className="cupom-termico"
      data-largura={largura}
      style={{ '--cupom-largura': `${largura}mm` }}
      aria-label="Cupom não fiscal da ordem de serviço"
    >
      <header className="text-center">
        <p className="text-[1.15em] font-bold uppercase">{EMPRESA.nome}</p>
        {EMPRESA.subtitulo && <p>{EMPRESA.subtitulo}</p>}
        {EMPRESA.cnpj && <p>CNPJ: {EMPRESA.cnpj}</p>}
        {EMPRESA.telefone && <p>Tel: {EMPRESA.telefone}</p>}
        {EMPRESA.endereco && <p>{EMPRESA.endereco}</p>}
      </header>

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <Linha rotulo={`OS #${os.id.slice(0, 8)}`}>
        {formatarDataHora(os.data_entrada)}
      </Linha>
      <p>Status: {STATUS_OS_MAP[os.status]?.label ?? os.status}</p>

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <p className="font-bold">CLIENTE</p>
      <p>Nome: {cliente?.nome ?? 'Não informado'}</p>
      <p>Telefone: {cliente?.telefone ?? 'Não informado'}</p>
      <p>CPF/CNPJ: {cliente?.cpf_cnpj ?? 'Não informado'}</p>

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <p className="font-bold">VEÍCULO</p>
      <p>Placa: {veiculo?.placa ? formatarPlaca(veiculo.placa) : 'Não informada'}</p>
      <p>Modelo: {veiculo?.marca_modelo ?? 'Não informado'}</p>
      <p>
        {[veiculo?.cor, veiculo?.ano, veiculo?.km ? `${veiculo.km} km` : null]
          .filter(Boolean)
          .join(' | ') || 'Dados complementares não informados'}
      </p>

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <p className="font-bold">AVARIAS</p>
      {avarias.length === 0 ? (
        <p>Nenhuma avaria registrada.</p>
      ) : (
        <ul>
          {avarias.map((item) => (
            <li key={item.peca}>
              {getPecaLabel(item.peca)}:{' '}
              {item.avarias.map((avaria) => getAvariaLabel(avaria)).join(', ')}
            </li>
          ))}
        </ul>
      )}

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <p className="font-bold">PERTENCES E ESTADO</p>
      <p>Itens: {presentes.map((item) => item.label).join(', ') || 'Nenhum item marcado'}</p>
      <p>Luz de injeção: {checklistItens.luz_injecao_acesa ? 'Acesa' : 'Apagada'}</p>
      <p>Combustível: {checklistItens.nivel_combustivel ?? 'Não informado'}</p>

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <p className="font-bold">DESCRIÇÃO DO SERVIÇO</p>
      <p className="whitespace-pre-wrap">{os.descricao_servico}</p>

      {mostrarValor && (
        <>
          <hr className="my-2 border-0 border-t border-dashed border-black" />
          <Linha rotulo="VALOR TOTAL">{formatarMoeda(os.valor_total)}</Linha>
        </>
      )}

      <hr className="my-2 border-0 border-t border-dashed border-black" />

      <p className="font-bold">TERMO DE VISTORIA</p>
      <p className="text-justify">
        O cliente declara ter conferido o veículo e estar de acordo com as avarias, os
        pertences e as condições registrados nesta ordem de serviço.
      </p>

      <div className="mt-10 text-center">
        <div className="border-0 border-t border-black pt-1">Assinatura do cliente</div>
        <p className="mt-1">{cliente?.nome}</p>
        {cliente?.cpf_cnpj && <p>{cliente.cpf_cnpj}</p>}
      </div>
    </div>
  );
}