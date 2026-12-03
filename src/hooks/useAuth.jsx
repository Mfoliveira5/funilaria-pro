import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { getUserRole } from '../utils/permissions';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ativo = true;

    authService
      .getSession()
      .then((sessaoAtual) => {
        if (!ativo) return;
        setSession(sessaoAtual);
        setUser(sessaoAtual?.user ?? null);
      })
      .catch(() => {
        if (!ativo) return;
        setSession(null);
        setUser(null);
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });

    const cancelarInscricao = authService.onAuthStateChange((novaSessao) => {
      if (!ativo) return;
      setSession(novaSessao);
      setUser(novaSessao?.user ?? null);
      setLoading(false);
    });

    return () => {
      ativo = false;
      cancelarInscricao();
    };
  }, []);

  const signIn = useCallback(async (email, senha) => {
    const data = await authService.signIn(email, senha);
    setSession(data.session);
    setUser(data.user);
    return data;
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
    setUser(null);
  }, []);

  const role = useMemo(() => getUserRole(user), [user]);

  const value = useMemo(
    () => ({
      session,
      user,
      role,
      loading,
      isAuthenticated: Boolean(session?.user),
      signIn,
      signOut,
    }),
    [session, user, role, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }

  return contexto;
}