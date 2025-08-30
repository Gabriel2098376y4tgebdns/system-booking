'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus, Edit, Trash2, Mail, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

const inviteSchema = z.object({
  email: z.string().email('Email inválido'),
  role: z.enum(['admin', 'funcionario'], { 
    errorMap: () => ({ message: 'Selecione um papel válido' }) 
  }),
  doctorId: z.string().optional()
});

type InviteFormData = z.infer<typeof inviteSchema>;

interface Member {
  user_id: string;
  email: string;
  role: 'admin' | 'funcionario';
  joined_at: string;
  doctor_id?: string;
  doctor_name?: string;
  specialty?: string;
}

const ROLE_LABELS = {
  admin: 'Administrador',
  funcionario: 'Funcionário'
};

const ROLE_DESCRIPTIONS = {
  admin: 'Gerencia a clínica inteira: serviços, médicos, unidades, membros e visão completa da agenda.',
  funcionario: 'Acessa a própria agenda e configura sua conta. Não altera serviços nem configurações da clínica.'
};

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: '',
      role: 'funcionario'
    }
  });

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      const response = await fetch('/api/clinic/members');
      const result = await response.json();
      
      if (result.code === 'success') {
        setMembers(result.data);
      } else {
        toast({
          title: 'Erro',
          description: 'Falha ao carregar membros',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro de conexão',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (data: InviteFormData) => {
    try {
      const response = await fetch('/api/clinic/members/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (result.code === 'success') {
        toast({
          title: 'Sucesso',
          description: 'Convite enviado com sucesso!'
        });
        setInviteOpen(false);
        form.reset();
        loadMembers(); // Reload to show pending invitations
      } else {
        toast({
          title: 'Erro',
          description: result.message || 'Falha ao enviar convite',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro de conexão',
        variant: 'destructive'
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">Membros da Clínica</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie quem tem acesso ao sistema da sua clínica
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Membros Ativos</CardTitle>
              <CardDescription>
                {members.length} {members.length === 1 ? 'membro' : 'membros'} com acesso ao sistema
              </CardDescription>
            </div>
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Convidar Membro
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Convidar Novo Membro</DialogTitle>
                  <DialogDescription>
                    Envie um convite por email para adicionar um novo membro à clínica.
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleInvite)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input placeholder="email@exemplo.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Papel</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione o papel" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="admin">
                                <div>
                                  <div className="font-medium">Administrador</div>
                                  <div className="text-sm text-muted-foreground">
                                    Acesso completo ao sistema
                                  </div>
                                </div>
                              </SelectItem>
                              <SelectItem value="funcionario">
                                <div>
                                  <div className="font-medium">Funcionário</div>
                                  <div className="text-sm text-muted-foreground">
                                    Acesso apenas à própria agenda
                                  </div>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end space-x-2">
                      <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit">
                        <Mail className="h-4 w-4 mr-2" />
                        Enviar Convite
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Membro</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead>Vínculo</TableHead>
                <TableHead>Entrada</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.user_id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{member.email}</div>
                      {member.doctor_name && (
                        <div className="text-sm text-muted-foreground">
                          {member.doctor_name}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={member.role === 'admin' ? 'default' : 'secondary'}>
                      {ROLE_LABELS[member.role]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {member.doctor_name ? (
                      <div>
                        <div className="text-sm font-medium">{member.doctor_name}</div>
                        {member.specialty && (
                          <div className="text-sm text-muted-foreground">{member.specialty}</div>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Sem vínculo</span>
                    )}
                  </TableCell>
                  <TableCell>{formatDate(member.joined_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Role Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Administrador</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {ROLE_DESCRIPTIONS.admin}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Funcionário</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {ROLE_DESCRIPTIONS.funcionario}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
