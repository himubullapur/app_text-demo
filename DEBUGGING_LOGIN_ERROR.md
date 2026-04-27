# 🔍 Login Error - Debugging Guide

## Step-by-Step Instructions to Find the Error

### Step 1: Open Browser Developer Tools
1. Open http://localhost:3000/login.html
2. Press **F12** on your keyboard (or Right-click → Inspect)
3. Click the **Console** tab

### Step 2: Clear Console
Click the trash icon to clear any old messages.

### Step 3: Try to Login
1. Select Program: **UG**
2. Enter Email: **himubullapur@gmail.com**
3. Enter Password: **TestPassword123!**
4. Click **Sign in**

### Step 4: Check Console Output
After clicking Sign in, you should see messages like:

```
[login] Form submitted - Email: himubullapur@gmail.com Program: UG
[login] Calling loginRequest...
[login] Response Status: 200
[login] Response Data: {ok: true, user: {...}, redirect: "/admin/"}
[login] Login successful, redirecting...
[login] Redirect path: /admin/
[login] Full redirect URL: http://localhost:3000/admin/
```

### Step 5: Look for Error Messages
If there are errors, they will appear in RED in the console. Copy them exactly.

### Common Errors & Solutions

#### ❌ Error: "Unexpected token < in JSON at position 0"
**Cause**: The response is HTML instead of JSON  
**Solution**: The page might be redirecting to login.html instead of loading admin. Check server error.

#### ❌ Error: "No ERP server on this address"
**Cause**: Server is not running  
**Solution**: Run `npm start` in the project directory

#### ❌ Error: "Invalid email or password"
**Cause**: Wrong credentials  
**Solution**: Use exactly: himubullapur@gmail.com / TestPassword123!

#### ❌ Error: "Cannot read property 'redirect'"
**Cause**: Response doesn't have expected data  
**Solution**: Check what the Response Data actually contains in the console

---

## What Information to Collect

Please provide:

1. **Screenshot of the console tab** showing all the [login] messages
2. **The exact red error message** (if any)
3. **What is displayed on the login page** (red error text)?
4. **Does it redirect to admin page or stay on login page?**

---

## Quick Test Commands

If you want to test from command line instead:

```powershell
# Test login from command line
cd "c:\Users\himub\Desktop\projects\ERP JJMMC"
node test-browser-login.js
```

This will show exactly what the API returns.

---

## Server Diagnostics

If something is wrong with the server:

```powershell
# Check everything is working
cd "c:\Users\himub\Desktop\projects\ERP JJMMC"
node diagnostic.js
```

All tests should show ✅ if the system is working correctly.

---

Please share the console output and error messages so I can help further!
