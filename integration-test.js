const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function runE2ETest() {
  console.log('--- Starting E2E Integration Test ---');

  try {
    // 1. Authenticate (Get Token)
    console.log('\n[1] Authenticating User...');
    const authRes = await axios.post(`${BASE_URL}/auth/token`, {
      email: 'test2@admin.com',
      name: 'Admin Test 2',
      provider: 'google',
      providerId: 'admin123',
      role: 'ADMIN' // Mocking an admin for testing
    });
    const token = authRes.data.accessToken;
    console.log(`✅ Token received: ${token.substring(0, 15)}...`);

    const headers = { Authorization: `Bearer ${token}` };

    // 2. Create Product
    console.log('\n[2] Creating Product...');
    const productRes = await axios.post(`${BASE_URL}/products`, {
      name: 'Integration Test Laptop',
      description: 'High end laptop',
      price: 1500,
      stock: 10
    }, { headers });
    const product = productRes.data;
    console.log(`✅ Product created: ${product.id}`);

    // 3. Create Order
    console.log('\n[3] Creating Order...');
    const orderRes = await axios.post(`${BASE_URL}/orders`, {
      items: [
        { productId: product.id, quantity: 2 }
      ]
    }, { headers });
    const order = orderRes.data;
    console.log(`✅ Order created (PENDING): ${order.id}`);

    // 4. Validate Inventory Reduced
    console.log('\n[4] Validating Inventory Reduction...');
    const inventoryRes = await axios.get(`${BASE_URL}/products/${product.id}`, { headers });
    console.log(`✅ Inventory is now: ${inventoryRes.data.stock} (was 10)`);
    if (inventoryRes.data.stock !== 8) {
      console.warn('⚠️ Stock did not reduce as expected!');
    }

    // 5. Simulate Stripe Payment Webhook
    console.log('\n[5] Simulating Payment Webhook...');
    const webhookRes = await axios.post(`${BASE_URL}/payments/webhooks/stripe`, {
      type: 'charge.succeeded',
      data: {
        object: {
          metadata: {
            orderId: order.id
          },
          amount: 300000 // 1500 * 2 * 100 cents
        }
      }
    });
    console.log(`✅ Payment webhook processed: ${webhookRes.status}`);

    // 6. Validate Order is PAID
    console.log('\n[6] Validating Order Status...');
    // Give payment service a second to process and update order service
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const finalOrderRes = await axios.get(`${BASE_URL}/orders/${order.id}`, { headers });
    console.log(`✅ Final Order Status: ${finalOrderRes.data.status}`);
    
    if (finalOrderRes.data.status === 'PAID') {
      console.log('\n🎉 E2E INTEGRATION TEST PASSED SUCCESSFULLY! 🎉');
    } else {
      console.error('\n❌ E2E INTEGRATION TEST FAILED: Order is not PAID.');
    }

  } catch (error) {
    console.error('\n❌ E2E Test Error:', error.response?.data || error.message);
  }
}

// Make sure services are running via docker-compose first!
runE2ETest();
