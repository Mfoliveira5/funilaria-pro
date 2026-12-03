import { cloneElement, useEffect, useState } from 'react';
import {
  getAvariaLabel,
  getPecaLabel,
  PECAS_VEICULO,
  TIPOS_AVARIA,
} from '../../utils/osConstants';

function avariasDaPeca(avarias, pecaId) {
  const registro = avarias.find((item) => item?.peca === pecaId);
  return Array.isArray(registro?.avarias) ? registro.avarias : [];
}

function PecaVeiculo({ id, label, texto, tipos, onAbrir, shape, labelX, labelY, rotacao = 0 }) {
  const ativa = tipos.length > 0;

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${label}${ativa ? `, ${tipos.length} avaria(s)` : ', sem avarias'}`}
      className="cursor-pointer outline-none"
      onClick={() => onAbrir(id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onAbrir(id);
        }
      }}
    >
      <title>{label}</title>
      {cloneElement(shape, {
        fill: ativa ? '#fb923c' : '#e2e8f0',
        stroke: ativa ? '#c2410c' : '#64748b',
        strokeWidth: 2,
        className: 'transition-opacity hover:opacity-75',
      })}
      <text
        x={labelX}
        y={labelY}
        textAnchor="middle"
        dominantBaseline="middle"
        transform={rotacao ? `rotate(${rotacao} ${labelX} ${labelY})` : undefined}
        className="pointer-events-none select-none fill-slate-800 text-[11px] font-bold"
      >
        {texto}
        {ativa ? ` (${tipos.length})` : ''}
      </text>
    </g>
  );
}

export default function ChecklistAvarias({ value = [], onChange, disabled = false }) {
  const [pecaAberta, setPecaAberta] = useState(null);
  const avarias = Array.isArray(value) ? value : [];

  useEffect(() => {
    if (!pecaAberta) return undefined;

    const overflowAnterior = document.body.style.overflow;
    const aoPressionarTecla = (event) => {
      if (event.key === 'Escape') setPecaAberta(null);
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', aoPressionarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', aoPressionarTecla);
    };
  }, [pecaAberta]);

  function atualizarPeca(pecaId, tipos) {
    const outras = avarias.filter((item) => item?.peca !== pecaId);
    onChange(tipos.length ? [...outras, { peca: pecaId, avarias: tipos }] : outras);
  }

  function alternarAvaria(tipo) {
    const atuais = avariasDaPeca(avarias, pecaAberta);
    const novos = atuais.includes(tipo)
      ? atuais.filter((item) => item !== tipo)
      : [...atuais, tipo];

    atualizarPeca(pecaAberta, novos);
  }

  const tiposPecaAberta = pecaAberta ? avariasDaPeca(avarias, pecaAberta) : [];
  const avariasMarcadas = PECAS_VEICULO.map((peca) => ({
    ...peca,
    tipos: avariasDaPeca(avarias, peca.id),
  })).filter((peca) => peca.tipos.length > 0);

  return (
    <div>
      <div className="rounded-2xl bg-slate-100 p-3 sm:p-5">
        <p className="mb-2 text-center text-xs font-medium text-slate-500">
          Toque em uma peça do veículo para registrar as avarias.
        </p>

        <svg
          viewBox="0 0 320 510"
          className="mx-auto h-auto w-full max-w-[340px]"
          aria-label="Diagrama superior do veículo com peças clicáveis"
        >
          <rect x="42" y="10" width="236" height="452" rx="90" fill="#94a3b8" />

          <g fill="#0f172a">
            <rect x="8" y="92" width="28" height="84" rx="10" />
            <rect x="284" y="92" width="28" height="84" rx="10" />
            <rect x="8" y="346" width="28" height="84" rx="10" />
            <rect x="284" y="346" width="28" height="84" rx="10" />
          </g>

          <PecaVeiculo
            id="para_choque_dianteiro"
            label="Para-choque dianteiro"
            texto="Dianteiro"
            tipos={avariasDaPeca(avarias, 'para_choque_dianteiro')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="70" y="16" width="180" height="44" rx="21" />}
            labelX={160}
            labelY={38}
          />

          <PecaVeiculo
            id="capo"
            label="Capô"
            texto="Capô"
            tipos={avariasDaPeca(avarias, 'capo')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="62" y="65" width="196" height="106" rx="26" />}
            labelX={160}
            labelY={118}
          />

          <rect x="82" y="176" width="156" height="28" rx="11" fill="#475569" />

          <PecaVeiculo
            id="porta_motorista"
            label="Porta motorista"
            texto="Motorista"
            tipos={avariasDaPeca(avarias, 'porta_motorista')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="42" y="178" width="48" height="112" rx="16" />}
            labelX={66}
            labelY={234}
            rotacao={-90}
          />

          <PecaVeiculo
            id="porta_passageiro"
            label="Porta passageiro"
            texto="Passageiro"
            tipos={avariasDaPeca(avarias, 'porta_passageiro')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="230" y="178" width="48" height="112" rx="16" />}
            labelX={254}
            labelY={234}
            rotacao={90}
          />

          <PecaVeiculo
            id="teto"
            label="Teto"
            texto="Teto"
            tipos={avariasDaPeca(avarias, 'teto')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="90" y="204" width="140" height="112" rx="26" />}
            labelX={160}
            labelY={260}
          />

          <PecaVeiculo
            id="laterais"
            label="Laterais"
            texto="Lateral"
            tipos={avariasDaPeca(avarias, 'laterais')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="28" y="296" width="50" height="102" rx="16" />}
            labelX={53}
            labelY={347}
            rotacao={-90}
          />

          {/* A lateral direita compartilha o mesmo registro "laterais". */}
          <PecaVeiculo
            id="laterais"
            label="Laterais"
            texto="Lateral"
            tipos={avariasDaPeca(avarias, 'laterais')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="242" y="296" width="50" height="102" rx="16" />}
            labelX={267}
            labelY={347}
            rotacao={90}
          />

          <rect x="82" y="320" width="156" height="26" rx="11" fill="#475569" />

          <PecaVeiculo
            id="traseira"
            label="Traseira"
            texto="Traseira"
            tipos={avariasDaPeca(avarias, 'traseira')}
            onAbrir={disabled ? () => {} : setPecaAberta}
            shape={<rect x="62" y="350" width="196" height="108" rx="27" />}
            labelX={160}
            labelY={404}
          />

          <text
            x="160"
            y="490"
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-bold tracking-widest"
          >
            FRENTE DO VEÍCULO ↑
          </text>
        </svg>
      </div>

      <div className="mt-4">
        {avariasMarcadas.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-center text-sm text-slate-500">
            Nenhuma avaria marcada.
          </p>
        ) : (
          <ul className="space-y-2">
            {avariasMarcadas.map((peca) => (
              <li
                key={peca.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-orange-50 px-4 py-3"
              >
                <span className="text-sm font-bold text-slate-800">{peca.label}</span>
                <span className="flex flex-wrap gap-1.5">
                  {peca.tipos.map((tipo) => (
                    <span
                      key={tipo}
                      className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-orange-700 shadow-sm"
                    >
                      {getAvariaLabel(tipo)}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pecaAberta && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPecaAberta(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-avaria"
            className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                  Registrar avaria
                </p>
                <h3 id="titulo-avaria" className="mt-1 text-xl font-extrabold text-slate-900">
                  {getPecaLabel(pecaAberta)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPecaAberta(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-500"
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <p className="mt-3 text-sm text-slate-500">
              Selecione uma ou mais opções. Toque novamente para desmarcar.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {TIPOS_AVARIA.map((tipo) => {
                const selecionado = tiposPecaAberta.includes(tipo.id);

                return (
                  <button
                    key={tipo.id}
                    type="button"
                    aria-pressed={selecionado}
                    onClick={() => alternarAvaria(tipo.id)}
                    className={`min-h-16 rounded-2xl border-2 px-3 py-4 text-sm font-bold transition ${
                      selecionado
                        ? 'border-brand-500 bg-orange-50 text-orange-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="mr-1.5 text-lg">{selecionado ? '✓' : '○'}</span>
                    {tipo.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => atualizarPeca(pecaAberta, [])}
                className="btn-secondary flex-1"
                disabled={tiposPecaAberta.length === 0}
              >
                Limpar peça
              </button>
              <button
                type="button"
                onClick={() => setPecaAberta(null)}
                className="btn-primary flex-1"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}