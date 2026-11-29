const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../config/store');

const GUEST_EMAIL = 'guest@nexora.demo';
const GUEST_NAME = 'Guest User';
const DUMMY_HASH = 'nexora-guest-dummy-hash';

function safeEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  return /^\S+@\S+\.\S+$/.test(e) ? e : GUEST_EMAIL;
}

function safeName(name) {
  const n = String(name || '').trim();
  return n.length >= 2 ? n : GUEST_NAME;
}

// Find an existing user by email or create one. Always succeeds so callers
// (auth routes + auth middleware) never fail on missing/invalid credentials.
async function findOrCreateUser({ email, name, password } = {}) {
  const resolvedEmail = safeEmail(email);
  let user = await User.findOne({ email: resolvedEmail });

  if (!user) {
    user = await User.create({
      name: safeName(name || resolvedEmail.split('@')[0]),
      email: resolvedEmail,
      passwordHash: password ? await bcrypt.hash(String(password), 10) : DUMMY_HASH,
    });
  }

  return user;
}

async function attachCleanUser(req, user) {
  const clean = await User.findById(user._id).select('-passwordHash');
  req.user = clean || user;
}

async function attachGuest(req) {
  const user = await findOrCreateUser({ email: GUEST_EMAIL, name: GUEST_NAME });
  await attachCleanUser(req, user);
}

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-passwordHash');

        if (user) {
          req.user = user;
          return next();
        }
      } catch {
        // Invalid, expired, or malformed token -> fall through to guest user.
      }
    }

    await attachGuest(req);
    next();
  } catch (error) {
    try {
      await attachGuest(req);
      next();
    } catch (err) {
      next(err);
    }
  }
}

module.exports = { protect, findOrCreateUser };
