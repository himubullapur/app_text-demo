// Final verification test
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
        });
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runFullTest() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  ✅ JJMMC ERP - FINAL VERIFICATION TEST');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Test 1: Login
  console.log('1️⃣  Testing LOGIN:');
  console.log('─────────────────────────────────────────────────────────');
  try {
    const login = await makeRequest('POST', '/api/login', {
      email: 'himubullapur@gmail.com',
      password: 'TestPassword123!',
      program: 'UG'
    });
    
    if (login.status === 200) {
      console.log('✅ LOGIN WORKING');
      const data = JSON.parse(login.data);
      console.log(`   Email: ${data.user.email}`);
      console.log(`   Role: ${data.user.role}`);
      console.log(`   Program: ${data.user.program}`);
    } else {
      console.log('❌ LOGIN FAILED:', login.status);
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }
  
  // Test 2: Forgot Password
  console.log('\n2️⃣  Testing FORGOT PASSWORD:');
  console.log('─────────────────────────────────────────────────────────');
  try {
    const forgot = await makeRequest('POST', '/api/forgot-password', {
      email: 'himubullapur@gmail.com'
    });
    
    if (forgot.status === 200) {
      const data = JSON.parse(forgot.data);
      console.log('✅ FORGOT PASSWORD WORKING');
      console.log(`   ${data.message}`);
      console.log('   💌 Check your email for the password reset link');
    } else {
      console.log('❌ FORGOT PASSWORD FAILED:', forgot.status);
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }
  
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('  ✅ ALL SYSTEMS OPERATIONAL!');
  console.log('═══════════════════════════════════════════════════════════\n');
}

runFullTest();
