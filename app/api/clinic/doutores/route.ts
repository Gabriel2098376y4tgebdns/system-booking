import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { doctorSchema } from '@/lib/validators';

// TODO: Add proper Supabase auth integration
// Doctors CRUD with RLS enforcement

export async function GET(request: NextRequest) {
  try {
    const authToken = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient(authToken);

    const { data: doctors, error } = await supabase
      .from('doctors')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error fetching doctors:', error);
      return NextResponse.json(
        { error: 'Failed to fetch doctors' },
        { status: 500 }
      );
    }

    return NextResponse.json({ doctors });

  } catch (error) {
    console.error('Doctors GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authToken = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    const validationResult = doctorSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.errors 
        },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient(authToken);

    const { data: doctor, error } = await supabase
      .from('doctors')
      .insert({
        ...validationResult.data,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating doctor:', error);
      return NextResponse.json(
        { error: 'Failed to create doctor' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      doctor,
      message: 'Doctor created successfully' 
    });

  } catch (error) {
    console.error('Doctors POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authToken = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Doctor ID is required' },
        { status: 400 }
      );
    }

    const validationResult = doctorSchema.partial().safeParse(updateData);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.errors 
        },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient(authToken);

    const { data: doctor, error } = await supabase
      .from('doctors')
      .update({
        ...validationResult.data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating doctor:', error);
      return NextResponse.json(
        { error: 'Failed to update doctor' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      doctor,
      message: 'Doctor updated successfully' 
    });

  } catch (error) {
    console.error('Doctors PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authToken = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Doctor ID is required' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient(authToken);

    // Soft delete by setting is_active to false
    const { error } = await supabase
      .from('doctors')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      console.error('Error deleting doctor:', error);
      return NextResponse.json(
        { error: 'Failed to delete doctor' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      message: 'Doctor deleted successfully' 
    });

  } catch (error) {
    console.error('Doctors DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
