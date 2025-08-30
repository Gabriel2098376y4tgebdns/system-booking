import { z } from 'zod';

// CPF validation regex (basic format validation)
const CPF_REGEX = /^\d{3}\.\d{3}\.\d{3}-\d{2}$|^\d{11}$/;

// Email validation
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Phone validation (Brazilian format)
const PHONE_REGEX = /^\(\d{2}\)\s\d{4,5}-\d{4}$|^\d{10,11}$/;

/**
 * Validate and format CPF
 * @param cpf - CPF string
 * @returns Formatted CPF (numbers only) or null if invalid
 */
export function validateCPF(cpf: string): string | null {
  const cleanCpf = cpf.replace(/\D/g, '');
  
  if (cleanCpf.length !== 11) {
    return null;
  }

  // TODO: Implement proper CPF digit validation algorithm
  // For now, just check format and length
  if (/^(\d)\1{10}$/.test(cleanCpf)) {
    return null; // Invalid: all same digits
  }

  return cleanCpf;
}

/**
 * Format CPF for display
 * @param cpf - CPF string (numbers only)
 * @returns Formatted CPF (xxx.xxx.xxx-xx)
 */
export function formatCPF(cpf: string): string {
  const cleanCpf = cpf.replace(/\D/g, '');
  return cleanCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

/**
 * Format phone for display
 * @param phone - Phone string
 * @returns Formatted phone
 */
export function formatPhone(phone: string): string {
  const cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.length === 11) {
    return cleanPhone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  } else if (cleanPhone.length === 10) {
    return cleanPhone.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
}

// Zod schemas for validation

export const cpfSchema = z
  .string()
  .min(1, 'CPF é obrigatório')
  .refine((cpf) => validateCPF(cpf), {
    message: 'CPF inválido',
  })
  .transform((cpf) => validateCPF(cpf)!);

export const emailSchema = z
  .string()
  .min(1, 'Email é obrigatório')
  .email('Email inválido');

export const phoneSchema = z
  .string()
  .min(1, 'Telefone é obrigatório')
  .refine((phone) => PHONE_REGEX.test(phone) || /^\d{10,11}$/.test(phone.replace(/\D/g, '')), {
    message: 'Telefone inválido',
  });

export const nameSchema = z
  .string()
  .min(2, 'Nome deve ter pelo menos 2 caracteres')
  .max(100, 'Nome muito longo');

// Booking request validation
import { z } from 'zod';

// CPF validation schema
export const CPFSchema = z.string()
  .min(11, 'CPF deve ter 11 dígitos')
  .max(11, 'CPF deve ter 11 dígitos')
  .regex(/^\d{11}$/, 'CPF deve conter apenas números')
  .refine((cpf) => {
    // Basic CPF validation algorithm
    const digits = cpf.split('').map(Number);
    
    // Check for repeated digits
    if (digits.every(digit => digit === digits[0])) {
      return false;
    }
    
    // Validate first check digit
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += digits[i] * (10 - i);
    }
    let checkDigit1 = 11 - (sum % 11);
    if (checkDigit1 >= 10) checkDigit1 = 0;
    
    if (digits[9] !== checkDigit1) return false;
    
    // Validate second check digit
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += digits[i] * (11 - i);
    }
    let checkDigit2 = 11 - (sum % 11);
    if (checkDigit2 >= 10) checkDigit2 = 0;
    
    return digits[10] === checkDigit2;
  }, 'CPF inválido');

// Patient data schema
export const PatientSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  cpf: CPFSchema,
  telefone: z.string().min(10, 'Telefone inválido').max(15),
  email: z.string().email('Email inválido').optional(),
});

// Booking payload schema
export const BookPayloadSchema = z.object({
  service_id: z.string().uuid('Service ID deve ser um UUID válido'),
  doctor_handle: z.string().min(1, 'Doctor handle é obrigatório'),
  start_time: z.string().datetime('Start time deve ser uma data ISO 8601 válida'),
  patient: PatientSchema,
  observacao: z.string().max(500, 'Observação deve ter no máximo 500 caracteres').optional(),
});

// Cancel by CPF payload schema
export const CancelByCpfPayloadSchema = z.object({
  cpf: CPFSchema,
  action: z.enum(['cancel', 'rebook']).default('cancel'),
});

// Slots query schema
export const SlotsQuerySchema = z.object({
  serviceId: z.string().uuid('Service ID deve ser um UUID válido'),
  doctorHandle: z.string().optional(),
  start: z.string().datetime('Start date deve ser uma data ISO 8601 válida'),
  end: z.string().datetime('End date deve ser uma data ISO 8601 válida'),
}).refine((data) => {
  const startDate = new Date(data.start);
  const endDate = new Date(data.end);
  return endDate > startDate;
}, {
  message: 'End date deve ser posterior ao start date',
  path: ['end'],
});

// Doctors query schema
export const DoctorsQuerySchema = z.object({
  serviceId: z.string().uuid('Service ID deve ser um UUID válido').optional(),
});

// Common response wrapper
export const APIResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  data: z.any().optional(),
});

// Type exports
export type CPF = z.infer<typeof CPFSchema>;
export type Patient = z.infer<typeof PatientSchema>;
export type BookPayload = z.infer<typeof BookPayloadSchema>;
export type CancelByCpfPayload = z.infer<typeof CancelByCpfPayloadSchema>;
export type SlotsQuery = z.infer<typeof SlotsQuerySchema>;
export type DoctorsQuery = z.infer<typeof DoctorsQuerySchema>;
export type APIResponse = z.infer<typeof APIResponseSchema>;

// Utility function to format CPF
export function formatCPF(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

// Utility function to clean CPF (remove formatting)
export function cleanCPF(cpf: string): string {
  return cpf.replace(/\D/g, '');
}

// Cancel request validation
export const cancelRequestSchema = z.object({
  cpf: cpfSchema,
});

// Admin CRUD validations
export const unitSchema = z.object({
  name: nameSchema,
  address: z.string().max(200, 'Endereço muito longo').optional(),
  phone: phoneSchema.optional(),
});

export const serviceSchema = z.object({
  name: nameSchema,
  description: z.string().max(500, 'Descrição muito longa').optional(),
  duration_minutes: z.number().min(15, 'Duração mínima: 15 minutos').max(480, 'Duração máxima: 8 horas'),
  price: z.number().min(0, 'Preço não pode ser negativo').optional(),
  calcom_event_type_id: z.string().optional(),
  unit_id: z.string().uuid('ID de unidade inválido').optional(),
});

export const doctorSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema.optional(),
  specialty: z.string().max(100, 'Especialidade muito longa').optional(),
  calcom_handle: z.string().max(50, 'Handle Cal.com muito longo').optional(),
  agenda_email: emailSchema.optional(),
});

// Type exports
export type BookingRequest = z.infer<typeof bookingRequestSchema>;
export type CancelRequest = z.infer<typeof cancelRequestSchema>;
export type UnitData = z.infer<typeof unitSchema>;
export type ServiceData = z.infer<typeof serviceSchema>;
export type DoctorData = z.infer<typeof doctorSchema>;
