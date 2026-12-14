import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ProjectService } from '../services/projectService.js';
import { requireRole } from '../middleware/auth.js';

const StatsQuerySchema = z.object({
  localDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'localDate must be in YYYY-MM-DD format')
    .refine((val) => {
      const [y, m, d] = val.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
    }, 'localDate must be a valid calendar date')
    .optional(),
  tzOffset: z.number().int().min(-840).max(840).optional(),
});

export const projectRouter = Router();

// GET all projects
projectRouter.get('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const projects = ProjectService.getAll();
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

// GET search projects by name or description
projectRouter.get('/search', (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = z.string().trim().max(100).optional().default('').parse(req.query.q);
    const projects = ProjectService.search(q);
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

// GET single project by ID
projectRouter.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const project = ProjectService.getById(id);
    if (!project) {
      res.status(404).json({ error: `Project with ID ${id} not found` });
      return;
    }
    res.json(project);
  } catch (err) {
    next(err);
  }
});

// GET project task statistics
projectRouter.get('/:id/stats', (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const rawLocalDate = req.query.localDate;
    const rawTzOffset = req.query.tzOffset;
    const parsedQuery = StatsQuerySchema.parse({
      localDate:
        rawLocalDate === undefined
          ? undefined
          : typeof rawLocalDate === 'string'
            ? rawLocalDate.trim() || undefined
            : rawLocalDate,
      tzOffset:
        rawTzOffset === undefined
          ? undefined
          : typeof rawTzOffset === 'string'
            ? rawTzOffset.trim() === ''
              ? undefined
              : Number(rawTzOffset.trim())
            : rawTzOffset,
    });
    const stats = ProjectService.getStats(id, parsedQuery);
    if (!stats) {
      res.status(404).json({ error: `Project with ID ${id} not found` });
      return;
    }
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// POST create project
projectRouter.post('/', requireRole(['ADMIN', 'MEMBER']), (req: Request, res: Response, next: NextFunction) => {
  try {
    const created = ProjectService.create(req.body);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// PUT update project
projectRouter.put('/:id', requireRole(['ADMIN', 'MEMBER']), (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const updated = ProjectService.update(id, req.body);
    if (!updated) {
      res.status(404).json({ error: `Project with ID ${id} not found` });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE project
projectRouter.delete('/:id', requireRole(['ADMIN']), (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const deleted = ProjectService.delete(id);
    if (!deleted) {
      res.status(404).json({ error: `Project with ID ${id} not found` });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// DELETE completed tasks for a project
projectRouter.delete('/:id/completed-tasks', requireRole(['ADMIN', 'MEMBER']), (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id).trim();
    const deletedCount = ProjectService.clearCompletedTasks(id);
    if (deletedCount === null) {
      res.status(404).json({ error: `Project with ID ${id} not found` });
      return;
    }
    res.json({ deletedCount });
  } catch (err) {
    next(err);
  }
});

