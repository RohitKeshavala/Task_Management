import { getDatabase } from '../db/database.js';
import { Project, ProjectStats, CreateProjectSchema, UpdateProjectSchema } from '../types/index.js';
import { randomUUID } from 'crypto';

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

  static search(query: string): Project[] {
    const db = getDatabase();
    const escaped = query.replace(/[\%_]/g, '\\$&');
    const pattern = `%${escaped}%`;
    return db
      .prepare("SELECT * FROM projects WHERE name LIKE ? ESCAPE '\\\' OR description LIKE ? ESCAPE '\\\' ORDER BY DESC")
      .all(pattern, pattern) as Project[];
  }

  static clearCompletedTasks(projectId: string): number | null {
    const existing = this.getById(projectId);
    if (!existing) return null;

    const db = getDatabase();
    const result = db.prepare(`DELETE FROM tasks WHERE projectId = ? AND status = 'DONE'`).run(projectId);
    return result.changes;
  }

  static getStats(projectId: string): ProjectStats | null {
    const existing = this.getById(projectId);
    if (!existing) return null;

    const db = getDatabase();
    const today = new Date().toISOString().split('T')[0];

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
    `).get(today, projectId) as {
      totalTasks: number;
      todoCount: number;
      inProgressCount: number;
      doneCount: number;
      highPriorityCount: number;
      overdueCount: number;
    };

    const completionRate = row.totalTasks > 0 ? Math.round((row.doneCount / row.totalTasks) * 100) : 0;

    return {
      projectId,
      totalTasks: row.totalTasks,
      todoCount: row.todoCount,
      inProgressCount: row.inProgressCount,
      doneCount: row.doneCount,
      highPriorityCount: row.highPriorityCount,
      overdueCount: row.overdueCount,
      completionRate,
    };
  }
}

