-- =============================================================================
-- Multi-Tenant Clinic Scheduling Platform - Database Schema
-- Supabase Production Schema with RLS, Constraints, and Indexes
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- =============================================================================
-- ENUMS
-- =============================================================================

-- Status enum for agendamentos
DO $$ BEGIN
    CREATE TYPE public.agendamento_status AS ENUM ('marcado', 'cancelado', 'concluido');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================================================
-- FUNCTIONS
-- =============================================================================

-- Updated timestamp function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- TABLES
-- =============================================================================

-- Clinicas (main tenant table)
CREATE TABLE IF NOT EXISTS public.clinicas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome TEXT NOT NULL,
    cnpj TEXT,
    email TEXT,
    telefone TEXT,
    site TEXT,
    redes_sociais JSONB DEFAULT '{}',
    plano TEXT CHECK (plano IN ('free', 'premium')) DEFAULT 'free',
    slug TEXT UNIQUE NOT NULL,
    timezone TEXT DEFAULT 'America/Sao_Paulo',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unidades (clinic units/locations)
CREATE TABLE IF NOT EXISTS public.unidades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    endereco TEXT,
    telefone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(clinic_id, nome)
);

-- Servicos (services offered by clinics)
CREATE TABLE IF NOT EXISTS public.servicos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    descricao TEXT,
    duracao_min INTEGER NOT NULL,
    preco NUMERIC(10,2),
    cal_event_type_id TEXT,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(clinic_id, nome)
);

-- Doutores (doctors)
CREATE TABLE IF NOT EXISTS public.doutores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    especialidade TEXT,
    experiencia_anos INTEGER,
    idade INTEGER,
    contato TEXT,
    agenda_email TEXT,
    calcom_handle TEXT,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(clinic_id, nome)
);

-- Pacientes (patients)
CREATE TABLE IF NOT EXISTS public.pacientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    cpf TEXT NOT NULL,
    telefone TEXT,
    email TEXT,
    data_nasc DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(clinic_id, cpf)
);

-- Agendamentos (appointments)
CREATE TABLE IF NOT EXISTS public.agendamentos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    paciente_id UUID NOT NULL REFERENCES public.pacientes(id) ON DELETE RESTRICT,
    doutor_id UUID NOT NULL REFERENCES public.doutores(id) ON DELETE RESTRICT,
    servico_id UUID NOT NULL REFERENCES public.servicos(id) ON DELETE RESTRICT,
    dt_inicio TIMESTAMPTZ NOT NULL,
    dt_fim TIMESTAMPTZ NOT NULL,
    status public.agendamento_status DEFAULT 'marcado',
    provider TEXT CHECK (provider IN ('calcom', 'google', 'manual')),
    provider_ref TEXT,
    observacao TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (dt_fim > dt_inicio),
    UNIQUE NULLS NOT DISTINCT (provider, provider_ref)
);

-- Doutor_Servico (N:N relationship)
CREATE TABLE IF NOT EXISTS public.doutor_servico (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    doutor_id UUID NOT NULL REFERENCES public.doutores(id) ON DELETE CASCADE,
    servico_id UUID NOT NULL REFERENCES public.servicos(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(doutor_id, servico_id)
);

-- =============================================================================
-- ANTI-OVERBOOKING CONSTRAINT
-- =============================================================================

-- Prevent overlapping appointments for the same doctor
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'agendamentos_no_overlap_doutor'
    ) THEN
        ALTER TABLE public.agendamentos 
        ADD CONSTRAINT agendamentos_no_overlap_doutor 
        EXCLUDE USING gist (
            doutor_id WITH =, 
            tstzrange(dt_inicio, dt_fim, '[)') WITH &&
        )
        WHERE (status != 'cancelado');
    END IF;
END $$;

-- =============================================================================
-- INDEXES
-- =============================================================================

-- Multi-tenant indexes (clinic_id on all child tables)
CREATE INDEX IF NOT EXISTS idx_unidades_clinic_id ON public.unidades(clinic_id);
CREATE INDEX IF NOT EXISTS idx_servicos_clinic_id ON public.servicos(clinic_id);
CREATE INDEX IF NOT EXISTS idx_doutores_clinic_id ON public.doutores(clinic_id);
CREATE INDEX IF NOT EXISTS idx_pacientes_clinic_id ON public.pacientes(clinic_id);
CREATE INDEX IF NOT EXISTS idx_agendamentos_clinic_id ON public.agendamentos(clinic_id);
CREATE INDEX IF NOT EXISTS idx_doutor_servico_clinic_id ON public.doutor_servico(clinic_id);

-- Business logic indexes
CREATE INDEX IF NOT EXISTS idx_pacientes_cpf ON public.pacientes(cpf);
CREATE INDEX IF NOT EXISTS idx_agendamentos_dt_inicio ON public.agendamentos(dt_inicio);
CREATE INDEX IF NOT EXISTS idx_agendamentos_doutor_dt ON public.agendamentos(doutor_id, dt_inicio);
CREATE INDEX IF NOT EXISTS idx_doutor_servico_doutor_id ON public.doutor_servico(doutor_id);
CREATE INDEX IF NOT EXISTS idx_doutor_servico_servico_id ON public.doutor_servico(servico_id);

-- Slug lookup for tenant resolution
CREATE INDEX IF NOT EXISTS idx_clinicas_slug ON public.clinicas(slug);

-- Active records filtering
CREATE INDEX IF NOT EXISTS idx_servicos_ativo ON public.servicos(clinic_id, ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_doutores_ativo ON public.doutores(clinic_id, ativo) WHERE ativo = true;

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Drop existing triggers to avoid conflicts
DROP TRIGGER IF EXISTS tr_clinicas_updated_at ON public.clinicas;
DROP TRIGGER IF EXISTS tr_unidades_updated_at ON public.unidades;
DROP TRIGGER IF EXISTS tr_servicos_updated_at ON public.servicos;
DROP TRIGGER IF EXISTS tr_doutores_updated_at ON public.doutores;
DROP TRIGGER IF EXISTS tr_pacientes_updated_at ON public.pacientes;
DROP TRIGGER IF EXISTS tr_agendamentos_updated_at ON public.agendamentos;

-- Create updated_at triggers
CREATE TRIGGER tr_clinicas_updated_at
    BEFORE UPDATE ON public.clinicas
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tr_unidades_updated_at
    BEFORE UPDATE ON public.unidades
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tr_servicos_updated_at
    BEFORE UPDATE ON public.servicos
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tr_doutores_updated_at
    BEFORE UPDATE ON public.doutores
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tr_pacientes_updated_at
    BEFORE UPDATE ON public.pacientes
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tr_agendamentos_updated_at
    BEFORE UPDATE ON public.agendamentos
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

-- Enable RLS on all tables (policies to be added later)
ALTER TABLE public.clinicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doutores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doutor_servico ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- VIEWS
-- =============================================================================

-- Public catalog view for booking pages
CREATE OR REPLACE VIEW public.v_public_catalogo AS
SELECT 
    c.slug,
    s.id as servico_id,
    s.nome as servico_nome,
    s.descricao as servico_descricao,
    s.duracao_min,
    s.preco,
    d.id as doutor_id,
    d.nome as doutor_nome,
    d.especialidade,
    d.calcom_handle,
    ds.id as doutor_servico_id
FROM public.clinicas c
JOIN public.servicos s ON c.id = s.clinic_id
JOIN public.doutor_servico ds ON s.id = ds.servico_id
JOIN public.doutores d ON ds.doutor_id = d.id
WHERE s.ativo = true 
AND d.ativo = true;

-- Grant access to anonymous users for public booking
-- GRANT SELECT ON public.v_public_catalogo TO anon;

-- =============================================================================
-- SEED DATA
-- =============================================================================

-- Insert clinic
INSERT INTO public.clinicas (
    id, nome, cnpj, email, telefone, slug, plano
) VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    'Clínica Alfa',
    '12.345.678/0001-90',
    'contato@clinicaalfa.com.br',
    '(11) 9999-9999',
    'clinica-alfa',
    'premium'
) ON CONFLICT (slug) DO NOTHING;

-- Insert unit
INSERT INTO public.unidades (
    id, clinic_id, nome, endereco, telefone
) VALUES (
    '550e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440001',
    'Unidade Central',
    'Rua das Flores, 123 - São Paulo, SP',
    '(11) 8888-8888'
) ON CONFLICT (clinic_id, nome) DO NOTHING;

-- Insert services
INSERT INTO public.servicos (
    id, clinic_id, nome, descricao, duracao_min, preco, cal_event_type_id
) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440003',
    '550e8400-e29b-41d4-a716-446655440001',
    'Consulta Clínica Geral',
    'Consulta médica de rotina e avaliação geral',
    30,
    150.00,
    'consulta-geral-30min'
),
(
    '550e8400-e29b-41d4-a716-446655440004',
    '550e8400-e29b-41d4-a716-446655440001',
    'Consulta Cardiologia',
    'Consulta especializada em cardiologia',
    45,
    300.00,
    'consulta-cardio-45min'
) ON CONFLICT (clinic_id, nome) DO NOTHING;

-- Insert doctor
INSERT INTO public.doutores (
    id, clinic_id, nome, especialidade, experiencia_anos, idade, 
    contato, agenda_email, calcom_handle
) VALUES (
    '550e8400-e29b-41d4-a716-446655440005',
    '550e8400-e29b-41d4-a716-446655440001',
    'Dr. João Silva',
    'Clínica Geral e Cardiologia',
    15,
    45,
    'joao.silva@clinicaalfa.com.br',
    'agenda.drjoao@gmail.com',
    'dr-joao-silva'
) ON CONFLICT (clinic_id, nome) DO NOTHING;

-- Link doctor to services
INSERT INTO public.doutor_servico (
    id, clinic_id, doutor_id, servico_id
) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440006',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440005',
    '550e8400-e29b-41d4-a716-446655440003'
),
(
    '550e8400-e29b-41d4-a716-446655440007',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440005',
    '550e8400-e29b-41d4-a716-446655440004'
) ON CONFLICT (doutor_id, servico_id) DO NOTHING;

-- Insert patient
INSERT INTO public.pacientes (
    id, clinic_id, nome, cpf, telefone, email, data_nasc
) VALUES (
    '550e8400-e29b-41d4-a716-446655440008',
    '550e8400-e29b-41d4-a716-446655440001',
    'Maria Silva Santos',
    '12345678901',
    '(11) 7777-7777',
    'maria.santos@email.com',
    '1985-03-15'
) ON CONFLICT (clinic_id, cpf) DO NOTHING;

-- Insert appointment (30 minutes from now)
INSERT INTO public.agendamentos (
    id, clinic_id, paciente_id, doutor_id, servico_id,
    dt_inicio, dt_fim, status, provider, provider_ref, observacao
) VALUES (
    '550e8400-e29b-41d4-a716-446655440009',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440008',
    '550e8400-e29b-41d4-a716-446655440005',
    '550e8400-e29b-41d4-a716-446655440003',
    NOW() + INTERVAL '30 minutes',
    NOW() + INTERVAL '60 minutes',
    'marcado',
    'calcom',
    'cal_booking_123456',
    'Primeira consulta - paciente com histórico de hipertensão'
) ON CONFLICT (provider, provider_ref) DO NOTHING;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Verify schema creation
DO $$ 
DECLARE
    table_count INTEGER;
    index_count INTEGER;
    trigger_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name IN ('clinicas', 'unidades', 'servicos', 'doutores', 'pacientes', 'agendamentos', 'doutor_servico');
    
    SELECT COUNT(*) INTO index_count 
    FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND indexname LIKE 'idx_%';
    
    SELECT COUNT(*) INTO trigger_count 
    FROM information_schema.triggers 
    WHERE trigger_schema = 'public' 
    AND trigger_name LIKE 'tr_%';
    
    RAISE NOTICE 'Schema verification: % tables, % indexes, % triggers created', 
        table_count, index_count, trigger_count;
END $$;
