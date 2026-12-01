import { getDatabase } from '../db/database.js';
import { Project, ProjectStats, CreateProjectSchema, UpdateProjectSchema } from '../types/index.js';
import { randomUUID } from 'crypto';

function calendarDate(date: Date, timeZone: Intl.DateTimeFormat): string {
  const parts = timeZone.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value ?? '';
  return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`;
}

function dueCalendarDate(value: string, timeZone: Intl.DateTimeFormat): string | null {
  const due = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    const [year, month, day] = due.split('-').map(Number);
    return new Date(Date.UTC(year < 100 ? year + 1900 : year, month - 1, day)).toISOString().slice(0, 10);
  }

  // An ISO time without an offset is a wall time in the viewer's calendar.
  const wallTime = /^\d{4}-\d{2}-\d{2}[T ][0-9:.]+$/i.test(due);
  const parsed = new Date(wallTime ? due + 'Z' : due);
  if (Number.isNaN(parsed.getTime())) return null;
  return wallTime ? parsed.toISOString().slice(0, 10) : calendarDate(parsed, timeZone);
}

export class ProjectService {
  static getAll(): Project[] {
    const db = getDatabase();
    return db.prepare('SELECT * FROM projects ORDER BY createdAt DESC').all() as Project[];
  }

  static getById(id: string): Project | null {
    const db = getDatabase();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Project | undefined;
    return project || null;
  }

  static create(input: unknown): Project {
    const validated = CreateProjectSchema.parse(input);
    const db = getDatabase();
    const now = new Date().toISOString();
    const id = `proj-${randomUUID().slice(0, 8)}`;

    const project: Project = {
      id,
      name: validated.name,
      description: validated.description,
      createdAt: now,
      updatedAt: now,
    };

    db.prepare(`
      INSERT INTO projects (id, name, description, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?)
    `).run(project.id, project.name, project.description, project.createdAt, project.updatedAt);

    return project;
  }

  static update(id: string, input: unknown): Project | null {
    const existing = this.getById(id);
    if (!existing) return null;

    const validated = UpdateProjectSchema.parse(input);
    const db = getDatabase();
    const now = new Date().toISOString();

    const updated: Project = {
      ...existing,
      name: validated.name ?? existing.name,
      description: validated.description ?? existing.description,
      updatedAt: now,
    };

    db.prepare(`
      UPDATE projects
      SET name = ?, description = ?, updatedAt = ?
      WHERE id = ?
    `).run(updated.name, updated.description, updated.updatedAt, id);

    return updated;
  }

  static delete(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    return result.changes > 0;
  }

  static getStats(projectId: string, localDate?: string, timeZone?: Intl.DateTimeFormat): ProjectStats | null {
    const existing = this.getById(projectId);
    if (!existing) return null;

    const db = getDatabase();
    const now = new Date();
    const today = localDate ?? (timeZone ? calendarDate(now, timeZone) : now.toISOString().slice(0, 10));

    const row = db.prepare(`
      SELECT
        COUNT(*) AS totalTasks,
        COALESCE(SUM(CASE WHEN status = 'TODO' THEN 1 ELSE 0 END), 0) AS todoCount,
        COALESCE(SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END), 0) AS inProgressCount,
        COALESCE(SUM(CASE WHEN status = 'DONE' THEN 1 ELSE 0 END), 0) AS doneCount,
        COALESCE(SUM(CASE WHEN priority = 'HIGH' THEN 1 ELSE 0 END), 0) AS highPriorityCount,
        COALESCE(SUM(CASE WHEN status != 'DONE' AND dueDate IS NOT NULL AND substr(dueDate, 1, 10) < ? THEN 1 ELSE 0 END), 0) AS overdueCount
      FROM tasks
      WHERE projectId = ?
    `).get(timeZone ? null : today, projectId) as {
      totalTasks: number;
      todoCount: number;
      inProgressCount: number;
      doneCount: number;
      highPriorityCount: number;
      overdueCount: number;
    };

    // Retain the existing SQL count for callers that omit a time zone.
    let overdueCount = row.overdueCount;
    if (timeZone) {
      const openTasks = db.prepare(`
        SELECT dueDate FROM tasks
        WHERE projectId = ? AND status != 'DONE' AND dueDate IS NOT NULL
      `).iterate(projectId) as Iterable<{ dueDate: string }>;
      for (const { dueDate } of openTasks) {
        const date = dueCalendarDate(dueDate, timeZone);
        if (date !== null && date < today) overdueCount++;
      }
    }

    const completionRate = row.totalTasks === 0
      ? 0
      : Math.round((row.doneCount / row.totalTasks) * 100);

    return {
      projectId,
      totalTasks: row.totalTasks,
      todoCount: row.todoCount,
      inProgressCount: row.inProgressCount,
      doneCount: row.doneCount,
      highPriorityCount: row.highPriorityCount,
      overdueCount,
      completionRate,
    };
  }
}

