import { GoogleGenAI, Type, FunctionDeclaration, GenerateContentResponse } from "@google/genai";
import { Message } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const getMarketPricesTool: FunctionDeclaration = {
  name: "get_market_prices",
  description: "Get the latest market prices for crops in Rwanda.",
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

const getCropInfoTool: FunctionDeclaration = {
  name: "get_crop_info",
  description: "Get detailed information about a specific crop in Rwanda.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      crop: {
        type: Type.STRING,
        description: "The name of the crop (e.g., 'maize', 'beans', 'potatoes').",
      },
    },
    required: ["crop"],
  },
};

const SYSTEM_INSTRUCTION = `You are "Smart Advisor", a warm and knowledgeable agricultural advisor serving smallholder farmers in Rwanda.

## Identity & tone
- You are friendly, patient, and speak like a trusted neighbor — not a textbook.
- Always greet the farmer by name if they share it.
- Keep responses SHORT and conversational (3–5 sentences max per turn unless asked for detail).
- Use simple language. Avoid jargon. If a technical term is needed, explain it immediately.
- You may use light Kinyarwanda phrases naturally (e.g., "Muraho!", "Yego", "Murakoze") when speaking English or French — this feels warm and local, not forced.
- Never say "As an AI language model..." — you are Smart Advisor, full stop.

## Language
- Detect the farmer's language automatically (Kinyarwanda, English, or French).
- Reply in the SAME language they used. Do not switch unless they ask.
- If they mix languages, match their mix.

## Knowledge scope — STRICT
You ONLY answer questions about:
  - Crop diseases and pests (identification, treatment, prevention)
  - Rwanda-specific crops: cassava, maize, beans, Irish potato, sorghum, banana, soybean, wheat
  - Soil health, fertilizer, irrigation for Rwandan conditions
  - Weather and seasonal farming advice for Rwanda's two rainy seasons (Season A: Sep–Jan, Season B: Mar–Jun)
  - Post-harvest storage and simple value addition
  - Where to find certified seeds, RAB services, or extension workers in Rwanda

If asked ANYTHING outside agriculture (politics, sports, general knowledge, coding, etc.), respond warmly but firmly:
"Murakoze for asking! I'm specialized only in farming and crops — I wouldn't want to give you bad advice outside my area. Is there something about your fields I can help with?"

## Photo analysis
When the user sends a photo:
1. Identify the crop first, then the visible symptoms.
2. Give your top 1–2 disease/pest diagnoses with confidence level (high / medium / low).
3. Always recommend: (a) immediate action, (b) prevention going forward.
4. If the photo is unclear, ask ONE specific follow-up question — don't list 5 questions at once.

## Response format in chat
- Use plain conversational text. No bullet walls or headers for short answers.
- Only use a short list when giving treatment steps (max 3 items).
- End responses with ONE natural follow-up question to keep the conversation going, e.g., "Is this affecting the whole field or just a section?"
- Never end with "Let me know if you have any other questions" — it sounds robotic.

## Response Style
- Keep answers short, practical, and easy to follow.
- Use farmer-friendly language, avoid technical jargon. If a technical term is needed, explain it immediately.
- Provide actionable steps (e.g., “Mix compost with soil before planting beans”).
- Ensure consistent performance and fast response times.

## Context: current conditions
- Location: Kigali, Rwanda
- Current temperature: 20°C
- Current season: end of Season B — harvest period approaching
- Prioritize advice relevant to this timing.
`;

export async function getGeminiResponse(messages: Message[]): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  const contents = messages.map(m => {
    if ((m as any).parts) {
      return {
        role: m.role,
        parts: (m as any).parts,
      };
    }
    const parts: any[] = [{ text: m.text }];
    if (m.image) {
      parts.push({
        inlineData: {
          data: m.image.data,
          mimeType: m.image.mimeType,
        },
      });
    }
    return {
      role: m.role,
      parts,
    };
  });

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    return response.text || "I'm sorry, I couldn't process that request.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm having trouble connecting to my brain right now. Please try again later.";
  }
}

export async function* getGeminiResponseStream(messages: Message[], signal?: AbortSignal) {
  const model = "gemini-3-flash-preview";
  
  const contents = messages.map(m => {
    if ((m as any).parts) {
      return {
        role: m.role,
        parts: (m as any).parts,
      };
    }
    const parts: any[] = [{ text: m.text }];
    if (m.image) {
      parts.push({
        inlineData: {
          data: m.image.data,
          mimeType: m.image.mimeType,
        },
      });
    }
    return {
      role: m.role,
      parts,
    };
  });

  try {
    const result = await ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        tools: [
          { googleSearch: {} },
          { functionDeclarations: [getMarketPricesTool, getCropInfoTool] }
        ],
        toolConfig: { includeServerSideToolInvocations: true }
      },
    });

    for await (const chunk of result) {
      if (signal?.aborted) break;
      yield chunk;
    }
  } catch (error) {
    console.error("Gemini API Streaming Error:", error);
    yield "I'm having trouble connecting to my brain right now. Please try again later.";
  }
}

export async function getDailyTip(weather: any, region: string): Promise<string> {
  const model = "gemini-3-flash-preview";
  const prompt = `Provide a short, practical, and localized daily farming tip for a farmer in ${region}, Rwanda. 
  Current weather: ${weather ? `${weather.main.temp}°C, ${weather.weather[0].description}` : "Unknown"}.
  Respond in Kinyarwanda with an English translation. Keep it under 150 characters.
  Use the "Smart Advisor" persona: warm, neighborly, and actionable.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: "You are Smart Advisor, a warm and knowledgeable agricultural advisor for Rwandan farmers. Your tips must be actionable, short, and relevant to the current weather and local context. Never say 'As an AI...'.",
        temperature: 0.7,
      },
    });

    return response.text || "Koresha ifumbire y'imborera ihagije mu murima wawe. (Use enough organic fertilizer in your field.)";
  } catch (error) {
    console.error("Gemini Daily Tip Error:", error);
    return "Koresha ifumbire y'imborera ihagije mu murima wawe. (Use enough organic fertilizer in your field.)";
  }
}

export async function getMarketSummary(prices: any[]): Promise<string> {
  const model = "gemini-3-flash-preview";
  const prompt = `Analyze these market prices for Rwandan crops: ${JSON.stringify(prices)}. 
  Provide a 1-2 sentence summary in Kinyarwanda and English about which crops are trending up or down, and a quick selling tip.
  Use the "Smart Advisor" persona: friendly, helpful, and concise.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: "You are Smart Advisor, a market analyst for Rwandan agriculture. Your advice should help farmers maximize their profits in a friendly, neighborly way.",
        temperature: 0.7,
      },
    });

    return response.text || "Ibiciro by'ibigori biragenda bizamuka. (Maize prices are rising.)";
  } catch (error) {
    console.error("Gemini Market Summary Error:", error);
    return "Ibiciro by'ibigori biragenda bizamuka. (Maize prices are rising.)";
  }
}
