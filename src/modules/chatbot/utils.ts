const DISCLAIMER = "⚠️ Disclaimer: This AI assistant provides general information about blood donation. Please consult healthcare professionals for personal medical advice.";

const knowledgeBase: Record<string, string> = {
  "eligibility": "To be eligible to donate blood, you generally need to be:\n- In good health\n- Between 18-65 years old (requirements vary by country)\n- Weigh at least 50kg (110lbs)\n- Have not donated blood in the last 56 days\n- Not have certain medical conditions or travel history\n\nImportant: Always check with your local blood donation center for specific eligibility criteria.",
  
  "preparation": "Before donating blood:\n- Drink plenty of water (extra 500ml)\n- Eat a healthy meal 1-2 hours before\n- Avoid fatty or heavy foods\n- Get a good night's sleep\n- Bring identification\n\nAvoid alcohol 24 hours before donation.",
  
  "process": "The blood donation process typically involves:\n1. Registration and health history questionnaire\n2. Mini physical (temperature, pulse, blood pressure, hemoglobin check)\n3. Blood draw (approximately 450ml or one unit)\n4. Refreshments and rest period (15-20 minutes)\n\nThe actual donation takes about 8-10 minutes.",
  
  "aftercare": "After donating blood:\n- Keep the bandage on for at least 5 hours\n- Avoid heavy lifting or strenuous exercise for 24 hours\n- Drink plenty of fluids (extra 4 glasses) over the next day\n- If you feel dizzy, lie down and rest\n- Eat a snack before leaving the donation center\n\nIf you experience continued bleeding, bruising, or lightheadedness, contact the donation center.",
  
  "faqs": "Frequently asked questions about blood donation:\n- How often can I donate? Every 56 days for whole blood\n- Does it hurt? You may feel a quick pinch, but it's generally quick and well-tolerated\n- Can I resume normal activities? Yes, within 24 hours typically\n- What happens to the blood? It's tested, separated into components, and given to patients in need\n- Is it safe? New, sterile equipment is used for each donor",
};

export async function sendMessage(content: string) {
  const normalizedContent = content.toLowerCase().trim();
  
  // Check for disclaimer request
  if (content.toLowerCase().includes("disclaimer") || content.toLowerCase().includes("medical advice")) {
    return { message: DISCLAIMER };
  }
  
  // Search knowledge base for matching keywords
  for (const [key, value] of Object.entries(knowledgeBase)) {
    if (normalizedContent.includes(key)) {
      return { message: `${key}: ${value}` };
    }
  }
  
  // Default response
  return { 
    message: "I'm here to help with blood donation questions! I can answer questions about eligibility, preparation, the donation process, aftercare, and frequently asked questions. Would you like to know about any of these topics?\n\n" + DISCLAIMER 
  };
}

export async function getChatHistory() {
  // In a real implementation, this would fetch from a database
  // For now, return empty or sample history
  return [];
}