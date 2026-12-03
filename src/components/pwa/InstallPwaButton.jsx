import { useState } from 'react';
import { usePwaInstall } from '../../hooks/usePwaInstall';

export default function InstallPwaButton() {
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const [mostrarAjuda, setMostrarAjuda] = useState(false);

  if (isInstalled) return null;

  async function instalar() {
    if (canInstall) {
      await promptInstall();
      return;
    }

    setMostrarAjuda((valor) => !valor);
  }

  return (
    <div className="relative">
      <button type="button" onClick={instalar} className="btn-secondary">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Instalar aplicativo
      </button>

      {mostrarAjuda && (
        <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-left text-xs leading-relaxed text-slate-600 shadow-xl">
          No Chrome ou Edge, use o ícone de instalação da barra de endereço. No iPhone/iPad,
          toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
        </div>
      )}
    </div>
  );
}