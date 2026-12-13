import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { conflict, unauthorized } from '../errors.js';
import type { User, UserRepository } from '../repositories/users.js';

const TOKEN_LIFETIME = '8h';

interface AuthOptions {
  jwtSecret: string;
  hashRounds: number;
}

export function createAuthService(users: UserRepository, { jwtSecret, hashRounds }: AuthOptions) {
  // Compared against when the email is unknown, so both failures take similar time.
  const decoyHash = bcrypt.hashSync('decoy-password', hashRounds);

  const session = ({ id, name, email, role }: User) => ({
    token: jwt.sign({}, jwtSecret, { subject: String(id), expiresIn: TOKEN_LIFETIME }),
    user: { id, name, email, role },
  });

  return {
    async register(input: { name: string; email: string; password: string }) {
      const passwordHash = await bcrypt.hash(input.password, hashRounds);
      // Checked after hashing: there is no await between this check and the insert.
      if (users.findByEmail(input.email)) {
        throw conflict('EMAIL_TAKEN', 'That email is already registered');
      }
      return session(users.create({ name: input.name, email: input.email, passwordHash }));
    },

    async login(input: { email: string; password: string }) {
      const user = users.findByEmail(input.email);
      const matches = await bcrypt.compare(input.password, user?.passwordHash ?? decoyHash);
      if (!user || !matches) throw unauthorized('Invalid email or password');
      return session(user);
    },

    /** Resolves a bearer token to the current user record. */
    authenticate(token: string): User {
      let userId: number;
      try {
        const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
        userId = Number((payload as jwt.JwtPayload).sub);
      } catch {
        throw unauthorized('Invalid or expired token');
      }
      const user = users.findById(userId);
      if (!user) throw unauthorized('Invalid or expired token');
      return user;
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
