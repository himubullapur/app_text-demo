const express = require('express');
const db      = require('../db');
const { admin } = require('../firebase');
const { logActivity } = require('./helpers');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------------------------------------------------------------------------
// Public — Firebase client config (apiKey is safe to expose)
// ---------------------------------------------------------------------------
router.get('/firebase-config', (req, res) => {
  const projectId = process.env.FIREBASE_PROJECT_ID || '';
  res.json({
    apiKey:     process.env.FIREBASE_API_KEY || '',
    authDomain: `${projectId}.firebaseapp.com`,
    projectId,
  });
});

// ---------------------------------------------------------------------------
// Identity Toolkit (email + password) → Firebase ID token (server-side only)
// ---------------------------------------------------------------------------
async function exchangePasswordForIdToken(email, password) {
  if (!email || !password) {
    const e = new Error('Email and password are required.');
    e.status = 400;
    throw e;
  }
  const apiKey = process.env.FIREBASE_API_KEY || '';
  if (!apiKey) {
    console.error('[auth] FIREBASE_API_KEY is missing from .env file. Please configure it.');
    const e = new Error('Firebase API key is not configured on the server. Contact your administrator. (Missing: FIREBASE_API_KEY in .env)');
    e.status = 500;
    throw e;
  }
  const url =
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`;
  const authRes = await fetch(url, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({
      email,
      password,
      returnSecureToken: true,
    }),
  });
  const authData = await authRes.json().catch(() => ({}));
  const code = authData?.error?.message || '';

  if (!authRes.ok) {
    if (code === 'EMAIL_NOT_FOUND' || code === 'INVALID_PASSWORD' || code === 'INVALID_LOGIN_CREDENTIALS') {
      const e = new Error('Invalid email or password.');
      e.status = 401;
      throw e;
    }
    if (code === 'USER_DISABLED') {
      const e = new Error('Account is disabled. Contact your administrator.');
      e.status = 403;
      throw e;
    }
    if (code === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
      const e = new Error('Too many failed attempts. Try again later.');
      e.status = 429;
      throw e;
    }
    console.error('[auth] Identity Toolkit:', code || authRes.status, authData?.error);
    const e = new Error('Sign-in service is temporarily unavailable. Try again shortly.');
    e.status = 502;
    throw e;
  }
  if (!authData.idToken) {
    const e = new Error('Sign-in did not return a token. Please try again.');
    e.status = 502;
    throw e;
  }
  return authData.idToken;
}

// Optional: same handler for tools/tests (browser uses POST /api/login only).
async function signInWithEmailPassword(req, res) {
  try {
    const idToken = await exchangePasswordForIdToken(req.body?.email, req.body?.password);
    res.json({ idToken });
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
}
router.post('/auth/email-password', wrap(signInWithEmailPassword));
router.post('/auth/email_password', wrap(signInWithEmailPassword));

// ---------------------------------------------------------------------------
// POST /api/login
// Body (either):
//   • { idToken, program } — existing flow
//   • { email, password, program } — password verified server-side, then same session logic
// ---------------------------------------------------------------------------
router.post('/login', wrap(async (req, res) => {
  let idToken = req.body?.idToken;
  const { program, email, password } = req.body || {};

  if (!idToken && email && password) {
    try {
      idToken = await exchangePasswordForIdToken(email, password);
    } catch (e) {
      return res.status(e.status || 500).json({ error: e.message });
    }
  }

  if (!idToken)
    return res.status(400).json({ error: 'Send idToken, or email and password with programme.' });

  const prog = String(program || 'UG').toUpperCase();
  if (prog !== 'UG' && prog !== 'PG')
    return res.status(400).json({ error: 'program must be UG or PG' });

  // Verify the Firebase ID token.
  let decoded;
  try {
    decoded = await admin.auth().verifyIdToken(idToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token. Please sign in again.' });
  }

  // Load the user profile from Firestore.
  // Primary key is Firebase UID; fall back to email for legacy docs and migrate.
  let user = await db.findUserByUID(decoded.uid);
  if (!user && decoded.email) {
    const legacy = await db.findUserByEmail(decoded.email);
    if (legacy) {
      const { id: legacyId, ...legacyData } = legacy;
      await db.col.users.doc(decoded.uid).set(
        {
          ...legacyData,
          email: decoded.email,
        },
        { merge: true }
      );
      if (legacyId !== decoded.uid) {
        await db.col.users.doc(legacyId).delete();
      }
      user = { id: decoded.uid, ...legacyData, email: decoded.email };
    }
  }
  if (!user) {
    return res.status(401).json({
      error: 'No account profile found for this email. Ask admin to create your user profile in ERP first.',
    });
  }
  if (user.is_active === false)
    return res.status(403).json({ error: 'Account is deactivated. Contact your administrator.' });

  // Enforce UG / PG programme toggle.
  let expectedProgram = String(user.program_level || 'UG').toUpperCase();
  if (user.role === 'student') {
    const profDoc = await db.col.studentProfiles.doc(user.id).get();
    if (profDoc.exists && profDoc.data().program_level)
      expectedProgram = String(profDoc.data().program_level).toUpperCase();
  }
  if (expectedProgram !== prog) {
    return res.status(401).json({
      error: `This account belongs to the ${expectedProgram} programme. Please switch the toggle to ${expectedProgram}.`,
    });
  }

  await db.updateUser(user.id, { last_login: db.now() });

  req.session.user = {
    id:        user.id,
    email:     user.email,
    role:      user.role,
    full_name: user.full_name,
    program:   prog,
  };

  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  logActivity(user.id, 'LOGIN', 'users', user.id, `Login from ${ip} (${prog})`, ip);

  const suffix = prog === 'PG' ? '-pg' : '';
  res.json({ ok: true, user: req.session.user, redirect: `/${user.role}${suffix}/` });
}));

// ---------------------------------------------------------------------------
// POST /api/logout
// ---------------------------------------------------------------------------
router.post('/logout', (req, res) => {
  const uid = req.session?.user?.id;
  req.session = null;
  if (uid) logActivity(uid, 'LOGOUT', 'users', uid, 'User logged out');
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// GET /api/me — current session user + unread notification count
// ---------------------------------------------------------------------------
router.get('/me', wrap(async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });

  const unreadSnap = await db.col.userNotifications
    .where('user_id', '==', req.session.user.id)
    .where('is_read', '==', false)
    .count()
    .get();

  res.json({
    user: req.session.user,
    unread_notifications: unreadSnap.data().count || 0,
  });
}));

// ---------------------------------------------------------------------------
// PUT /api/me/password — change own password via Firebase Auth Admin SDK
// ---------------------------------------------------------------------------
router.put('/me/password', wrap(async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  const { new_password } = req.body || {};
  if (!new_password || new_password.length < 6)
    return res.status(400).json({ error: 'new_password must be at least 6 characters' });

  await admin.auth().updateUser(req.session.user.id, { password: new_password });
  logActivity(req.session.user.id, 'CHANGE_PASSWORD', 'users', req.session.user.id, 'Password changed');
  res.json({ ok: true });
}));

// Quick check that this Node process is the ERP app (open in browser if login is odd).
router.get('/ping', (req, res) => {
  res.json({ ok: true, app: 'jjmmc-erp', login: 'POST /api/login accepts { email, password, program } or { idToken, program }' });
});

// ---------------------------------------------------------------------------
// POST /api/forgot-password — trigger Firebase password reset email
// (Server-side only: browser calls to Identity Toolkit often fail due to CORS
// or API key HTTP referrer restrictions on the Web API key.)
// ---------------------------------------------------------------------------
router.post('/forgot-password', wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim();
  if (!email)
    return res.status(400).json({ error: 'Enter your email address.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Enter a valid email address.' });

  const apiKey = process.env.FIREBASE_API_KEY || '';
  if (!apiKey)
    return res.status(500).json({ error: 'Password reset is not configured. Contact your administrator. (Missing: FIREBASE_API_KEY in .env)' });

  const url =
    `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`;
  const body = { requestType: 'PASSWORD_RESET', email };

  const base = process.env.PUBLIC_APP_URL || process.env.BASE_URL;
  if (base) {
    const origin = String(base).replace(/\/$/, '');
    body.continueUrl = `${origin}/login.html`;
  } else {
    console.warn('[auth] PUBLIC_APP_URL not set. Password reset emails will not have a valid link.');
  }

  const oobRes = await fetch(url, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });
  const oobData = await oobRes.json().catch(() => ({}));
  const code = oobData?.error?.message || '';

  if (!oobRes.ok) {
    if (code === 'EMAIL_NOT_FOUND' || code === 'USER_NOT_FOUND') {
      return res.json({
        ok:      true,
        message: 'If this email is registered, a password reset link has been sent.',
      });
    }
    if (code === 'INVALID_EMAIL' || code === 'MISSING_EMAIL') {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (code === 'INVALID_CONTINUE_URI' || code === 'UNAUTHORIZED_CONTINUE_URI') {
      const retry = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
      });
      const retryData = await retry.json().catch(() => ({}));
      const retryCode = retryData?.error?.message || '';
      if (retry.ok) {
        return res.json({
          ok:      true,
          message: 'If this email is registered, a password reset link has been sent.',
        });
      }
      if (retryCode === 'EMAIL_NOT_FOUND' || retryCode === 'USER_NOT_FOUND') {
        return res.json({
          ok:      true,
          message: 'If this email is registered, a password reset link has been sent.',
        });
      }
      console.error('[auth] sendOobCode (retry without continueUrl):', retryCode, retryData?.error);
      return res.status(502).json({ error: 'Could not send reset email. Check PUBLIC_APP_URL in server settings.' });
    }
    if (
      code === 'TOO_MANY_ATTEMPTS_TRY_LATER' ||
      code === 'QUOTA_EXCEEDED' ||
      code === 'RESET_PASSWORD_EXCEED_LIMIT'
    ) {
      return res.status(429).json({
        error: 'Too many reset requests for this email. Please wait about an hour and try again, or check Spam/Promotions — earlier reset emails should already have arrived.',
      });
    }
    if (code === 'OPERATION_NOT_ALLOWED') {
      return res.status(500).json({ error: 'Password sign-in is disabled in Firebase Authentication. Enable it in Firebase Console → Authentication → Sign-in method.' });
    }
    if (code === 'API_KEY_HTTP_REFERRER_BLOCKED' || code === 'API_KEY_INVALID') {
      return res.status(500).json({ error: 'Firebase Web API key is restricted/invalid. Check Google Cloud Console → APIs & Services → Credentials.' });
    }
    console.error('[auth] sendOobCode:', code || oobRes.status, oobData?.error);
    return res.status(502).json({ error: `Could not send reset email: ${code || 'unknown error'}. Try again shortly.` });
  }

  res.json({
    ok:      true,
    message: 'If this email is registered, a password reset link has been sent.',
  });
}));

module.exports = router;
