import { httpError } from '../http';

// A phone inside a building is usually right to within 100 metres. Far above that, the device only knows the town it is in.
const MAX_ACCURACY_METRES = 200;
const EARTH_RADIUS_METRES = 6_371_000;

export function getVerifiedClientIp(request) {
  if (process.env.TRUSTED_PROXY_MODE !== 'true') return null;
  const forwarded = request.headers.get('x-forwarded-for');
  if (!forwarded) return null;
  return forwarded.split(',')[0].trim() || null;
}

export function isAuthorizedOfficeIp(ip, networks) {
  if (!ip || !Array.isArray(networks) || networks.length === 0) return false;
  // shortcut: exact addresses only, add ranges when an office has too many public addresses to list.
  return networks.some((network) => network.ipAddress === ip && network.active);
}

function metresBetween(a, b) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const half = Math.sin(radians(b.latitude - a.latitude) / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(radians(b.longitude - a.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.min(1, Math.sqrt(half)));
}
const about = (metres) => metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`;

// Returns the branch this person is at, or refuses and says why. Everything set for a branch must match: its location, its internet address, or both.
// shortcut: the location is whatever the person's device reports, which stops casual misuse but not a determined person; add the branch's address too, or a code shown on site, when that is not enough.
export function requireOffice(offices, ip, position) {
  const active = offices.filter((office) => office.active && (office.ipAddress || office.radiusMetres));
  if (!active.length) throw httpError(403, 'Check-in is not set up yet. Ask an administrator to add your branch.');
  const onNetwork = (office) => !office.ipAddress || isAuthorizedOfficeIp(ip, [office]);
  const byAddress = active.find((office) => !office.radiusMetres && onNetwork(office));
  if (byAddress) return { officeId: byAddress.id, distanceMetres: null };

  const wrongNetwork = httpError(403, 'This device is not on the hospital network. Connect to the hospital Wi-Fi, switch off mobile data and any VPN, then try again.');
  const located = active.filter((office) => office.radiusMetres);
  if (!located.some(onNetwork)) throw wrongNetwork;
  // The app answers this code by asking the device where it is, so only an outdated copy of the app shows the sentence.
  if (!position) throw httpError(403, 'Your location is needed to check in or out. Reload the app, then try again.', 'LOCATION_REQUIRED');
  if (position.accuracy > MAX_ACCURACY_METRES) throw httpError(403, `This device only knows where it is to within ${about(position.accuracy)}. Turn on precise location for your browser, or use your phone, then try again.`);

  const nearest = located.map((office) => ({ office, metres: metresBetween(position, office) })).sort((a, b) => a.metres - b.metres);
  const inside = nearest.filter(({ office, metres }) => metres <= office.radiusMetres);
  const match = inside.find(({ office }) => onNetwork(office));
  if (match) return { officeId: match.office.id, distanceMetres: Math.round(match.metres) };
  if (inside.length) throw wrongNetwork;
  throw httpError(403, `You are about ${about(nearest[0].metres)} from ${nearest[0].office.name}, which is too far away. If you are there now, move near a window and try again.`);
}
