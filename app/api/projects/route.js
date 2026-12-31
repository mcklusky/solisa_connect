import { and, asc, eq, getTableColumns, isNull, lt, ne } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { projectMembers, projects, tasks } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createProjectSchema } from '../../../src/server/validation/projects';

// The projects this person belongs to. Nobody else can see them, whatever their role.
export async function GET() {
  try {
    const { user } = await requireSession();
    const open = and(eq(tasks.projectId, projects.id), ne(tasks.status, 'done'));
    return jsonOk(await db.select({ ...getTableColumns(projects), members: db.$count(projectMembers, eq(projectMembers.projectId, projects.id)), open: db.$count(tasks, and(open, isNull(tasks.parentId))), overdue: db.$count(tasks, and(open, lt(tasks.dueAt, new Date()))) })
      .from(projects).innerJoin(projectMembers, and(eq(projectMembers.projectId, projects.id), eq(projectMembers.userId, user.id))).orderBy(asc(projects.name)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const { user } = await requireSession();
    const input = createProjectSchema.parse(await request.json());
    const id = crypto.randomUUID();
    const [[project]] = await db.batch([
      db.insert(projects).values({ ...input, id, ownerId: user.id }).returning(),
      db.insert(projectMembers).values({ projectId: id, userId: user.id })
    ]);
    return jsonOk(project);
  } catch (error) { return jsonError(error); }
}
