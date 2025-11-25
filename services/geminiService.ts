import { GoogleGenAI } from "@google/genai";
import { Emotion, Season } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getForestInsight = async (
  imageBase64: string,
  emotion: Emotion,
  season: Season
) => {
  try {
    const prompt = `
      You are the Spirit of this Digital Forest. 
      The user has created a forest state with the following attributes:
      - Dominant Emotion: ${emotion}
      - Season: ${season}
      
      The image attached is a snapshot of their generative art.
      
      Please provide a short, poetic insight (max 2 sentences) about the energy of this forest and how it reflects the user's inner state. 
      Be mystical but encouraging.
    `;

    // Strip header if present
    const base64Data = imageBase64.replace(/^data:image\/(png|jpeg);base64,/, "");

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data
            }
          },
          { text: prompt }
        ]
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Spirit Error:", error);
    return "The forest whispers quietly... (Spirit unavailable)";
  }
};