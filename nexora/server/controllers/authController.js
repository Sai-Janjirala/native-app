const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../config/store');
const { findOrCreateUser } = require('../middleware/authMiddleware');

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function formatUser(user) {
  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const user = await findOrCreateUser({ email, name, password });
    const token = signToken(user._id);
    return res.status(201).json({ token, user: formatUser(user) });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await findOrCreateUser({ email, name: undefined, password });
    const token = signToken(user._id);
    return res.json({ token, user: formatUser(user) });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res) {
  return res.json({ user: formatUser(req.user) });
}

async function updateProfile(req, res, next) {
  try {
    const { name } = req.body;

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }

    req.user.name = String(name).trim();
    await req.user.save();

    return res.json({ user: formatUser(req.user) });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMsg = Object.values(error.errors)[0]?.message || 'Invalid input';
      return res.status(400).json({ message: firstMsg });
    }
    return next(error);
  }
}

module.exports = { register, login, getMe, updateProfile };
