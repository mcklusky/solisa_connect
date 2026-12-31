export async function apiRequest(path, method = 'GET', payload) {
  const response = await fetch(path, { method, ...(payload && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }) });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || 'Something went wrong. Please try again.');
  return body.data;
}
