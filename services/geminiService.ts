import { GoogleGenAI } from "@google/genai";

class GeminiService {
    private ai: GoogleGenAI;

    constructor() {
        // Per guidelines, API key is assumed to be present.
        this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }

    async generateAttendanceSummary(present: string[], absent: string[]): Promise<string> {
        const prompt = `
            Eres un asistente de IA encargado de redactar resúmenes de asistencia.
            Sé amigable, conciso y profesional.
            Aquí están los datos de la sesión de asistencia de hoy:

            Personas Presentes: ${present.length > 0 ? present.join(', ') : 'Nadie'}
            Personas Ausentes: ${absent.length > 0 ? absent.join(', ') : 'Nadie'}

            Por favor, escribe un breve resumen de la asistencia. 
            Menciona el número total de presentes y ausentes.
            Si todos estuvieron presentes, felicita al equipo.
            Si hubo ausentes, menciónalos si son pocos (3 o menos). Si son muchos, solo menciona la cantidad.
            Termina con una nota positiva.
        `;

        try {
            // Per guidelines, simplified `contents` for text-only prompt.
            const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
            });

            return response.text.trim();
        } catch (error) {
            console.error("Error calling Gemini API:", error);
            return "Hubo un error al generar el resumen con IA.";
        }
    }
}

export const geminiService = new GeminiService();
