// Comprehensive diagnostic tool
const http = require('http');
const fs = require('fs');

async function makeRequest(method, path, data, cookies) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (cookies) {
      options.headers['Cookie'] = cookies;
    }

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: responseData,
        });
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runDiagnostics() {
  console.log('════════════════════════════════════════════════════════');
  console.log('  🔍 JJMMC ERP - LOGIN DIAGNOSTIC REPORT');
  console.log('════════════════════════════════════════════════════════\n');

  // Test 1: Server running
  console.log('✅ Test 1: Server Connectivity');
  try {
    const ping = await makeRequest('GET', '/api/ping');
    console.log('   Status: OK (', ping.status, ')');
  } catch (e) {
    console.log('   ❌ FAILED:', e.message);
    return;
  }

  // Test 2: Login endpoint
  console.log('\n✅ Test 2: Login Endpoint');
  const loginRes = await makeRequest('POST', '/api/login', {
    email: 'himubullapur@gmail.com',
    password: 'TestPassword123!',
    program: 'UG'
  });
  console.log('   Status:', loginRes.status);
  console.log('   Has cookies:', loginRes.headers['set-cookie'] ? 'YES' : 'NO');
  
  if (loginRes.status === 200) {
    console.log('   ✅ Login successful');
    const data = JSON.parse(loginRes.data);
    console.log('   - User:', data.user.email);
    console.log('   - Role:', data.user.role);
    console.log('   - Redirect:', data.redirect);
  } else {
    console.log('   ❌ Login failed');
    console.log('   Response:', loginRes.data);
  }

  // Test 3: Session Cookie
  console.log('\n✅ Test 3: Session Cookie');
  const cookies = loginRes.headers['set-cookie']
    ? loginRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ')
    : '';
  if (cookies) {
    console.log('   ✅ Session cookie received');
    console.log('   Cookie length:', cookies.length, 'bytes');
  } else {
    console.log('   ❌ No session cookie');
  }

  // Test 4: Admin page access with cookie
  console.log('\n✅ Test 4: Admin Page Access');
  const adminRes = await makeRequest('GET', '/admin/', null, cookies);
  console.log('   Status:', adminRes.status);
  if (adminRes.status === 200) {
    console.log('   ✅ Admin page accessible');
    console.log('   Content Type:', adminRes.headers['content-type']);
    console.log('   Response size:', adminRes.data.length, 'bytes');
  } else {
    console.log('   ❌ Admin page not accessible');
    if (adminRes.status === 302) {
      console.log('   Redirect to:', adminRes.headers['location']);
    }
  }

  // Test 5: Login Page
  console.log('\n✅ Test 5: Login Page');
  const loginPageRes = await makeRequest('GET', '/login.html');
  if (loginPageRes.status === 200) {
    console.log('   ✅ Login page loads');
    if (loginPageRes.data.includes('loginForm')) {
      console.log('   ✅ Form exists in HTML');
    }
    if (loginPageRes.data.includes('Forgot password')) {
      console.log('   ✅ Forgot password button exists');
    }
  }

  // Test 6: Environment check
  console.log('\n✅ Test 6: Environment Configuration');
  const envExists = fs.existsSync('.env');
  console.log('   .env file:', envExists ? '✅ EXISTS' : '❌ MISSING');
  
  if (envExists) {
    const envContent = fs.readFileSync('.env', 'utf8');
    console.log('   FIREBASE_API_KEY:', 
      envContent.includes('FIREBASE_API_KEY') ? '✅ SET' : '❌ MISSING');
    console.log('   PUBLIC_APP_URL:', 
      envContent.includes('PUBLIC_APP_URL') ? '✅ SET' : '❌ MISSING');
  }

  // Test 7: Try invalid credentials
  console.log('\n✅ Test 7: Error Handling (Invalid Password)');
  const invalidRes = await makeRequest('POST', '/api/login', {
    email: 'himubullapur@gmail.com',
    password: 'WrongPassword123!',
    program: 'UG'
  });
  console.log('   Status:', invalidRes.status);
  if (invalidRes.status === 401) {
    const data = JSON.parse(invalidRes.data);
    console.log('   ✅ Proper error response');
    console.log('   Message:', data.error);
  }

  console.log('\n════════════════════════════════════════════════════════');
  console.log('  ✅ DIAGNOSTIC COMPLETE');
  console.log('════════════════════════════════════════════════════════\n');
}

runDiagnostics().catch(console.error);
