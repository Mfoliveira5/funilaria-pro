import {
  CHECKLIST_ITENS_INICIAL,
  ITENS_PERTENCES,
  NIVEIS_COMBUSTIVEL,
} from '../../utils/osConstants';

export default function ChecklistItens({ value, onChange, disabled = false }) {
  const dados = { ...CHECKLIST_ITENS_INICIAL, ...(value ?? {}) };

  function alternarItem(id) {
    onChange({ ...dados, [id]: !dados[id] });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {ITENS_PERTENCES.map((item) => {
          const marcado = Boolean(dados[item.id]);

          return (
            <label
              key={item.id}
              className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition ${
                marcado
                  ? 'border-brand-500 bg-orange-50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <input
                type="checkbox"
                checked={marcado}
                onChange={() => alternarItem(item.id)}
                disabled={disabled}
                className="h-6 w-6 shrink-0 accent-orange-600"
              />
              <span>
                <span className="block text-sm font-bold text-slate-800">{item.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                  {item.descricao}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <fieldset>
        <legend className="text-sm font-bold text-slate-800">Nível de combustível</legend>
        <p className="mt-1 text-xs text-slate-500">Toque na opção mais próxima do marcador.</p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {NIVEIS_COMBUSTIVEL.map((nivel) => {
            const selecionado = dados.nivel_combustivel === nivel.id;

            return (
              <button
                key={nivel.id}
                type="button"
                disabled={disabled}
                aria-pressed={selecionado}
                onClick={() => onChange({ ...dados, nivel_combustivel: nivel.id })}
                className={`min-h-12 rounded-xl border-2 px-2 py-3 text-sm font-bold transition ${
                  selecionado
                    ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {nivel.label}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export { CHECKLIST_ITENS_INICIAL };