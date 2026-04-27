// Detailed debug test for Firebase login
const http = require('http');

async function testFirebaseIdentityToolkit() {
  console.log('🔍 Debugging Firebase Identity Toolkit\n');
  
  const apiKey = process.env.FIREBASE_API_KEY;
  console.log('🔑 Firebase API Key:', apiKey ? `***${apiKey.slice(-10)}` : 'NOT SET');
  
  const email = 'himubullapur@gmail.com';
  const password = 'Himu*1bca';
  
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`;
  
  console.log('📍 Endpoint:', url);
  console.log('📬 Request Body:', { email, password: '***', returnSecureToken: true });
  
  try {
    const response = await fetch(url, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    });
    
    const data = await response.json();
    console.log('\n📨 Firebase Response Status:', response.status);
    console.log('📨 Response Data:', JSON.stringify(data, null, 2));
    
    if (response.ok) {
      console.log('\n✅ LOGIN SUCCESS!');
      console.log('   ID Token:', data.idToken ? data.idToken.slice(0, 50) + '...' : 'N/A');
    } else {
      console.log('\n❌ LOGIN FAILED');
      console.log('   Error:', data.error?.message);
      console.log('   Full Error:', data.error);
    }
  } catch (err) {
    console.error('❌ Fetch Error:', err.message);
  }
}

// Load env vars
require('dotenv').config();

testFirebaseIdentityToolkit().catch(console.error);
