import { count } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { departments, employees } from '../../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function GET() {
  try {
    await requireAuthenticatedPermission('roles.manage');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const [departmentCount] = await db.select({ value: count() }).from(departments);
    const [employeeCount] = await db.select({ value: count() }).from(employees);
    return jsonOk({ departments: Number(departmentCount.value), employees: Number(employeeCount.value) });
  } catch (error) { return jsonError(error); }
}
