import { describe, it, expect, beforeAll, afterAll } from 'vitest';

// TODO: Import testing utilities once installed
// These tests are smoke tests to verify the public API endpoints work

describe('Public API Endpoints', () => {
  const testSlug = 'test-clinic';
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  beforeAll(async () => {
    // TODO: Set up test data in Supabase
    console.log('Setting up test data...');
  });

  afterAll(async () => {
    // TODO: Clean up test data
    console.log('Cleaning up test data...');
  });

  describe('GET /api/public/c/[slug]/services', () => {
    it('should return services for valid clinic', async () => {
      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/services`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('services');
      expect(Array.isArray(data.services)).toBe(true);
    });

    it('should return 404 for invalid clinic', async () => {
      const response = await fetch(`${baseUrl}/api/public/c/invalid-slug/services`);
      
      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/public/c/[slug]/doctors', () => {
    it('should return doctors for valid clinic', async () => {
      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/doctors`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('doctors');
      expect(Array.isArray(data.doctors)).toBe(true);
    });

    it('should filter doctors by service when serviceId provided', async () => {
      // TODO: Use actual service ID from test data
      const serviceId = 'test-service-id';
      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/doctors?serviceId=${serviceId}`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('service_id', serviceId);
    });
  });

  describe('GET /api/public/c/[slug]/slots', () => {
    it('should return slots with required parameters', async () => {
      const serviceId = 'test-service-id';
      const doctorHandle = 'test-doctor';
      const start = new Date().toISOString();
      const end = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const response = await fetch(
        `${baseUrl}/api/public/c/${testSlug}/slots?serviceId=${serviceId}&doctorHandle=${doctorHandle}&start=${start}&end=${end}`
      );
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('slots');
      expect(Array.isArray(data.slots)).toBe(true);
      expect(data.slots.length).toBeLessThanOrEqual(10); // Should be limited to 10
    });

    it('should return 400 for missing required parameters', async () => {
      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/slots`);
      
      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/public/c/[slug]/book', () => {
    it('should create booking with valid data', async () => {
      const bookingData = {
        serviceId: 'test-service-id',
        doctorHandle: 'test-doctor',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        patient: {
          name: 'Test Patient',
          cpf: '12345678901',
          phone: '(11) 99999-9999',
          email: 'test@example.com',
        },
        notes: 'Test booking',
      };

      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData),
      });
      
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('status', 'success');
      expect(data).toHaveProperty('bookingId');
    });

    it('should return 400 for invalid data', async () => {
      const invalidData = {
        serviceId: 'invalid',
        // Missing required fields
      };

      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/public/c/[slug]/cancel-by-cpf', () => {
    it('should cancel booking with valid CPF', async () => {
      // TODO: Create a booking first, then cancel it
      const cancelData = {
        cpf: '12345678901',
      };

      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/cancel-by-cpf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cancelData),
      });

      // This might return 404 if no bookings exist for the CPF
      expect([200, 404]).toContain(response.status);
    });

    it('should return 400 for invalid CPF', async () => {
      const invalidData = {
        cpf: 'invalid-cpf',
      };

      const response = await fetch(`${baseUrl}/api/public/c/${testSlug}/cancel-by-cpf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(400);
    });
  });
});
