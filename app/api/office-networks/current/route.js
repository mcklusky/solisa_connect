import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { getVerifiedClientIp } from '../../../../src/server/integrations/office-network';

// The address check-in sees for this person, because a lookup website may show a different one.
export async function GET(request) {
  try {
    await requireAuthenticatedPermission('office_networks.manage');
    return jsonOk({ ipAddress: getVerifiedClientIp(request) });
  } catch (error) { return jsonError(error); }
}
