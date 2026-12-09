export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// One wrapper around fetch, so error handling is written only once.
async function request(method, url, body) {
  const options = { method, headers: {} };
  if (body instanceof FormData) {
    options.body = body; // the browser sets the multipart boundary itself
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${url}`, options);
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  // The session ran out or was revoked while the app was open.
  if (response.status === 401 && !/^\/(auth|admin|public)/.test(url)) {
    window.dispatchEvent(new Event('session-expired'));
  }
  if (!response.ok) throw new ApiError(response.status, data.message || 'Request failed', data.fields);
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body),
  put: (url, body) => request('PUT', url, body),
  patch: (url, body) => request('PATCH', url, body),
  delete: (url) => request('DELETE', url),
};

export function fileForm(file) {
  const form = new FormData();
  form.append('file', file);
  return form;
}
