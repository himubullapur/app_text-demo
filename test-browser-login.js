// Detailed test simulating browser login behavior
const http = require('http');

async function testBrowserLogin() {
  console.log('🔍 Simulating Browser Login Request\n');
  
  const requestBody = {
    email: 'himubullapur@gmail.com',
    password: 'TestPassword123!',
    program: 'UG'
  };
  
  console.log('📤 Request Details:');
  console.log('  Method: POST');
  console.log('  Path: /api/login');
  console.log('  Body:', JSON.stringify(requestBody, null, 2));
  
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(JSON.stringify(requestBody)),
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      console.log('\n📥 Response Status:', res.statusCode);
      console.log('📥 Response Headers:', res.headers);
      
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('\n📨 Response Body:');
        try {
          const parsed = JSON.parse(data);
          console.log(JSON.stringify(parsed, null, 2));
          resolve(parsed);
        } catch (e) {
          console.log(data);
          resolve(data);
        }
      });
    });

    req.on('error', (err) => {
      console.error('❌ Request Error:', err.message);
      reject(err);
    });

    req.write(JSON.stringify(requestBody));
    req.end();
  });
}

testBrowserLogin().catch(console.error);
