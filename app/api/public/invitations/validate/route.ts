// GET /api/public/invitations/validate - Validate invitation token
import { NextRequest, NextResponse } from 'next/server';
import { isTokenExpired } from '@/lib/invitations';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    
    if (!token) {
      return NextResponse.json(
        {
          code: 'missing_token',
          message: 'Token é obrigatório'
        },
        { status: 400 }
      );
    }

    // TODO: Replace with actual Supabase query
    // For now, mock the validation
    
    // Mock invitation data
    const mockInvitation = {
      id: 'mock-invite-id',
      clinic_id: '1',
      email: 'novo@clinica.com',
      role: 'funcionario' as const,
      token,
      status: 'pending' as const,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      clinic_name: 'Clínica Exemplo',
      clinic_slug: 'clinica-exemplo'
    };

    // Check if token exists
    if (token !== 'mock-valid-token') {
      return NextResponse.json(
        {
          code: 'invalid_token',
          message: 'Token não encontrado'
        },
        { status: 404 }
      );
    }

    // Check if already accepted
    if (mockInvitation.status === 'accepted') {
      return NextResponse.json(
        {
          code: 'already_accepted',
          message: 'Convite já foi aceito'
        },
        { status: 400 }
      );
    }

    // Check if revoked
    if (mockInvitation.status === 'revoked') {
      return NextResponse.json(
        {
          code: 'revoked',
          message: 'Convite foi revogado'
        },
        { status: 400 }
      );
    }

    // Check if expired
    if (isTokenExpired(mockInvitation.expires_at)) {
      return NextResponse.json(
        {
          code: 'expired',
          message: 'Convite expirado'
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      code: 'valid',
      message: 'Convite válido',
      data: {
        email: mockInvitation.email,
        role: mockInvitation.role,
        clinic_name: mockInvitation.clinic_name,
        clinic_slug: mockInvitation.clinic_slug,
        expires_at: mockInvitation.expires_at
      }
    });

  } catch (error) {
    console.error('Error validating invitation:', error);
    return NextResponse.json(
      {
        code: 'error',
        message: 'Erro interno do servidor'
      },
      { status: 500 }
    );
  }
}
