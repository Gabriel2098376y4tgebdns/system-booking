# 🏥 Medical Booking SaaS - Multi-Tenant System

Um sistema completo de agendamentos médicos multi-clínica (multi-tenant) construído com Next.js, Supabase e Cal.com.

## 🚀 Funcionalidades

### MVP - Fluxo Público
- **Booking Flow**: `/c/[slug]` → escolher serviço → (opcional) doutor → ver slots dinâmicos → preencher dados → confirmar
- **Integração Cal.com**: Slots dinâmicos em tempo real
- **Multi-tenant**: Cada clínica possui seu próprio subdomínio/slug

### Admin Dashboard
- **Gestão de Clínicas**: CRUD completo para unidades
- **Gestão de Serviços**: Configuração de serviços médicos
- **Gestão de Médicos**: Cadastro e vinculação com Cal.com
- **Relatórios**: Analytics de agendamentos

## 🛠 Tech Stack

- **Next.js 15** (App Router) - Framework React
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Estilização
- **Supabase** - Database + Auth + RLS
- **Cal.com API** - Sistema de agendamentos
- **Zod** - Validação de dados
- **Sentry** - Observabilidade e error tracking

## 📦 Estrutura do Projeto

```
app/
├── (public)/           # Rotas públicas (sem auth)
│   └── c/[slug]/      # Fluxo de booking por clínica
├── admin/             # Dashboard administrativo
├── api/               # API Routes
│   ├── public/        # APIs públicas
│   └── clinic/        # APIs admin (com auth)
├── globals.css        # Estilos globais
└── layout.tsx         # Layout principal

lib/
├── supabaseClient.ts  # Cliente Supabase (client-side)
├── supabaseServer.ts  # Cliente Supabase (server-side)
├── calcom.ts          # Integração Cal.com API
├── tenant.ts          # Resolução multi-tenant
└── validators.ts      # Validadores Zod

types/
└── domain.ts          # Tipos TypeScript do domínio
```

## 🚦 Getting Started

### 1. Instalação

```bash
# Clone o repositório
git clone <repository-url>
cd medical-booking-saas

# Instale as dependências
npm install  
pnpm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

Preencha as variáveis no `.env.local`:

```env
# Site Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Cal.com Configuration
CALCOM_API_BASE=https://api.cal.com/v1
CALCOM_API_KEY=your_calcom_api_key

# Sentry Configuration (opcional)
SENTRY_DSN=your_sentry_dsn

# Rate Limiting (opcional)
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_WINDOW_MS=900000
```

### 3. Configurar Supabase

Certifique-se de que seu schema Supabase está configurado com as tabelas:

- `clinics` (id, slug, name, timezone, is_active)
- `units` (id, clinic_id, name, address, phone)
- `services` (id, clinic_id, unit_id, name, description, duration_minutes, price, calcom_event_type_id, is_active)
- `doctors` (id, clinic_id, name, email, phone, specialty, calcom_handle, agenda_email, is_active)
- `patients` (id, clinic_id, name, cpf, phone, email)
- `bookings` (id, clinic_id, patient_id, service_id, doctor_id, unit_id, scheduled_at, duration_minutes, status, provider, provider_ref, notes)

### 4. Executar em desenvolvimento

```bash
npm run dev
```

O aplicativo estará disponível em `http://localhost:3000`.

## 🧪 Testes

### Executar testes unitários

```bash
npm run test
```

### Executar testes e2e

```bash
npm run test:e2e
```

### Verificar tipos TypeScript

```bash
npm run typecheck
```

## 🔌 Testando APIs

### APIs Públicas (sem autenticação)

#### 1. Listar serviços de uma clínica

```bash
curl http://localhost:3000/api/public/c/CLINIC_SLUG/services
```

#### 2. Listar médicos (opcionalmente filtrados por serviço)

```bash
curl http://localhost:3000/api/public/c/CLINIC_SLUG/doctors
curl http://localhost:3000/api/public/c/CLINIC_SLUG/doctors?serviceId=SERVICE_ID
```

#### 3. Listar slots disponíveis

```bash
curl "http://localhost:3000/api/public/c/CLINIC_SLUG/slots?serviceId=SERVICE_ID&doctorHandle=DOCTOR_HANDLE&start=2024-01-01T00:00:00Z&end=2024-01-08T00:00:00Z"
```

#### 4. Criar agendamento

```bash
curl -X POST http://localhost:3000/api/public/c/CLINIC_SLUG/book \\
  -H "Content-Type: application/json" \\
  -d '{
    "serviceId": "SERVICE_ID",
    "doctorHandle": "DOCTOR_HANDLE",
    "scheduledAt": "2024-01-01T10:00:00Z",
    "patient": {
      "name": "João Silva",
      "cpf": "123.456.789-01",
      "phone": "(11) 99999-9999",
      "email": "joao@example.com"
    },
    "notes": "Primeira consulta"
  }'
```

#### 5. Cancelar agendamento por CPF

```bash
curl -X POST http://localhost:3000/api/public/c/CLINIC_SLUG/cancel-by-cpf \\
  -H "Content-Type: application/json" \\
  -d '{
    "cpf": "123.456.789-01"
  }'
```

### APIs de Admin (requer autenticação Supabase)

#### 1. CRUD de Unidades

```bash
# Listar
curl http://localhost:3000/api/clinic/unidades \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Criar
curl -X POST http://localhost:3000/api/clinic/unidades \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Unidade Centro",
    "address": "Rua das Flores, 123",
    "phone": "(11) 3333-4444"
  }'

# Atualizar
curl -X PUT http://localhost:3000/api/clinic/unidades \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "UNIT_ID",
    "name": "Unidade Centro - Atualizada"
  }'

# Deletar
curl -X DELETE "http://localhost:3000/api/clinic/unidades?id=UNIT_ID" \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### 2. CRUD de Serviços

```bash
# Listar
curl http://localhost:3000/api/clinic/servicos \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Criar
curl -X POST http://localhost:3000/api/clinic/servicos \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Consulta Cardiologista",
    "description": "Consulta especializada em cardiologia",
    "duration_minutes": 60,
    "price": 200.00,
    "calcom_event_type_id": "123"
  }'
```

#### 3. CRUD de Médicos

```bash
# Listar
curl http://localhost:3000/api/clinic/doutores \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Criar
curl -X POST http://localhost:3000/api/clinic/doutores \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Dr. João Silva",
    "email": "dr.joao@clinic.com",
    "phone": "(11) 99999-8888",
    "specialty": "Cardiologia",
    "calcom_handle": "dr-joao",
    "agenda_email": "agenda.joao@clinic.com"
  }'
```

## 🌐 Estrutura de URLs

### Páginas Públicas
- `/c/[slug]` - Página de agendamento da clínica
- `/c/[slug]/obrigado` - Página de confirmação
- `/c/[slug]/meus-agendamentos` - Cancelar/reagendar por CPF

### Páginas Admin
- `/admin` - Dashboard administrativo
- `/admin/unidades` - Gerenciar unidades
- `/admin/servicos` - Gerenciar serviços  
- `/admin/doutores` - Gerenciar médicos

## 🔐 Segurança

- **Rate Limiting**: Implementado no middleware para APIs públicas
- **RLS (Row Level Security)**: Configurado no Supabase para isolamento de dados por clínica
- **Validação**: Schemas Zod para validação de entrada
- **Multi-tenant**: Isolamento por slug de clínica

## 📊 Observabilidade

O Sentry está configurado para capturar erros tanto no client quanto no server. Configure a variável `SENTRY_DSN` para ativar.

## 🚀 Deploy

### Vercel (Recomendado)

1. Conecte seu repositório no Vercel
2. Configure as variáveis de ambiente
3. Deploy automático a cada push

### Variáveis de ambiente para produção

Certifique-se de configurar todas as variáveis do `.env.example` no seu ambiente de produção.

## 📝 Próximos Passos

### Integrações Pendentes

1. **Webhooks Cal.com → n8n → Supabase**
   - Configurar webhooks do Cal.com para sincronizar alterações
   - Implementar n8n para processamento de webhooks
   - Atualizar status de agendamentos automaticamente

2. **Políticas RLS Detalhadas**
   - Implementar políticas mais granulares no Supabase
   - Configurar permissões por role (admin, doutor, paciente)

3. **Notificações**
   - Email de confirmação (Resend/SendGrid)
   - SMS de lembrete (Twilio)
   - WhatsApp para agente virtual

4. **Melhorias na UI**
   - Implementar shadcn/ui completamente
   - Adicionar loading states
   - Implementar toast notifications

5. **Analytics**
   - Implementar tracking de conversão
   - Dashboard de métricas para clínicas
   - Relatórios de agendamentos

### Schema Supabase Completo

Execute no SQL Editor do Supabase:

```sql
-- TODO: Adicione aqui o schema completo das tabelas
-- com índices, constraints e políticas RLS
```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -am 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

---

💡 **Dica**: Para desenvolvimento local rápido, você pode usar os mocks do Cal.com que já estão implementados em `lib/calcom.ts`. Para produção, substitua pelos calls reais da API.
