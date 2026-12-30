import { jsonOk } from '../../../src/server/http';

export function GET() { return jsonOk({ service: 'solis-connect', status: 'ok', timestamp: new Date().toISOString() }); }
