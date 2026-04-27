// Test script for login and forgot password with actual credentials
const http = require('http');

function makeRequest(method, path, data) {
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

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          data: responseData,
          headers: res.headers
        });
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Testing JJMMC ERP Login & Password Reset\n');
  
  // Test 1: API Ping
  console.log('📡 Test 1: API Ping');
  try {
    const ping = await makeRequest('GET', '/api/ping');
    console.log('✅ Status:', ping.status);
    console.log('   Response:', ping.data);
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  // Test 2: Login with CORRECT credentials
  console.log('\n🔐 Test 2: Login with correct admin credentials');
  try {
    const login = await makeRequest('POST', '/api/login', {
      email: 'himubullapur@gmail.com',
      password: 'Himu*1bca',
      program: 'UG'
    });
    console.log('✅ Status:', login.status);
    const data = JSON.parse(login.data);
    if (login.status === 200) {
      console.log('✅ Login SUCCESS!');
      console.log('   User:', data.user);
      console.log('   Redirect:', data.redirect);
    } else {
      console.log('❌ Login FAILED');
      console.log('   Error:', data.error);
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  // Test 3: Forgot Password
  console.log('\n📧 Test 3: Forgot Password Email');
  try {
    const forgot = await makeRequest('POST', '/api/forgot-password', {
      email: 'himubullapur@gmail.com'
    });
    console.log('✅ Status:', forgot.status);
    const data = JSON.parse(forgot.data);
    console.log('   Response:', data);
    if (forgot.status === 200 && data.ok) {
      console.log('✅ PASSWORD RESET EMAIL SENT!');
      console.log('   Message:', data.message);
    } else {
      console.log('❌ FAILED to send email');
      console.log('   Error:', data.error);
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  console.log('\n✅ Tests completed!');
}

runTests().catch(console.error);
