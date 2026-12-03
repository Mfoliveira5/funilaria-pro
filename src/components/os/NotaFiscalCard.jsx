import { useEffect, useState } from 'react';
import {
  criarUrlAssinadaDocumento,
  enviarNotaFiscal,
} from '../../services/ordensServicoService';
import { formatarMoeda } from '../../utils/formatters';
import { copiarTexto, montarDadosNota } from '../../utils/osComunicacao';

function NotaPdfLink({ caminho }) {
  const [url, setUrl] = useState('');
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    setUrl('');
    setErro(false);

    criarUrlAssinadaDocumento(caminho)
      .then((signedUrl) => {
        if (ativo) setUrl(signedUrl);
      })
      .catch(() => {
        if (ativo) setErro(true);
      });

    return () => {
      ativo = false;
    };
  }, [caminho]);

  if (erro) {
    return (
      <p className="text-xs text-red-600">
        Não foi possível gerar o link do PDF. Confira se o bucket `os-documentos` foi criado.
      </p>
    );
  }

  if (!url) return <p className="text-xs text-slate-500">Gerando link do PDF…</p>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 text-sm font-bold text-brand-600 hover:text-brand-700"
    >
      Abrir PDF anexado
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function NotaFiscalCard({ os, cliente, isAdmin, onNotaAtualizada }) {
  const [copiado, setCopiado] = useState(false);
  const [enviandoPdf, setEnviandoPdf] = useState(false);
  const [erro, setErro] = useState('');

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
          🔒
        </div>
        <h2 className="mt-4 font-extrabold text-slate-900">Acesso financeiro restrito</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Os dados para emissão da nota incluem o valor do serviço e estão disponíveis
          somente para administradores.
        </p>
      </div>
    );
  }

  async function copiarDados() {
    setErro('');

    try {
      await copiarTexto(montarDadosNota({ os, cliente }));
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      setErro('Não foi possível copiar automaticamente. Selecione e copie os dados manualmente.');
    }
  }

  async function anexarPdf(event) {
    const arquivo = event.target.files?.[0];
    event.target.value = '';
    if (!arquivo) return;

    setEnviandoPdf(true);
    setErro('');

    try {
      const caminho = await enviarNotaFiscal({ osId: os.id, arquivo });
      onNotaAtualizada(caminho);
    } catch (error) {
      setErro(
        error?.message ||
          'Não foi possível anexar o PDF. Execute o SQL 02_nf_documentos.sql e tente novamente.',
      );
    } finally {
      setEnviandoPdf(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl">
            🧾
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Dados para Nota MEI</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Copie os dados para agilizar o preenchimento no emissor nacional da NFS-e.
            </p>
          </div>
        </div>

        <dl className="mt-5 space-y-4 rounded-2xl bg-slate-50 p-4">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">CPF/CNPJ</dt>
            <dd className="mt-1 font-semibold text-slate-800">
              {cliente?.cpf_cnpj || 'Não informado'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Descrição do serviço
            </dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              Serviços de funilaria e pintura — {os.descricao_servico}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Valor</dt>
            <dd className="mt-1 text-lg font-extrabold text-slate-900">
              {formatarMoeda(os.valor_total)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={copiarDados} className="btn-primary min-h-12">
            {copiado ? '✓ Dados copiados!' : 'Copiar Dados'}
          </button>
          <a
            href="https://www.nfse.gov.br/EmissorNacional"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary min-h-12"
          >
            Abrir Portal Nacional da NFS-e
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Ferramenta de apoio ao preenchimento. Confira os dados, o código do serviço,
          as alíquotas e as regras vigentes antes de emitir a nota.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="font-extrabold text-slate-900">PDF da nota emitida</h3>
        <p className="mt-1 text-sm text-slate-500">
          Anexe o PDF para mantê-lo vinculado a esta OS.
        </p>

        <div className="mt-4">
          <input
            id="nota-pdf"
            type="file"
            accept="application/pdf"
            className="hidden"
            disabled={enviandoPdf}
            onChange={anexarPdf}
          />
          <label
            htmlFor="nota-pdf"
            className={`btn-secondary min-h-12 cursor-pointer ${
              enviandoPdf ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {enviandoPdf
              ? 'Enviando PDF…'
              : os.nf_pdf_url
                ? 'Substituir PDF da nota'
                : 'Anexar PDF da nota'}
          </label>
        </div>

        {os.nf_pdf_url && (
          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <NotaPdfLink caminho={os.nf_pdf_url} />
          </div>
        )}

        {erro && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {erro}
          </div>
        )}
      </section>
    </div>
  );
}

export { NotaPdfLink };