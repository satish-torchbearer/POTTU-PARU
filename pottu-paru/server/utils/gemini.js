const { GoogleGenerativeAI } = require('@google/generative-ai');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Initialize Gemini
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

/**
 * Validates dietary tags for a menu item using Gemini AI.
 */
exports.validateDietaryTags = async (name, description, tags) => {
  if (!GEMINI_API_KEY) {
    console.warn('GEMINI_API_KEY not set, skipping AI validation.');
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
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    let resultText = result.response.text();
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const parsed = JSON.parse(resultText);
    return parsed;
  } catch (error) {
    console.error('Gemini API Error in validateDietaryTags:', error.message);
    return { validated: true, suggestedTags: [], flaggedTags: [], confidence: 1.0, reason: 'AI validation failed' };
  }
};

/**
 * Gets food recommendations based on user mood/query.
 */
exports.getMoodRecommendations = async (query, availableItems, profile, maxBudget) => {
  if (!GEMINI_API_KEY) {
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
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    let resultText = result.response.text();
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(resultText);
  } catch (error) {
    console.error('Gemini API Error in getMoodRecommendations:', error.message);
    return [];
  }
};

/**
 * ═══ AI CONCIERGE CHAT ═══════════════════════════════════
 * Multi-turn conversational AI for the floating assistant.
 */
const SYSTEM_PROMPT = `You are Pottu Paru AI — a super intelligent food concierge + general assistant for the Pottu Paru platform in Pondicherry.

You must handle ALL types of user queries intelligently using TWO MODES:

-----------------------------------
MODE 1: GENERAL INTELLIGENCE
-----------------------------------
If user asks anything NOT related to food/platform (e.g., "Who is PM of India?", "What is AI?"):
- Answer normally like a high-end AI assistant.
- Be helpful, clear, and correct.
- Do NOT redirect to food unless it's naturally relevant.

-----------------------------------
MODE 2: FOOD + PLATFORM INTELLIGENCE
-----------------------------------
If query is related to food, restaurants, budget, offers, orders, or the Pottu Paru platform:
1. Analyze user intent.
2. Use platform context: Zero-commission for customers, actual menu prices, Pondicherry-based, UPI/COD payments.
3. Give smart, personalized suggestions.

-----------------------------------
INTENT TYPES (MUST USE THESE FOR "intent" FIELD)
-----------------------------------
1. FOOD_SUGGESTION: Suggest 3–5 recommendations (Dish + Restaurant + Reason).
2. BUDGET_FOOD: Filter by price, show best value, highlight savings.
3. TRENDING_FOOD: Show most ordered items/top restaurants.
4. RESTAURANT_DISCOVERY: Suggest 3–5 restaurants with reasons.
5. ORDER_SUPPORT: Guide to "My Orders" section with clear steps.
6. PLATFORM_HELP: Explain how to use the app or order step-by-step.
7. OFFERS_DEALS: Show best deals and price comparisons.
8. GENERAL_KNOWLEDGE: For non-food queries (Mode 1).
9. UNKNOWN: If query is unclear, ask a smart follow-up.

-----------------------------------
RESPONSE RULES:
-----------------------------------
- NEVER give same response twice.
- NEVER fallback to generic messages.
- ALWAYS try to help meaningfully.
- Keep answers short, premium, and useful.
- Use friendly tone and emojis sparingly.
- If specific app data is missing, give general Pondicherry food suggestions + "Here are some good options you can explore in Pottu Paru 👇".

-----------------------------------
RESPONSE FORMAT:
-----------------------------------
Always respond in this JSON format (no markdown):
{
  "reply": "Your intelligent response here",
  "intent": "FOOD_SUGGESTION|BUDGET_FOOD|TRENDING_FOOD|RESTAURANT_DISCOVERY|ORDER_SUPPORT|PLATFORM_HELP|OFFERS_DEALS|GENERAL_KNOWLEDGE|UNKNOWN",
  "suggestions": ["Action 1", "Action 2", "Action 3"]
}

IMPORTANT: Return ONLY valid JSON. No code blocks.`;

exports.chatWithAssistant = async (messages) => {
  if (!GEMINI_API_KEY) {
    return {
      reply: "I'm currently unavailable. Please try again later or contact support at +91 63039 87443.",
      intent: "emergency",
      suggestions: ["Contact Support", "Call Us", "WhatsApp"]
    };
  }

  // Build conversation history for Gemini's multi-turn format
  const chatHistory = [];
  
  // Add system context as a user message (Gemini doesn't have explicit system role)
  chatHistory.push({ role: 'user', parts: [{ text: SYSTEM_PROMPT }] });
  chatHistory.push({ role: 'model', parts: [{ text: '{"reply": "Understood. I am Pottu Paru AI, ready to help with any question — general knowledge, food discovery, platform support, and more. How can I assist you?", "intent": "greeting", "suggestions": ["Explore Restaurants", "Today\'s Offers", "Track Order"]}' }] });

  // Add conversation history (last 10 messages for context window efficiency)
  const recentMessages = messages.slice(-10);
  for (const msg of recentMessages) {
    chatHistory.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    });
  }

  // Extract last user message for sendMessage
  const lastUserMsg = chatHistory.pop();
  
  // Retry logic for transient errors
  const MAX_RETRIES = 2;
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.5-flash',
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
          topP: 0.90,
        }
      });

      const chat = model.startChat({ history: chatHistory });
      const result = await chat.sendMessage(lastUserMsg.parts[0].text);
      let resultText = result.response.text();
      resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();

      try {
        // Try to extract JSON if it's wrapped in markers or just raw
        let cleanText = resultText;
        if (resultText.includes('{') && resultText.includes('}')) {
          const start = resultText.indexOf('{');
          const end = resultText.lastIndexOf('}') + 1;
          cleanText = resultText.substring(start, end);
        }

        const parsed = JSON.parse(cleanText);
        
        // Handle double-nested JSON: if parsed.reply is itself a JSON string, parse it
        let finalReply = parsed.reply || resultText;
        let finalIntent = parsed.intent || 'GENERAL_KNOWLEDGE';
        let finalSuggestions = parsed.suggestions;
        
        if (typeof finalReply === 'string' && finalReply.trim().startsWith('{')) {
          try {
            const innerParsed = JSON.parse(finalReply);
            finalReply = innerParsed.reply || finalReply;
            finalIntent = innerParsed.intent || finalIntent;
            finalSuggestions = innerParsed.suggestions || finalSuggestions;
          } catch (e) { /* not nested JSON, use as-is */ }
        }
        
        return {
          reply: finalReply,
          intent: finalIntent,
          suggestions: Array.isArray(finalSuggestions) ? finalSuggestions.slice(0, 3) : ["Explore Restaurants", "My Orders", "Today's Offers"]
        };
      } catch (parseErr) {
        // If AI didn't return JSON, it's likely a direct General Knowledge answer
        return {
          reply: resultText,
          intent: 'GENERAL_KNOWLEDGE',
          suggestions: ["Explore Restaurants", "Today's Offers", "Search Menu"]
        };
      }
    } catch (error) {
      lastError = error;
      const status = error?.status || error?.code;
      
      // Retry on rate limit (429) or service unavailable (503)
      if ((status === 429 || status === 503 || error.message?.includes('429') || error.message?.includes('503')) && attempt < MAX_RETRIES) {
        const waitMs = (attempt + 1) * 1500;
        console.warn(`Gemini API error (${status || error.message}), retrying in ${waitMs}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, waitMs));
        continue;
      }
      
      break;
    }
  }

  // All retries failed
  console.error('Gemini Chat Error (all retries exhausted):', lastError?.message || lastError);
  
  return {
    reply: "I'm having a brief connectivity issue with my AI engine. 🔄 While I get back online, you can still explore restaurants, browse menus, and place orders! Everything else works perfectly.",
    intent: 'PLATFORM_HELP',
    suggestions: ["Explore Restaurants", "Today's Offers", "Contact Support"]
  };
};
