import { pickAllowedFields } from '../utils/pickAllowedFields.js';
import { registerUser, loginUser, getCurrentProfile } from '../services/authService.js';

export async function register(req, res) {
  const input = pickAllowedFields(req.body, ['name', 'email', 'password']);
  const result = await registerUser(input, req.app.locals.config);
  res.status(201).json({ data: result });
}

export async function login(req, res) {
  const input = pickAllowedFields(req.body, ['email', 'password']);
  const result = await loginUser(input, req.app.locals.config);
  res.status(200).json({ data: result });
}

export async function me(req, res) {
  const result = await getCurrentProfile(req.user);
  res.status(200).json({ data: result });
}
