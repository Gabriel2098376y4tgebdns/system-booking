import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings, Stethoscope } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Dr.Agenda
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Sistema completo de agendamento médico para clínicas
          </p>
        </div>

        <div className="max-w-md mx-auto">
          {/* Admin Demo */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center text-xl">
                <Settings className="h-6 w-6 mr-2 text-teal-600" />
                Acessar Painel
              </CardTitle>
              <CardDescription>
                Entre na sua clínica para gerenciar agendamentos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600 mb-6">
                <li>• Dashboard com métricas em tempo real</li>
                <li>• Gestão de serviços, médicos e unidades</li>
                <li>• Controle de agendamentos</li>
                <li>• Link público para pacientes</li>
              </ul>
              <Link href="/auth/login">
                <Button className="w-full bg-teal-600 hover:bg-teal-700">
                  Acessar painel
                </Button>
              </Link>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Demo: admin@clinica.com / admin123
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="bg-gray-50 rounded-lg p-8 shadow-sm mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Características do Sistema
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="text-center">
              <Stethoscope className="h-12 w-12 text-teal-600 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Multi-tenant</h3>
              <p className="text-sm text-gray-600">
                Cada clínica tem seu próprio espaço isolado com slug personalizado
              </p>
            </div>
            <div className="text-center">
              <Settings className="h-12 w-12 text-teal-600 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Admin Dashboard</h3>
              <p className="text-sm text-gray-600">
                Interface administrativa completa com métricas e CRUDs
              </p>
            </div>
          </div>
        </div>

        {/* Tech Stack */}
        <div className="mt-12 text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Stack Tecnológico
          </h3>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full">Next.js 15</span>
            <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full">TypeScript</span>
            <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full">Tailwind CSS</span>
            <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full">shadcn/ui</span>
            <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full">Supabase</span>
          </div>
        </div>
      </div>
    </div>
  );
}
