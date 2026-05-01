const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const authorise = require('../middleware/authorise');
const { db, toObj, toArr } = require('../utils/firestore');
const gemini = require('../utils/gemini');
const NodeCache = require('node-cache');
const moodCache = new NodeCache({ stdTTL: 300 }); // 5 mins

// All customer routes require authentication + customer role
router.use(authenticate, authorise('customer'));

// Placeholder dashboard route
router.get('/dashboard', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Customer Panel',
    user: req.user,
  });
});

// Update dietary profile
router.patch('/dietary-profile', async (req, res, next) => {
  try {
    const userRef = db.collection('users').doc(req.user.userId);
    const userDoc = await userRef.get();
    if (!userDoc.exists) return res.status(404).json({ success: false, message: 'User not found' });
    
    if (Array.isArray(req.body.dietaryProfile)) {
       await userRef.update({ dietaryProfile: req.body.dietaryProfile });
    }
    
    const updated = await userRef.get();
    res.json({ success: true, data: toObj(updated) });
  } catch (error) {
    next(error);
  }
});

// Mood Search Engine
router.get('/mood-search', async (req, res, next) => {
  try {
    const { q, maxBudget } = req.query;
    if (!q) return res.status(400).json({ success: false, message: 'Query is required' });

    const userDoc = await db.collection('users').doc(req.user.userId).get();
    const user = userDoc.data() || {};
    const profileKey = user.dietaryProfile?.join(',') || 'none';
    const cacheKey = `mood:${q.toLowerCase().trim()}:budget:${maxBudget || 'none'}:profile:${profileKey}`;

    const cached = moodCache.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached });
    }

    // Fetch all restaurants to join names (In Firestore we might denormalize or do manual joins)
    const restaurantsSnap = await db.collection('restaurants').where('isApproved', '==', true).where('isOpen', '==', true).get();
    const restaurantsMap = {};
    restaurantsSnap.forEach(doc => {
       restaurantsMap[doc.id] = doc.data().name;
    });

    const validItems = [];
    
    // In a real Firestore app, fetching ALL menu items is expensive. 
    // Usually you'd use a search engine like Algolia. 
    // For this migration demo, we fetch a sample or simulate the logic.
    // Assuming menuItems are in a separate collection or we iterate approved restaurants.
    for (const restId in restaurantsMap) {
       const itemsSnap = await db.collection('restaurants').doc(restId).collection('menuItems')
         .where('isAvailable', '==', true)
         .where('aiTagReviewNeeded', '==', false)
         .get();
         
       itemsSnap.forEach(doc => {
          const data = doc.data();
          validItems.push({
            _id: doc.id,
            ...data,
            restaurantName: restaurantsMap[restId]
          });
       });
    }

    const recommendations = await gemini.getMoodRecommendations(q, validItems, user.dietaryProfile, maxBudget);
    
    // Map full items to the recommendation response
    const enrichedRecommendations = recommendations.map(rec => {
      const fullItem = validItems.find(i => i._id === rec.menuItemId);
      if (!fullItem) return null;
      return {
        ...fullItem,
        matchScore: rec.matchScore,
        matchReason: rec.matchReason,
        highlight: rec.highlight
      };
    }).filter(i => i !== null);

    moodCache.set(cacheKey, enrichedRecommendations);

    res.json({ success: true, data: enrichedRecommendations });
  } catch (error) {
    next(error);
  }
});
// ═══ AI CONCIERGE CHAT ═════════════════════════════════════
// Real intelligent assistant powered by Gemini
router.post('/ai-chat', async (req, res, next) => {
  try {
    const { messages } = req.body;
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'Messages array is required' });
    }

    // Get the latest user message for logging
    const latestUserMsg = [...messages].reverse().find(m => m.role === 'user');

    // Call Gemini
    const aiResponse = await gemini.chatWithAssistant(messages);

    // Log query for admin analytics (fire-and-forget)
    if (latestUserMsg) {
      db.collection('ai_queries').add({
        query: latestUserMsg.text,
        intent: aiResponse.intent,
        userId: req.user.userId,
        timestamp: require('firebase-admin').firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('AI query log failed:', err.message));
    }

    res.json({
      success: true,
      data: {
        reply: aiResponse.reply,
        intent: aiResponse.intent,
        suggestions: aiResponse.suggestions,
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
