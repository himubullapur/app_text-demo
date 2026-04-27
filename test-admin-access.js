// Test accessing /admin/ after login
const http = require('http');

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

    // Add cookies if provided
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
          cookies: res.headers['set-cookie'],
          data: responseData,
        });
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function testAdminAccess() {
  console.log('🧪 Testing Admin Access After Login\n');
  
  // Step 1: Login
  console.log('Step 1️⃣: Login');
  console.log('─────────────────────────────────────────────');
  const loginRes = await makeRequest('POST', '/api/login', {
    email: 'himubullapur@gmail.com',
    password: 'TestPassword123!',
    program: 'UG'
  });
  
  console.log('Status:', loginRes.status);
  console.log('Response:', loginRes.data);
  
  // Extract session cookie
  let sessionCookie = '';
  if (loginRes.cookies) {
    sessionCookie = loginRes.cookies
      .map(c => c.split(';')[0])
      .join('; ');
    console.log('Session Cookie:', sessionCookie.substring(0, 50) + '...');
  }
  
  // Step 2: Try to access /admin/ with session cookie
  console.log('\nStep 2️⃣: Access /admin/ with session cookie');
  console.log('─────────────────────────────────────────────');
  const adminRes = await makeRequest('GET', '/admin/', null, sessionCookie);
  
  console.log('Status:', adminRes.status);
  console.log('Content-Type:', adminRes.headers['content-type']);
  console.log('Response Length:', adminRes.data.length, 'bytes');
  
  if (adminRes.status === 200) {
    console.log('✅ Admin page loaded successfully');
    if (adminRes.data.includes('<title>')) {
      console.log('✅ HTML page received');
    }
  } else if (adminRes.status === 302 || adminRes.status === 301) {
    console.log('❌ Redirect to:', adminRes.headers['location']);
  } else {
    console.log('❌ Error Status:', adminRes.status);
    console.log('Response:', adminRes.data.substring(0, 200));
  }
}

testAdminAccess().catch(console.error);
