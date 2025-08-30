import { NextRequest, NextResponse } from 'next/server';
import { BookPayloadSchema, cleanCPF } from '@/lib/validators';
import { 
  resolveClinicBySlug, 
  validateServiceBelongsToClinic, 
  validateDoctorBelongsToClinic 
} from '@/lib/tenant';
import { bookWithRetry } from '@/lib/calcom';
import { 
  createRateLimit, 
  generateClinicIPKey, 
  generateCPFBasedKey,
  RATE_LIMITS 
} from '@/lib/rateLimit';
import { extractIdempotencyKey } from '@/lib/idempotency';
import { supabaseServer } from '@/lib/supabaseServer';

// Rate limiting configurations
const generalRateLimit = createRateLimit({
  ...RATE_LIMITS.API_GENERAL,
  keyGenerator: (req) => generateClinicIPKey(req, 'booking-api'),
});

async function handleBooking(
  request: NextRequest,
  { params }: { params: { slug: string } }
): Promise<NextResponse> {
  try {
    // Apply general rate limiting
    const rateLimitResponse = await generalRateLimit(request, async () => {
      return new Response('Rate limit passed');
    });

    if (rateLimitResponse.status === 429) {
      return NextResponse.json(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Muitas requisições. Tente novamente em alguns minutos.',
        },
        { status: 429 }
      );
    }

    // Resolve clinic
    const tenantInfo = await resolveClinicBySlug(params.slug);
    if (!tenantInfo) {
      return NextResponse.json(
        {
          code: 'CLINIC_NOT_FOUND',
          message: 'Clínica não encontrada',
        },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validationResult = BookPayloadSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos',
          data: {
            errors: validationResult.error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
            })),
          },
        },
        { status: 400 }
      );
    }

    const payload = validationResult.data;

    // Apply CPF-based rate limiting
    const cpfKey = generateCPFBasedKey(payload.patient.cpf);
    const cpfRateLimitResponse = await createRateLimit({
      ...RATE_LIMITS.BOOKING_PER_CPF,
      keyGenerator: () => cpfKey,
    })(request, async () => {
      return new Response('CPF rate limit passed');
    });

    if (cpfRateLimitResponse.status === 429) {
      return NextResponse.json(
        {
          code: 'RATE_LIMIT_EXCEEDED_CPF',
          message: 'Muitas tentativas de agendamento para este CPF. Tente novamente em 1 hora.',
        },
        { status: 429 }
      );
    }

    // Validate service belongs to clinic
    const serviceValid = await validateServiceBelongsToClinic(
      tenantInfo.clinic_id,
      payload.service_id
    );

    if (!serviceValid) {
      return NextResponse.json(
        {
          code: 'INVALID_SERVICE',
          message: 'Serviço não encontrado nesta clínica',
        },
        { status: 404 }
      );
    }

    // Validate doctor belongs to clinic
    const doctor = await validateDoctorBelongsToClinic(
      tenantInfo.clinic_id,
      payload.doctor_handle
    );

    if (!doctor) {
      return NextResponse.json(
        {
          code: 'INVALID_DOCTOR',
          message: 'Médico não encontrado nesta clínica',
        },
        { status: 404 }
      );
    }

    // Check for existing booking with same CPF and time slot
    const { data: existingBooking } = await supabaseServer
      .from('bookings')
      .select('id, status')
      .eq('clinic_id', tenantInfo.clinic_id)
      .eq('patient_cpf', cleanCPF(payload.patient.cpf))
      .eq('start_time', payload.start_time)
      .eq('status', 'scheduled')
      .single();

    if (existingBooking) {
      return NextResponse.json(
        {
          code: 'DUPLICATE_BOOKING',
          message: 'Já existe um agendamento para este CPF neste horário',
          data: { bookingId: existingBooking.id },
        },
        { status: 409 }
      );
    }

    // Get service details for Cal.com integration
    const { data: service } = await supabaseServer
      .from('services')
      .select('calcom_event_type_id, duration_minutes')
      .eq('id', payload.service_id)
      .single();

    if (!service?.calcom_event_type_id) {
      return NextResponse.json(
        {
          code: 'SERVICE_NOT_CONFIGURED',
          message: 'Serviço não configurado para agendamento online',
        },
        { status: 500 }
      );
    }

    // Calculate end time
    const startTime = new Date(payload.start_time);
    const endTime = new Date(startTime.getTime() + (service.duration_minutes * 60 * 1000));

    // Create booking in Cal.com
    const calcomBooking = await bookWithRetry({
      eventTypeId: service.calcom_event_type_id,
      username: payload.doctor_handle,
      start: payload.start_time,
      end: endTime.toISOString(),
      attendee: {
        name: payload.patient.nome,
        email: payload.patient.email || `${cleanCPF(payload.patient.cpf)}@temp.clinic`,
        timeZone: tenantInfo.timezone,
      },
      metadata: {
        clinic_id: tenantInfo.clinic_id,
        service_id: payload.service_id,
        patient_cpf: cleanCPF(payload.patient.cpf),
        notes: payload.observacao,
      },
    });

    if (!calcomBooking) {
      return NextResponse.json(
        {
          code: 'BOOKING_FAILED',
          message: 'Não foi possível criar o agendamento. Tente novamente.',
        },
        { status: 500 }
      );
    }

    // Save booking to database
    const { data: booking, error: bookingError } = await supabaseServer
      .from('bookings')
      .insert({
        clinic_id: tenantInfo.clinic_id,
        service_id: payload.service_id,
        doctor_id: doctor.id,
        patient_name: payload.patient.nome,
        patient_cpf: cleanCPF(payload.patient.cpf),
        patient_phone: payload.patient.telefone,
        patient_email: payload.patient.email,
        start_time: payload.start_time,
        end_time: endTime.toISOString(),
        status: 'scheduled',
        calcom_booking_id: calcomBooking.id.toString(),
        calcom_booking_uid: calcomBooking.uid,
        notes: payload.observacao,
      })
      .select()
      .single();

    if (bookingError || !booking) {
      console.error('Database booking creation failed:', bookingError);
      
      // Try to cancel the Cal.com booking since database failed
      try {
        await fetch(`${process.env.CALCOM_API_BASE}/bookings/${calcomBooking.id}/cancel`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${process.env.CALCOM_API_KEY}`,
          },
        });
      } catch (error) {
        console.error('Failed to cleanup Cal.com booking:', error);
      }

      return NextResponse.json(
        {
          code: 'DATABASE_ERROR',
          message: 'Erro interno do sistema. Tente novamente.',
        },
        { status: 500 }
      );
    }

    // Return success response
    const response = {
      code: 'SUCCESS',
      message: 'Agendamento realizado com sucesso',
      data: {
        bookingId: booking.id,
        startTime: booking.start_time,
        endTime: booking.end_time,
        status: booking.status,
        patient: {
          name: booking.patient_name,
          cpf: payload.patient.cpf, // Return formatted CPF
        },
        calcom: {
          bookingId: calcomBooking.id,
          uid: calcomBooking.uid,
        },
      },
    };

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    console.error('Booking API error:', error);
    
    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno do servidor',
      },
      { status: 500 }
    );
  }
}

// Idempotency-aware POST handler
export async function POST(
  request: NextRequest,
  context: { params: { slug: string } }
): Promise<NextResponse> {
  const idempotencyKey = extractIdempotencyKey(request);
  
  if (idempotencyKey) {
    // Handle idempotency manually due to type constraints
    const { getIdempotentResponse, storeIdempotentResponse } = await import('@/lib/idempotency');
    
    const cached = await getIdempotentResponse(idempotencyKey);
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.statusCode });
    }
    
    const response = await handleBooking(request, context);
    if (response.ok) {
      const body = await response.clone().json();
      await storeIdempotentResponse(idempotencyKey, response.status, body);
    }
    
    return response;
  }
  
  return handleBooking(request, context);
}
