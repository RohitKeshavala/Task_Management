import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ProjectService } from '../services/projectService.js';
import { requireRole } from '../middleware/auth.js';

export const projectRouter = Router();

const ProjectIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Project ID is required'),
});

const StatsQuerySchema = z.object({
  localDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'localDate must be in YYYY-MM-DD format')
    .refine((val) => {
      const [y, m, d] = val.split('-').map(Number);
      const parsed = new Date(Date.UTC(y, m - 1, d));
      return (
        parsed.getUTCFullYear() === y &&
        parsed.getUTCMonth() === m - 1 &&
        parsed.getUTCDate() === d
      );
    }, 'localDate must be a valid calendar date')
    .optional(),
});

// GET all projects
projectRouter.get('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const projects = ProjectService.getAll();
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
    const { id } = ProjectIdParamSchema.parse(req.params);
    const { localDate } = StatsQuerySchema.parse({
      localDate: typeof req.query.localDate === 'string' ? req.query.localDate : undefined,
    });
    const stats = ProjectService.getStats(id, localDate);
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

