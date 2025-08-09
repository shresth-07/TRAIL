import express from 'express';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const DATA_FILE_PATH = path.resolve('/workspace/data/db.json');
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me';
const TOKEN_EXPIRES_IN = process.env.TOKEN_EXPIRES_IN || '2h';
const ALLOW_ADMIN_SIGNUP = process.env.ALLOW_ADMIN_SIGNUP === 'true';

function readDb() {
  if (!fs.existsSync(DATA_FILE_PATH)) {
    return { users: [] };
  }
  const content = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
  try {
    return JSON.parse(content);
  } catch (error) {
    return { users: [] };
  }
}

function writeDb(db) {
  fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(db, null, 2));
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRES_IN }
  );
}

function authRequired(roles = []) {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : null;

    if (!token) {
      return res.status(401).json({ message: 'Missing token' });
    }

    try {
      const payload = jwt.verify(token, JWT_SECRET);
      req.user = payload;
      if (allowedRoles.length && !allowedRoles.includes(payload.role)) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      next();
    } catch (err) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
  };
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.post('/auth/register', (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const selectedRole = role === 'admin' && ALLOW_ADMIN_SIGNUP ? 'admin' : 'user';

  const db = readDb();
  const exists = db.users.find((u) => u.email === normalizedEmail);
  if (exists) {
    return res.status(409).json({ message: 'email already registered' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const user = {
    id: uuidv4(),
    email: normalizedEmail,
    passwordHash,
    role: selectedRole,
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  writeDb(db);

  const token = generateToken(user);
  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, role: user.role },
  });
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = readDb();
  const user = db.users.find((u) => u.email === normalizedEmail);

  if (!user) {
    return res.status(401).json({ message: 'invalid credentials' });
  }

  const valid = bcrypt.compareSync(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: 'invalid credentials' });
  }

  const token = generateToken(user);
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

app.get('/me', authRequired(), (req, res) => {
  res.json({ user: req.user });
});

app.get('/admin/overview', authRequired(['admin']), (req, res) => {
  const db = readDb();
  res.json({
    totalUsers: db.users.length,
    admins: db.users.filter((u) => u.role === 'admin').length,
    users: db.users.filter((u) => u.role === 'user').length,
  });
});

app.listen(PORT, () => {
  console.log(`Auth API listening on http://localhost:${PORT}`);
});