export function getVerifiedClientIp(request) {
  if (process.env.TRUSTED_PROXY_MODE !== 'true') return null;
  const forwarded = request.headers.get('x-forwarded-for');
  if (!forwarded) return null;
  return forwarded.split(',')[0].trim() || null;
}

export function isAuthorizedOfficeIp(ip, networks) {
  if (!ip || !Array.isArray(networks) || networks.length === 0) return false;
  // Replace with a vetted CIDR library before enabling production attendance writes.
  return networks.some((network) => network.ipAddress === ip && network.active);
}
