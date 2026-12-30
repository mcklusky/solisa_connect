import { asc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { reportTemplates } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { createReportTemplateSchema } from '../../../src/server/validation/report-templates';

export async function GET() { try { await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(reportTemplates).where(eq(reportTemplates.active, true)).orderBy(asc(reportTemplates.name))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const actor = await requireAuthenticatedPermission('reports.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createReportTemplateSchema.parse(await request.json()); const [template] = await db.insert(reportTemplates).values({ name: input.name, departmentId: input.departmentId, schemaJson: JSON.stringify(input.schema) }).returning(); return jsonOk(template); } catch (error) { return jsonError(error); } }
