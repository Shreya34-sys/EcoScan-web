import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const WASTE_SCANNER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    wasteType: { type: Type.STRING, description: "Name of the item" },
    recyclability: { 
      type: Type.STRING, 
      enum: ["Recyclable", "Organic", "E-Waste", "Hazardous", "Trash"],
      description: "Disposal category"
    },
    disposalSteps: { type: Type.STRING, description: "Clear numbering list of how to dispose" },
    environmentalImpact: { type: Type.STRING, description: "One sentence on CO2/Water saved" },
    confidenceScore: { type: Type.NUMBER, description: "AI confidence 0-1" },
    co2SavedKg: { type: Type.NUMBER, description: "Numeric estimate of CO2 saved if recycled correctly" },
    waterSavedLiters: { type: Type.NUMBER, description: "Numeric estimate of water saved if recycled correctly" }
  },
  required: ["wasteType", "recyclability", "disposalSteps", "environmentalImpact", "confidenceScore"]
};

export const scanWaste = async (base64Image: string) => {
  const model = "gemini-3-flash-preview";
  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: base64Image.split(",")[1] || base64Image,
    },
  };
  
  const prompt = "Analyze this waste item. Provide disposal guidance and environmental impact. Use the response schema.";
  
  const result = await ai.models.generateContent({
    model,
    contents: { parts: [imagePart, { text: prompt }] },
    config: {
      responseMimeType: "application/json",
      responseSchema: WASTE_SCANNER_SCHEMA,
    }
  });

  if (!result.text) {
    throw new Error("AI returned no response text");
  }
  
  try {
    return JSON.parse(result.text);
  } catch (e) {
    console.error("Failed to parse AI response:", result.text);
    throw new Error("Invalid AI response format");
  }
};

export const chatWithEcoBot = async (history: { role: string, parts: { text: string }[] }[], message: string, imageBase64?: string) => {
  const model = "gemini-3-flash-preview";
  
  const chat = ai.chats.create({
    model,
    config: {
      systemInstruction: "You are EcoBot, a helpful sustainability advisor for the EcoScan app. Be friendly, encouraging, and provide practical green living tips. Keep responses concise and formatted with markdown. If the user provides an image, analyze it to provide specific sustainability advice related to the item(s) pictured.",
    },
    history,
  });
  
  if (imageBase64) {
    const imagePart = {
      inlineData: {
        mimeType: "image/jpeg",
        data: imageBase64.split(",")[1] || imageBase64,
      },
    };
    const result = await chat.sendMessage({ 
      message: [{ text: message }, imagePart] 
    });
    return result.text;
  }
  
  const result = await chat.sendMessage({ message });
  return result.text;
};
