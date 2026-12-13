import type { Database } from '../db.js';

export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

const COLUMNS = 'id, name, email, role';

export function createUserRepository(db: Database) {
  return {
    findById(id: number): User | undefined {
      return db.prepare<[number], User>(`SELECT ${COLUMNS} FROM users WHERE id = ?`).get(id);
    },

    /** Email comparison is case-insensitive (column collation). */
    findByEmail(email: string): UserWithPassword | undefined {
      return db
        .prepare<[string], UserWithPassword>(
          `SELECT ${COLUMNS}, password_hash AS passwordHash FROM users WHERE email = ?`,
        )
        .get(email);
    },

    create(user: { name: string; email: string; passwordHash: string; role?: Role }): User {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(user.name, user.email, user.passwordHash, user.role ?? 'user');
      return this.findById(Number(lastInsertRowid))!;
    },
  };
}

export type UserRepository = ReturnType<typeof createUserRepository>;
