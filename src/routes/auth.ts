import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import 'dotenv/config';
import pool from '../db/connection.js';
import { BadRequestError, ConflictError, UnauthorizedError } from '../errors/ClientError.js';
import logger from '../utils/logger.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

router.post('/register', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new BadRequestError('Username and password required');
    }

    if (password.length < 4) {
      throw new BadRequestError('Password must be at least 4 characters');
    }

    const [existing] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM students WHERE username = ?',
      [username],
    );

    if (existing.length > 0) {
      throw new ConflictError('Username already taken');
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO students (username, password_hash) VALUES (?, ?)',
      [username, hash],
    );

    const token = jwt.sign({ userId: result.insertId, username }, JWT_SECRET, { expiresIn: '24h' });

    logger.info(`User registered: ${username}`);

    res.status(201).json({
      token,
      user: { id: result.insertId, username },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new BadRequestError('Username and password required');
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, username, password_hash FROM students WHERE username = ?',
      [username],
    );

    if (rows.length === 0) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, {
      expiresIn: '24h',
    });

    logger.info(`User logged in: ${username}`);

    res.json({
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
