import { desc } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { employees } from '../../../src/db/schema';
import { jsonError, jsonOk } from '../../../src/server/http';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';

export async function GET() {
  try {
    await requireAuthenticatedPermission('employees.read');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    return jsonOk(await db.select().from(employees).orderBy(desc(employees.createdAt)));
  } catch (error) { return jsonError(error); }
}
