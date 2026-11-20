import { SERVER } from './config';

export type ApiResult = {
  status: number;
  data: any;
};

// Sends a GET request to the backend.
// Returns the status code (200, 500, ...) and the JSON the server sent back (or null).
// Throws an error only if the server can't be reached at all.
export async function getJson(path: string): Promise<ApiResult> {
  const response = await fetch(SERVER + path);
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

// Sends a POST request with a JSON body to the backend.
// Returns the status code (200, 401, ...) and the JSON the server sent back (or null).
// Throws an error only if the server can't be reached at all.
export async function postJson(path: string, body: object): Promise<ApiResult> {
  const response = await fetch(SERVER + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}
