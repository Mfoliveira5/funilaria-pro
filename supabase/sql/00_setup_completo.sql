-- ============================================================
-- FUNILARIA PRO - SETUP COMPLETO
-- Execute TODO este arquivo no SQL Editor do Supabase.
-- Cria extensões, tabelas, índices, funções, RLS, buckets, Storage.
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. TABELAS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.clientes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome text NOT NULL,
  telefone text NOT NULL,
  email text,
  cpf_cnpj text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.veiculos (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  placa text NOT NULL UNIQUE,
  marca_modelo text NOT NULL,
  cor text,
  ano text,
  km text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ordens_servico (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  veiculo_id uuid NOT NULL REFERENCES public.veiculos(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'entrada' CHECK (status IN ('entrada','execucao','pronto','entregue','cancelado')),
  descricao_servico text NOT NULL,
  valor_total numeric(10,2) NOT NULL DEFAULT 0,
  checklist_itens jsonb NOT NULL DEFAULT '{}'::jsonb,
  checklist_avarias jsonb NOT NULL DEFAULT '[]'::jsonb,
  nf_pdf_url text,
  observacoes_internas text,
  criado_por uuid,
  data_entrada timestamptz NOT NULL DEFAULT now(),
  data_saida timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.os_fotos (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  os_id uuid NOT NULL REFERENCES public.ordens_servico(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida','avaria')),
  url_imagem text NOT NULL,
  descricao_foto text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_veiculos_cliente_id ON public.veiculos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_veiculos_placa ON public.veiculos(placa);
CREATE INDEX IF NOT EXISTS idx_ordens_veiculo_id ON public.ordens_servico(veiculo_id);
CREATE INDEX IF NOT EXISTS idx_ordens_status ON public.ordens_servico(status);
CREATE INDEX IF NOT EXISTS idx_ordens_data_saida ON public.ordens_servico(data_saida);
CREATE INDEX IF NOT EXISTS idx_os_fotos_os_id ON public.os_fotos(os_id);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.atualizar_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clientes_updated_at ON public.clientes;
CREATE TRIGGER trg_clientes_updated_at
  BEFORE UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

DROP TRIGGER IF EXISTS trg_veiculos_updated_at ON public.veiculos;
CREATE TRIGGER trg_veiculos_updated_at
  BEFORE UPDATE ON public.veiculos
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

DROP TRIGGER IF EXISTS trg_ordens_updated_at ON public.ordens_servico;
CREATE TRIGGER trg_ordens_updated_at
  BEFORE UPDATE ON public.ordens_servico
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

-- ============================================================
-- 2. FUNÇÕES DE AUTORIZAÇÃO
-- ============================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1
      FROM auth.users AS usuario
      WHERE usuario.id = auth.uid()
        AND usuario.banned_until IS NOT NULL
        AND usuario.banned_until > pg_catalog.now()
    ) THEN ''
    ELSE COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'funcionario')
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT public.current_user_role() IN ('admin', 'administrador');
$$;

CREATE OR REPLACE FUNCTION public.has_operational_access()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND public.current_user_role() <> '';
$$;

-- ============================================================
-- 3. ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ordens_servico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.os_fotos ENABLE ROW LEVEL SECURITY;

-- Clientes
DROP POLICY IF EXISTS clientes_select_operacional ON public.clientes;
CREATE POLICY clientes_select_operacional ON public.clientes
  FOR SELECT TO authenticated
  USING (public.has_operational_access());

DROP POLICY IF EXISTS clientes_insert_operacional ON public.clientes;
CREATE POLICY clientes_insert_operacional ON public.clientes
  FOR INSERT TO authenticated
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS clientes_update_operacional ON public.clientes;
CREATE POLICY clientes_update_operacional ON public.clientes
  FOR UPDATE TO authenticated
  USING (public.has_operational_access())
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS clientes_delete_admin ON public.clientes;
CREATE POLICY clientes_delete_admin ON public.clientes
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Veículos
DROP POLICY IF EXISTS veiculos_select_operacional ON public.veiculos;
CREATE POLICY veiculos_select_operacional ON public.veiculos
  FOR SELECT TO authenticated
  USING (public.has_operational_access());

DROP POLICY IF EXISTS veiculos_insert_operacional ON public.veiculos;
CREATE POLICY veiculos_insert_operacional ON public.veiculos
  FOR INSERT TO authenticated
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS veiculos_update_operacional ON public.veiculos;
CREATE POLICY veiculos_update_operacional ON public.veiculos
  FOR UPDATE TO authenticated
  USING (public.has_operational_access())
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS veiculos_delete_admin ON public.veiculos;
CREATE POLICY veiculos_delete_admin ON public.veiculos
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Ordens de Serviço (admin vê tabela completa com valor_total)
DROP POLICY IF EXISTS os_select_admin ON public.ordens_servico;
CREATE POLICY os_select_admin ON public.ordens_servico
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS os_insert_operacional ON public.ordens_servico;
CREATE POLICY os_insert_operacional ON public.ordens_servico
  FOR INSERT TO authenticated
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS os_update_operacional ON public.ordens_servico;
CREATE POLICY os_update_operacional ON public.ordens_servico
  FOR UPDATE TO authenticated
  USING (public.has_operational_access())
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS os_delete_admin ON public.ordens_servico;
CREATE POLICY os_delete_admin ON public.ordens_servico
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- OS Fotos
DROP POLICY IF EXISTS os_fotos_select_operacional ON public.os_fotos;
CREATE POLICY os_fotos_select_operacional ON public.os_fotos
  FOR SELECT TO authenticated
  USING (public.has_operational_access());

DROP POLICY IF EXISTS os_fotos_insert_operacional ON public.os_fotos;
CREATE POLICY os_fotos_insert_operacional ON public.os_fotos
  FOR INSERT TO authenticated
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS os_fotos_update_operacional ON public.os_fotos;
CREATE POLICY os_fotos_update_operacional ON public.os_fotos
  FOR UPDATE TO authenticated
  USING (public.has_operational_access())
  WITH CHECK (public.has_operational_access());

DROP POLICY IF EXISTS os_fotos_delete_admin ON public.os_fotos;
CREATE POLICY os_fotos_delete_admin ON public.os_fotos
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 4. VIEW OPERACIONAL (sem valor_total, para funcionários)
-- ============================================================

DROP VIEW IF EXISTS public.ordens_servico_operacional;
CREATE VIEW public.ordens_servico_operacional
WITH (security_barrier = true)
AS
SELECT
  id,
  veiculo_id,
  status,
  descricao_servico,
  checklist_itens,
  checklist_avarias,
  nf_pdf_url,
  observacoes_internas,
  criado_por,
  data_entrada,
  data_saida,
  created_at,
  updated_at
FROM public.ordens_servico
WHERE public.has_operational_access();

REVOKE ALL ON public.ordens_servico_operacional FROM anon;
REVOKE ALL ON public.ordens_servico_operacional FROM public;
GRANT SELECT ON public.ordens_servico_operacional TO authenticated;

-- Trigger: não-admin não consegue alterar valor_total
CREATE OR REPLACE FUNCTION public.proteger_valor_total_os()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.valor_total := 0.00;
    ELSE
      NEW.valor_total := OLD.valor_total;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_proteger_valor_total_os ON public.ordens_servico;
CREATE TRIGGER trg_proteger_valor_total_os
  BEFORE INSERT OR UPDATE ON public.ordens_servico
  FOR EACH ROW
  EXECUTE FUNCTION public.proteger_valor_total_os();

-- ============================================================
-- 5. STORAGE BUCKETS
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('os-fotos', 'os-fotos', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('os-documentos', 'os-documentos', false)
ON CONFLICT (id) DO NOTHING;

-- Políticas Storage: os-fotos
DROP POLICY IF EXISTS os_fotos_storage_select ON storage.objects;
CREATE POLICY os_fotos_storage_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'os-fotos' AND public.has_operational_access());

DROP POLICY IF EXISTS os_fotos_storage_insert ON storage.objects;
CREATE POLICY os_fotos_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'os-fotos' AND public.has_operational_access());

DROP POLICY IF EXISTS os_fotos_storage_update ON storage.objects;
CREATE POLICY os_fotos_storage_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'os-fotos' AND public.has_operational_access())
  WITH CHECK (bucket_id = 'os-fotos' AND public.has_operational_access());

DROP POLICY IF EXISTS os_fotos_storage_delete_admin ON storage.objects;
CREATE POLICY os_fotos_storage_delete_admin ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'os-fotos' AND public.is_admin());

-- Políticas Storage: os-documentos (notas fiscais)
DROP POLICY IF EXISTS os_documentos_select ON storage.objects;
CREATE POLICY os_documentos_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'os-documentos' AND public.is_admin());

DROP POLICY IF EXISTS os_documentos_insert ON storage.objects;
CREATE POLICY os_documentos_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'os-documentos' AND public.is_admin());

DROP POLICY IF EXISTS os_documentos_update ON storage.objects;
CREATE POLICY os_documentos_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'os-documentos' AND public.is_admin())
  WITH CHECK (bucket_id = 'os-documentos' AND public.is_admin());

DROP POLICY IF EXISTS os_documentos_delete_admin ON storage.objects;
CREATE POLICY os_documentos_delete_admin ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'os-documentos' AND public.is_admin());

-- ============================================================
-- 6. COMO CRIAR O PRIMEIRO ADMINISTRADOR
-- ============================================================
-- Depois de criar o usuário em Authentication > Users, execute:
--
-- UPDATE auth.users
-- SET raw_app_meta_data =
--   COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- WHERE email = 'seu-email@exemplo.com';
--
-- Usuários sem role definido entram automaticamente como funcionário.
