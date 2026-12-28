import crypto from 'crypto';
import { getDatabase } from '../db/database.js';
import { CreateCommentSchema, TaskComment, UserRole } from '../types/index.js';
import { ForbiddenError, NotFoundError } from '../types/errors.js';

export interface CommentCaller {
  userId?: string;
  role: UserRole;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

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
      const escaped = escapeLikePattern(search.trim());
      return db
        .prepare(
          `
          SELECT id, taskId, authorId, author, body, createdAt
          FROM task_comments
          WHERE taskId = ? AND body LIKE ? ESCAPE '\\'
          ORDER BY createdAt DESC
        `
        )
        .all(taskId, `%${escaped}%`) as TaskComment[];
    }

    return db
      .prepare(
        `
        SELECT id, taskId, authorId, author, body, createdAt
        FROM task_comments
        WHERE taskId = ?
        ORDER BY createdAt DESC
      `
      )
      .all(taskId) as TaskComment[];
  }

  /**
   * Create a new comment on a task.
   * Author identity is derived server-side from the authenticated caller.
   */
  static create(taskId: string, payload: unknown, caller: CommentCaller): TaskComment {
    const db = getDatabase();
    const validated = CreateCommentSchema.parse(payload);

    const taskExists = db.prepare('SELECT id FROM tasks WHERE id = ?').get(taskId);
    if (!taskExists) {
      throw new NotFoundError(`Task with ID ${taskId} not found`);
    }

    let authorId: string | null = null;
    let author = 'Anonymous';

    if (caller.userId) {
      const user = db
        .prepare('SELECT id, username FROM users WHERE id = ?')
        .get(caller.userId) as { id: string; username: string } | undefined;
      if (user) {
        authorId = user.id;
        author = user.username;
      }
    }

    const id = `comment-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();

    db.prepare(
      `
      INSERT INTO task_comments (id, taskId, authorId, author, body, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `
    ).run(id, taskId, authorId, author, validated.body, createdAt);

    return {
      id,
      taskId,
      authorId,
      author,
      body: validated.body,
      createdAt,
    };
  }

  /**
   * Delete a comment by ID scoped to a task.
   * Admins may delete any comment; other permitted roles may only delete their own comments.
   */
  static delete(taskId: string, commentId: string, caller: CommentCaller): boolean {
    const db = getDatabase();
    const existing = db
      .prepare('SELECT id, authorId FROM task_comments WHERE id = ? AND taskId = ?')
      .get(commentId, taskId) as { id: string; authorId: string | null } | undefined;

    if (!existing) {
      return false;
    }

    if (caller.role !== 'ADMIN') {
      if (!caller.userId || !existing.authorId || existing.authorId !== caller.userId) {
        throw new ForbiddenError(
          'You are only authorized to delete your own comments',
          caller.role
        );
      }
    }

    const result = db
      .prepare('DELETE FROM task_comments WHERE id = ? AND taskId = ?')
      .run(commentId, taskId);
    return result.changes > 0;
  }
}
