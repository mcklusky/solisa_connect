// Validation errors arrive as "ipAddress: Enter a valid address"; people only need the sentence.
const readable = (message) => message?.replace(/(^|; )[a-z][\w.]*: /g, '$1').replace(/^[a-z]/, (letter) => letter.toUpperCase());

export async function apiRequest(path, method = 'GET', payload) {
  const response = await fetch(path, { method, ...(payload && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }) }).catch(() => null);
  if (!response) throw Object.assign(new Error('Unable to reach Solis Connect. Check your connection and try again.'), { status: 0 });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(readable(body.error?.message) || 'Something went wrong. Please try again.'), { status: response.status, code: body.error?.code });
  return body.data;
}
