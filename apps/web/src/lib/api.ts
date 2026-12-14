export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** 서버의 한국어 에러 메시지를 그대로 꺼내서 던진다 */
export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: json !== undefined ? { 'content-type': 'application/json', ...rest.headers } : rest.headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError('서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요.', 0);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(data?.issues)
      ? data.issues.map((i: { message: string }) => i.message).join(', ')
      : (data?.message ?? `요청에 실패했어요 (${res.status})`);
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const fetcher = <T,>(path: string) => api<T>(path);

export const assetUrl = (path: string) => (path.startsWith('http') ? path : `${API_URL}${path}`);
