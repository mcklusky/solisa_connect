import { asc, eq } from 'drizzle-orm';
import { assets } from '../../../src/db/schema';
import { db } from '../../../src/db/client';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select({ id: assets.id, assetTag: assets.assetTag, assetType: assets.assetType, makeModel: assets.makeModel, serialNumber: assets.serialNumber, status: assets.status, issuedAt: assets.issuedAt }).from(assets).where(eq(assets.assignedTo, session.user.id)).orderBy(asc(assets.assetTag))); } catch (error) { return jsonError(error); } }
