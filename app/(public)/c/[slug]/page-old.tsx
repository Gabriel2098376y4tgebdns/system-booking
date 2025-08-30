'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { fakeApi, type Service, type Doctor, type Slot, type Clinic } from '@/lib/fakeApi';
import { formatCPF, formatPhone, formatDate, formatTime } from '@/lib/utils';
import { Calendar, Clock, User, MapPin, Phone, Mail, ChevronLeft, ChevronRight } from 'lucide-react';

const bookingSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  cpf: z.string().min(11, 'CPF deve ter 11 dígitos').max(14, 'CPF inválido'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 dígitos'),
  email: z.string().email('Email inválido'),
  notes: z.string().optional(),
});

type BookingFormData = z.infer<typeof bookingSchema>;

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const slug = params.slug as string;

  // State management
  const [step, setStep] = useState(1); // 1: service, 2: doctor, 3: slots, 4: form, 5: confirm
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Selected data
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');

  const form = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      name: '',
      cpf: '',
      phone: '',
      email: '',
      notes: '',
    },
  });

  // Load clinic and services
  useEffect(() => {
    const loadClinicData = async () => {
      try {
        const clinicData = await fakeApi.getClinicBySlug(slug);
        if (!clinicData) {
          router.push('/404');
          return;
        }
        
        setClinic(clinicData);
        const servicesData = await fakeApi.getServices(clinicData.id);
        setServices(servicesData);
      } catch {
        toast({
          title: 'Erro ao carregar dados',
          description: 'Não foi possível carregar os dados da clínica',
          variant: 'destructive',
        });
        router.push('/404');
      } finally {
        setLoading(false);
      }
    };

    loadClinicData();
  }, [slug, router, toast]);

  // Load doctors when service is selected
  useEffect(() => {
    if (selectedService && clinic) {
      const loadDoctors = async () => {
        try {
          const doctorsData = await fakeApi.getDoctors(clinic.id);
          setDoctors(doctorsData);
        } catch {
          toast({
            title: 'Erro ao carregar médicos',
            description: 'Não foi possível carregar os médicos',
            variant: 'destructive',
          });
        }
      };
      loadDoctors();
    }
  }, [selectedService, clinic, toast]);

  // Load slots when doctor and date are selected
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      const loadSlots = async () => {
        try {
          const slotsData = await fakeApi.getAvailableSlots(selectedDoctor.id, selectedDate);
          setSlots(slotsData);
        } catch {
          toast({
            title: 'Erro ao carregar horários',
            description: 'Não foi possível carregar os horários disponíveis',
            variant: 'destructive',
          });
        }
      };
      loadSlots();
    }
  }, [selectedDoctor, selectedDate, toast]);

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setSelectedDoctor(null);
    setSelectedSlot(null);
    setSlots([]);
    setStep(2);
  };

  const handleDoctorSelect = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setSelectedSlot(null);
    setSlots([]);
    setStep(3);
  };

  const handleSlotSelect = (slot: Slot) => {
    setSelectedSlot(slot);
    setStep(4);
  };

  const onSubmit = async (data: BookingFormData) => {
    if (!selectedService || !selectedDoctor || !selectedSlot || !clinic) return;

    setSubmitting(true);
    try {
      await fakeApi.createAppointment({
        clinic_id: clinic.id,
        service_id: selectedService.id,
        doctor_id: selectedDoctor.id,
        unit_id: '1', // Using first unit for demo
        slot_id: selectedSlot.id,
        patient_name: data.name,
        patient_phone: data.phone.replace(/\D/g, ''),
        patient_email: data.email,
        patient_cpf: data.cpf.replace(/\D/g, ''),
        status: 'scheduled',
        date: selectedDate,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
        notes: data.notes,
      });

      toast({
        title: 'Agendamento realizado!',
        description: 'Seu agendamento foi confirmado com sucesso.',
      });
      
      setStep(5);
    } catch (error) {
      toast({
        title: 'Erro no agendamento',
        description: error instanceof Error ? error.message : 'Ocorreu um erro inesperado',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const generateDateOptions = () => {
    const dates = [];
    const today = new Date();
    
    for (let i = 1; i <= 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      
      dates.push(date.toISOString().split('T')[0]);
    }
    
    return dates;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Clínica não encontrada</CardTitle>
            <CardDescription>
              A clínica que você está procurando não foi encontrada.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center space-x-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{clinic.name}</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-2">
                <span className="flex items-center">
                  <MapPin className="h-4 w-4 mr-1" />
                  {clinic.address}
                </span>
                <span className="flex items-center">
                  <Phone className="h-4 w-4 mr-1" />
                  {clinic.phone}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          {[
            { step: 1, label: 'Serviço' },
            { step: 2, label: 'Médico' },
            { step: 3, label: 'Data e Horário' },
            { step: 4, label: 'Dados' },
            { step: 5, label: 'Confirmação' }
          ].map((item, index) => (
            <div key={item.step} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                ${step >= item.step ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}
              `}>
                {item.step}
              </div>
              <span className={`ml-2 text-sm font-medium
                ${step >= item.step ? 'text-blue-600' : 'text-gray-500'}
              `}>
                {item.label}
              </span>
              {index < 4 && (
                <ChevronRight className="h-4 w-4 text-gray-400 mx-4" />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Service Selection */}
        {step === 1 && (
          <div>
            <h2 className="text-xl font-semibold mb-6">Escolha o serviço</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((service) => (
                <Card
                  key={service.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleServiceSelect(service)}
                >
                  <CardHeader>
                    <CardTitle className="text-lg">{service.name}</CardTitle>
                    <CardDescription>{service.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm text-gray-600">
                        <Clock className="h-4 w-4 mr-1" />
                        {service.duration} min
                      </div>
                      <Badge variant="outline">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(service.price / 100)}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Doctor Selection */}
        {step === 2 && selectedService && (
          <div>
            <div className="flex items-center mb-6">
              <Button variant="ghost" onClick={() => setStep(1)}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </div>
            <h2 className="text-xl font-semibold mb-6">Escolha o médico</h2>
            <div className="mb-4">
              <Badge variant="outline">Serviço selecionado: {selectedService.name}</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.map((doctor) => (
                <Card
                  key={doctor.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleDoctorSelect(doctor)}
                >
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <User className="h-5 w-5 mr-2" />
                      {doctor.name}
                    </CardTitle>
                    <CardDescription>{doctor.specialty}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-gray-600">
                      CRM: {doctor.crm}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Date and Time Selection */}
        {step === 3 && selectedService && selectedDoctor && (
          <div>
            <div className="flex items-center mb-6">
              <Button variant="ghost" onClick={() => setStep(2)}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </div>
            <h2 className="text-xl font-semibold mb-6">Escolha data e horário</h2>
            <div className="mb-4 space-y-2">
              <Badge variant="outline">Serviço: {selectedService.name}</Badge>
              <Badge variant="outline">Médico: {selectedDoctor.name}</Badge>
            </div>

            {/* Date Selection */}
            <div className="mb-6">
              <h3 className="text-lg font-medium mb-4">Selecione a data</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {generateDateOptions().slice(0, 12).map((date) => (
                  <Button
                    key={date}
                    variant={selectedDate === date ? 'default' : 'outline'}
                    onClick={() => setSelectedDate(date)}
                    className="justify-start"
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    {formatDate(new Date(date))}
                  </Button>
                ))}
              </div>
            </div>

            {/* Time Selection */}
            {selectedDate && (
              <div>
                <h3 className="text-lg font-medium mb-4">Horários disponíveis</h3>
                {slots.length > 0 ? (
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                    {slots.map((slot) => (
                      <Button
                        key={slot.id}
                        variant="outline"
                        onClick={() => handleSlotSelect(slot)}
                        className="justify-center"
                      >
                        <Clock className="h-4 w-4 mr-2" />
                        {formatTime(new Date(`2000-01-01T${slot.start_time}`))}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">
                    Nenhum horário disponível para esta data
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Patient Information Form */}
        {step === 4 && selectedService && selectedDoctor && selectedSlot && (
          <div>
            <div className="flex items-center mb-6">
              <Button variant="ghost" onClick={() => setStep(3)}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </div>
            <h2 className="text-xl font-semibold mb-6">Seus dados</h2>
            <div className="mb-6 space-y-2">
              <Badge variant="outline">Serviço: {selectedService.name}</Badge>
              <Badge variant="outline">Médico: {selectedDoctor.name}</Badge>
              <Badge variant="outline">
                Data: {formatDate(new Date(selectedDate))} às {formatTime(new Date(`2000-01-01T${selectedSlot.start_time}`))}
              </Badge>
            </div>

            <Card className="max-w-2xl">
              <CardHeader>
                <CardTitle>Informações do paciente</CardTitle>
                <CardDescription>
                  Preencha seus dados para confirmar o agendamento
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nome Completo</FormLabel>
                          <FormControl>
                            <Input placeholder="Seu nome completo" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="cpf"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>CPF</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="000.000.000-00"
                                {...field}
                                onChange={(e) => {
                                  const value = e.target.value.replace(/\D/g, '');
                                  field.onChange(formatCPF(value));
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Telefone</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="(11) 99999-9999"
                                {...field}
                                onChange={(e) => {
                                  const value = e.target.value.replace(/\D/g, '');
                                  field.onChange(formatPhone(value));
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="seu@email.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Observações (opcional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Alguma informação adicional..."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={submitting}>
                      {submitting ? 'Confirmando...' : 'Confirmar Agendamento'}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 5: Confirmation */}
        {step === 5 && selectedService && selectedDoctor && selectedSlot && (
          <div className="text-center">
            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle className="text-2xl text-green-600">Agendamento Confirmado!</CardTitle>
                <CardDescription>
                  Seu agendamento foi realizado com sucesso
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-2">Resumo do agendamento:</h3>
                  <div className="text-left space-y-2">
                    <p><strong>Serviço:</strong> {selectedService.name}</p>
                    <p><strong>Médico:</strong> {selectedDoctor.name}</p>
                    <p><strong>Data:</strong> {formatDate(new Date(selectedDate))}</p>
                    <p><strong>Horário:</strong> {formatTime(new Date(`2000-01-01T${selectedSlot.start_time}`))}</p>
                    <p><strong>Local:</strong> {clinic.name}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600">
                  Você receberá um email de confirmação em breve.
                </p>
                <Button 
                  onClick={() => router.push(`/c/${slug}/obrigado`)}
                  className="w-full"
                >
                  Finalizar
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
