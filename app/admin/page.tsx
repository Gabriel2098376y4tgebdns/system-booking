'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Users, Stethoscope, Building2, TrendingUp, Clock, ArrowLeft } from 'lucide-react';
import { fakeApi, type Service, type Appointment } from '../../lib/fakeApi';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    totalServices: 0,
    totalDoctors: 0,
    totalUnits: 0,
    activeServices: 0
  });
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [appointments, servicesData, doctors, units] = await Promise.all([
          fakeApi.getAppointments('1'),
          fakeApi.getServices('1'),
          fakeApi.getDoctors('1'),
          fakeApi.getUnits('1')
        ]);

        setServices(servicesData);

        const today = new Date().toDateString();
        const todayAppointments = appointments.filter(apt => 
          new Date(apt.date).toDateString() === today
        );

        setStats({
          totalAppointments: appointments.length,
          todayAppointments: todayAppointments.length,
          totalServices: servicesData.length,
          totalDoctors: doctors.length,
          totalUnits: units.length,
          activeServices: servicesData.filter(s => s.is_active).length
        });

        setRecentAppointments(appointments.slice(0, 5));
      } catch (error) {
        console.error('Erro ao carregar dados do dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header com botão voltar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => router.back()}
            className="border-orange-200 hover:bg-orange-50"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Visão geral do sistema de agendamentos
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Agendamentos Hoje
            </CardTitle>
            <Calendar className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalAppointments} total este mês
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Médicos Ativos
            </CardTitle>
            <Users className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDoctors}</div>
            <p className="text-xs text-muted-foreground">
              Especialistas cadastrados
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Serviços Ativos
            </CardTitle>
            <Stethoscope className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeServices}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalServices} total cadastrados
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Unidades
            </CardTitle>
            <Building2 className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUnits}</div>
            <p className="text-xs text-muted-foreground">
              Clínicas cadastradas
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Taxa de Ocupação
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">78%</div>
            <p className="text-xs text-muted-foreground">
              +5% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Tempo Médio
            </CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">35min</div>
            <p className="text-xs text-muted-foreground">
              Duração média das consultas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle>Agendamentos Recentes</CardTitle>
            <CardDescription>
              Últimos agendamentos realizados no sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAppointments.length > 0 ? (
                <ul className="space-y-3">
                  {recentAppointments.map((appointment) => (
                    <li key={appointment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-orange-600 rounded-full"></div>
                        <div>
                          <p className="font-medium">{appointment.patient_name}</p>
                          <p className="text-sm text-gray-600">
                            {services.find(s => s.id === appointment.service_id)?.name || 'Serviço não especificado'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{new Date(appointment.date).toLocaleDateString()}</p>
                        <Badge 
                          variant={appointment.status === 'confirmed' ? 'default' : 'secondary'}
                          className={appointment.status === 'confirmed' ? 'bg-orange-100 text-orange-800' : ''}
                        >
                          {appointment.status === 'confirmed' ? 'Confirmado' : 'Pendente'}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 text-center py-8">
                  Nenhum agendamento encontrado
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
            <CardDescription>
              Acesse as principais funcionalidades do sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Button 
                variant="outline" 
                className="h-20 flex flex-col border-orange-200 hover:bg-orange-50"
                onClick={() => router.push('/admin/services')}
              >
                <Stethoscope className="h-6 w-6 mb-2 text-orange-600" />
                <span>Serviços</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col border-orange-200 hover:bg-orange-50"
                onClick={() => router.push('/admin/doctors')}
              >
                <Users className="h-6 w-6 mb-2 text-orange-600" />
                <span>Médicos</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col border-orange-200 hover:bg-orange-50"
                onClick={() => router.push('/admin/units')}
              >
                <Building2 className="h-6 w-6 mb-2 text-orange-600" />
                <span>Unidades</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col border-orange-200 hover:bg-orange-50"
                onClick={() => window.open('/c/clinica-exemplo', '_blank')}
              >
                <Calendar className="h-6 w-6 mb-2 text-orange-600" />
                <span>Agendamento</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
