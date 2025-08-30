// POST /api/clinic/members/invite - Send invitation
import { NextRequest, NextResponse } from 'next/server';
import { generateInviteToken, getTokenExpiration, getInviteLink } from '@/lib/invitations';
import { sendInviteEmail } from '@/lib/email';
import { z } from 'zod';

const inviteSchema = z.object({
  email: z.string().email('Email inválido'),
  role: z.enum(['admin', 'funcionario'], { 
    errorMap: () => ({ message: 'Papel deve ser admin ou funcionario' }) 
  }),
  doctorId: z.string().uuid().optional()
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = inviteSchema.safeParse(body);
    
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

    const { email, role, doctorId } = validation.data;
    
    // TODO: Replace with actual auth check and Supabase
    // For now, using mock behavior
    
    // Generate secure token
    const token = generateInviteToken();
    const expiresAt = getTokenExpiration();
    const inviteLink = getInviteLink(token);
    
    // Mock invitation data
    const invitation = {
      id: crypto.randomUUID(),
      clinic_id: '1',
      email,
      role,
      token,
      status: 'pending' as const,
      invited_by: 'mock-user-id',
      doctor_id: doctorId || null,
      expires_at: expiresAt.toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Send invitation email
    const emailSent = await sendInviteEmail({
      to: email,
      clinicName: 'Clínica Exemplo',
      role,
      inviteLink,
      expiresInHours: parseInt(process.env.INVITE_TOKEN_TTL_HOURS || '72', 10),
      inviterName: 'Admin'
    });

    if (!emailSent) {
      return NextResponse.json(
        {
          code: 'email_error',
          message: 'Falha ao enviar email de convite'
        },
        { status: 500 }
      );
    }

    // TODO: Save invitation to database
    console.log('Mock invitation created:', invitation);

    return NextResponse.json({
      code: 'success',
      message: 'Convite enviado com sucesso',
      data: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expires_at: invitation.expires_at
      }
    });

  } catch (error) {
    console.error('Error sending invitation:', error);
    return NextResponse.json(
      {
        code: 'error',
        message: 'Erro interno do servidor'
      },
      { status: 500 }
    );
  }
}
