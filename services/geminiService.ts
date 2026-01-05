
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getAILayoutSuggestion = async (prompt: string, currentSeatsCount: number) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Context: Office seating arrangement. 
      User request: ${prompt}
      Current number of seats: ${currentSeatsCount}
      
      Suggest a strategy for arranging desks for better collaboration or space efficiency. 
      Provide a set of 5-10 "mock" seating data entries if requested, or just advice.`,
      config: {
        systemInstruction: "You are an office space optimization expert. Help users design efficient, ergonomic, and collaborative office layouts.",
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I couldn't generate a suggestion right now. Please try again.";
  }
};

export const suggestDepartmentGroups = async (names: string[]) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Group these names into logical departments: ${names.join(", ")}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              department: { type: Type.STRING }
            },
            required: ["name", "department"]
          }
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return names.map(n => ({ name: n, department: 'General' }));
  }
};
