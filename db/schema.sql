-- ============================================================
-- CRM SaaS Multiempresa - Schema PostgreSQL
-- Isolamento de dados por empresa_id (multi-tenant em coluna)
-- ============================================================

-- Extensao para gen_random_uuid (Postgres 13+ tem nativo via pgcrypto)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- EMPRESAS (tenants)
-- ============================================================
CREATE TABLE IF NOT EXISTS empresas (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome          VARCHAR(150) NOT NULL,
  cnpj          VARCHAR(18) UNIQUE,
  email         VARCHAR(150),
  telefone      VARCHAR(20),
  plano         VARCHAR(30) NOT NULL DEFAULT 'free', -- free | pro | enterprise
  ativo         BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USUARIOS
-- papel: admin | gestor | atendente
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id    UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome          VARCHAR(150) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  senha_hash    VARCHAR(255) NOT NULL,
  papel         VARCHAR(20) NOT NULL DEFAULT 'atendente',
  ativo         BOOLEAN NOT NULL DEFAULT TRUE,
  ultimo_login  TIMESTAMPTZ,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (empresa_id, email)
);
CREATE INDEX IF NOT EXISTS idx_usuarios_empresa ON usuarios(empresa_id);

-- ============================================================
-- REFRESH TOKENS (para rotacao de JWT)
-- ============================================================
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token       VARCHAR(512) NOT NULL UNIQUE,
  expira_em   TIMESTAMPTZ NOT NULL,
  revogado    BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_refresh_usuario ON refresh_tokens(usuario_id);

-- ============================================================
-- CLIENTES (contatos do CRM)
-- ============================================================
CREATE TABLE IF NOT EXISTS clientes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id    UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome          VARCHAR(150) NOT NULL,
  telefone      VARCHAR(20),         -- numero whatsapp (somente digitos, com DDI)
  email         VARCHAR(150),
  documento     VARCHAR(20),         -- CPF/CNPJ
  empresa_nome  VARCHAR(150),        -- empresa do cliente (B2B)
  observacoes   TEXT,
  tags          TEXT[],              -- etiquetas livres
  responsavel_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clientes_empresa ON clientes(empresa_id);
CREATE INDEX IF NOT EXISTS idx_clientes_telefone ON clientes(empresa_id, telefone);

-- ============================================================
-- INSTANCIAS EVOLUTION (conexao WhatsApp por empresa)
-- ============================================================
CREATE TABLE IF NOT EXISTS instancias_whatsapp (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id      UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome_instancia  VARCHAR(100) NOT NULL,   -- identificador na Evolution
  status          VARCHAR(20) NOT NULL DEFAULT 'desconectado', -- desconectado | conectando | conectado
  numero          VARCHAR(20),
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (empresa_id, nome_instancia)
);
CREATE INDEX IF NOT EXISTS idx_instancias_empresa ON instancias_whatsapp(empresa_id);

-- ============================================================
-- CONVERSAS
-- ============================================================
CREATE TABLE IF NOT EXISTS conversas (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id    UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  cliente_id    UUID REFERENCES clientes(id) ON DELETE SET NULL,
  instancia_id  UUID REFERENCES instancias_whatsapp(id) ON DELETE SET NULL,
  numero        VARCHAR(20) NOT NULL,       -- numero do contato
  status        VARCHAR(20) NOT NULL DEFAULT 'aberta', -- aberta | pendente | fechada
  responsavel_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  ultima_mensagem_em TIMESTAMPTZ,
  nao_lidas     INTEGER NOT NULL DEFAULT 0,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_conversas_empresa ON conversas(empresa_id);
CREATE INDEX IF NOT EXISTS idx_conversas_cliente ON conversas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_conversas_status ON conversas(empresa_id, status);

-- ============================================================
-- MENSAGENS
-- ============================================================
CREATE TABLE IF NOT EXISTS mensagens (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id    UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  conversa_id   UUID NOT NULL REFERENCES conversas(id) ON DELETE CASCADE,
  direcao       VARCHAR(10) NOT NULL,       -- entrada | saida
  tipo          VARCHAR(20) NOT NULL DEFAULT 'texto', -- texto | imagem | audio | documento
  conteudo      TEXT,
  midia_url     TEXT,
  remetente_id  UUID REFERENCES usuarios(id) ON DELETE SET NULL, -- preenchido em saidas
  message_id_externo VARCHAR(150),          -- id da mensagem na Evolution
  status        VARCHAR(20) DEFAULT 'enviada', -- enviada | entregue | lida | erro
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mensagens_conversa ON mensagens(conversa_id, criado_em);
CREATE INDEX IF NOT EXISTS idx_mensagens_empresa ON mensagens(empresa_id);

-- ============================================================
-- FUNIS DE VENDAS
-- ============================================================
CREATE TABLE IF NOT EXISTS funis (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id  UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome        VARCHAR(120) NOT NULL,
  padrao      BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_funis_empresa ON funis(empresa_id);

CREATE TABLE IF NOT EXISTS etapas_funil (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id  UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  funil_id    UUID NOT NULL REFERENCES funis(id) ON DELETE CASCADE,
  nome        VARCHAR(80) NOT NULL,
  ordem       INTEGER NOT NULL DEFAULT 0,
  cor         VARCHAR(7) DEFAULT '#6c757d'
);
CREATE INDEX IF NOT EXISTS idx_etapas_funil ON etapas_funil(funil_id, ordem);

-- ============================================================
-- NEGOCIOS (oportunidades no funil)
-- ============================================================
CREATE TABLE IF NOT EXISTS negocios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id    UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  funil_id      UUID NOT NULL REFERENCES funis(id) ON DELETE CASCADE,
  etapa_id      UUID NOT NULL REFERENCES etapas_funil(id) ON DELETE CASCADE,
  cliente_id    UUID REFERENCES clientes(id) ON DELETE SET NULL,
  titulo        VARCHAR(150) NOT NULL,
  valor         NUMERIC(14,2) DEFAULT 0,
  status        VARCHAR(20) NOT NULL DEFAULT 'aberto', -- aberto | ganho | perdido
  responsavel_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  ordem         INTEGER NOT NULL DEFAULT 0,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fechado_em    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_negocios_empresa ON negocios(empresa_id);
CREATE INDEX IF NOT EXISTS idx_negocios_etapa ON negocios(etapa_id, ordem);

-- ============================================================
-- TAREFAS
-- ============================================================
CREATE TABLE IF NOT EXISTS tarefas (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id    UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  titulo        VARCHAR(150) NOT NULL,
  descricao     TEXT,
  cliente_id    UUID REFERENCES clientes(id) ON DELETE SET NULL,
  negocio_id    UUID REFERENCES negocios(id) ON DELETE SET NULL,
  responsavel_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  vencimento    TIMESTAMPTZ,
  concluida     BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tarefas_empresa ON tarefas(empresa_id);
CREATE INDEX IF NOT EXISTS idx_tarefas_responsavel ON tarefas(responsavel_id, concluida);

-- ============================================================
-- AUDITORIA
-- ============================================================
CREATE TABLE IF NOT EXISTS auditoria (
  id          BIGSERIAL PRIMARY KEY,
  empresa_id  UUID REFERENCES empresas(id) ON DELETE CASCADE,
  usuario_id  UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  acao        VARCHAR(60) NOT NULL,    -- ex: cliente.criar, negocio.atualizar
  entidade    VARCHAR(40),
  entidade_id UUID,
  detalhes    JSONB,
  ip          VARCHAR(45),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_auditoria_empresa ON auditoria(empresa_id, criado_em);

-- ============================================================
-- Trigger generico para atualizar atualizado_em
-- ============================================================
CREATE OR REPLACE FUNCTION set_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
  tabelas TEXT[] := ARRAY['empresas','usuarios','clientes','instancias_whatsapp',
                          'conversas','negocios','tarefas'];
BEGIN
  FOREACH t IN ARRAY tabelas LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_upd ON %I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_upd BEFORE UPDATE ON %I
       FOR EACH ROW EXECUTE FUNCTION set_atualizado_em();', t, t);
  END LOOP;
END $$;
