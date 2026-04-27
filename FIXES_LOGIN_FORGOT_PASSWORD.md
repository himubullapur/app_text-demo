# JJMMC ERP - Login & Forgot Password Issues - FIX GUIDE

## Problem Summary
1. **Login is not working** - Users cannot sign in
2. **Forgot password emails not sending** - Password reset emails don't arrive

## Root Cause Analysis

### Missing Environment Variables

The authentication system depends on these **required** environment variables that are NOT configured:

```
FIREBASE_API_KEY          → Required for login & forgot password
PUBLIC_APP_URL            → Required for password reset email links
```

Without `FIREBASE_API_KEY`, the system cannot:
- Exchange email/password for auth tokens (login fails)
- Send password reset emails (forgot password fails)

Without `PUBLIC_APP_URL`, password reset emails won't have valid continuation links.

---

## Step 1: Get Your Firebase API Key

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project (jjmmc-erp)
3. Go to **Settings → Project Settings** (gear icon)
4. Click **General** tab
5. Scroll down to find **Web API Key** (looks like `AIzaSyD...`)
6. Copy this key

---

## Step 2: Create or Update Your `.env` File

### If you DON'T have a `.env` file yet:

```powershell
Copy-Item .env.example .env
```

### Then add these lines to your `.env` file:

```
# Firebase Web API Key (CRITICAL for login & forgot password)
FIREBASE_API_KEY=YOUR_WEB_API_KEY_HERE

# Public URL where your app is hosted (for password reset emails)
# For local development:
PUBLIC_APP_URL=http://localhost:3000

# For production (Vercel, etc.):
# PUBLIC_APP_URL=https://your-domain.com
```

### Complete `.env` Example:

```
PORT=3000
SESSION_SECRET=your-session-secret-here-change-this

# Option A - Firebase credentials
GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\jjmmc-erp-firebase-adminsdk.json

# Firebase API Key (REQUIRED!)
FIREBASE_API_KEY=AIzaSyD...your-api-key-here...

# Public app URL (REQUIRED!)
PUBLIC_APP_URL=http://localhost:3000
```

---

## Step 3: Update `.env.example` for Team

Update `.env.example` to include the missing variables so other developers know what's needed:

```
# [Add these lines to .env.example]

# ────────────────────────────────────────────────────────────────────
# Firebase Web API Key (required for login & password reset)
# Get this from Firebase Console → Project Settings → Web API Key
# ────────────────────────────────────────────────────────────────────
# FIREBASE_API_KEY=your-web-api-key-here

# ────────────────────────────────────────────────────────────────────
# Public application URL (required for password reset email links)
# For local dev: http://localhost:3000
# For production: https://your-domain.com
# ────────────────────────────────────────────────────────────────────
# PUBLIC_APP_URL=http://localhost:3000
```

---

## Step 4: Restart Your Server

```powershell
# Stop the server (Ctrl+C)
# Then restart:
npm start
```

---

## Step 5: Test Login & Forgot Password

### Test Login:
1. Open http://localhost:3000/login.html
2. Select Programme (UG or PG)
3. Enter credentials (e.g., admin@example.com / admin123)
4. Click **Sign in** → Should redirect to dashboard

### Test Forgot Password:
1. On login page, enter any email address
2. Click **Forgot password?**
3. Check your email inbox (may take 1-2 minutes)
4. Click the reset link in the email
5. You should be able to set a new password

---

## Verification Checklist

- [ ] `.env` file exists in project root
- [ ] `FIREBASE_API_KEY` is set in `.env`
- [ ] `PUBLIC_APP_URL` is set in `.env`
- [ ] Server restarted after making `.env` changes
- [ ] Login page loads without errors (open browser console)
- [ ] Can successfully sign in with test account
- [ ] Forgot password button works and sends email
- [ ] Email contains valid password reset link

---

## Troubleshooting

### "Firebase credentials missing" Error
- Check that `.env` file exists
- Verify `GOOGLE_APPLICATION_CREDENTIALS` OR `FIREBASE_SERVICE_ACCOUNT` OR the three FIREBASE_* vars are set
- Restart the server

### "Firebase API key is not configured" Error
- Check that `FIREBASE_API_KEY` is set in `.env`
- Make sure you copied the **Web API Key** (not Server Key)
- Restart the server

### "Could not send reset email. Check PUBLIC_APP_URL" Error
- Check that `PUBLIC_APP_URL` is set correctly
- Make sure the URL is accessible from internet (for password reset links)
- For local development, use `http://localhost:3000`
- For production, use your actual domain: `https://your-domain.com`

### "Too many failed attempts. Try again later" Error
- Wait a few minutes
- Check that email and password are correct
- Make sure the user account exists in Firestore

---

## Files Modified

- `.env` → Add FIREBASE_API_KEY and PUBLIC_APP_URL
- `.env.example` → Document the new variables
- `routes/auth.js` → Validates these variables

## Security Notes

- **NEVER commit `.env` to git** - Add `.env` to `.gitignore`
- Keep `FIREBASE_API_KEY` confidential
- Change `SESSION_SECRET` in production
- Use HTTPS in production (`PUBLIC_APP_URL` should be https://...)

---

For more help, check the README.md or contact your Firebase project administrator.
