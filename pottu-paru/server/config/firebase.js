const admin = require('firebase-admin');

// Robustly parse the private key from environment variables
let privateKey = process.env.FIREBASE_PRIVATE_KEY;

if (privateKey) {
  // 1. Remove surrounding quotes if they exist
  privateKey = privateKey.trim();
  if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
    privateKey = privateKey.substring(1, privateKey.length - 1);
  }
  
  // 2. Handle literal \n characters (common in .env files)
  // We replace the string "\n" with actual newline characters
  privateKey = privateKey.replace(/\\n/g, '\n');
}

const serviceAccount = {
  project_id: process.env.FIREBASE_PROJECT_ID,
  private_key: privateKey,
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
};

if (!admin.apps.length) {
  try {
    if (!serviceAccount.private_key || !serviceAccount.client_email) {
      throw new Error('Missing Firebase credentials in environment variables');
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: process.env.FIREBASE_DATABASE_URL
    });
    console.log('✅ Firebase Admin initialized');
  } catch (error) {
    console.error('❌ Firebase Admin initialization error:', error.message);
    // Log masked key for debugging (first 30 chars)
    if (privateKey) {
       console.log(`Debug - Key starts with: ${privateKey.substring(0, 30)}...`);
    }
  }
}

// Export initialized services
// We wrap these in getters to avoid "App not initialized" errors if init fails
module.exports = {
  admin,
  get db() { return admin.firestore(); },
  get auth() { return admin.auth(); },
  get rtdb() { return admin.database(); }
};
