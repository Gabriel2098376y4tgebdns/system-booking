// Domain types for Medical Booking SaaS
// TODO: Sync these types with Supabase schema

export interface Clinic {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface Unit {
  id: string;
  clinic_id: string;
  name: string;
  address?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  clinic_id: string;
  unit_id?: string;
  name: string;
  description?: string;
  duration_minutes: number;
  price?: number;
  calcom_event_type_id?: string; // TODO: Map to Cal.com event types
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  clinic_id: string;
  name: string;
  email: string;
  phone?: string;
  specialty?: string;
  calcom_handle?: string; // TODO: Cal.com username for booking
  agenda_email?: string; // TODO: Google Calendar email
  auth_user_id?: string; // Link to auth.users for login
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// User Management Types
export type UserRole = 'admin' | 'funcionario';

export interface UserClinic {
  id: string;
  user_id: string;
  clinic_id: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  clinic_id: string;
  email: string;
  role: UserRole;
  token: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  invited_by: string;
  doctor_id?: string; // Optional link to specific doctor
  expires_at: string;
  redeemed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ClinicMember {
  clinic_id: string;
  user_id: string;
  role: UserRole;
  joined_at: string;
  email: string;
  user_created_at: string;
  doctor_id?: string;
  doctor_name?: string;
  specialty?: string;
}

export interface Patient {
  id: string;
  clinic_id: string;
  name: string;
  cpf: string; // Brazilian Tax ID
  phone: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  clinic_id: string;
  patient_id: string;
  service_id: string;
  doctor_id?: string;
  unit_id?: string;
  scheduled_at: string;
  duration_minutes: number;
  status: 'marcado' | 'cancelado' | 'concluido' | 'faltou';
  provider: 'cal.com' | 'google' | 'manual';
  provider_ref?: string; // Cal.com booking ID or Google event ID
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Cal.com API Response Types
export interface CalcomSlot {
  time: string;
  attendees: number;
  bookingUid?: string;
  users?: Array<{
    username: string;
    name: string;
  }>;
}

export interface CalcomBookingResponse {
  id: number;
  uid: string;
  title: string;
  startTime: string;
  endTime: string;
  status: string;
  attendees: Array<{
    name: string;
    email: string;
    timeZone: string;
  }>;
}

// Public API Request/Response Types
export interface BookingRequest {
  serviceId: string;
  doctorHandle?: string;
  scheduledAt: string;
  patient: {
    name: string;
    cpf: string;
    phone: string;
    email: string;
  };
  notes?: string;
}

export interface BookingResponse {
  bookingId: string;
  status: 'success' | 'error';
  message?: string;
  calcomBookingId?: string;
}

export interface CancelRequest {
  cpf: string;
}

export interface CancelResponse {
  status: 'success' | 'error';
  message: string;
  cancelledBookingId?: string;
}

// Tenant Resolution
export interface TenantInfo {
  clinic_id: string;
  timezone: string;
  slug: string;
}
