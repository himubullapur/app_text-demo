// Test login with new password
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

async function testLogin() {
  console.log('🧪 Testing Login with New Password\n');
  
  try {
    const login = await makeRequest('POST', '/api/login', {
      email: 'himubullapur@gmail.com',
      password: 'TestPassword123!',
      program: 'UG'
    });
    
    const data = JSON.parse(login.data);
    console.log('📊 Status:', login.status);
    
    if (login.status === 200) {
      console.log('✅✅✅ LOGIN SUCCESS! ✅✅✅\n');
      console.log('User:', data.user);
      console.log('Redirect:', data.redirect);
    } else {
      console.log('❌ Login failed');
      console.log('Error:', data.error);
    }
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

testLogin();
