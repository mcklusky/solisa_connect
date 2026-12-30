import { desc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { reportSubmissions } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createReportSubmissionSchema } from '../../../src/server/validation/reports';
import { reportTemplates } from '../../../src/db/schema';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(reportSubmissions).where(eq(reportSubmissions.submittedBy, session.user.id)).orderBy(desc(reportSubmissions.reportDate))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createReportSubmissionSchema.parse(await request.json()); const template = (await db.select().from(reportTemplates).where(eq(reportTemplates.id, input.templateId)).limit(1))[0]; if (!template?.active) { const error = new Error('Active report template not found'); error.status = 404; throw error; } const [report] = await db.insert(reportSubmissions).values({ templateId: input.templateId, submittedBy: session.user.id, reportDate: input.reportDate, dataJson: JSON.stringify(input.data) }).returning(); return jsonOk(report); } catch (error) { return jsonError(error); } }
