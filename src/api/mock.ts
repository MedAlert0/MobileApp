import type { Medication } from '../logic/types';
import type { ApiResult } from './client';

// made-up medications for testing
const FAKE_MEDICATIONS: Medication[] = [
  {
    id: 1,
    name: 'Vitamin D',
    compartment: 4,
    dosagePerIntake: 1,
    safe_timeframeHours: 2,
    startDate: '2026-11-13',
    endDate: '2026-11-26',
    scheduled_amount: 14,
    inserted_amount: 14,
    current_amount: 14,
    schedules: [{ time: '08:00', frequencyType: 'daily', intervalDays: 0 }],
  },
];

// Waits a little, so it feels like a real internet request
// (and you can see "Loading..." for a moment).
function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Looks at WHAT is asked (method + path) and gives a fake answer,
// the same shape the real server would give.
export async function mockRequest(method: string, path: string): Promise<ApiResult> {
  await wait(500);   // half a second

  if (method === 'POST' && path === '/api/auth/register') {
    return { status: 201, data: { message: 'User registered successfully' } };
  }
  if (method === 'POST' && path.startsWith('/api/auth/login')) {
    return { status: 200, data: { token: 'fake-token-123' } };
  }
  if (method === 'GET' && path === '/api/medications') {
    return { status: 200, data: { medications: FAKE_MEDICATIONS } };
  }
  if (method === 'GET' && path === '/test') {
    return { status: 200, data: null };
  }

  // Anything we didn't prepare an answer for:
  return { status: 404, data: { error: 'No fake answer for ' + method + ' ' + path } };
}