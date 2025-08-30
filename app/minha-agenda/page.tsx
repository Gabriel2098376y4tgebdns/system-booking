'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, User, Phone, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Appointment {
  id: string;
  patient_name: string;
  patient_phone: string;
  service_name: string;
  date: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed';
  notes?: string;
}

const STATUS_LABELS = {
  scheduled: 'Agendado',
  confirmed: 'Confirmado',
  cancelled: 'Cancelado',
  completed: 'Concluído'
};

const STATUS_COLORS = {
  scheduled: 'default',
  confirmed: 'default',
  cancelled: 'destructive',
  completed: 'secondary'
} as const;

export default function MyAgendaPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLinked, setUserLinked] = useState(true); // Mock: assume user is linked
  const { toast } = useToast();

  useEffect(() => {
    loadMyAppointments();
  }, []);

  const loadMyAppointments = async () => {
    try {
      // Mock data for doctor's appointments
      const mockAppointments: Appointment[] = [
        {
          id: '1',
          patient_name: 'Maria Silva',
          patient_phone: '(11) 99999-1111',
          service_name: 'Consulta Cardiológica',
          date: '2025-01-30',
          start_time: '09:00',
          end_time: '09:30',
          status: 'confirmed',
          notes: 'Primeira consulta'
        },
        {
          id: '2',
          patient_name: 'João Santos',
          patient_phone: '(11) 99999-2222',
          service_name: 'Retorno Cardiológico',
          date: '2025-01-30',
          start_time: '10:00',
          end_time: '10:30',
          status: 'scheduled'
        },
        {
          id: '3',
          patient_name: 'Ana Costa',
          patient_phone: '(11) 99999-3333',
          service_name: 'Exame Cardiológico',
          date: '2025-01-31',
          start_time: '14:00',
          end_time: '14:30',
          status: 'scheduled'
        }
      ];

      setAppointments(mockAppointments);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Falha ao carregar agendamentos',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const groupAppointmentsByDate = (appointments: Appointment[]) => {
    const groups: { [key: string]: Appointment[] } = {};
    
    appointments.forEach(appointment => {
      const date = appointment.date;
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(appointment);
    });

    // Sort groups by date and appointments within each group by time
    Object.keys(groups).forEach(date => {
      groups[date].sort((a, b) => a.start_time.localeCompare(b.start_time));
    });

    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  };

  if (!userLinked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-orange-600" />
            </div>
            <CardTitle>Conta Não Vinculada</CardTitle>
            <CardDescription>
              Seu usuário ainda não foi vinculado a um médico na clínica.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              Entre em contato com o administrador da clínica para completar 
              a configuração da sua conta e ter acesso à sua agenda.
            </p>
            <Button variant="outline" onClick={() => window.location.href = '/'}>
              Voltar ao Início
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="space-y-3">
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const groupedAppointments = groupAppointmentsByDate(appointments);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Minha Agenda</h1>
          <p className="text-muted-foreground mt-2">
            Seus próximos agendamentos e consultas
          </p>
        </div>

        {groupedAppointments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Nenhum agendamento
              </h3>
              <p className="text-muted-foreground">
                Você não tem agendamentos nos próximos dias.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {groupedAppointments.map(([date, dayAppointments]) => (
              <Card key={date}>
                <CardHeader>
                  <CardTitle className="flex items-center text-lg">
                    <Calendar className="h-5 w-5 mr-2 text-teal-600" />
                    {formatDate(date)}
                  </CardTitle>
                  <CardDescription>
                    {dayAppointments.length} {dayAppointments.length === 1 ? 'agendamento' : 'agendamentos'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dayAppointments.map((appointment) => (
                      <div 
                        key={appointment.id} 
                        className="flex items-center justify-between p-4 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                      >
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {appointment.patient_name}
                              </h4>
                              <p className="text-sm text-gray-600 mt-1">
                                {appointment.service_name}
                              </p>
                              <div className="flex items-center mt-2 space-x-4">
                                <div className="flex items-center text-sm text-gray-500">
                                  <Clock className="h-4 w-4 mr-1" />
                                  {appointment.start_time} - {appointment.end_time}
                                </div>
                                <div className="flex items-center text-sm text-gray-500">
                                  <Phone className="h-4 w-4 mr-1" />
                                  {appointment.patient_phone}
                                </div>
                              </div>
                              {appointment.notes && (
                                <p className="text-sm text-gray-600 mt-2 italic">
                                  {appointment.notes}
                                </p>
                              )}
                            </div>
                            <Badge variant={STATUS_COLORS[appointment.status]}>
                              {STATUS_LABELS[appointment.status]}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-teal-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total</p>
                  <p className="text-2xl font-bold text-gray-900">{appointments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Confirmados</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {appointments.filter(a => a.status === 'confirmed').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <User className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pendentes</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {appointments.filter(a => a.status === 'scheduled').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
