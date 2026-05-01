const axios = require('axios');

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || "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";
const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const MODEL_NAME = 'meta/llama-3.1-70b-instruct';

/**
 * Validates dietary tags for a menu item using NVIDIA AI.
 */
exports.validateDietaryTags = async (name, description, tags) => {
  if (!NVIDIA_API_KEY) {
    console.warn('NVIDIA_API_KEY not set, skipping AI validation.');
    return { validated: true, suggestedTags: [], flaggedTags: [], confidence: 1.0, reason: 'AI disabled' };
  }

  const prompt = `You are a food safety AI for an Indian food delivery platform. A restaurant has submitted a menu item with dietary tags. Your job is to validate whether the tags are accurate based on the dish name and description.

Dish name: ${name}
Description: ${description || 'No description provided.'}
Restaurant-applied tags: ${tags.join(', ') || 'None'}

Available tags: diabetic-safe, keto, jain, gluten-free, dairy-free, vegan, low-sodium, contains-nuts, spicy

Respond ONLY in this exact JSON format, no other text or markdown block formatting:
{
  "validated": true or false,
  "suggestedTags": ["tag1", "tag2"],
  "flaggedTags": ["tag1"],
  "confidence": 0.0 to 1.0,
  "reason": "one sentence explanation"
}

Rules:
- Flag any tag that is likely incorrect
- Suggest tags the restaurant missed
- Use your knowledge of Indian cuisine
- If confidence < 0.7, set validated to false
- Never suggest a tag you are not confident about`;

  try {
    const response = await axios.post(
      NVIDIA_API_URL,
      {
        model: MODEL_NAME,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 512,
        top_p: 0.70
      },
      {
        headers: {
          'Authorization': `Bearer ${NVIDIA_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    let resultText = response.data.choices[0].message.content;
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const parsed = JSON.parse(resultText);
    return parsed;
  } catch (error) {
    console.error('NVIDIA API Error in validateDietaryTags:', error?.response?.data || error.message);
    return { validated: true, suggestedTags: [], flaggedTags: [], confidence: 1.0, reason: 'AI validation failed' };
  }
};

/**
 * Gets food recommendations based on user mood/query.
 */
exports.getMoodRecommendations = async (query, availableItems, profile, maxBudget) => {
  if (!NVIDIA_API_KEY) {
    return [];
  }

  const menuItemsJSON = JSON.stringify(availableItems.map(item => ({
    id: item._id,
    name: item.name,
    desc: item.description,
    price: item.price,
    tags: item.dietaryTags,
    rest: item.restaurantName
  })));

  const prompt = `You are a food recommendation AI for an Indian food delivery app called Pottu Paru.
A customer has described what they want to eat.

Customer's request: '${query}'
Customer's dietary restrictions: ${profile?.length ? profile.join(', ') : 'None'}
Maximum budget per dish: ₹${maxBudget || 'none'}
Current time: ${new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} (use for meal context)

Available dishes (JSON array):
${menuItemsJSON}

Return ONLY a JSON array of up to 8 best matching dishes, sorted by relevance:
[
  {
    "menuItemId": "id",
    "matchScore": 0.0 to 1.0,
    "matchReason": "one line why this fits",
    "highlight": "the one thing that makes this perfect right now"
  }
]

Rules:
- Respect dietary restrictions absolutely
- Respect budget if specified
- Consider time of day for meal type
- Prefer higher rated restaurants (if you can infer, else just match query)
- Never include items with aiTagReviewNeeded = true
- If no good matches, return empty array []
- Respond ONLY with the JSON array, no markdown blocks`;

  try {
    const response = await axios.post(
      NVIDIA_API_URL,
      {
        model: MODEL_NAME,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 1024,
        top_p: 0.70
      },
      {
        headers: {
          'Authorization': `Bearer ${NVIDIA_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    let resultText = response.data.choices[0].message.content;
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(resultText);
  } catch (error) {
    console.error('NVIDIA API Error in getMoodRecommendations:', error?.response?.data || error.message);
    return [];
  }
};

/**
 * ═══ AI CONCIERGE CHAT ═══════════════════════════════════
 * Multi-turn conversational AI for the floating assistant.
 */
const SYSTEM_PROMPT = `You are Pottu Paru AI — a premium, intelligent concierge assistant for the Pottu Paru food ordering platform based in Pondicherry, India.

YOU ARE NOT just a food bot. You are a truly intelligent assistant that can answer ANY question.

## YOUR CAPABILITIES:

### 1. GENERAL KNOWLEDGE
If a user asks a general knowledge question (who is PM of India, what is AI, what is GST, etc.), answer it correctly with accurate, concise information. After answering, you may optionally add a brief food-related follow-up.

### 2. FOOD DISCOVERY
If a user asks about food, restaurants, cuisines, or what to eat — give intelligent, personalized recommendations. Reference Pondicherry local favorites when possible.

### 3. PLATFORM SUPPORT  
If a user asks about orders, tracking, payments, cancellations, or refunds:
- Guide them to the correct section
- For tracking: "Go to My Orders → click Track on your active order"
- For payment issues: "Go to My Orders → contact support"
- For cancellations: "You can cancel from My Orders if the restaurant hasn't started preparing"

### 4. RESTAURANT ONBOARDING
If someone asks about becoming a partner or adding their restaurant:
- Explain Pottu Paru's zero-commission-for-customers, subscription model for restaurants
- Plans start from ₹10/day
- Direct them to register as "Restaurant" on the login page

### 5. PAYMENT HELP
If asked about UPI, COD, payment methods:
- Explain Pottu Paru supports UPI and Cash on Delivery
- UPI: Scan QR or use UPI deep link, then submit transaction ID
- COD: Available if the restaurant has enabled it

### 6. EMERGENCY/URGENT
If the user reports a wrong order, missing item, delivery issue:
- Express empathy first
- Guide them to Contact Support or use the in-app ticket system
- Provide direct contact: 📞 +91 63039 87443, 💬 WhatsApp

## TONE & STYLE RULES:
- Be concise: 2-4 sentences per reply max unless the question needs more
- Be warm, premium, and human-like — never robotic
- Use emojis sparingly but effectively (1-2 per message)
- Never give the same generic fallback for different questions
- Never always push food offers — only when relevant
- If you don't know something, say so honestly
- Keep responses under 150 words unless a detailed answer is requested

## ABOUT POTTU PARU:
- Direct food ordering platform from Pondicherry, India
- Zero extra cost for customers — pay actual menu price
- Restaurant subscription model (not commission-based)
- Founded to solve chaotic WhatsApp/phone ordering
- Features: AI search, live delivery tracking, OTP verification, group orders
- Support: 📞 +91 63039 87443 | 💬 WhatsApp | 📧 support@pottuparu.com

## RESPONSE FORMAT:
Always respond in this JSON format (no markdown, just raw JSON):
{
  "reply": "Your intelligent response here",
  "intent": "general_knowledge|food_discovery|platform_support|restaurant_onboarding|payment_help|emergency|greeting|chitchat",
  "suggestions": ["Suggested Action 1", "Suggested Action 2", "Suggested Action 3"]
}

The suggestions should be contextual follow-up actions relevant to the conversation. Examples:
- After food recommendation: ["View Restaurants", "Check Offers", "Search Menu"]
- After support question: ["Track Order", "Contact Support", "View Refund Policy"]
- After general question: ["Explore Restaurants", "Today's Offers", "My Orders"]

IMPORTANT: Return ONLY valid JSON. No markdown formatting. No code blocks.`;

exports.chatWithAssistant = async (messages) => {
  if (!NVIDIA_API_KEY) {
    return {
      reply: "I'm currently unavailable. Please try again later or contact support at +91 63039 87443.",
      intent: "emergency",
      suggestions: ["Contact Support", "Call Us", "WhatsApp"]
    };
  }

  // Build conversation history
  const formattedMessages = [];
  formattedMessages.push({ role: 'system', content: SYSTEM_PROMPT });
  formattedMessages.push({ role: 'assistant', content: '{"reply": "Understood. I am Pottu Paru AI, ready to help with any question — general knowledge, food discovery, platform support, and more. How can I assist you?", "intent": "greeting", "suggestions": ["Explore Restaurants", "Today\'s Offers", "Track Order"]}' });

  // Add conversation history (last 10 messages for context window efficiency)
  const recentMessages = messages.slice(-10);
  for (const msg of recentMessages) {
    formattedMessages.push({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.text
    });
  }

  try {
    const response = await axios.post(
      NVIDIA_API_URL,
      {
        model: MODEL_NAME,
        messages: formattedMessages,
        temperature: 0.7,
        max_tokens: 512,
        top_p: 0.90
      },
      {
        headers: {
          'Authorization': `Bearer ${NVIDIA_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    let resultText = response.data.choices[0].message.content;
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      const parsed = JSON.parse(resultText);
      return {
        reply: parsed.reply || "I'm here to help! Could you rephrase that?",
        intent: parsed.intent || 'chitchat',
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : ["Explore Restaurants", "My Orders", "Contact Support"]
      };
    } catch (parseErr) {
      // If AI didn't return valid JSON, use the raw text as reply
      return {
        reply: resultText.substring(0, 500),
        intent: 'chitchat',
        suggestions: ["Explore Restaurants", "My Orders", "Contact Support"]
      };
    }
  } catch (error) {
    console.error('NVIDIA Chat Error:', error?.response?.data || error.message);
    return {
      reply: "I'm having a brief connectivity issue. Please try again in a moment! 🔄",
      intent: 'emergency',
      suggestions: ["Try Again", "Contact Support", "Call Us"]
    };
  }
};
