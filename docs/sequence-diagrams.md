# Fluxos de Agendamento - Diagramas de Sequência

## 1. Fluxo de Agendamento

```mermaid
sequenceDiagram
    participant P as Patient
    participant F as Frontend
    participant A as API Handler
    participant T as Tenant Resolver
    participant V as Validator
    participant C as Cal.com
    participant DB as Supabase

    P->>F: Select service, doctor, slot
    F->>A: POST /api/public/c/{slug}/book
    Note over F,A: Idempotency-Key header
    
    A->>V: Validate payload (Zod)
    V-->>A: Valid data
    
    A->>T: resolveClinicBySlug(slug)
    T->>DB: Query clinicas table
    DB-->>T: clinic_id, timezone
    T-->>A: Clinic info
    
    A->>A: Check idempotency key
    
    A->>DB: Begin transaction
    A->>DB: Upsert patient by CPF
    DB-->>A: patient_id
    
    A->>C: createBooking(eventTypeId, datetime, patient)
    C-->>A: cal_booking_id
    
    A->>DB: Insert agendamentos
    A->>DB: Commit transaction
    
    A-->>F: { success: true, booking: {...} }
    F-->>P: Confirmation page
```

## 2. Fluxo de Cancelamento por CPF

```mermaid
sequenceDiagram
    participant P as Patient/Agent
    participant A as API Handler
    participant T as Tenant Resolver
    participant V as Validator
    participant C as Cal.com
    participant DB as Supabase

    P->>A: POST /api/public/c/{slug}/cancel-by-cpf
    Note over P,A: Idempotency-Key + CPF

    A->>V: Validate CPF format
    V-->>A: Valid CPF
    
    A->>T: resolveClinicBySlug(slug)
    T-->>A: clinic_id
    
    A->>A: Check idempotency key
    
    A->>DB: Find next appointment by CPF
    Note over A,DB: WHERE cpf = ? AND dt_inicio > NOW()
    DB-->>A: appointment or null
    
    alt Appointment found
        A->>C: cancelBooking(provider_ref)
        C-->>A: Cancellation confirmed
        
        A->>DB: Update status = 'cancelado'
        A-->>P: { success: true, cancelled: {...} }
    else No appointment
        A-->>P: { success: false, error: "No upcoming appointment" }
    end
```

## 3. Fluxo de Reagendamento

```mermaid
sequenceDiagram
    participant P as Patient
    participant A as API Handler
    participant T as Tenant Resolver
    participant C as Cal.com
    participant DB as Supabase
    participant S as Session Store

    P->>A: POST /api/public/c/{slug}/cancel-by-cpf
    Note over P,A: action=rebook

    A->>T: resolveClinicBySlug(slug)
    T-->>A: clinic_id
    
    A->>DB: Find next appointment
    DB-->>A: appointment details
    
    A->>C: cancelBooking(provider_ref)
    C-->>A: Cancellation confirmed
    
    A->>DB: Update status = 'cancelado'
    
    A->>S: Generate rebook token
    S->>S: Store session with service/doctor info
    
    A-->>P: { success: true, rebookUrl: "/c/{slug}?rebook={token}" }
    
    Note over P: Patient clicks rebook link
    P->>A: GET /c/{slug}?rebook={token}
    A->>S: Validate token and get session
    A-->>P: Pre-filled booking form
```
