const cron = require('node-cron');
const { db } = require('../utils/firestore');

/**
 * Meal Plan Cron Service
 * Runs every minute to check if automated orders need to be placed
 */
const initCronJobs = () => {
  // Check every minute
  cron.schedule('* * * * *', async () => {
    console.log('Running Meal Plan Automation Check...');
    const now = new Date();
    const currentHour = now.getHours();
    
    // Determine meal type based on time
    let mealType = null;
    if (currentHour === 8) mealType = 'Breakfast';
    else if (currentHour === 13) mealType = 'Lunch';
    else if (currentHour === 20) mealType = 'Dinner';

    if (!mealType) return;

    try {
      const subsSnapshot = await db.collection('mealPlanSubscriptions')
        .where('status', '==', 'active')
        .get();
        
      if (subsSnapshot.empty) return;

      const batch = db.batch();
      
      subsSnapshot.forEach((subDoc) => {
         const sub = subDoc.data();
         // Basic logic: if the subscription includes this meal type, place an order
         // In a real app, you'd check days of week, etc.
         const orderRef = db.collection('orders').doc();
         batch.set(orderRef, {
           customerId: sub.customerId,
           customerName: sub.customerName,
           restaurantId: sub.restaurantId,
           planId: sub.planId,
           type: 'meal-plan-auto',
           mealType: mealType,
           status: 'confirmed',
           paymentMethod: 'prepaid',
           createdAt: new Date().toISOString(),
           totalAmount: 0 // Already paid via subscription
         });
      });

      await batch.commit();
      console.log(`Successfully processed ${subsSnapshot.size} automated meal plan orders.`);
    } catch (error) {
      console.error('Meal Plan Cron Error:', error.message);
    }
  });

  console.log('✅ Cron Jobs initialized');
};

module.exports = { initCronJobs };
