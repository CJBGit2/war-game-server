import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection.js';
import { authenticateToken, type AuthRequest } from '../middleware/auth.js';
import { BadRequestError } from '../errors/ClientError.js';
import logger from '../utils/logger.js';

const router = Router();

router.use(authenticateToken);

router.post('/', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { win, rounds } = req.body;

    if (typeof win !== 'boolean' || typeof rounds !== 'number') {
      throw new BadRequestError('win (boolean) and rounds (number) required');
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO student_games (student_id, win, rounds) VALUES (?, ?, ?)',
      [req.userId!, win, rounds],
    );

    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT game_id, student_id, win, rounds, created_at FROM student_games WHERE game_id = ?',
      [result.insertId],
    );

    logger.info(`Game saved: user=${req.userId} win=${win} rounds=${rounds}`);

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT game_id, student_id, win, rounds, created_at FROM student_games WHERE student_id = ? ORDER BY created_at DESC',
      [req.userId!],
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

export default router;
