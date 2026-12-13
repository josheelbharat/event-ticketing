import { Router } from 'express';
import type { AuthService } from '../../services/auth.js';
import { loginSchema, parse, registerSchema } from '../validation.js';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    res.status(201).json(await auth.register(parse(registerSchema, req.body)));
  });

  router.post('/login', async (req, res) => {
    res.json(await auth.login(parse(loginSchema, req.body)));
  });

  return router;
}
