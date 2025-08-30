import type { CalcomSlot, CalcomBookingResponse } from '@/types/domain';

const CALCOM_API_BASE = process.env.CALCOM_API_BASE || 'https://api.cal.com/v1';
const CALCOM_API_KEY = process.env.CALCOM_API_KEY;

if (!CALCOM_API_KEY) {
  console.warn('CALCOM_API_KEY not set - Cal.com integration will not work');
}

/**
 * List available slots for a specific event type and username
 * @param params - eventTypeId, username, start, end dates
 * @returns Array of available slots (limited to 10)
 */
export async function listSlots({
  eventTypeId,
  username,
  start,
  end,
}: {
  eventTypeId: string;
  username: string;
  start: string; // ISO string
  end: string; // ISO string
}): Promise<CalcomSlot[]> {
  try {
    // TODO: Implement actual Cal.com API call
    // For now, return mock data
    console.log('Cal.com listSlots called:', { eventTypeId, username, start, end });
    
    // Mock slots for development
    const mockSlots: CalcomSlot[] = [
      {
        time: new Date(start).toISOString(),
        attendees: 0,
        users: [{ username, name: 'Dr. Mock' }],
      },
      {
        time: new Date(Date.now() + 86400000).toISOString(), // +1 day
        attendees: 0,
        users: [{ username, name: 'Dr. Mock' }],
      },
    ];

    // TODO: Replace with actual API call:
    // const response = await fetch(
    //   `${CALCOM_API_BASE}/slots?eventTypeId=${eventTypeId}&username=${username}&startTime=${start}&endTime=${end}`,
    //   {
    //     headers: {
    //       'Authorization': `Bearer ${CALCOM_API_KEY}`,
    //       'Content-Type': 'application/json',
    //     },
    //   }
    // );
    // 
    // if (!response.ok) {
    //   throw new Error(`Cal.com API error: ${response.status}`);
    // }
    // 
    // const data = await response.json();
    // return data.slots?.slice(0, 10) || []; // Limit to 10 slots

    return mockSlots.slice(0, 10); // Limit to 10 slots for performance
  } catch (error) {
    console.error('Error listing Cal.com slots:', error);
    return [];
  }
}

/**
 * Create a booking in Cal.com
 * @param params - Booking details
 * @returns Cal.com booking response
 */
export async function book({
  eventTypeId,
  username,
  start,
  end,
  attendee,
  metadata,
}: {
  eventTypeId: string;
  username: string;
  start: string;
  end: string;
  attendee: {
    name: string;
    email: string;
    timeZone?: string;
  };
  metadata?: Record<string, any>;
}): Promise<CalcomBookingResponse | null> {
  try {
    // TODO: Implement actual Cal.com API call
    console.log('Cal.com book called:', { eventTypeId, username, start, end, attendee });

    // Mock booking response for development
    const mockBooking: CalcomBookingResponse = {
      id: Math.floor(Math.random() * 10000),
      uid: `mock_${Date.now()}`,
      title: `Consultation with ${username}`,
      startTime: start,
      endTime: end,
      status: 'ACCEPTED',
      attendees: [
        {
          name: attendee.name,
          email: attendee.email,
          timeZone: attendee.timeZone || 'America/Sao_Paulo',
        },
      ],
    };

    // TODO: Replace with actual API call:
    // const response = await fetch(`${CALCOM_API_BASE}/bookings`, {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${CALCOM_API_KEY}`,
    //     'Content-Type': 'application/json',
    //   },
    //   body: JSON.stringify({
    //     eventTypeId: parseInt(eventTypeId),
    //     start,
    //     end,
    //     responses: {
    //       name: attendee.name,
    //       email: attendee.email,
    //       notes: metadata?.notes || '',
    //     },
    //     timeZone: attendee.timeZone || 'America/Sao_Paulo',
    //     language: 'pt',
    //     metadata,
    //   }),
    // });
    // 
    // if (!response.ok) {
    //   throw new Error(`Cal.com booking error: ${response.status}`);
    // }
    // 
    // return await response.json();

    return mockBooking;
  } catch (error) {
    console.error('Error creating Cal.com booking:', error);
    return null;
  }
}

/**
 * Cancel a booking in Cal.com
 * @param bookingId - Cal.com booking ID
 * @returns Success boolean
 */
export async function cancel(bookingId: string): Promise<boolean> {
  try {
    // TODO: Implement actual Cal.com API call
    console.log('Cal.com cancel called:', { bookingId });

    // TODO: Replace with actual API call:
    // const response = await fetch(`${CALCOM_API_BASE}/bookings/${bookingId}/cancel`, {
    //   method: 'DELETE',
    //   headers: {
    //     'Authorization': `Bearer ${CALCOM_API_KEY}`,
    //     'Content-Type': 'application/json',
    //   },
    // });
    // 
    // return response.ok;

    return true; // Mock success for development
  } catch (error) {
    console.error('Error cancelling Cal.com booking:', error);
    return false;
  }
}

/**
 * Reschedule a booking in Cal.com
 * @param bookingId - Cal.com booking ID
 * @param newStart - New start time
 * @param newEnd - New end time
 * @returns Success boolean
 */
export async function reschedule(
  bookingId: string,
  newStart: string,
  newEnd: string
): Promise<boolean> {
  try {
    // TODO: Implement actual Cal.com API call
    console.log('Cal.com reschedule called:', { bookingId, newStart, newEnd });

    // TODO: Replace with actual API call:
    // const response = await fetch(`${CALCOM_API_BASE}/bookings/${bookingId}`, {
    //   method: 'PATCH',
    //   headers: {
    //     'Authorization': `Bearer ${CALCOM_API_KEY}`,
    //     'Content-Type': 'application/json',
    //   },
    //   body: JSON.stringify({
    //     start: newStart,
    //     end: newEnd,
    //   }),
    // });
    // 
    // return response.ok;

    return true; // Mock success for development
  } catch (error) {
    console.error('Error rescheduling Cal.com booking:', error);
    return false;
  }
}

/**
 * Get booking details from Cal.com
 * @param bookingId - Cal.com booking ID
 * @returns Booking details or null
 */
export async function getBooking(bookingId: string): Promise<CalcomBookingResponse | null> {
  try {
    // TODO: Implement actual Cal.com API call
    console.log('Cal.com getBooking called:', { bookingId });

    // Mock booking response for development
    const mockBooking: CalcomBookingResponse = {
      id: parseInt(bookingId) || 123,
      uid: `mock_${bookingId}`,
      title: 'Consultation',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 3600000).toISOString(), // +1 hour
      status: 'ACCEPTED',
      attendees: [
        {
          name: 'John Doe',
          email: 'john@example.com',
          timeZone: 'America/Sao_Paulo',
        },
      ],
    };

    // TODO: Replace with actual API call:
    // const response = await fetch(`${CALCOM_API_BASE}/bookings/${bookingId}`, {
    //   headers: {
    //     'Authorization': `Bearer ${CALCOM_API_KEY}`,
    //     'Content-Type': 'application/json',
    //   },
    // });
    // 
    // if (!response.ok) {
    //   return null;
    // }
    // 
    // return await response.json();

    return mockBooking;
  } catch (error) {
    console.error('Error getting Cal.com booking:', error);
    return null;
  }
}

/**
 * Validate if a time slot is still available
 * @param params - eventTypeId, username, start, end
 * @returns boolean indicating availability
 */
export async function isSlotAvailable({
  eventTypeId,
  username,
  start,
  end,
}: {
  eventTypeId: string;
  username: string;
  start: string;
  end: string;
}): Promise<boolean> {
  try {
    const slots = await listSlots({ eventTypeId, username, start, end });
    
    // Check if the requested time slot exists in available slots
    const requestedTime = new Date(start).getTime();
    const isAvailable = slots.some(slot => 
      new Date(slot.time).getTime() === requestedTime
    );

    return isAvailable;
  } catch (error) {
    console.error('Error checking slot availability:', error);
    return false;
  }
}

/**
 * Create a booking with retry logic
 * @param params - Booking parameters
 * @param maxRetries - Maximum number of retries
 * @returns Booking response or null
 */
export async function bookWithRetry(
  params: Parameters<typeof book>[0],
  maxRetries: number = 3
): Promise<CalcomBookingResponse | null> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Check slot availability before booking
      const isAvailable = await isSlotAvailable({
        eventTypeId: params.eventTypeId,
        username: params.username,
        start: params.start,
        end: params.end,
      });

      if (!isAvailable) {
        throw new Error('Time slot is no longer available');
      }

      const booking = await book(params);
      if (booking) {
        return booking;
      }
      
      throw new Error('Booking failed - no response from Cal.com');
    } catch (error) {
      lastError = error as Error;
      console.error(`Booking attempt ${attempt} failed:`, error);
      
      if (attempt < maxRetries) {
        // Wait before retrying (exponential backoff)
        const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  console.error(`All ${maxRetries} booking attempts failed. Last error:`, lastError);
  return null;
}
