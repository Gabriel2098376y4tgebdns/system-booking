# API Contracts - Booking Flows

## Rate Limiting
- **Public APIs**: 60 requests/minute per IP
- **Response on limit**: 429 with `Retry-After: 60`

## Error Model
```typescript
interface APIError {
  code: string;
  message: string;
  details?: any;
}
```

---

## GET /api/public/c/{slug}/services

**Purpose**: List active services for a clinic

### Request
```http
GET /api/public/c/clinica-alfa/services
```

### Response (200)
```json
{
  "code": "success",
  "message": "Services retrieved successfully",
  "data": {
    "services": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440003",
        "nome": "Consulta Clínica Geral",
        "descricao": "Consulta médica de rotina",
        "duracao_min": 30,
        "preco": 150.00,
        "cal_event_type_id": "consulta-geral-30min"
      }
    ]
  }
}
```

### Errors
- **404**: `{ "code": "clinic_not_found", "message": "Clinic not found" }`
- **429**: `{ "code": "rate_limit_exceeded", "message": "Too many requests" }`

---

## GET /api/public/c/{slug}/doctors

**Purpose**: List doctors for a clinic, optionally filtered by service

### Request
```http
GET /api/public/c/clinica-alfa/doctors?serviceId=550e8400-e29b-41d4-a716-446655440003
```

### Response (200)
```json
{
  "code": "success",
  "message": "Doctors retrieved successfully",
  "data": {
    "doctors": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440005",
        "nome": "Dr. João Silva",
        "especialidade": "Clínica Geral",
        "calcom_handle": "dr-joao-silva"
      }
    ]
  }
}
```

### Errors
- **404**: `{ "code": "service_not_found", "message": "Service not found in this clinic" }`

---

## GET /api/public/c/{slug}/slots

**Purpose**: Get available appointment slots (limited to 10 results)

### Request
```http
GET /api/public/c/clinica-alfa/slots?serviceId=550e8400-e29b-41d4-a716-446655440003&doctorHandle=dr-joao-silva&start=2025-08-28T00:00:00Z&end=2025-08-30T23:59:59Z
```

### Response (200)
```json
{
  "code": "success",
  "message": "Available slots retrieved",
  "data": {
    "slots": [
      {
        "start_time": "2025-08-28T09:00:00Z",
        "end_time": "2025-08-28T09:30:00Z",
        "available": true
      },
      {
        "start_time": "2025-08-28T10:00:00Z",
        "end_time": "2025-08-28T10:30:00Z",
        "available": true
      }
    ],
    "limit_applied": true,
    "total_available": 25
  }
}
```

### Query Parameters
- `serviceId` (required): Service UUID
- `doctorHandle` (optional): Cal.com handle
- `start` (required): ISO 8601 start date
- `end` (required): ISO 8601 end date

### Errors
- **400**: `{ "code": "invalid_date_range", "message": "End date must be after start date" }`
- **404**: `{ "code": "doctor_not_found", "message": "Doctor not found for this service" }`

---

## POST /api/public/c/{slug}/book

**Purpose**: Create a new appointment booking

### Request
```http
POST /api/public/c/clinica-alfa/book
Content-Type: application/json
Idempotency-Key: booking-12345-67890

{
  "service_id": "550e8400-e29b-41d4-a716-446655440003",
  "doctor_handle": "dr-joao-silva",
  "start_time": "2025-08-28T09:00:00Z",
  "patient": {
    "nome": "Maria Silva",
    "cpf": "12345678901",
    "telefone": "+5511999999999",
    "email": "maria@email.com"
  },
  "observacao": "Primeira consulta"
}
```

### Response (201)
```json
{
  "code": "booking_created",
  "message": "Appointment booked successfully",
  "data": {
    "booking": {
      "id": "550e8400-e29b-41d4-a716-446655440009",
      "status": "marcado",
      "start_time": "2025-08-28T09:00:00Z",
      "end_time": "2025-08-28T09:30:00Z",
      "cal_booking_id": "cal_123456",
      "patient_name": "Maria Silva",
      "doctor_name": "Dr. João Silva",
      "service_name": "Consulta Clínica Geral"
    }
  }
}
```

### Required Headers
- `Idempotency-Key`: Unique identifier for request deduplication

### Errors
- **400**: `{ "code": "invalid_payload", "message": "Invalid CPF format" }`
- **409**: `{ "code": "slot_unavailable", "message": "Selected slot is no longer available" }`
- **422**: `{ "code": "idempotency_conflict", "message": "Idempotency key used with different data" }`
- **500**: `{ "code": "booking_failed", "message": "Failed to create booking in Cal.com" }`

---

## POST /api/public/c/{slug}/cancel-by-cpf

**Purpose**: Cancel or rebook patient's next appointment by CPF

### Request (Cancel)
```http
POST /api/public/c/clinica-alfa/cancel-by-cpf
Content-Type: application/json
Idempotency-Key: cancel-12345-67890

{
  "cpf": "12345678901",
  "action": "cancel"
}
```

### Request (Rebook)
```http
POST /api/public/c/clinica-alfa/cancel-by-cpf
Content-Type: application/json
Idempotency-Key: rebook-12345-67890

{
  "cpf": "12345678901",
  "action": "rebook"
}
```

### Response (200) - Cancel
```json
{
  "code": "appointment_cancelled",
  "message": "Appointment cancelled successfully",
  "data": {
    "cancelled_appointment": {
      "id": "550e8400-e29b-41d4-a716-446655440009",
      "service_name": "Consulta Clínica Geral",
      "doctor_name": "Dr. João Silva",
      "start_time": "2025-08-28T09:00:00Z",
      "status": "cancelado"
    }
  }
}
```

### Response (200) - Rebook
```json
{
  "code": "appointment_cancelled_for_rebook",
  "message": "Appointment cancelled. Use the rebook URL to schedule a new appointment",
  "data": {
    "cancelled_appointment": {
      "id": "550e8400-e29b-41d4-a716-446655440009",
      "service_name": "Consulta Clínica Geral",
      "doctor_name": "Dr. João Silva",
      "start_time": "2025-08-28T09:00:00Z",
      "status": "cancelado"
    },
    "rebook_url": "/c/clinica-alfa?rebook=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "rebook_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
  }
}
```

### Required Headers
- `Idempotency-Key`: Unique identifier for request deduplication

### Errors
- **400**: `{ "code": "invalid_cpf", "message": "Invalid CPF format" }`
- **404**: `{ "code": "no_upcoming_appointment", "message": "No upcoming appointment found for this CPF" }`
- **500**: `{ "code": "cancellation_failed", "message": "Failed to cancel appointment in Cal.com" }`
