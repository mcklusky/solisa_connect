import { asc, eq, getTableColumns } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { departments, reportTemplates } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { createReportTemplateSchema } from '../../../src/server/validation/report-templates';

export async function GET() {
  try {
    await requireSession();
    return jsonOk(await db.select({ ...getTableColumns(reportTemplates), department: departments.name }).from(reportTemplates).leftJoin(departments, eq(departments.id, reportTemplates.departmentId)).where(eq(reportTemplates.active, true)).orderBy(asc(reportTemplates.name)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    await requireAuthenticatedPermission('reports.manage');
    const input = createReportTemplateSchema.parse(await request.json());
    const [template] = await db.insert(reportTemplates).values({ name: input.name, departmentId: input.departmentId, schemaJson: JSON.stringify(input.schema) }).returning();
    return jsonOk(template);
  } catch (error) { return jsonError(error); }
}
