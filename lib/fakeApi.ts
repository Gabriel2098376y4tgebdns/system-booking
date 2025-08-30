// Fake API for frontend development
// This provides mock data and functions for the MVP

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  phone: string;
  email: string;
  address: string;
  created_at: string;
}

export interface Service {
  id: string;
  clinic_id: string;
  name: string;
  description: string;
  duration: number; // minutes
  price: number; // in cents
  is_active: boolean;
  created_at: string;
}

export interface Doctor {
  id: string;
  clinic_id: string;
  name: string;
  specialty: string;
  crm: string;
  email: string;
  phone: string;
  is_active: boolean;
  created_at: string;
}

export interface Unit {
  id: string;
  clinic_id: string;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
  created_at: string;
}

export interface Slot {
  id: string;
  doctor_id: string;
  unit_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface Appointment {
  id: string;
  clinic_id: string;
  service_id: string;
  doctor_id: string;
  unit_id: string;
  slot_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  patient_cpf: string;
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed';
  date: string;
  start_time: string;
  end_time: string;
  created_at: string;
  notes?: string;
}

// Mock data
const mockClinic: Clinic = {
  id: '1',
  name: 'Clínica Exemplo',
  slug: 'clinica-exemplo',
  phone: '(11) 99999-9999',
  email: 'contato@clinicaexemplo.com.br',
  address: 'Rua das Flores, 123 - São Paulo, SP',
  created_at: '2024-01-01T00:00:00Z'
};

const mockServices: Service[] = [
  {
    id: '1',
    clinic_id: '1',
    name: 'Consulta Clínica Geral',
    description: 'Consulta médica de rotina com clínico geral',
    duration: 30,
    price: 15000, // R$ 150,00
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    clinic_id: '1',
    name: 'Consulta Cardiologia',
    description: 'Consulta especializada em cardiologia',
    duration: 45,
    price: 25000, // R$ 250,00
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    clinic_id: '1',
    name: 'Consulta Dermatologia',
    description: 'Consulta especializada em dermatologia',
    duration: 30,
    price: 20000, // R$ 200,00
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  }
];

const mockDoctors: Doctor[] = [
  {
    id: '1',
    clinic_id: '1',
    name: 'Dr. João Silva',
    specialty: 'Clínica Geral',
    crm: '12345',
    email: 'joao@clinica.com',
    phone: '(11) 88888-8888',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    clinic_id: '1',
    name: 'Dra. Maria Santos',
    specialty: 'Cardiologia',
    crm: '67890',
    email: 'maria@clinica.com',
    phone: '(11) 77777-7777',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    clinic_id: '1',
    name: 'Dr. Pedro Costa',
    specialty: 'Dermatologia',
    crm: '54321',
    email: 'pedro@clinica.com',
    phone: '(11) 66666-6666',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  }
];

const mockUnits: Unit[] = [
  {
    id: '1',
    clinic_id: '1',
    name: 'Unidade Centro',
    address: 'Rua das Flores, 123 - Centro, São Paulo, SP',
    phone: '(11) 99999-9999',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    clinic_id: '1',
    name: 'Unidade Vila Madalena',
    address: 'Av. Paulista, 456 - Vila Madalena, São Paulo, SP',
    phone: '(11) 88888-8888',
    is_active: true,
    created_at: '2024-01-01T00:00:00Z'
  }
];

// Generate mock slots for the next 30 days
function generateMockSlots(): Slot[] {
  const slots: Slot[] = [];
  const today = new Date();
  
  for (let day = 1; day <= 30; day++) {
    const date = new Date(today);
    date.setDate(today.getDate() + day);
    
    if (date.getDay() === 0 || date.getDay() === 6) continue; // Skip weekends
    
    const dateStr = date.toISOString().split('T')[0];
    
    // Generate slots for each doctor and unit
    mockDoctors.forEach(doctor => {
      mockUnits.forEach(unit => {
        // Morning slots (8:00 - 12:00)
        for (let hour = 8; hour < 12; hour++) {
          for (let minute = 0; minute < 60; minute += 30) {
            const startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
            const endHour = minute === 30 ? hour + 1 : hour;
            const endMinute = minute === 30 ? 0 : minute + 30;
            const endTime = `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
            
            slots.push({
              id: `${doctor.id}-${unit.id}-${dateStr}-${startTime}`,
              doctor_id: doctor.id,
              unit_id: unit.id,
              date: dateStr,
              start_time: startTime,
              end_time: endTime,
              is_available: Math.random() > 0.3 // 70% available
            });
          }
        }
        
        // Afternoon slots (14:00 - 18:00)
        for (let hour = 14; hour < 18; hour++) {
          for (let minute = 0; minute < 60; minute += 30) {
            const startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
            const endHour = minute === 30 ? hour + 1 : hour;
            const endMinute = minute === 30 ? 0 : minute + 30;
            const endTime = `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
            
            slots.push({
              id: `${doctor.id}-${unit.id}-${dateStr}-${startTime}`,
              doctor_id: doctor.id,
              unit_id: unit.id,
              date: dateStr,
              start_time: startTime,
              end_time: endTime,
              is_available: Math.random() > 0.3 // 70% available
            });
          }
        }
      });
    });
  }
  
  return slots;
}

let mockSlots = generateMockSlots();
const mockAppointments: Appointment[] = [];

// Fake API functions
export const fakeApi = {
  // Clinic
  async getClinicBySlug(slug: string): Promise<Clinic | null> {
    await new Promise(resolve => setTimeout(resolve, 300)); // Simulate network delay
    return slug === mockClinic.slug ? mockClinic : null;
  },

  // Services
  async getServices(clinicId: string): Promise<Service[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockServices.filter(s => s.clinic_id === clinicId && s.is_active);
  },

  async getAllServices(clinicId: string): Promise<Service[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockServices.filter(s => s.clinic_id === clinicId);
  },

  async createService(service: Omit<Service, 'id' | 'created_at'>): Promise<Service> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newService: Service = {
      ...service,
      id: Date.now().toString(),
      created_at: new Date().toISOString()
    };
    mockServices.push(newService);
    return newService;
  },

  async updateService(id: string, updates: Partial<Service>): Promise<Service> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockServices.findIndex(s => s.id === id);
    if (index === -1) throw new Error('Service not found');
    mockServices[index] = { ...mockServices[index], ...updates };
    return mockServices[index];
  },

  async deleteService(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockServices.findIndex(s => s.id === id);
    if (index === -1) throw new Error('Service not found');
    mockServices.splice(index, 1);
  },

  // Doctors
  async getDoctors(clinicId: string): Promise<Doctor[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockDoctors.filter(d => d.clinic_id === clinicId && d.is_active);
  },

  async getAllDoctors(clinicId: string): Promise<Doctor[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockDoctors.filter(d => d.clinic_id === clinicId);
  },

  async createDoctor(doctor: Omit<Doctor, 'id' | 'created_at'>): Promise<Doctor> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newDoctor: Doctor = {
      ...doctor,
      id: Date.now().toString(),
      created_at: new Date().toISOString()
    };
    mockDoctors.push(newDoctor);
    
    // Regenerate slots to include new doctor
    mockSlots = generateMockSlots();
    
    return newDoctor;
  },

  async updateDoctor(id: string, updates: Partial<Doctor>): Promise<Doctor> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockDoctors.findIndex(d => d.id === id);
    if (index === -1) throw new Error('Doctor not found');
    mockDoctors[index] = { ...mockDoctors[index], ...updates };
    return mockDoctors[index];
  },

  async deleteDoctor(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockDoctors.findIndex(d => d.id === id);
    if (index === -1) throw new Error('Doctor not found');
    mockDoctors.splice(index, 1);
    
    // Remove related slots
    mockSlots = mockSlots.filter(s => s.doctor_id !== id);
  },

  // Units
  async getUnits(clinicId: string): Promise<Unit[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockUnits.filter(u => u.clinic_id === clinicId && u.is_active);
  },

  async getAllUnits(clinicId: string): Promise<Unit[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockUnits.filter(u => u.clinic_id === clinicId);
  },

  async createUnit(unit: Omit<Unit, 'id' | 'created_at'>): Promise<Unit> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newUnit: Unit = {
      ...unit,
      id: Date.now().toString(),
      created_at: new Date().toISOString()
    };
    mockUnits.push(newUnit);
    
    // Regenerate slots to include new unit
    mockSlots = generateMockSlots();
    
    return newUnit;
  },

  async updateUnit(id: string, updates: Partial<Unit>): Promise<Unit> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockUnits.findIndex(u => u.id === id);
    if (index === -1) throw new Error('Unit not found');
    mockUnits[index] = { ...mockUnits[index], ...updates };
    return mockUnits[index];
  },

  async deleteUnit(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockUnits.findIndex(u => u.id === id);
    if (index === -1) throw new Error('Unit not found');
    mockUnits.splice(index, 1);
    
    // Remove related slots
    mockSlots = mockSlots.filter(s => s.unit_id !== id);
  },

  // Slots
  async getAvailableSlots(doctorId: string, date: string): Promise<Slot[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockSlots.filter(
      s => s.doctor_id === doctorId && s.date === date && s.is_available
    );
  },

  // Appointments
  async createAppointment(appointment: Omit<Appointment, 'id' | 'created_at'>): Promise<Appointment> {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Mark slot as unavailable
    const slot = mockSlots.find(s => s.id === appointment.slot_id);
    if (slot) {
      slot.is_available = false;
    }
    
    const newAppointment: Appointment = {
      ...appointment,
      id: Date.now().toString(),
      created_at: new Date().toISOString()
    };
    
    mockAppointments.push(newAppointment);
    return newAppointment;
  },

  async getAppointments(clinicId: string): Promise<Appointment[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockAppointments.filter(a => a.clinic_id === clinicId);
  },

  async getAppointmentByCpf(clinicId: string, cpf: string): Promise<Appointment[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockAppointments.filter(
      a => a.clinic_id === clinicId && a.patient_cpf === cpf.replace(/\D/g, '')
    );
  },

  async cancelAppointment(appointmentId: string): Promise<Appointment> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const appointment = mockAppointments.find(a => a.id === appointmentId);
    if (!appointment) throw new Error('Appointment not found');
    
    // Mark slot as available again
    const slot = mockSlots.find(s => s.id === appointment.slot_id);
    if (slot) {
      slot.is_available = true;
    }
    
    appointment.status = 'cancelled';
    return appointment;
  }
};
