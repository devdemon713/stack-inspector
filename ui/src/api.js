// Client for the Stack Inspector REST API. See README for the full contract.

const BASE = '/api/stack';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the API server. Make sure the backend is running on port 8080.');
  }

  const text = await res.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!res.ok) {
    const err = new Error(
      (body && body.message) || `Request failed with status ${res.status}`
    );
    err.status = res.status;
    err.code = body && body.error ? body.error : null;
    throw err;
  }

  if (body === null) {
    throw new Error('Server returned an empty or invalid JSON response.');
  }
  return body;
}

export function getState() {
  return request('');
}

export function push(value) {
  return request('/push', {
    method: 'POST',
    body: JSON.stringify({ value: String(value) }),
  });
}

export function pop() {
  return request('/pop', {
    method: 'POST',
  });
}

export function peek() {
  return request('/peek');
}

export function getMin() {
  return request('/min');
}

export function clear() {
  return request('', {
    method: 'DELETE',
  });
}
