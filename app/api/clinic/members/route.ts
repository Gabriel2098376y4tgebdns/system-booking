// GET /api/clinic/members - List clinic members
import { NextRequest, NextResponse } from 'next/server';
import { fakeApi } from '@/lib/fakeApi';

export async function GET(request: NextRequest) {
  try {
    // TODO: Replace with actual Supabase auth when ready
    // For now, using mock data
    
    const clinicId = '1'; // Mock clinic ID
    
    // Mock members data
    const members = [
      {
        user_id: '1',
        email: 'admin@clinica.com',
        role: 'admin' as const,
        joined_at: new Date().toISOString(),
        doctor_id: null,
        doctor_name: null,
        specialty: null
      },
      {
        user_id: '2', 
        email: 'dr.silva@clinica.com',
        role: 'funcionario' as const,
        joined_at: new Date().toISOString(),
        doctor_id: '1',
        doctor_name: 'Dr. João Silva',
        specialty: 'Cardiologia'
      }
    ];

    return NextResponse.json({
      code: 'success',
      message: 'Members retrieved successfully',
      data: members
    });

  } catch (error) {
    console.error('Error fetching clinic members:', error);
    return NextResponse.json(
      {
        code: 'error',
        message: 'Failed to fetch clinic members'
      },
      { status: 500 }
    );
  }
}
