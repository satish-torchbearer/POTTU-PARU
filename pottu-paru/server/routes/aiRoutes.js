const express = require('express');
const router = express.Router();
const gemini = require('../utils/gemini');

router.post('/chat', async (req, res, next) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, message: 'Messages array is required' });
    }
    const aiResponse = await gemini.chatWithAssistant(messages);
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
