// Force reset admin password
require('dotenv').config();
const { admin } = require('./firebase');

const ADMIN_EMAIL = 'himubullapur@gmail.com';
const NEW_PASSWORD = 'TestPassword123!'; // Simple test password

async function main() {
  try {
    console.log('🔐 Resetting admin password...\n');
    
    // Get user by email
    const user = await admin.auth().getUserByEmail(ADMIN_EMAIL);
    console.log(`✅ Found user: ${user.email} (UID: ${user.uid})`);
    
    // Update password
    await admin.auth().updateUser(user.uid, {
      password: NEW_PASSWORD,
    });
    
    console.log('✅ Password updated successfully!\n');
    console.log('📧 Login with:');
    console.log(`   Email:    ${ADMIN_EMAIL}`);
    console.log(`   Password: ${NEW_PASSWORD}\n`);
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
  process.exit(0);
}

main();
