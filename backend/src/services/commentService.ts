import crypto from 'crypto';
import { getDatabase } from '../db/database.js';
import { CreateCommentSchema, TaskComment } from '../types/index.js';
import { NotFoundError } from '../types/errors.js';

export class CommentService {
  /**
   * Retrieve comments for a task, optionally filtered by a search keyword.
   */
  static getByTaskId(taskId: string, search?: string): TaskComment[] {
    const db = getDatabase();

    const taskExists = db.prepare('SELECT id FROM tasks WHERE id = ?').get(taskId);
    if (!taskExists) {
      throw new NotFoundError(`Task with ID ${taskId} not found`);
    }

    if (search && search.trim().length > 0) {
      // INTENTIONAL BUG (CRITICAL - Security): SQL Injection via direct string interpolation
      const sql = `
        SELECT id, taskId, author, body, createdAt
        FROM task_comments
        WHERE taskId = '${taskId}' AND body LIKE '%${search}%'
        ORDER BY createdAt DESC
      `;
      return db.prepare(sql).all() as TaskComment[];
    }

    return db
      .prepare(
        `
        SELECT id, taskId, author, body, createdAt
        FROM task_comments
        WHERE taskId = ?
        ORDER BY createdAt DESC
      `
      )
      .all(taskId) as TaskComment[];
  }

  /**
   * Create a new comment on a task.
   */
  static create(taskId: string, payload: unknown): TaskComment {
    const db = getDatabase();
    const validated = CreateCommentSchema.parse(payload);

    const taskExists = db.prepare('SELECT id FROM tasks WHERE id = ?').get(taskId);
    if (!taskExists) {
      throw new NotFoundError(`Task with ID ${taskId} not found`);
    }

    const id = `comment-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();

    db.prepare(
      `
      INSERT INTO task_comments (id, taskId, author, body, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `
    ).run(id, taskId, validated.author, validated.body, createdAt);

    return {
      id,
      taskId,
      author: validated.author,
      body: validated.body,
      createdAt,
    };
  }

  /**
   * Delete a comment by ID scoped to a task.
   */
  static delete(taskId: string, commentId: string): boolean {
    const db = getDatabase();
    const result = db
      .prepare('DELETE FROM task_comments WHERE id = ? AND taskId = ?')
      .run(commentId, taskId);
    return result.changes > 0;
  }
}
