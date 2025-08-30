// POST /api/clinic/members/accept - Accept invitation
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const acceptSchema = z.object({
  token: z.string().min(1, 'Token é obrigatório'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres').optional()
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = acceptSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        {
          code: 'validation_error',
          message: 'Dados inválidos',
          errors: validation.error.errors
        },
        { status: 400 }
      );
    }

    const { token, password } = validation.data;
    
    // TODO: Replace with actual Supabase logic
    // For now, mock the acceptance process
    
    // Mock invitation lookup
    const mockInvitation = {
      id: 'mock-invite-id',
      clinic_id: '1',
      email: 'novo@clinica.com',
      role: 'funcionario' as const,
      token,
      status: 'pending' as const,
      doctor_id: null,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    };

    // Check if token exists and is valid
    if (token !== 'mock-valid-token') {
      return NextResponse.json(
        {
          code: 'invalid_token',
          message: 'Token inválido ou expirado'
        },
        { status: 400 }
      );
    }

    // Check if token is expired
    if (new Date(mockInvitation.expires_at) < new Date()) {
      return NextResponse.json(
        {
          code: 'token_expired',
          message: 'Token expirado'
        },
        { status: 400 }
      );
    }

    // Mock user creation/login process
    const userId = crypto.randomUUID();
    
    // TODO: Implement actual Supabase auth
    // - Check if user exists with this email
    // - If not, create user with password or magic link
    // - Insert/update usuarios_clinicas relationship
    // - If invitation has doctor_id, update doutores.auth_user_id
    // - Mark invitation as accepted

    const userClinic = {
      id: crypto.randomUUID(),
      user_id: userId,
      clinic_id: mockInvitation.clinic_id,
      role: mockInvitation.role,
      created_at: new Date().toISOString()
    };

    console.log('Mock user-clinic relationship created:', userClinic);
    console.log('Mock invitation accepted for:', mockInvitation.email);

    return NextResponse.json({
      code: 'success',
      message: 'Convite aceito com sucesso',
      data: {
        user_id: userId,
        role: mockInvitation.role,
        clinic_id: mockInvitation.clinic_id,
        redirect_url: mockInvitation.role === 'admin' ? '/admin' : '/minha-agenda'
      }
    });

  } catch (error) {
    console.error('Error accepting invitation:', error);
    return NextResponse.json(
      {
        code: 'error',
        message: 'Erro interno do servidor'
      },
      { status: 500 }
    );
  }
}
