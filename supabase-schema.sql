-- Schema para Medical Booking SaaS
-- Execute este SQL no SQL Editor do Supabase

-- Criar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabela de clínicas (tenants)
CREATE TABLE clinics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  logo_url TEXT,
  primary_color VARCHAR(7) DEFAULT '#3B82F6',
  settings JSONB DEFAULT '{}',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de serviços
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  price DECIMAL(10,2),
  calcom_event_type_id INTEGER,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de médicos
CREATE TABLE doctors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  specialization VARCHAR(255),
  crm VARCHAR(50),
  calcom_user_id INTEGER,
  calcom_username VARCHAR(100),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de pacientes
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  cpf VARCHAR(14),
  birth_date DATE,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de agendamentos
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  calcom_booking_id INTEGER,
  status VARCHAR(50) DEFAULT 'confirmed',
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  notes TEXT,
  patient_name VARCHAR(255) NOT NULL,
  patient_email VARCHAR(255),
  patient_phone VARCHAR(20),
  patient_cpf VARCHAR(14),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de relacionamento serviços-médicos
CREATE TABLE service_doctors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES doctors(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(service_id, doctor_id)
);

-- Índices para performance
CREATE INDEX idx_clinics_slug ON clinics(slug);
CREATE INDEX idx_services_clinic_id ON services(clinic_id);
CREATE INDEX idx_doctors_clinic_id ON doctors(clinic_id);
CREATE INDEX idx_patients_clinic_id ON patients(clinic_id);
CREATE INDEX idx_patients_cpf ON patients(cpf);
CREATE INDEX idx_bookings_clinic_id ON bookings(clinic_id);
CREATE INDEX idx_bookings_start_time ON bookings(start_time);
CREATE INDEX idx_bookings_patient_cpf ON bookings(patient_cpf);

-- RLS (Row Level Security) Policies

-- Habilitar RLS em todas as tabelas
ALTER TABLE clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_doctors ENABLE ROW LEVEL SECURITY;

-- Políticas para clínicas (acesso público para leitura por slug)
CREATE POLICY "Public can read clinic by slug" ON clinics
  FOR SELECT USING (true);

-- Políticas para serviços (acesso público por clinic_id)
CREATE POLICY "Public can read services" ON services
  FOR SELECT USING (active = true);

-- Políticas para médicos (acesso público por clinic_id)
CREATE POLICY "Public can read doctors" ON doctors
  FOR SELECT USING (active = true);

-- Políticas para relacionamento serviços-médicos
CREATE POLICY "Public can read service_doctors" ON service_doctors
  FOR SELECT USING (true);

-- Políticas para pacientes (isolamento por clinic_id)
CREATE POLICY "Clinic isolation for patients" ON patients
  FOR ALL USING (
    auth.jwt() ->> 'clinic_id' = clinic_id::text OR
    auth.role() = 'service_role'
  );

-- Políticas para agendamentos (isolamento por clinic_id + acesso público para criação)
CREATE POLICY "Public can create bookings" ON bookings
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Clinic isolation for bookings" ON bookings
  FOR SELECT USING (
    auth.jwt() ->> 'clinic_id' = clinic_id::text OR
    auth.role() = 'service_role'
  );

CREATE POLICY "Public can read own bookings by CPF" ON bookings
  FOR SELECT USING (patient_cpf IS NOT NULL);

-- Funções auxiliares
CREATE OR REPLACE FUNCTION get_clinic_by_slug(slug_param TEXT)
RETURNS TABLE(
  id UUID,
  name VARCHAR(255),
  slug VARCHAR(100),
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  logo_url TEXT,
  primary_color VARCHAR(7),
  settings JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT c.id, c.name, c.slug, c.email, c.phone, c.address, 
         c.logo_url, c.primary_color, c.settings
  FROM clinics c
  WHERE c.slug = slug_param AND c.active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para buscar agendamentos por CPF
CREATE OR REPLACE FUNCTION get_bookings_by_cpf(cpf_param TEXT, clinic_slug TEXT)
RETURNS TABLE(
  id UUID,
  service_name VARCHAR(255),
  doctor_name VARCHAR(255),
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  status VARCHAR(50),
  notes TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT b.id, s.name as service_name, d.name as doctor_name,
         b.start_time, b.end_time, b.status, b.notes
  FROM bookings b
  JOIN clinics c ON b.clinic_id = c.id
  JOIN services s ON b.service_id = s.id
  LEFT JOIN doctors d ON b.doctor_id = d.id
  WHERE b.patient_cpf = cpf_param 
    AND c.slug = clinic_slug
    AND c.active = true
  ORDER BY b.start_time DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clinics_updated_at BEFORE UPDATE ON clinics 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_doctors_updated_at BEFORE UPDATE ON doctors 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Dados de exemplo (opcional)
INSERT INTO clinics (name, slug, email, phone, address) VALUES
('Clínica São Paulo', 'sao-paulo', 'contato@clinicasp.com.br', '(11) 99999-9999', 'Av. Paulista, 1000 - São Paulo, SP'),
('Clínica Rio de Janeiro', 'rio-de-janeiro', 'contato@clinicarj.com.br', '(21) 99999-9999', 'Rua Copacabana, 500 - Rio de Janeiro, RJ');

-- Inserir alguns serviços de exemplo
INSERT INTO services (clinic_id, name, description, duration_minutes, price) VALUES
((SELECT id FROM clinics WHERE slug = 'sao-paulo'), 'Consulta Clínica Geral', 'Consulta médica de rotina', 30, 150.00),
((SELECT id FROM clinics WHERE slug = 'sao-paulo'), 'Consulta Cardiologia', 'Consulta especializada em cardiologia', 45, 300.00),
((SELECT id FROM clinics WHERE slug = 'rio-de-janeiro'), 'Consulta Clínica Geral', 'Consulta médica de rotina', 30, 140.00);

-- Inserir alguns médicos de exemplo
INSERT INTO doctors (clinic_id, name, email, specialization, crm) VALUES
((SELECT id FROM clinics WHERE slug = 'sao-paulo'), 'Dr. João Silva', 'joao@clinicasp.com.br', 'Clínica Geral', 'CRM/SP 123456'),
((SELECT id FROM clinics WHERE slug = 'sao-paulo'), 'Dra. Maria Santos', 'maria@clinicasp.com.br', 'Cardiologia', 'CRM/SP 789012'),
((SELECT id FROM clinics WHERE slug = 'rio-de-janeiro'), 'Dr. Pedro Costa', 'pedro@clinicarj.com.br', 'Clínica Geral', 'CRM/RJ 345678');
