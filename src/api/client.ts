import { SERVER, USE_MOCK } from './config';
import { mockRequest } from './mock';
import { getToken } from './token';


export type ApiResult = {
  status: number;
  data: any;
};

async function makeHeaders() {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const token = await getToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }

  return headers;
}

export async function getJson(path: string): Promise<ApiResult> {
  if (USE_MOCK) return mockRequest('GET', path);  //remove later
  const response = await fetch(SERVER + path, {
    headers: await makeHeaders(),
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

export async function postJson(path: string, body: object): Promise<ApiResult> {
  if (USE_MOCK) return mockRequest('POST', path);  //remove later
  const response = await fetch(SERVER + path, {
    method: 'POST',
    headers: await makeHeaders(),
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}
