import { desc, eq, getTableColumns } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { reportSubmissions, reportTemplates } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../src/server/http';
import { createReportSubmissionSchema } from '../../../src/server/validation/reports';

export async function GET() {
  try {
    const { user } = await requireSession();
    return jsonOk(await db.select({ ...getTableColumns(reportSubmissions), templateName: reportTemplates.name }).from(reportSubmissions).innerJoin(reportTemplates, eq(reportTemplates.id, reportSubmissions.templateId)).where(eq(reportSubmissions.submittedBy, user.id)).orderBy(desc(reportSubmissions.reportDate), desc(reportSubmissions.createdAt)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const { user } = await requireSession();
    const input = createReportSubmissionSchema.parse(await request.json());
    const [template] = await db.select().from(reportTemplates).where(eq(reportTemplates.id, input.templateId)).limit(1);
    if (!template?.active) throw httpError(404, 'Active report template not found');
    const missing = (JSON.parse(template.schemaJson).fields || []).filter((field) => field.required && !String(input.data[field.label] ?? '').trim());
    if (missing.length) throw httpError(400, `Fill in: ${missing.map((field) => field.label).join(', ')}`);
    const [report] = await db.insert(reportSubmissions).values({ templateId: input.templateId, submittedBy: user.id, reportDate: input.reportDate, dataJson: JSON.stringify(input.data) }).returning();
    return jsonOk({ ...report, templateName: template.name });
  } catch (error) { return jsonError(error); }
}
