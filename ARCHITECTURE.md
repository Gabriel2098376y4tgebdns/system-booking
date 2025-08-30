# Architecture Document
## Multi-Tenant Clinic Scheduling Platform

**Document Version:** 1.0  
**Date:** August 28, 2025  
**Authors:** Principal Architect  
**Audience:** Founders, Product, Senior Engineers, DevOps, Data/Privacy Teams

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Context & Requirements](#2-context--requirements)
3. [Architecture Overview](#3-architecture-overview)
4. [Component Design](#4-component-design)
5. [Data Design](#5-data-design)
6. [Integration Design](#6-integration-design)
7. [API Contracts](#7-api-contracts)
8. [Security, Privacy & Compliance](#8-security-privacy--compliance)
9. [Scalability & Resilience](#9-scalability--resilience)
10. [Observability & Operations](#10-observability--operations)
11. [Testing & Migration Plan](#11-testing--migration-plan)
12. [Risks, Trade-offs & ADRs](#12-risks-trade-offs--adrs)
13. [RACI & Ownership](#13-raci--ownership)
14. [Definition of Done (DoD) & Acceptance Criteria](#14-definition-of-done-dod--acceptance-criteria)
15. [Open Questions & Next Steps](#15-open-questions--next-steps)

---

## 1. Executive Summary

### Problem Statement
Healthcare clinics need a scalable, multi-tenant scheduling platform that enables patients to book appointments online while providing administrators complete control over their services, doctors, and availability. The system must handle thousands of clinics with complete data isolation and LGPD compliance.

### Solution Scope
A multi-tenant SaaS platform with:
- **Public booking flow**: Patients book via `/c/[slug]` without authentication
- **Admin portal**: Clinic staff manage units, services, doctors, and pricing
- **WhatsApp integration**: Automated booking/rebooking links and cancellations
- **Real-time availability**: Integration with Cal.com and Google Calendar

### Key Architectural Decisions

| Decision | Option Chosen | Rationale |
|----------|---------------|-----------|
| Multi-tenancy | Row-Level Security (RLS) | Data isolation, cost efficiency, simpler ops |
| Frontend | Next.js App Router | SSR, API routes, TypeScript support |
| Database | Supabase (Postgres) | Built-in RLS, Auth, real-time capabilities |
| Scheduling | Cal.com API | Mature platform, Google Calendar integration |
| Hosting | Vercel | Next.js optimization, global CDN, auto-scaling |
| Notifications | n8n + WhatsApp | Low-code automation, cost-effective |

### Trade-offs
- **RLS vs Separate DBs**: Chose RLS for cost efficiency, accepting query complexity
- **Cal.com dependency**: External dependency for core feature, mitigated with caching
- **Serverless vs Containers**: Chose serverless for cost and scaling, accepting cold starts

---

## 2. Context & Requirements

### Functional Requirements

#### Core User Journeys
1. **Patient Booking**
   - Access clinic page via `/c/[clinic-slug]`
   - Select service → optional doctor → view available slots
   - Provide personal data (name, CPF, phone, email, notes)
   - Confirm booking → receive confirmation

2. **Patient Cancel/Rebook**
   - Enter CPF to find next appointment
   - Cancel (reflects in Cal.com/Google) or rebook via new link

3. **Admin Management**
   - Login with Supabase Auth
   - CRUD operations: units, services, doctors
   - Configure Cal.com handles and Google Calendar emails

4. **WhatsApp Agent**
   - Send booking/rebooking links to patients
   - Execute cancellations via public API

### Non-Functional Requirements

| Category | Requirement | Target |
|----------|-------------|---------|
| Scalability | Support clinics | 1,000+ tenants |
| Availability | Uptime | 99.9% (8.76h downtime/year) |
| Performance | Page load | <2s (75th percentile) |
| Performance | API response | <500ms (95th percentile) |
| Security | Data isolation | 100% via RLS |
| Compliance | LGPD | Full compliance |
| Recovery | RPO | ≤24h (database backups) |
| Recovery | RTO | ≤4h (disaster recovery) |

### Constraints
- **Budget**: Startup-friendly, pay-as-you-scale pricing
- **Team**: 2-3 developers, minimal DevOps overhead
- **Timeline**: MVP in 8 weeks, production in 12 weeks
- **Geography**: Brazil-focused (LGPD compliance)

### Assumptions
- Average clinic: 50 appointments/day
- Peak load: 10x average during business hours
- Data retention: 7 years for compliance
- Integration uptime: Cal.com 99.5%, Google Calendar 99.9%

---

## 3. Logical Architecture

### C4 Context Diagram

```mermaid
C4Context
    title System Context - Medical Booking SaaS

    Person(patient, "Patient", "Books appointments via public pages")
    Person(admin, "Clinic Admin", "Manages clinic data and settings")
    Person(agent, "WhatsApp Agent", "Automated booking assistant")
    
    System(booking_saas, "Medical Booking SaaS", "Multi-tenant scheduling platform")
    
    System_Ext(calcom, "Cal.com", "Scheduling service with Google Calendar")
    System_Ext(whatsapp, "WhatsApp Business", "Messaging platform")
    System_Ext(n8n, "n8n", "Workflow automation")
    System_Ext(sentry, "Sentry", "Error tracking and monitoring")
    
    Rel(patient, booking_saas, "Books appointments")
    Rel(admin, booking_saas, "Manages clinic")
    Rel(agent, whatsapp, "Sends messages")
    Rel(whatsapp, n8n, "Webhook notifications")
    Rel(n8n, booking_saas, "API calls")
    Rel(booking_saas, calcom, "Manages availability")
    Rel(booking_saas, sentry, "Error reporting")
```

### C4 Container Diagram

```mermaid
C4Container
    title Container Diagram - Medical Booking SaaS

    Person(patient, "Patient")
    Person(admin, "Clinic Admin")
    
    Container_Boundary(saas, "Medical Booking SaaS") {
        Container(web_app, "Web Application", "Next.js, React", "Public booking pages and admin portal")
        Container(api, "API Layer", "Next.js API Routes", "REST endpoints for booking and admin")
        Container(middleware, "Middleware", "Next.js Middleware", "Rate limiting, tenant resolution")
        Container(auth, "Auth Service", "Supabase Auth", "Authentication and authorization")
        Container(database, "Database", "Supabase Postgres", "Multi-tenant data with RLS")
    }
    
    System_Ext(calcom, "Cal.com API")
    System_Ext(n8n, "n8n Workflows")
    
    Rel(patient, web_app, "HTTPS")
    Rel(admin, web_app, "HTTPS")
    Rel(web_app, api, "Internal calls")
    Rel(api, middleware, "Request processing")
    Rel(api, auth, "Authentication")
    Rel(api, database, "SQL queries with RLS")
    Rel(api, calcom, "HTTPS API calls")
    Rel(n8n, api, "Webhook calls")
```

### Sequence Diagrams

#### Book Appointment Flow

```mermaid
sequenceDiagram
    participant P as Patient
    participant W as Web App
    participant M as Middleware
    participant A as API
    participant D as Database
    participant C as Cal.com
    
    P->>W: Access /c/clinic-slug
    W->>M: Route request
    M->>M: Resolve tenant by slug
    M->>A: GET /api/public/c/{slug}/services
    A->>D: Query services (RLS: clinic_id)
    D-->>A: Return services
    A-->>W: Services list
    
    P->>W: Select service
    W->>A: GET /api/public/c/{slug}/doctors?serviceId=123
    A->>D: Query doctors for service
    D-->>A: Return doctors
    A-->>W: Doctors list
    
    P->>W: Select doctor (optional)
    W->>A: GET /api/public/c/{slug}/slots?serviceId=123&doctorHandle=dr-smith
    A->>C: GET /users/{doctorHandle}/availability
    C-->>A: Available slots
    A->>A: Filter and limit to 10 slots
    A-->>W: Available slots
    
    P->>W: Fill patient data + select slot
    W->>A: POST /api/public/c/{slug}/book
    Note over A: Idempotency-Key header required
    A->>D: Begin transaction
    A->>D: Insert patient (if new)
    A->>C: POST /bookings (create appointment)
    C-->>A: Booking confirmation
    A->>D: Insert appointment record
    A->>D: Commit transaction
    A-->>W: Booking success
    W-->>P: Redirect to /c/{slug}/obrigado
```

#### Cancel by CPF Flow

```mermaid
sequenceDiagram
    participant P as Patient/Agent
    participant A as API
    participant D as Database
    participant C as Cal.com
    
    P->>A: POST /api/public/c/{slug}/cancel-by-cpf
    Note over A: Body: {cpf: "12345678901"}
    A->>D: Query next appointment by CPF
    Note over D: WHERE patient_cpf = ? AND start_time > NOW()
    D-->>A: Return appointment or null
    
    alt Appointment found
        A->>C: DELETE /bookings/{calcom_booking_id}
        C-->>A: Cancellation confirmed
        A->>D: Update appointment status = 'cancelled'
        A-->>P: {success: true, appointment: {...}}
    else No appointment
        A-->>P: {success: false, error: "No upcoming appointment found"}
    end
```

#### Rebook Flow

```mermaid
sequenceDiagram
    participant P as Patient
    participant A as API
    participant D as Database
    participant C as Cal.com
    
    P->>A: POST /api/public/c/{slug}/cancel-by-cpf
    Note over A: With rebook=true parameter
    A->>D: Query next appointment
    A->>C: DELETE /bookings/{calcom_booking_id}
    A->>D: Update appointment status = 'cancelled'
    
    A->>A: Generate rebook token
    A->>D: Store rebook session
    A-->>P: {success: true, rebookUrl: "/c/{slug}?rebook={token}"}
    
    Note over P: Patient clicks rebook link
    P->>A: GET /c/{slug}?rebook={token}
    A->>D: Validate rebook token
    A-->>P: Pre-filled booking form
```

---

## 4. Physical/Deployment Architecture

### Environments

| Environment | Purpose | Infrastructure |
|-------------|---------|----------------|
| Development | Local development | Local Next.js + Supabase local |
| Staging | Integration testing | Vercel Preview + Supabase staging |
| Production | Live system | Vercel Pro + Supabase Pro |

### Production Architecture

```mermaid
graph TB
    subgraph "Vercel (Global)"
        LB[Load Balancer]
        CDN[Edge Cache/CDN]
        APP[Next.js App<br/>Multiple Regions]
    end
    
    subgraph "Supabase (Brazil South)"
        AUTH[Supabase Auth]
        DB[Postgres with RLS]
        STORAGE[File Storage]
    end
    
    subgraph "External Services"
        CALCOM[Cal.com API]
        GCAL[Google Calendar]
        N8N[n8n Cloud]
        SENTRY[Sentry]
    end
    
    CDN --> LB
    LB --> APP
    APP --> AUTH
    APP --> DB
    APP --> CALCOM
    CALCOM --> GCAL
    N8N --> APP
    APP --> SENTRY
```

### Networking & Security

| Component | Configuration |
|-----------|--------------|
| HTTPS | Enforced everywhere, TLS 1.3 minimum |
| CORS | Strict origin controls for admin APIs |
| Rate Limiting | 60 req/min per IP on public APIs |
| Secrets | Vercel Environment Variables |
| Database | Connection pooling, SSL required |

### Secrets Management

| Secret | Storage | Rotation |
|--------|---------|----------|
| Supabase Keys | Vercel env vars | Manual, quarterly |
| Cal.com API Key | Vercel env vars | Manual, on breach |
| JWT Secrets | Supabase managed | Automatic |
| Webhook Secrets | Vercel env vars | Manual, on breach |

---

## 5. Data Architecture

### Entity Relationship Diagram

```mermaid
erDiagram
    CLINICS {
        uuid id PK
        varchar slug UK "URL identifier"
        varchar name
        varchar email
        varchar phone
        text address
        varchar logo_url
        varchar primary_color
        jsonb settings
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    UNITS {
        uuid id PK
        uuid clinic_id FK
        varchar name
        text address
        varchar phone
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    SERVICES {
        uuid id PK
        uuid clinic_id FK
        uuid unit_id FK
        varchar name
        text description
        integer duration_minutes
        decimal price
        integer calcom_event_type_id
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    DOCTORS {
        uuid id PK
        uuid clinic_id FK
        varchar name
        varchar email
        varchar phone
        varchar specialization
        varchar crm
        varchar calcom_handle
        varchar agenda_email
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    DOCTOR_SERVICES {
        uuid id PK
        uuid doctor_id FK
        uuid service_id FK
        timestamp created_at
    }
    
    PATIENTS {
        uuid id PK
        uuid clinic_id FK
        varchar name
        varchar email
        varchar phone
        varchar cpf UK
        date birth_date
        text address
        timestamp created_at
        timestamp updated_at
    }
    
    APPOINTMENTS {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid service_id FK
        uuid doctor_id FK
        uuid unit_id FK
        integer calcom_booking_id
        varchar status
        timestamp start_time
        timestamp end_time
        text notes
        decimal price_paid
        varchar payment_method
        timestamp created_at
        timestamp updated_at
    }
    
    AUDIT_LOGS {
        uuid id PK
        uuid clinic_id FK
        varchar entity_type
        uuid entity_id
        varchar action
        jsonb old_values
        jsonb new_values
        uuid user_id
        timestamp created_at
    }

    CLINICS ||--o{ UNITS : "has"
    CLINICS ||--o{ SERVICES : "offers"
    CLINICS ||--o{ DOCTORS : "employs"
    CLINICS ||--o{ PATIENTS : "serves"
    CLINICS ||--o{ APPOINTMENTS : "manages"
    UNITS ||--o{ SERVICES : "provides"
    SERVICES ||--o{ DOCTOR_SERVICES : "assigned_to"
    DOCTORS ||--o{ DOCTOR_SERVICES : "provides"
    DOCTORS ||--o{ APPOINTMENTS : "attends"
    PATIENTS ||--o{ APPOINTMENTS : "books"
    SERVICES ||--o{ APPOINTMENTS : "includes"
    UNITS ||--o{ APPOINTMENTS : "hosts"
```

### Multi-Tenant Strategy

**Approach**: Row-Level Security (RLS) with `clinic_id` isolation

**RLS Policies Example**:
```sql
-- Services table policy
CREATE POLICY "clinic_isolation_services" ON services
    USING (clinic_id = current_setting('app.current_clinic_id')::uuid);

-- Public read access for booking flow
CREATE POLICY "public_read_services" ON services
    FOR SELECT USING (active = true);
```

**Tenant Resolution**:
- Middleware extracts clinic slug from URL
- Lookup clinic_id from slug
- Set session variable: `SET app.current_clinic_id = 'uuid'`
- All queries automatically filtered by RLS

### Indexing Strategy

| Table | Index | Purpose |
|-------|-------|---------|
| clinics | slug (unique) | Tenant resolution |
| appointments | (clinic_id, start_time) | Schedule queries |
| appointments | (patient_cpf, start_time) | Cancel by CPF |
| patients | (clinic_id, cpf) | Patient lookup |
| services | (clinic_id, active) | Public API filtering |

### Backup & Disaster Recovery

| Component | Backup Frequency | Retention | RTO Target |
|-----------|------------------|-----------|------------|
| Database | Continuous WAL + Daily snapshots | 30 days | 4 hours |
| File Storage | Daily incremental | 90 days | 2 hours |
| Configuration | Git-based | Indefinite | 30 minutes |

---

## 6. Integration Design

### Cal.com Integration

**API Surface**:
```typescript
interface CalcomClient {
  // Get available slots for a doctor
  getAvailability(handle: string, start: Date, end: Date): Promise<Slot[]>
  
  // Create booking
  createBooking(eventTypeId: number, booking: BookingRequest): Promise<BookingResponse>
  
  // Cancel booking
  cancelBooking(bookingId: number): Promise<void>
  
  // Get booking details
  getBooking(bookingId: number): Promise<BookingDetails>
}
```

**Error Handling & Retries**:
- **Timeout**: 5 seconds per request
- **Retries**: 3 attempts with exponential backoff (500ms → 1s → 2s)
- **Circuit Breaker**: Open after 5 consecutive failures, 30s recovery
- **Fallback**: Cached availability for read operations

### Google Calendar Integration

**Flow**: Cal.com → Google Calendar (automatic)
- Doctors configure Google Calendar in Cal.com
- Appointments automatically sync to personal calendars
- Cancellations reflect immediately

### n8n Workflow Integration

**Webhook Endpoints**:
```yaml
Appointment Created:
  - Trigger: POST webhook from booking API
  - Actions: 
    - Send WhatsApp confirmation
    - Schedule reminder 24h before
    - Update CRM (if connected)

Appointment Cancelled:
  - Trigger: POST webhook from cancel API
  - Actions:
    - Send WhatsApp cancellation notice
    - Cancel reminder workflow
```

**Failure Handling**:
- **Retry Policy**: 3 attempts with 1-minute intervals
- **Dead Letter Queue**: Failed webhooks stored for 7 days
- **Monitoring**: Alert on webhook failure rate >5%

### WhatsApp Business Integration

**Message Templates**:
```yaml
Booking Confirmation:
  template: "booking_confirmed"
  params: [clinic_name, service_name, date_time, doctor_name]

Rebook Link:
  template: "rebook_link" 
  params: [clinic_name, rebook_url]

Reminder:
  template: "appointment_reminder"
  params: [clinic_name, service_name, date_time]
```

---

## 7. API Design

### Error Model

```typescript
interface APIError {
  code: string;           // Machine-readable error code
  message: string;        // Human-readable message
  details?: any;          // Additional context
  timestamp: string;      // ISO 8601 timestamp
  request_id: string;     // For tracing
}
```

### Rate Limiting

| Endpoint Pattern | Limit | Window | Response |
|------------------|-------|--------|----------|
| `/api/public/*` | 60 requests | 1 minute | 429 + Retry-After |
| `/api/admin/*` | 300 requests | 1 minute | 429 + Retry-After |

### Public API Endpoints

#### GET /api/public/c/{slug}/services

**Purpose**: List active services for a clinic

**Request**:
```http
GET /api/public/c/clinica-sao-paulo/services
```

**Response** (200):
```json
{
  "services": [
    {
      "id": "01234567-89ab-cdef-0123-456789abcdef",
      "name": "Consulta Clínica Geral",
      "description": "Consulta médica de rotina",
      "duration_minutes": 30,
      "price": 150.00
    }
  ]
}
```

**Errors**:
- `404`: Clinic not found
- `429`: Rate limit exceeded

#### GET /api/public/c/{slug}/doctors

**Purpose**: List doctors for a clinic, optionally filtered by service

**Request**:
```http
GET /api/public/c/clinica-sao-paulo/doctors?serviceId=01234567-89ab-cdef-0123-456789abcdef
```

**Response** (200):
```json
{
  "doctors": [
    {
      "id": "11234567-89ab-cdef-0123-456789abcdef",
      "name": "Dr. João Silva",
      "specialization": "Clínica Geral",
      "calcom_handle": "dr-joao-silva"
    }
  ]
}
```

#### GET /api/public/c/{slug}/slots

**Purpose**: Get available appointment slots

**Request**:
```http
GET /api/public/c/clinica-sao-paulo/slots?serviceId=123&doctorHandle=dr-joao&start=2024-12-01&end=2024-12-07
```

**Response** (200):
```json
{
  "slots": [
    {
      "start_time": "2024-12-01T09:00:00Z",
      "end_time": "2024-12-01T09:30:00Z",
      "available": true
    }
  ],
  "total_found": 25,
  "limit_applied": 10
}
```

**Business Rules**:
- Maximum 10 slots returned per request
- Only future slots (start_time > now)
- Filtered by service duration and doctor availability

#### POST /api/public/c/{slug}/book

**Purpose**: Create a new appointment booking

**Request**:
```http
POST /api/public/c/clinica-sao-paulo/book
Content-Type: application/json
Idempotency-Key: unique-request-id-12345

{
  "service_id": "01234567-89ab-cdef-0123-456789abcdef",
  "doctor_handle": "dr-joao-silva",
  "start_time": "2024-12-01T09:00:00Z",
  "patient": {
    "name": "Maria Silva",
    "cpf": "12345678901",
    "phone": "+5511999999999",
    "email": "maria@email.com"
  },
  "notes": "Primeira consulta"
}
```

**Response** (201):
```json
{
  "appointment": {
    "id": "21234567-89ab-cdef-0123-456789abcdef",
    "status": "confirmed",
    "start_time": "2024-12-01T09:00:00Z",
    "end_time": "2024-12-01T09:30:00Z",
    "confirmation_code": "ABC123"
  }
}
```

**Errors**:
- `400`: Invalid input data
- `409`: Slot no longer available
- `422`: Idempotency key reused with different data

#### POST /api/public/c/{slug}/cancel-by-cpf

**Purpose**: Cancel or rebook patient's next appointment

**Request**:
```http
POST /api/public/c/clinica-sao-paulo/cancel-by-cpf
Content-Type: application/json
Idempotency-Key: cancel-request-67890

{
  "cpf": "12345678901",
  "action": "cancel"  // or "rebook"
}
```

**Response** (200):
```json
{
  "success": true,
  "appointment": {
    "id": "21234567-89ab-cdef-0123-456789abcdef",
    "service_name": "Consulta Clínica Geral",
    "doctor_name": "Dr. João Silva",
    "start_time": "2024-12-01T09:00:00Z",
    "status": "cancelled"
  },
  "rebook_url": "/c/clinica-sao-paulo?rebook=token123"  // if action=rebook
}
```

### Admin API Endpoints

#### POST /api/admin/clinics

**Authentication**: Supabase JWT required

**Request**:
```http
POST /api/admin/clinics
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "name": "Clínica São Paulo",
  "slug": "clinica-sao-paulo",
  "email": "contato@clinicasp.com",
  "phone": "+5511999999999"
}
```

**Response** (201):
```json
{
  "clinic": {
    "id": "31234567-89ab-cdef-0123-456789abcdef",
    "name": "Clínica São Paulo",
    "slug": "clinica-sao-paulo",
    "created_at": "2024-12-01T10:00:00Z"
  }
}
```

#### Additional Admin Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/admin/units` | List clinic units |
| POST | `/api/admin/units` | Create new unit |
| PUT | `/api/admin/units/{id}` | Update unit |
| DELETE | `/api/admin/units/{id}` | Soft delete unit |
| GET | `/api/admin/services` | List services |
| POST | `/api/admin/services` | Create service |
| GET | `/api/admin/doctors` | List doctors |
| POST | `/api/admin/doctors` | Create doctor |

---

## 8. Security & Privacy

### LGPD Compliance

**Data Minimization**:
- Collect only essential fields: name, CPF, phone, email
- Optional fields clearly marked
- No sensitive health data stored

**Consent Management**:
```typescript
interface ConsentRecord {
  patient_id: uuid;
  consent_type: 'data_processing' | 'marketing';
  granted: boolean;
  timestamp: Date;
  ip_address: string;
}
```

**Data Subject Rights**:
- **Access**: GET /api/patient/data endpoint
- **Deletion**: Soft delete with 7-year retention for legal compliance
- **Portability**: JSON export of patient data
- **Rectification**: Update patient information

### Authentication & Authorization

**Public APIs**: No authentication required
- Rate-limited by IP address
- Tenant isolation via URL slug + RLS

**Admin APIs**: Supabase JWT authentication
- Role-based access control (RBAC)
- Clinic-level isolation via RLS policies
- Session timeout: 8 hours

**RLS Security Model**:
```sql
-- Example policy for appointments table
CREATE POLICY "tenant_isolation" ON appointments
USING (clinic_id = (
  SELECT id FROM clinics 
  WHERE id = current_setting('app.current_clinic_id')::uuid
));

-- Public booking policy
CREATE POLICY "public_booking_access" ON appointments
FOR INSERT WITH CHECK (true);
```

### Secrets Management

| Secret Type | Storage | Access Control |
|-------------|---------|----------------|
| Database credentials | Supabase managed | Automatic rotation |
| API keys | Vercel environment variables | Team-level access |
| JWT secrets | Supabase managed | Automatic rotation |
| Webhook signatures | Environment variables | Encrypted at rest |

### Audit Trail

**Audit Log Schema**:
```sql
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  entity_type varchar(50) NOT NULL,
  entity_id uuid,
  action varchar(20) NOT NULL, -- CREATE, UPDATE, DELETE
  old_values jsonb,
  new_values jsonb,
  user_id uuid,
  ip_address inet,
  user_agent text,
  created_at timestamp DEFAULT now()
);
```

**Logged Events**:
- All admin CRUD operations
- Patient data access and modifications
- Booking creation and cancellation
- Authentication events

### Rate Limiting Implementation

```typescript
interface RateLimitConfig {
  windowMs: number;      // 60000 (1 minute)
  maxRequests: number;   // 60 for public, 300 for admin
  keyGenerator: (req) => string;  // IP address
  onLimitReached: (req, res) => void;
}
```

**Response Headers**:
```http
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1640995200
Retry-After: 60  # When rate limited
```

---

## 9. Scalability & Reliability

### Capacity Planning

**Current Baseline (100 clinics)**:
- 5,000 appointments/day
- 50,000 slot queries/day
- 1,000 admin operations/day

**Target Scale (1,000 clinics)**:
- 50,000 appointments/day
- 500,000 slot queries/day
- 10,000 admin operations/day

### Scaling Strategies

#### Database Scaling

**Read Replicas**:
- Supabase read replicas for slot queries
- Route read traffic to replicas: 80% reads, 20% writes
- Eventual consistency acceptable for availability queries

**Connection Pooling**:
- PgBouncer with 100 max connections
- Transaction-level pooling for better utilization

**Partitioning Strategy**:
```sql
-- Partition appointments by month for performance
CREATE TABLE appointments_2024_12 PARTITION OF appointments
FOR VALUES FROM ('2024-12-01') TO ('2025-01-01');
```

#### Application Scaling

**Caching Strategy**:
- **Service Lists**: 5-minute cache per clinic
- **Doctor Lists**: 10-minute cache per service
- **Available Slots**: 30-second cache (high churn)

**CDN Strategy**:
- Static assets: 1-year cache
- API responses: No caching (dynamic data)
- Images/logos: 30-day cache

#### Queue Implementation

**RabbitMQ for Async Processing**:
```yaml
Queues:
  - booking_confirmations: Process booking notifications
  - cancellation_notifications: Process cancellation notifications
  - webhook_retries: Retry failed webhook calls
  - audit_logs: Async audit log processing

Dead Letter Queues:
  - failed_notifications: 7-day retention
  - failed_webhooks: 7-day retention
```

### SLO Definitions

| Metric | SLO | Measurement |
|--------|-----|-------------|
| Availability | 99.9% | HTTP 2xx responses |
| Latency (P95) | <500ms | API response time |
| Latency (P99) | <1s | API response time |
| Error Rate | <0.1% | HTTP 5xx responses |
| Cal.com Integration | 95% success | Booking success rate |

### Circuit Breaker Configuration

```typescript
interface CircuitBreakerConfig {
  failureThreshold: 5;        // Open after 5 failures
  resetTimeout: 30000;        // 30s before trying again
  monitoringPeriod: 60000;    // 1 minute monitoring window
}
```

**Fallback Strategies**:
- **Cal.com down**: Return cached availability + degraded mode message
- **Database slow**: Serve stale cache + async updates
- **n8n down**: Queue notifications for retry

### Auto-scaling

**Vercel Functions**:
- Automatic scaling based on request volume
- 0 to 1000+ concurrent executions
- Cold start mitigation via warming functions

**Database**:
- Supabase automatic scaling
- Connection pooling handles burst traffic
- Read replicas scale independently

---

## 10. Observability

### Logging Strategy

**Structured Logging Format**:
```json
{
  "timestamp": "2024-12-01T10:00:00Z",
  "level": "INFO",
  "service": "booking-api",
  "request_id": "req_12345",
  "clinic_id": "clinic_67890",
  "user_id": "user_11111",
  "event": "appointment_created",
  "metadata": {
    "appointment_id": "appt_22222",
    "service_id": "svc_33333",
    "duration_ms": 250
  }
}
```

**Log Levels**:
- **ERROR**: System errors, integration failures
- **WARN**: Business rule violations, degraded performance
- **INFO**: Successful operations, business events
- **DEBUG**: Detailed flow information (development only)

### Metrics Collection

**Application Metrics**:
```yaml
Counters:
  - booking_requests_total{clinic_id, status}
  - api_requests_total{endpoint, method, status_code}
  - calcom_requests_total{operation, status}

Histograms:
  - request_duration_seconds{endpoint, method}
  - booking_creation_duration_seconds
  - database_query_duration_seconds{query_type}

Gauges:
  - active_appointments_count{clinic_id}
  - available_slots_count{clinic_id, date}
  - concurrent_users
```

**Infrastructure Metrics** (via Vercel):
- Function execution time and memory usage
- Cold start frequency and duration
- Request volume and error rates

### Alerting Rules

| Alert | Condition | Severity | Action |
|-------|-----------|----------|---------|
| High Error Rate | >1% 5xx responses in 5min | Critical | Page on-call |
| Cal.com Integration Down | <90% success rate in 10min | High | Slack alert |
| Slow Database | P95 query time >1s for 5min | Medium | Investigation |
| High Memory Usage | >80% memory usage for 10min | Low | Monitoring |

### Sentry Configuration

**Error Tracking**:
```typescript
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  sampleRate: 1.0,
  tracesSampleRate: 0.1,  // 10% of transactions
});
```

**Custom Context**:
```typescript
Sentry.setContext('clinic', {
  clinic_id: clinicId,
  clinic_slug: slug,
});

Sentry.setTag('api_endpoint', endpoint);
Sentry.setUser({ id: userId });
```

### Runbooks

#### High Error Rate Response
1. Check Vercel function logs for error patterns
2. Verify Supabase database health
3. Test Cal.com API connectivity
4. Review recent deployments
5. Scale down traffic if necessary

#### Database Performance Issues
1. Check slow query log in Supabase dashboard
2. Verify connection pool utilization
3. Check for missing indexes
4. Review RLS policy performance
5. Consider read replica promotion

### Health Check Endpoints

```typescript
// GET /api/health
{
  "status": "healthy",
  "timestamp": "2024-12-01T10:00:00Z",
  "version": "1.2.3",
  "checks": {
    "database": "healthy",
    "calcom": "healthy",
    "redis": "healthy"
  }
}
```

---

## 11. Testing & Rollout

### Testing Strategy

#### Unit Tests (70% coverage target)
```yaml
Framework: Jest + Testing Library
Coverage:
  - API route handlers
  - Business logic functions
  - Utility functions
  - Data validation schemas

Mock Strategy:
  - External APIs (Cal.com, Supabase)
  - Database queries
  - Authentication context
```

#### Integration Tests (Key flows)
```yaml
Framework: Jest + Supertest
Test Cases:
  - Complete booking flow
  - Cancel by CPF flow
  - Admin CRUD operations
  - Rate limiting behavior
  - RLS policy enforcement

Database: 
  - Isolated test database per test suite
  - Reset between test runs
  - Seed data for consistent state
```

#### End-to-End Tests (Critical paths)
```yaml
Framework: Playwright
Test Cases:
  - Patient booking journey
  - Admin clinic management
  - Error handling scenarios
  - Mobile responsiveness
  - Cross-browser compatibility

Environment: Staging environment with test data
```

### Test Data Management

**Test Clinics**:
```sql
-- Test clinic data
INSERT INTO clinics (slug, name, email) VALUES
('test-clinic-1', 'Test Clinic 1', 'test1@example.com'),
('test-clinic-2', 'Test Clinic 2', 'test2@example.com');
```

**Test Patient Data**:
- Use fake but valid CPF numbers
- Disposable email addresses
- Test phone numbers (non-deliverable)

### Migration Plan

#### Phase 1: Infrastructure Setup (Week 1-2)
- [ ] Provision Supabase production instance
- [ ] Configure Vercel production environment
- [ ] Set up monitoring and alerting
- [ ] Configure backup procedures

#### Phase 2: Data Migration (Week 3)
- [ ] Export existing clinic data (if any)
- [ ] Run database migrations
- [ ] Validate data integrity
- [ ] Set up RLS policies

#### Phase 3: Feature Rollout (Week 4-6)
- [ ] Deploy admin portal with feature flags
- [ ] Enable clinic onboarding
- [ ] Deploy public booking pages
- [ ] Enable WhatsApp integration

#### Phase 4: Scale Testing (Week 7-8)
- [ ] Load testing with production-like data
- [ ] Monitor performance under load
- [ ] Optimize slow queries
- [ ] Final security review

### Canary Deployment Strategy

**Traffic Splitting**:
- 5% traffic to new version for 24 hours
- Monitor error rates and latency
- 25% traffic for 48 hours if healthy
- 100% traffic after successful monitoring

**Rollback Criteria**:
- Error rate >0.5% above baseline
- P95 latency >2x baseline
- Any critical functionality broken

### Go-Live Checklist

#### Security & Compliance
- [ ] Security penetration testing completed
- [ ] LGPD compliance review passed
- [ ] Secrets properly configured
- [ ] Rate limiting tested and configured

#### Performance & Reliability
- [ ] Load testing passed for target traffic
- [ ] Database queries optimized
- [ ] Caching configuration verified
- [ ] Circuit breakers tested

#### Monitoring & Operations
- [ ] All alerts configured and tested
- [ ] Runbooks documented and reviewed
- [ ] On-call rotation established
- [ ] Backup and recovery procedures tested

#### Business Readiness
- [ ] Admin training completed
- [ ] Customer support documentation ready
- [ ] Billing integration tested
- [ ] Legal terms and privacy policy updated

---

## 12. Risks & Decisions

### Architectural Decision Records (ADRs)

#### ADR-001: Multi-tenancy via Row-Level Security

**Status**: Accepted  
**Date**: 2024-12-01

**Context**: Need to isolate clinic data while maintaining cost efficiency

**Decision**: Use Postgres Row-Level Security (RLS) with clinic_id isolation

**Consequences**:
- ✅ Cost efficient (single database)
- ✅ Simple backup/restore procedures
- ✅ Easier cross-tenant analytics
- ❌ Complex query optimization
- ❌ Risk of RLS bugs exposing data
- ❌ All tenants affected by database issues

**Alternatives Considered**:
- Separate databases per tenant (high cost)
- Schema-based isolation (complex migrations)

#### ADR-002: Cal.com for Scheduling Backend

**Status**: Accepted  
**Date**: 2024-12-01

**Context**: Need robust scheduling with calendar integration

**Decision**: Use Cal.com API as scheduling backend

**Consequences**:
- ✅ Mature scheduling platform
- ✅ Google Calendar integration included
- ✅ Faster time to market
- ❌ External dependency for core feature
- ❌ Limited customization options
- ❌ Vendor lock-in risk

**Mitigation**:
- Implement caching for availability data
- Design abstraction layer for future replacement
- Monitor Cal.com SLA and have escalation process

#### ADR-003: Serverless Architecture on Vercel

**Status**: Accepted  
**Date**: 2024-12-01

**Context**: Need cost-effective scaling for startup

**Decision**: Deploy on Vercel with serverless functions

**Consequences**:
- ✅ Pay-per-use pricing model
- ✅ Automatic scaling
- ✅ Simplified DevOps
- ❌ Cold start latency
- ❌ Function timeout limits (60s)
- ❌ Limited background processing

**Mitigation**:
- Implement function warming for critical paths
- Use queues for long-running tasks
- Monitor cold start impact on user experience

### Risk Register

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Cal.com API downtime | High | Medium | Cache availability data, show degraded mode |
| Database performance degradation | High | Low | Read replicas, query optimization, monitoring |
| LGPD compliance violation | High | Low | Regular audits, automated compliance checks |
| Scaling beyond RLS limits | Medium | Medium | Monitor performance, plan database sharding |
| Key personnel departure | Medium | Medium | Documentation, knowledge sharing, backup skills |
| Security breach | High | Low | Penetration testing, security reviews, incident response |

### Open Technical Debt

| Item | Priority | Effort | Timeline |
|------|----------|--------|----------|
| Add database sharding capability | Low | High | 12+ months |
| Implement real-time notifications | Medium | Medium | 6 months |
| Add comprehensive audit logging | High | Low | 2 months |
| Optimize RLS query performance | Medium | Medium | 4 months |
| Add multi-language support | Low | High | 8 months |

---

## 13. RACI & Ownership

### Responsibility Matrix

| Area | Responsible | Accountable | Consulted | Informed |
|------|-------------|-------------|-----------|----------|
| Architecture Design | Principal Architect | CTO | Senior Engineers | Product Team |
| Backend Development | Backend Engineers | Tech Lead | Principal Architect | Product Team |
| Frontend Development | Frontend Engineers | Tech Lead | UX Designer | Product Team |
| Database Design | Principal Architect | DBA | Backend Engineers | DevOps |
| Security Implementation | Security Engineer | CTO | Principal Architect | Legal Team |
| DevOps & Infrastructure | DevOps Engineer | Tech Lead | Principal Architect | Backend Engineers |
| Testing Strategy | QA Lead | Tech Lead | All Engineers | Product Team |
| Monitoring & Observability | DevOps Engineer | Tech Lead | Principal Architect | All Engineers |
| LGPD Compliance | Legal Team | CTO | Security Engineer | Product Team |
| API Design | Backend Engineers | Principal Architect | Frontend Engineers | Product Team |

### Component Ownership

| Component | Primary Owner | Backup Owner |
|-----------|---------------|--------------|
| Public APIs | Backend Engineer A | Backend Engineer B |
| Admin Portal | Frontend Engineer A | Frontend Engineer B |
| Database Schema | Principal Architect | Backend Engineer A |
| Authentication | Security Engineer | Backend Engineer A |
| Cal.com Integration | Backend Engineer B | Backend Engineer A |
| WhatsApp Integration | Backend Engineer A | DevOps Engineer |
| Monitoring Setup | DevOps Engineer | Backend Engineer B |
| Frontend Components | Frontend Engineer A | Frontend Engineer B |

### On-Call Rotation

**Primary On-Call** (24/7):
- Week 1: Backend Engineer A
- Week 2: Backend Engineer B  
- Week 3: DevOps Engineer
- Week 4: Tech Lead

**Escalation Path**:
1. Primary On-Call (15 minutes)
2. Tech Lead (30 minutes)
3. Principal Architect (1 hour)
4. CTO (2 hours)

---

## 14. Definition of Done

### Feature Completion Checklist

#### Code Quality
- [ ] Code reviewed by at least 2 team members
- [ ] Unit tests written with >80% coverage
- [ ] Integration tests cover happy path and error cases
- [ ] TypeScript strict mode with no any types
- [ ] ESLint and Prettier rules passed
- [ ] No security vulnerabilities (Snyk scan)

#### Functionality
- [ ] Feature works as specified in requirements
- [ ] Error handling implemented and tested
- [ ] Edge cases identified and handled
- [ ] Cross-browser compatibility verified
- [ ] Mobile responsiveness confirmed
- [ ] Accessibility standards met (WCAG 2.1 AA)

#### Performance
- [ ] Page load time <2s (75th percentile)
- [ ] API response time <500ms (95th percentile)
- [ ] Database queries optimized
- [ ] Caching strategy implemented where applicable
- [ ] Bundle size impact assessed

#### Security
- [ ] Input validation on all user inputs
- [ ] SQL injection prevention verified
- [ ] XSS protection implemented
- [ ] CSRF protection where applicable
- [ ] Rate limiting configured
- [ ] Audit logging for sensitive operations

#### Documentation
- [ ] API documentation updated
- [ ] Code commented for complex logic
- [ ] README updated if needed
- [ ] Runbook updated for operational procedures
- [ ] Architecture documentation updated

#### Deployment
- [ ] Deployed to staging environment
- [ ] End-to-end tests passed
- [ ] Performance testing completed
- [ ] Database migrations tested
- [ ] Rollback procedure verified
- [ ] Feature flags configured if needed

#### Monitoring
- [ ] Logging implemented for key events
- [ ] Metrics collection configured
- [ ] Alerts configured for failure scenarios
- [ ] Health checks updated
- [ ] Error tracking (Sentry) configured

### Acceptance Criteria Template

```yaml
Feature: [Feature Name]
As a: [User Type]
I want: [Goal]
So that: [Benefit]

Acceptance Criteria:
- Given [precondition]
  When [action]
  Then [expected result]

Non-Functional Requirements:
- Performance: [specific target]
- Security: [specific requirements]
- Accessibility: [specific standards]

Definition of Done:
- [ ] All above checklist items completed
- [ ] Product Owner approval
- [ ] Stakeholder sign-off
```

---

## 15. Open Questions

### Technical Questions

1. **Cal.com Rate Limits**: What are the actual rate limits for Cal.com API? Need to verify before go-live.

2. **Database Connection Limits**: How many concurrent connections can Supabase handle in our pricing tier?

3. **Vercel Function Limits**: What's the actual memory and timeout limits for our Vercel plan?

4. **Google Calendar Integration**: Are there any specific requirements or limitations for Google Calendar API usage through Cal.com?

5. **WhatsApp Business API**: What are the message template approval requirements and timeline?

### Business Questions

6. **LGPD Audit**: When will the formal LGPD compliance audit be conducted?

7. **Pricing Model**: How will we handle billing for clinics? Per appointment, monthly subscription, or hybrid?

8. **Data Retention**: What's the exact requirement for patient data retention beyond the 7-year assumption?

9. **Multi-language Support**: Is Portuguese-only sufficient for MVP, or do we need Spanish/English?

10. **Insurance Integration**: Is there a requirement to integrate with Brazilian health insurance systems?

### Product Questions

11. **Cancellation Policy**: What's the minimum notice period for appointment cancellations?

12. **Rebooking Workflow**: Should patients be able to rebook to a different service, or only the same service?

13. **Doctor Availability**: How should we handle doctor vacation/unavailability periods?

14. **Payment Integration**: Will we need to handle payments in MVP, or just booking confirmation?

15. **Notification Preferences**: Should patients be able to choose notification methods (WhatsApp, SMS, email)?

### Operational Questions

16. **Support Model**: What's the planned customer support model and SLA?

17. **Backup Frequency**: Is daily backup sufficient, or do we need more frequent snapshots?

18. **Disaster Recovery**: What's the acceptable downtime for different types of incidents?

19. **Scaling Timeline**: When do we expect to reach 100, 500, and 1000 clinic milestones?

20. **Integration Monitoring**: How will we monitor the health of Cal.com and WhatsApp integrations?

### Next Steps

#### Immediate (This Week)
- [ ] Get answers to technical questions #1-5
- [ ] Finalize LGPD compliance requirements
- [ ] Confirm Vercel and Supabase pricing plans
- [ ] Set up development environment

#### Short Term (Next 2 Weeks)
- [ ] Complete detailed database schema design
- [ ] Finalize API contracts with frontend team
- [ ] Set up monitoring and alerting infrastructure
- [ ] Begin integration testing with Cal.com

#### Medium Term (Next Month)
- [ ] Complete security audit and penetration testing
- [ ] Finalize WhatsApp integration and message templates
- [ ] Load testing with realistic data volumes
- [ ] Customer support documentation and training

---

**Document Prepared By**: Principal Architect  
**Review Date**: 2024-12-01  
**Next Review**: 2024-12-15  
**Approval**: Pending stakeholder review

---

*This document represents the current architectural vision and will be updated as the system evolves and requirements change.*
