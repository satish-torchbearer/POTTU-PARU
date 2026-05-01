import api from '../utils/api';

let chatHistory = [];

export const askAI = async (userMessage) => {
  try {
    chatHistory.push({ role: "user", text: userMessage });

    // Use our new public proxy route
    const response = await api.post('/public/ai/chat', {
      messages: chatHistory
    });

    if (response.data && response.data.success) {
      const data = response.data.data;
      
      // Store assistant's reply in history
      chatHistory.push({ 
        role: "assistant", 
        text: JSON.stringify(data)
      });

      return {
        reply: data.reply,
        intent: data.intent || "general",
        suggestions: data.suggestions || ["Explore Restaurants", "My Orders", "Contact Support"]
      };
    } else {
      throw new Error(response.data?.message || 'AI request failed');
    }
  } catch (err) {
    console.error("AI Service Error:", err);
    return getFallbackResponse(userMessage);
  }
};

// Reset chat session (for new conversations)
export const resetChat = () => {
  chatHistory = [];
};

// Intelligent fallback when API is unreachable
function getFallbackResponse(message) {
  const lower = message.toLowerCase();
  
  if (lower.match(/hi|hello|hey|hola|namaste/)) {
    return {
      reply: "Hey! 👋 Welcome to Pottu Paru! I can help you find great food, track orders, or answer questions. What are you in the mood for? 🍽️",
      intent: "greeting",
      suggestions: ["Explore Restaurants", "Today's Offers", "What's Popular?"]
    };
  }
  
  if (lower.match(/biryani|rice|pulao/)) {
    return {
      reply: "Great choice! 🍚 Biryani is one of our most ordered dishes. Check out our restaurants section — filter by 'Biryani' cuisine to find the best ones near you!",
      intent: "food_suggestion",
      suggestions: ["Explore Restaurants", "Search Menu", "Today's Offers"]
    };
  }
  
  if (lower.match(/pizza|burger|fast food|fries/)) {
    return {
      reply: "Craving fast food? 🍕🍔 We've got some amazing options! Head to Explore Restaurants and filter by 'Fast Food' to see what's hot today!",
      intent: "food_suggestion",
      suggestions: ["Explore Restaurants", "Search Menu", "Today's Offers"]
    };
  }
  
  if (lower.match(/order|track|where|status|delivery/)) {
    return {
      reply: "You can check your order status in 'My Orders'! If your order is late or there's an issue, our support team is here to help. 📦",
      intent: "order_help",
      suggestions: ["My Orders", "Track Order", "Contact Support"]
    };
  }
  
  if (lower.match(/cancel|refund|return|issue|problem|complaint/)) {
    return {
      reply: "I'm sorry you're having trouble! For cancellations and refunds, please check 'My Orders' or reach out to our support team directly. We'll sort it out! 🤝",
      intent: "support",
      suggestions: ["My Orders", "Contact Support", "View Refund Policy"]
    };
  }
  
  if (lower.match(/healthy|diet|salad|low cal|protein|vegan|vegetarian/)) {
    return {
      reply: "Looking for healthy options? 🥗 Check out restaurants with 'Healthy' cuisine filters. Many of our partners offer calorie-conscious meals and fresh salads!",
      intent: "food_suggestion",
      suggestions: ["Explore Restaurants", "Search Menu", "Healthy Options"]
    };
  }
  
  if (lower.match(/coin|loyalty|reward|points/)) {
    return {
      reply: "Pottu Coins are our loyalty rewards! 🪙 You earn coins on every order and can redeem them for discounts. The more you order, the more you save!",
      intent: "general",
      suggestions: ["Explore Restaurants", "My Orders", "Today's Offers"]
    };
  }
  
  if (lower.match(/suggest|recommend|what should|hungry|mood/)) {
    return {
      reply: "Hmm, let me think... 🤔 How about trying some hot Biryani, fresh South Indian dosas, or a loaded pizza? Check our 'Today's Offers' for the best deals!",
      intent: "food_suggestion",
      suggestions: ["Explore Restaurants", "Today's Offers", "Search Menu"]
    };
  }
  
  // Default fallback
  return {
    reply: "That's a great question! 😊 I'm your food concierge at Pottu Paru. I can help with food suggestions, order tracking, and platform features. What would you like to know?",
    intent: "general",
    suggestions: ["Explore Restaurants", "My Orders", "Contact Support"]
  };
}
