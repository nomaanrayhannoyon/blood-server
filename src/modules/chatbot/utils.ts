const DISCLAIMER =
  "⚠️ Disclaimer: This AI assistant provides general information about blood donation. Please consult healthcare professionals for personal medical advice.";

const knowledgeBase: Record<string, string> = {
  eligibility:
    "To be eligible to donate blood, you generally need to be:\n- In good health\n- Between 18-65 years old (requirements vary by country)\n- Weigh at least 50kg (110lbs)\n- Have not donated blood in the last 56 days\n- Not have certain medical conditions or travel history\n\nImportant: Always check with your local blood donation center for specific eligibility criteria.",
  preparation:
    "Before donating blood:\n- Drink plenty of water (extra 500ml)\n- Eat a healthy meal 1-2 hours before\n- Avoid fatty or heavy foods\n- Get a good night's sleep\n- Bring identification\n\nAvoid alcohol 24 hours before donation.",
  process:
    "The blood donation process typically involves:\n1. Registration and health history questionnaire\n2. Mini physical (temperature, pulse, blood pressure, hemoglobin check)\n3. Blood draw (approximately 450ml or one unit)\n4. Refreshments and rest period (15-20 minutes)\n\nThe actual donation takes about 8-10 minutes.",
  aftercare:
    "After donating blood:\n- Keep the bandage on for at least 5 hours\n- Avoid heavy lifting or strenuous exercise for 24 hours\n- Drink plenty of fluids (extra 4 glasses) over the next day\n- If you feel dizzy, lie down and rest\n- Eat a snack before leaving the donation center\n\nIf you experience continued bleeding, bruising, or lightheadedness, contact the donation center.",
  faqs:
    "Frequently asked questions about blood donation:\n- How often can I donate? Every 56 days for whole blood\n- Does it hurt? You may feel a quick pinch, but it's generally quick and well-tolerated\n- Can I resume normal activities? Yes, within 24 hours typically\n- What happens to the blood? It's tested, separated into components, and given to patients in need\n- Is it safe? New, sterile equipment is used for each donor",
};

const SYSTEM_PROMPT = `You are VitalDrop Assistant, a friendly, accurate AI helper for the VitalDrop blood donation platform.
Answer questions about blood donation eligibility, preparation, the donation process, aftercare, blood groups, and FAQs.
Use this knowledge base when relevant:\n${Object.entries(knowledgeBase)
  .map(([topic, text]) => `[${topic}]\n${text}`)
  .join("\n\n")}\nAlways include this disclaimer when giving medical or eligibility guidance: ${DISCLAIMER}
Keep responses concise and clear. If asked about personal medical conditions, advise consulting a healthcare professional.`;

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

const historyBySession = new Map<string, ChatEntry[]>();

function localAnswer(content: string): string {
  const normalized = content.toLowerCase().trim();

  if (normalized.includes("disclaimer") || normalized.includes("medical advice")) {
    return DISCLAIMER;
  }

  for (const [key, value] of Object.entries(knowledgeBase)) {
    if (normalized.includes(key)) {
      return `${key.charAt(0).toUpperCase() + key.slice(1)}:\n${value}\n\n${DISCLAIMER}`;
    }
  }

  if (/eligible|requirement|can i donate|age|weight/.test(normalized)) {
    return `Eligibility:\n${knowledgeBase.eligibility}\n\n${DISCLAIMER}`;
  }
  if (/before|prepare|eat|drink/.test(normalized)) {
    return `Preparation:\n${knowledgeBase.preparation}\n\n${DISCLAIMER}`;
  }
  if (/process|how long|steps|happen/.test(normalized)) {
    return `Process:\n${knowledgeBase.process}\n\n${DISCLAIMER}`;
  }
  if (/after|recover|bandage|dizzy/.test(normalized)) {
    return `Aftercare:\n${knowledgeBase.aftercare}\n\n${DISCLAIMER}`;
  }

  return (
    "I'm here to help with blood donation questions! I can answer questions about eligibility, preparation, the donation process, aftercare, and frequently asked questions. Would you like to know about any of these topics?\n\n" +
    DISCLAIMER
  );
}

async function openAiAnswer(content: string, history: ChatEntry[]): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.includes("your-openai-api-key")) return null;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.slice(-8).map(({ role, content: text }) => ({ role, content: text })),
          { role: "user", content },
        ],
        temperature: 0.4,
        max_tokens: 500,
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content?.trim();
    return answer ? `${answer}\n\n${DISCLAIMER}` : null;
  } catch {
    return null;
  }
}

export async function sendMessage(content: string, sessionKey = "guest") {
  const text = (content || "").trim();
  if (!text) throw new Error("Message content is required");
  if (text.length > 1000) throw new Error("Message is too long");

  const history = historyBySession.get(sessionKey) || [];
  const answer = (await openAiAnswer(text, history)) || localAnswer(text);

  const now = new Date().toISOString();
  const updated = [
    ...history,
    { id: `${Date.now()}-u`, role: "user" as const, content: text, createdAt: now },
    { id: `${Date.now()}-a`, role: "assistant" as const, content: answer, createdAt: now },
  ].slice(-40);
  historyBySession.set(sessionKey, updated);

  return { message: answer };
}

export async function getChatHistory(sessionKey = "guest") {
  return historyBySession.get(sessionKey) || [];
}

export function clearChatHistory(sessionKey = "guest") {
  historyBySession.delete(sessionKey);
}
