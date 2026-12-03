import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { erro: null };
  }

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    console.error('Erro na aplicação:', erro, info);
  }

  render() {
    if (this.state.erro) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
            <h1 className="text-xl font-extrabold text-slate-900">Algo deu errado</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              O app encontrou um erro ao carregar. Tente atualizar a página. Se o problema continuar, limpe os dados do site ou abra em uma aba anônima.
            </p>
            <pre className="mt-4 max-h-48 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-red-200">
              {this.state.erro?.message || 'Erro desconhecido'}
            </pre>
            <button
              type="button"
              onClick={() => {
                if ('caches' in window) {
                  caches.keys().then((nomes) => nomes.forEach((nome) => caches.delete(nome)));
                }
                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
                }
                window.location.reload();
              }}
              className="btn-primary mt-5 w-full"
            >
              Limpar cache e atualizar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}