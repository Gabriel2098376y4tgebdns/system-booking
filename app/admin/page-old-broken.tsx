'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Users, Stethoscope, Building2, TrendingUp, Clock } from 'lucide-react';
import { fakeApi, type Appointment } from '@/lib/fakeApi';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    totalServices: 0,
    totalDoctors: 0,
    totalUnits: 0,
    activeServices: 0
  });
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [appointments, services, doctors, units] = await Promise.all([
          fakeApi.getAppointments('1'),
          fakeApi.getAllServices('1'),
          fakeApi.getAllDoctors('1'),
          fakeApi.getAllUnits('1')
        ]);

        const today = new Date().toISOString().split('T')[0];
        const todayAppointments = appointments.filter(a => a.date === today);

        setStats({
          totalAppointments: appointments.length,
          todayAppointments: todayAppointments.length,
          totalServices: services.length,
          totalDoctors: doctors.length,
          totalUnits: units.length,
          activeServices: services.filter(s => s.is_active).length
        });

        setRecentAppointments(appointments.slice(-5).reverse());
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">
          Visão geral da sua clínica e agendamentos
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Agendamentos Hoje
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalAppointments} total este mês
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Médicos Ativos
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDoctors}</div>
            <p className="text-xs text-muted-foreground">
              Especialistas cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Serviços Ativos
            </CardTitle>
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeServices}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalServices} total cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Unidades
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUnits}</div>
            <p className="text-xs text-muted-foreground">
              Locais de atendimento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Taxa de Ocupação
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">85%</div>
            <p className="text-xs text-muted-foreground">
              +12% em relação ao mês passado
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Tempo Médio
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">32min</div>
            <p className="text-xs text-muted-foreground">
              Por consulta realizada
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Appointments */}
      <Card>
        <CardHeader>
          <CardTitle>Agendamentos Recentes</CardTitle>
          <CardDescription>
            Últimos agendamentos realizados na plataforma
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentAppointments.length === 0 ? (
            <p className="text-gray-500 text-center py-4">
              Nenhum agendamento encontrado
            </p>
          ) : (
            <div className="space-y-4">
              {recentAppointments.map((appointment) => (
                <div key={appointment.id} className="flex items-center justify-between border-b pb-4">
                  <div className="flex-1">
                    <h4 className="font-medium">{appointment.patient_name}</h4>
                    <p className="text-sm text-gray-600">
                      {appointment.date} às {appointment.start_time}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={
                      appointment.status === 'confirmed' ? 'default' :
                      appointment.status === 'cancelled' ? 'destructive' :
                      appointment.status === 'completed' ? 'secondary' : 'outline'
                    }>
                      {appointment.status === 'confirmed' ? 'Confirmado' :
                       appointment.status === 'cancelled' ? 'Cancelado' :
                       appointment.status === 'completed' ? 'Concluído' : 'Agendado'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

          {/* Stats Cards */}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Agendamentos */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">A</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Agendamentos Hoje
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {/* TODO: Fetch real data */}
                        12
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            {/* Serviços Ativos */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">S</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Serviços Ativos
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {/* TODO: Fetch real data */}
                        8
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            {/* Médicos */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">M</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Médicos Ativos
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {/* TODO: Fetch real data */}
                        5
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            {/* Unidades */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">U</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Unidades
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {/* TODO: Fetch real data */}
                        2
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Ações Rápidas</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <a
                href="/admin/unidades"
                className="relative block w-full p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-lg font-bold">🏥</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      Gerenciar Unidades
                    </h3>
                    <p className="text-sm text-gray-500">
                      Adicionar e editar unidades da clínica
                    </p>
                  </div>
                </div>
              </a>

              <a
                href="/admin/servicos"
                className="relative block w-full p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-lg font-bold">🩺</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      Gerenciar Serviços
                    </h3>
                    <p className="text-sm text-gray-500">
                      Configurar serviços e especialidades
                    </p>
                  </div>
                </div>
              </a>

              <a
                href="/admin/doutores"
                className="relative block w-full p-6 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-lg font-bold">👨‍⚕️</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      Gerenciar Médicos
                    </h3>
                    <p className="text-sm text-gray-500">
                      Cadastrar médicos e suas agendas
                    </p>
                  </div>
                </div>
              </a>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Atividade Recente</h2>
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <ul className="divide-y divide-gray-200">
                {/* TODO: Fetch real recent activity */}
                <li className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-900">
                      Novo agendamento - João Silva
                    </div>
                    <div className="text-sm text-gray-500">
                      há 5 minutos
                    </div>
                  </div>
                </li>
                <li className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-900">
                      Cancelamento - Maria Santos
                    </div>
                    <div className="text-sm text-gray-500">
                      há 15 minutos
                    </div>
                  </div>
                </li>
                <li className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-900">
                      Novo médico cadastrado - Dr. Pedro
                    </div>
                    <div className="text-sm text-gray-500">
                      há 1 hora
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
