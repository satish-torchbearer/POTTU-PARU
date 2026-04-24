const axios = require('axios');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Validates dietary tags for a menu item using Gemini API.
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
    const response = await axios.post(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
      }
    });

    let resultText = response.data.candidates[0].content.parts[0].text;
    // Strip markdown formatting if Gemini included it despite instructions
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const parsed = JSON.parse(resultText);
    return parsed;
  } catch (error) {
    console.error('Gemini API Error in validateDietaryTags:', error?.response?.data || error.message);
    // Fail gracefully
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

  // Optimize JSON payload size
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
    const response = await axios.post(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
      }
    });

    let resultText = response.data.candidates[0].content.parts[0].text;
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(resultText);
  } catch (error) {
    console.error('Gemini API Error in getMoodRecommendations:', error?.response?.data || error.message);
    return [];
  }
};
