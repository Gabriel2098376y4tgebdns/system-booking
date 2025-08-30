import { supabaseServer } from './supabaseServer';
import type { TenantInfo } from '@/types/domain';

/**
 * Resolve clinic information by slug for multi-tenant routing
 * @param slug - Clinic slug from URL
 * @returns Clinic info with ID and timezone
 */
export async function resolveClinicBySlug(slug: string): Promise<TenantInfo | null> {
  try {
    // TODO: Add caching for performance
    const { data: clinic, error } = await supabaseServer
      .from('clinics')
      .select('id, slug, timezone')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();

    if (error || !clinic) {
      console.error('Failed to resolve clinic by slug:', slug, error);
      return null;
    }

    return {
      clinic_id: clinic.id,
      timezone: clinic.timezone || 'America/Sao_Paulo',
      slug: clinic.slug,
    };
  } catch (error) {
    console.error('Error resolving clinic by slug:', error);
    return null;
  }
}

/**
 * Validate if a slug exists and is active
 * @param slug - Clinic slug to validate
 * @returns boolean
 */
export async function validateClinicSlug(slug: string): Promise<boolean> {
  try {
    const { data, error } = await supabaseServer
      .from('clinics')
      .select('id')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();

    return !error && !!data;
  } catch (error) {
    console.error('Error validating clinic slug:', error);
    return false;
  }
}

/**
 * Get clinic context for middleware and API routes
 * @param slug - Clinic slug
 * @returns Extended clinic information
 */
export async function getClinicContext(slug: string) {
  try {
    const { data: clinic, error } = await supabaseServer
      .from('clinics')
      .select(`
        id,
        slug,
        name,
        timezone,
        is_active
      `)
      .eq('slug', slug)
      .single();

    if (error || !clinic || !clinic.is_active) {
      return null;
    }

    return clinic;
  } catch (error) {
    console.error('Error getting clinic context:', error);
    return null;
  }
}

/**
 * Get services for a specific clinic
 * @param clinicId - Clinic ID
 * @returns Array of services
 */
export async function getClinicServices(clinicId: string) {
  try {
    const { data, error } = await supabaseServer
      .from('services')
      .select(`
        id,
        name,
        description,
        duration_minutes,
        price,
        calcom_event_type_id,
        unit:units(
          id,
          name,
          address
        )
      `)
      .eq('clinic_id', clinicId)
      .order('name');

    if (error) {
      throw new Error(`Error fetching services: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Error getting clinic services:', error);
    throw error;
  }
}

/**
 * Get doctors for a specific clinic, optionally filtered by service
 * @param clinicId - Clinic ID
 * @param serviceId - Optional service ID to filter doctors
 * @returns Array of doctors
 */
export async function getClinicDoctors(clinicId: string, serviceId?: string) {
  try {
    const query = supabaseServer
      .from('doctors')
      .select(`
        id,
        name,
        email,
        specialty,
        calcom_handle,
        agenda_email
      `)
      .eq('clinic_id', clinicId);

    // If serviceId is provided, filter by doctors who can perform this service
    if (serviceId) {
      // Note: This would require a junction table for doctor-service relationships
      // For now, we'll return all doctors for the clinic
      console.log('Service filtering not yet implemented, returning all clinic doctors');
    }

    const { data, error } = await query.order('name');

    if (error) {
      throw new Error(`Error fetching doctors: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Error getting clinic doctors:', error);
    throw error;
  }
}

/**
 * Validate that a service belongs to a clinic
 * @param clinicId - Clinic ID
 * @param serviceId - Service ID
 * @returns True if service belongs to clinic
 */
export async function validateServiceBelongsToClinic(
  clinicId: string,
  serviceId: string
): Promise<boolean> {
  try {
    const { data, error } = await supabaseServer
      .from('services')
      .select('id')
      .eq('id', serviceId)
      .eq('clinic_id', clinicId)
      .single();

    return !error && !!data;
  } catch (error) {
    console.error('Error validating service-clinic relationship:', error);
    return false;
  }
}

/**
 * Validate that a doctor belongs to a clinic
 * @param clinicId - Clinic ID
 * @param doctorHandle - Doctor's Cal.com handle
 * @returns Doctor data if valid, null otherwise
 */
export async function validateDoctorBelongsToClinic(
  clinicId: string,
  doctorHandle: string
): Promise<{ id: string; name: string; calcom_handle: string } | null> {
  try {
    const { data, error } = await supabaseServer
      .from('doctors')
      .select('id, name, calcom_handle')
      .eq('calcom_handle', doctorHandle)
      .eq('clinic_id', clinicId)
      .single();

    if (error || !data) {
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error validating doctor-clinic relationship:', error);
    return null;
  }
}
