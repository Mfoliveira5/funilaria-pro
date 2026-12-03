import { useEffect, useState } from 'react';
import { comprimirImagem } from '../../services/imageCompression';
import { criarUrlAssinadaFoto } from '../../services/ordensServicoService';
import { gerarUuid } from '../../utils/formatters';
import { TIPOS_FOTO } from '../../utils/osConstants';

function FotoLocal({ foto, onRemover, disabled }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const objectUrl = URL.createObjectURL(foto.arquivo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [foto.arquivo]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      {url && <img src={url} alt={foto.nomeOriginal} className="aspect-square w-full object-cover" />}
      <button
        type="button"
        onClick={onRemover}
        disabled={disabled}
        className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-lg text-white shadow"
        aria-label={`Remover ${foto.nomeOriginal}`}
      >
        ×
      </button>
      <div className="bg-white px-2 py-1.5 text-[10px] text-slate-500">
        {Math.max(1, Math.round(foto.arquivo.size / 1024))} KB • pronta para envio
      </div>
    </div>
  );
}

function FotoRemota({ foto }) {
  const [url, setUrl] = useState('');
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    setErro(false);

    criarUrlAssinadaFoto(foto.url_imagem)
      .then((signedUrl) => {
        if (ativo) setUrl(signedUrl);
      })
      .catch(() => {
        if (ativo) setErro(true);
      });

    return () => {
      ativo = false;
    };
  }, [foto.url_imagem]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      {url ? (
        <img
          src={url}
          alt={foto.descricao_foto || `Foto de ${foto.tipo}`}
          className="aspect-square w-full object-cover"
        />
      ) : (
        <div className="flex aspect-square items-center justify-center p-3 text-center text-xs text-slate-500">
          {erro ? 'Não foi possível carregar a foto.' : 'Carregando foto…'}
        </div>
      )}
      <div className="bg-white px-2 py-1.5 text-[10px] font-medium text-emerald-700">
        Foto já enviada
      </div>
    </div>
  );
}

export default function FotosOS({
  fotosNovas,
  fotosExistentes = [],
  onAdd,
  onRemover,
  onProcessandoChange,
  disabled = false,
}) {
  const [processando, setProcessando] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    onProcessandoChange?.(Boolean(processando));
  }, [processando, onProcessandoChange]);

  async function processarArquivos(tipo, event) {
    const arquivos = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!arquivos.length) return;

    setProcessando(tipo);
    setErro('');

    const novos = [];
    let falhas = 0;

    for (const arquivo of arquivos) {
      try {
        const comprimido = await comprimirImagem(arquivo);
        novos.push({
          id: gerarUuid(),
          arquivo: comprimido,
          nomeOriginal: arquivo.name,
        });
      } catch {
        falhas += 1;
      }
    }

    if (novos.length) onAdd(tipo, novos);
    if (falhas) {
      setErro(
        `${falhas} ${falhas === 1 ? 'imagem não pôde ser processada' : 'imagens não puderam ser processadas'}. Tente usar JPG ou PNG.`,
      );
    }

    setProcessando(null);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-sky-50 px-4 py-3 text-xs leading-relaxed text-sky-800">
        As fotos são opcionais. A compressão automática reduz cada imagem para no máximo
        1600 px e aproximadamente 800 KB antes do envio.
      </div>

      {erro && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {erro}
        </div>
      )}

      {TIPOS_FOTO.map((tipo) => {
        const locais = fotosNovas[tipo.id] ?? [];
        const remotas = fotosExistentes.filter((foto) => foto.tipo === tipo.id);
        const ocupado = processando === tipo.id;

        return (
          <section key={tipo.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900">{tipo.label}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{tipo.descricao}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                {locais.length + remotas.length}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <input
                id={`camera-${tipo.id}`}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                disabled={disabled || Boolean(processando)}
                onChange={(event) => processarArquivos(tipo.id, event)}
              />
              <label
                htmlFor={`camera-${tipo.id}`}
                className={`btn-primary min-h-12 cursor-pointer px-3 ${
                  disabled || processando ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                {ocupado ? 'Processando…' : 'Tirar foto'}
              </label>

              <input
                id={`galeria-${tipo.id}`}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={disabled || Boolean(processando)}
                onChange={(event) => processarArquivos(tipo.id, event)}
              />
              <label
                htmlFor={`galeria-${tipo.id}`}
                className={`btn-secondary min-h-12 cursor-pointer px-3 ${
                  disabled || processando ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Galeria/arquivos
              </label>
            </div>

            {(locais.length > 0 || remotas.length > 0) && (
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {remotas.map((foto) => (
                  <FotoRemota key={foto.id} foto={foto} />
                ))}
                {locais.map((foto) => (
                  <FotoLocal
                    key={foto.id}
                    foto={foto}
                    disabled={disabled}
                    onRemover={() => onRemover(tipo.id, foto.id)}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export { FotoRemota, TIPOS_FOTO };