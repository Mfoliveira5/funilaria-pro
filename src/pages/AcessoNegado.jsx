import { Link } from 'react-router-dom';

export default function AcessoNegado() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl">
          🔒
        </div>
        <h1 className="mt-5 text-xl font-extrabold text-slate-900">Acesso não permitido</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Seu perfil não possui permissão para acessar esta área. Se necessário, fale com
          um administrador da oficina.
        </p>
        <Link to="/" className="btn-primary mt-6">
          Voltar ao painel
        </Link>
      </div>
    </main>
  );
}