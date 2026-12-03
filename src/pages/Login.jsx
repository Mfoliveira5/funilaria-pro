import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';

const CHAVE_EMAIL_SALVO = 'funilaria:ultimo-email';

function lerEmailSalvo() {
  try {
    return localStorage.getItem(CHAVE_EMAIL_SALVO) || '';
  } catch {
    return '';
  }
}

function obterMensagemErro(error) {
  const mensagem = error?.message?.toLowerCase() ?? '';

  if (mensagem.includes('invalid login credentials')) {
    return 'E-mail ou senha inválidos.';
  }
  if (mensagem.includes('email not confirmed')) {
    return 'Este e-mail ainda não foi confirmado. Procure o administrador.';
  }
  if (mensagem.includes('too many requests') || mensagem.includes('rate limit')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
  }
  if (mensagem.includes('failed to fetch') || mensagem.includes('network')) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet.';
  }

  return 'Não foi possível entrar. Confira os dados e tente novamente.';
}

export default function Login() {
  const { signIn, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from || '/';

  const [email, setEmail] = useState(lerEmailSalvo);
  const [lembrarEmail, setLembrarEmail] = useState(() => Boolean(lerEmailSalvo()));
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(destino, { replace: true });
    }
  }, [destino, isAuthenticated, loading, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setErro('');
    setEnviando(true);

    try {
      await signIn(email, senha);

      try {
        if (lembrarEmail) {
          localStorage.setItem(CHAVE_EMAIL_SALVO, email.trim());
        } else {
          localStorage.removeItem(CHAVE_EMAIL_SALVO);
        }
      } catch {
        // O login continua funcionando mesmo se o armazenamento estiver bloqueado.
      }

      navigate(destino, { replace: true });
    } catch (error) {
      setErro(obterMensagemErro(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 lg:grid lg:grid-cols-2">
      <section className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-orange-400/10 blur-3xl" />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative max-w-xl">
          <span className="mb-5 inline-flex rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-orange-200">
            Da entrada do veículo à entrega
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
            Sua oficina no controle, em qualquer tela.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-300">
            Centralize ordens de serviço, clientes, veículos, checklists e fotos em um
            sistema preparado para celular, tablet e computador.
          </p>

          <ul className="mt-9 space-y-4">
            {[
              'Abertura e acompanhamento de ordens de serviço',
              'Checklist de entrada, avarias e fotos de saída',
              'Permissões separadas para administrador e funcionário',
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-brand-500">
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
                    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.79 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Funilaria Pro • Gestão simples e segura
        </p>
      </section>

      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 sm:px-8 lg:min-h-0">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft sm:p-9">
            <div className="mb-8">
              <p className="mb-2 text-sm font-semibold text-brand-600">Bem-vindo de volta</p>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Acesse sua conta
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Use o e-mail e a senha fornecidos pelo administrador da oficina.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="label">
                  E-mail
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input"
                  placeholder="voce@oficina.com.br"
                  disabled={enviando}
                />
              </div>

              <div>
                <label htmlFor="senha" className="label">
                  Senha
                </label>
                <div className="relative">
                  <input
                    id="senha"
                    name="password"
                    type={mostrarSenha ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    minLength={6}
                    value={senha}
                    onChange={(event) => setSenha(event.target.value)}
                    className="input pr-12"
                    placeholder="Digite sua senha"
                    disabled={enviando}
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((valor) => !valor)}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 transition hover:text-slate-700"
                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {mostrarSenha ? (
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.2A10.7 10.7 0 0 1 12 4c5 0 8.5 4.5 9.5 6a11.8 11.8 0 0 1-2.2 2.8M6.2 6.2C3.8 7.8 2.4 10.2 2.1 11c1 1.5 4.5 6 9.9 6 1.6 0 3-.3 4.3-.9" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" strokeLinejoin="round" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={lembrarEmail}
                  onChange={(event) => setLembrarEmail(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-500"
                  disabled={enviando}
                />
                <span>
                  <span className="font-semibold text-slate-700">Lembrar meu e-mail</span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    A sessão também permanece conectada neste aparelho.
                  </span>
                </span>
              </label>

              {erro && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {erro}
                </div>
              )}

              <button type="submit" disabled={enviando} className="btn-primary w-full py-3">
                {enviando ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Entrando…
                  </>
                ) : (
                  'Entrar no sistema'
                )}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">
            Acesso restrito aos usuários cadastrados no sistema.
          </p>
        </div>
      </main>
    </div>
  );
}