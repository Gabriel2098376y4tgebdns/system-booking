'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Clock, AlertCircle, UserCheck } from 'lucide-react';

const acceptSchema = z.object({
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres').optional()
});

type AcceptFormData = z.infer<typeof acceptSchema>;

interface InvitationData {
  email: string;
  role: 'admin' | 'funcionario';
  clinic_name: string;
  clinic_slug: string;
  expires_at: string;
}

const ROLE_LABELS = {
  admin: 'Administrador',
  funcionario: 'Funcionário'
};

const ROLE_DESCRIPTIONS = {
  admin: 'Gerencia a clínica inteira: serviços, médicos, unidades, membros e visão completa da agenda.',
  funcionario: 'Acessa a própria agenda e configura sua conta. Não altera serviços nem configurações da clínica.'
};

export default function InvitePage() {
  const [invitation, setInvitation] = useState<InvitationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const token = searchParams?.get('token');

  const form = useForm<AcceptFormData>({
    resolver: zodResolver(acceptSchema),
    defaultValues: {
      password: ''
    }
  });

  useEffect(() => {
    if (!token) {
      setError('Token de convite não encontrado');
      setLoading(false);
      return;
    }

    validateInvitation();
  }, [token]);

  const validateInvitation = async () => {
    try {
      const response = await fetch(`/api/public/invitations/validate?token=${token}`);
      const result = await response.json();

      if (result.code === 'valid') {
        setInvitation(result.data);
      } else {
        setError(result.message || 'Convite inválido');
      }
    } catch (err) {
      setError('Erro ao validar convite');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (data: AcceptFormData) => {
    if (!token) return;

    setAccepting(true);
    try {
      const response = await fetch('/api/clinic/members/accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token,
          password: data.password
        })
      });

      const result = await response.json();

      if (result.code === 'success') {
        toast({
          title: 'Sucesso!',
          description: 'Convite aceito com sucesso. Redirecionando...'
        });

        // Redirect based on role
        setTimeout(() => {
          router.push(result.data.redirect_url || '/admin');
        }, 1500);
      } else {
        setError(result.message || 'Falha ao aceitar convite');
      }
    } catch (err) {
      setError('Erro de conexão');
    } finally {
      setAccepting(false);
    }
  };

  const formatExpirationTime = (expiresAt: string) => {
    const expiration = new Date(expiresAt);
    const now = new Date();
    const diff = expiration.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    } else {
      return 'Expirado';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
            </div>
            <p className="text-center text-muted-foreground mt-4">
              Validando convite...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle className="text-red-900">Convite Inválido</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              className="w-full" 
              onClick={() => router.push('/')}
            >
              Voltar ao Início
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invitation) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
            <UserCheck className="h-6 w-6 text-teal-600" />
          </div>
          <CardTitle>Convite Dr.Agenda</CardTitle>
          <CardDescription>
            Você foi convidado para acessar <strong>{invitation.clinic_name}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Invitation Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-muted-foreground">Email:</span>
              <span className="font-medium">{invitation.email}</span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-muted-foreground">Papel:</span>
              <Badge variant={invitation.role === 'admin' ? 'default' : 'secondary'}>
                {ROLE_LABELS[invitation.role]}
              </Badge>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-muted-foreground">Expira em:</span>
              <div className="flex items-center text-sm">
                <Clock className="h-4 w-4 mr-1 text-orange-500" />
                {formatExpirationTime(invitation.expires_at)}
              </div>
            </div>
          </div>

          {/* Role Description */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>{ROLE_LABELS[invitation.role]}:</strong> {ROLE_DESCRIPTIONS[invitation.role]}
            </p>
          </div>

          {/* Accept Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAccept)} className="space-y-4">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha (opcional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Deixe em branco para usar magic link"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-xs text-muted-foreground">
                      Se não informar uma senha, enviaremos um link de acesso por email.
                    </p>
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full" 
                disabled={accepting}
              >
                {accepting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Aceitando...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <Check className="h-4 w-4 mr-2" />
                    Aceitar Convite
                  </div>
                )}
              </Button>
            </form>
          </Form>

          <div className="text-center">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => router.push('/')}
            >
              Cancelar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
