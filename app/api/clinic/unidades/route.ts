import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { unitSchema } from '@/lib/validators';

// TODO: Add proper Supabase auth integration
// For now, this is a stub that shows the structure

export async function GET(request: NextRequest) {
  try {
    // TODO: Get auth token from request headers
    const authToken = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient(authToken);

    // TODO: RLS will ensure user only sees their clinic's units
    const { data: units, error } = await supabase
      .from('units')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error fetching units:', error);
      return NextResponse.json(
        { error: 'Failed to fetch units' },
        { status: 500 }
      );
    }

    return NextResponse.json({ units });

  } catch (error) {
    console.error('Units GET error:', error);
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
    
    // Validate request body
    const validationResult = unitSchema.safeParse(body);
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

    // TODO: Get clinic_id from user session/RLS
    // For now, this is handled by RLS policies
    const { data: unit, error } = await supabase
      .from('units')
      .insert(validationResult.data)
      .select()
      .single();

    if (error) {
      console.error('Error creating unit:', error);
      return NextResponse.json(
        { error: 'Failed to create unit' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      unit,
      message: 'Unit created successfully' 
    });

  } catch (error) {
    console.error('Units POST error:', error);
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
        { error: 'Unit ID is required' },
        { status: 400 }
      );
    }

    // Validate update data
    const validationResult = unitSchema.partial().safeParse(updateData);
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

    const { data: unit, error } = await supabase
      .from('units')
      .update({
        ...validationResult.data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating unit:', error);
      return NextResponse.json(
        { error: 'Failed to update unit' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      unit,
      message: 'Unit updated successfully' 
    });

  } catch (error) {
    console.error('Units PUT error:', error);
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
        { error: 'Unit ID is required' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient(authToken);

    const { error } = await supabase
      .from('units')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting unit:', error);
      return NextResponse.json(
        { error: 'Failed to delete unit' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      message: 'Unit deleted successfully' 
    });

  } catch (error) {
    console.error('Units DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
