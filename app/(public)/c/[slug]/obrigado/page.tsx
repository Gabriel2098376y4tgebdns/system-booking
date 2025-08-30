'use client';

import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function ThankYouPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const bookingId = searchParams.get('bookingId');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          {/* Success Icon */}
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg 
              className="w-8 h-8 text-green-600" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M5 13l4 4L19 7" 
              />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Agendamento Confirmado!
          </h1>

          <p className="text-gray-600 mb-6">
            Seu agendamento foi criado com sucesso. Você receberá um email de confirmação
            com todos os detalhes em breve.
          </p>

          {bookingId && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-gray-600">
                Número do agendamento: <strong>{bookingId}</strong>
              </p>
            </div>
          )}

          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Precisa cancelar ou reagendar? Use o link abaixo:
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href={`/c/${slug}/meus-agendamentos`}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Meus Agendamentos
              </Link>
              
              <Link 
                href={`/c/${slug}`}
                className="border border-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-50 transition-colors"
              >
                Novo Agendamento
              </Link>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              Em caso de dúvidas, entre em contato com a clínica.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
