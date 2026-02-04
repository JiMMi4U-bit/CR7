
import { GoogleGenAI, Type } from "@google/genai";
import { TriageResult, PharmacyResult } from "../types";

const getAI = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is missing");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

/**
 * Handle errors, especially the specific "Requested entity was not found"
 * which often implies key selection issues in AI Studio environments.
 */
const handleAIError = async (error: any) => {
  console.error("Gemini API Error:", error);
  if (error?.message?.includes("Requested entity was not found") && (window as any).aistudio) {
    await (window as any).aistudio.openSelectKey();
  }
  throw error;
};

export const analyzeSymptoms = async (symptoms: string): Promise<TriageResult> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze these medical symptoms and provide a triage report in JSON format: "${symptoms}"`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            specialization: { type: Type.STRING, description: 'Recommended medical specialization (e.g. Cardiologist)' },
            urgency: { type: Type.STRING, enum: ['Low', 'Med', 'High'], description: 'Urgency level' },
            explanation: { type: Type.STRING, description: 'A brief non-diagnostic explanation of why this triage was chosen' },
            prepQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 follow-up questions for the doctor'
            }
          },
          required: ['specialization', 'urgency', 'explanation', 'prepQuestions']
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    return handleAIError(error);
  }
};

export const lookupMedicine = async (medicineName: string): Promise<PharmacyResult> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Provide details for the medicine: "${medicineName}" in JSON format.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING, description: 'Brief overview of the medicine' },
            usage: { type: Type.STRING, description: 'Typical usage instructions' },
            sideEffects: { type: Type.STRING, description: 'Common side effects' },
            precautions: { type: Type.STRING, description: 'Safety precautions' }
          },
          required: ['name', 'description', 'usage', 'sideEffects', 'precautions']
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    return handleAIError(error);
  }
};

export const simplifyPrescription = async (prescriptionText: string): Promise<string> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Translate this complex medical prescription into simple, easy-to-understand instructions for a patient. Use bullet points: "${prescriptionText}"`,
      config: {
        systemInstruction: "You are a helpful and clear medical assistant. Your goal is to explain prescriptions to patients without using jargon."
      }
    });

    return response.text || "Could not simplify prescription at this time.";
  } catch (error) {
    return handleAIError(error);
  }
};
