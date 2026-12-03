import { useEffect, useState } from 'react';
import CupomTermico from './CupomTermico';
import {
  imprimirCupomBluetooth,
  webBluetoothDisponivel,
} from '../../services/thermalPrinterService';

function mensagemBluetooth(error) {
  if (error?.name === 'NotFoundError') {
    return 'Nenhuma impressora foi selecionada.';
  }
  if (error?.name === 'SecurityError') {
    return 'A permissão para usar Bluetooth foi negada pelo navegador.';
  }
  if (error?.name === 'NetworkError') {
    return 'Não foi possível conectar à impressora. Verifique se ela está ligada e próxima.';
  }

  return error?.message || 'Não foi possível imprimir pelo Bluetooth.';
}

export default function CupomModal({
  aberto,
  onFechar,
  os,
  cliente,
  veiculo,
  avarias,
  checklistItens,
  largura,
  setLargura,
  mostrarValor,
}) {
  const [imprimindo, setImprimindo] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const bluetoothSuportado = webBluetoothDisponivel();

  useEffect(() => {
    if (!aberto) return undefined;

    const overflowAnterior = document.body.style.overflow;
    const aoPressionarTecla = (event) => {
      if (event.key === 'Escape') onFechar();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', aoPressionarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', aoPressionarTecla);
    };
  }, [aberto, onFechar]);

  useEffect(() => {
    if (aberto) {
      setErro('');
      setSucesso('');
    }
  }, [aberto]);

  if (!aberto) return null;

  async function imprimirBluetooth() {
    setImprimindo(true);
    setErro('');
    setSucesso('');

    try {
      const nome = await imprimirCupomBluetooth({
        os,
        cliente,
        veiculo,
        avarias,
        checklistItens,
        largura,
        mostrarValor,
      });
      setSucesso(`Cupom enviado para ${nome}.`);
    } catch (error) {
      setErro(mensagemBluetooth(error));
    } finally {
      setImprimindo(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-3 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onFechar();
      }}
    >
      <div className="mx-auto max-w-3xl">
        <div className="no-print rounded-t-2xl bg-white p-4 shadow-xl sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Cupom não fiscal
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                Impressão térmica
              </h2>
            </div>
            <button
              type="button"
              onClick={onFechar}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-500"
              aria-label="Fechar"
            >
              ×
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-slate-600">Largura do papel:</span>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {[58, 80].map((opcao) => (
                <button
                  key={opcao}
                  type="button"
                  onClick={() => setLargura(opcao)}
                  className={`rounded-lg px-5 py-2.5 text-sm font-bold ${
                    largura === opcao
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  {opcao} mm
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto bg-slate-200 p-3 sm:p-6">
          <CupomTermico
            os={os}
            cliente={cliente}
            veiculo={veiculo}
            avarias={avarias}
            checklistItens={checklistItens}
            largura={largura}
            mostrarValor={mostrarValor}
          />
        </div>

        <div className="no-print rounded-b-2xl bg-white p-4 shadow-xl sm:p-5">
          {erro && (
            <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {erro}
            </div>
          )}
          {sucesso && (
            <div role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {sucesso}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={imprimirBluetooth}
              disabled={!bluetoothSuportado || imprimindo}
              className="btn-primary min-h-12"
            >
              {imprimindo ? 'Enviando ao Bluetooth…' : 'Imprimir via Bluetooth'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary min-h-12"
            >
              Imprimir / salvar PDF
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            {bluetoothSuportado
              ? 'O Bluetooth direto funciona em navegadores compatíveis com Web Bluetooth e impressoras BLE. Se a sua impressora usar Bluetooth clássico/SPP, utilize a impressão do sistema ou o aplicativo do fabricante.'
              : 'Este navegador não oferece Web Bluetooth. Use a impressão do sistema, que também permite salvar o cupom em PDF.'}
          </p>
        </div>
      </div>
    </div>
  );
}