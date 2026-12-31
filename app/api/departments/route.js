import { asc, eq, getTableColumns, sql } from 'drizzle-orm';
import { departments, employees } from '../../../src/db/schema';
import { db } from '../../../src/db/client';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createDepartmentSchema } from '../../../src/server/validation/departments';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';

export async function GET() {
  try {
    await requireAuthenticatedPermission('departments.read');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    return jsonOk(await db.select({ ...getTableColumns(departments), employees: db.$count(employees, eq(employees.departmentId, sql`departments.id`)) }).from(departments).orderBy(asc(departments.name)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    await requireAuthenticatedPermission('departments.manage');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const input = createDepartmentSchema.parse(await request.json());
    const [department] = await db.insert(departments).values(input).returning();
    return jsonOk(department);
  } catch (error) { return jsonError(error); }
}
