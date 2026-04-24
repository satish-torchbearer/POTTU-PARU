const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function testAPI() {
  try {
    console.log('Testing Health Endpoint...');
    const health = await axios.get(`${API_URL}/health`);
    console.log('Health:', health.data);

    console.log('\nTesting Login (Admin)...');
    let adminToken = '';
    try {
      const loginRes = await axios.post(`${API_URL}/auth/login`, {
        email: 'admin@pottuparu.com',
        password: 'Admin@1234'
      });
      console.log('Admin Login:', loginRes.data.success ? 'Success' : 'Failed');
      adminToken = loginRes.data.token;
    } catch (e) {
      console.error('Admin Login Error:', e.response?.data || e.message);
    }

    console.log('\nTesting Public Restaurants...');
    try {
      const restRes = await axios.get(`${API_URL}/restaurants`);
      console.log('Restaurants count:', restRes.data.data?.length || 0);
    } catch (e) {
      console.error('Restaurants Error:', e.response?.data || e.message);
    }

  } catch (error) {
    console.error('Unexpected error:', error.message);
  }
}

testAPI();
