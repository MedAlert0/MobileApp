import { SERVER } from './config';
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
  const response = await fetch(SERVER + path, {
    headers: await makeHeaders(),
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

export async function postJson(path: string, body: object): Promise<ApiResult> {
  return sendJson('POST', path, body);
}

export async function putJson(path: string, body: object): Promise<ApiResult> {
  return sendJson('PUT', path, body);
}

export async function deleteJson(path: string): Promise<ApiResult> {
  const response = await fetch(SERVER + path, {
    method: 'DELETE',
    headers: await makeHeaders(),
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

async function sendJson(method: 'POST' | 'PUT', path: string, body: object): Promise<ApiResult> {
  const response = await fetch(SERVER + path, {
    method,
    headers: await makeHeaders(),
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}
