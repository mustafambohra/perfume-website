import { GoogleGenAI } from "@google/genai";
import { Product } from "../types";

export const aiService = {
  async getScentRecommendations(
    userMessage: string, 
    products: Product[],
    chatHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = []
  ): Promise<string> {
    const viteKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    // 1. Try client-side direct Gemini API if VITE_GEMINI_API_KEY is configured
    if (viteKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: viteKey });
        const productContext = products.map(p => ({
          name: p.name,
          description: p.description,
          category: p.category,
          gender: p.gender,
          notes: p.notes,
          inspiredBy: p.inspiredBy
        }));

        const systemInstruction = `
          You are the "Mubaraka Scent Sommelier," a world-class fragrance expert for Mubaraka Maison De Parfum.
          Be concise, elegant, and sophisticated.
          FORMATTING RULES:
          1. Use [Product: NAME] for every product mention so the link works.
          2. Use simple bolding for emphasis (e.g., *Sillage*).
          3. Use single dashes (-) for bullet points.
          
          PRODUCT CATALOG:
          ${JSON.stringify(productContext)}
        `;

        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            ...chatHistory,
            { role: 'user', parts: [{ text: userMessage }] }
          ],
          config: { systemInstruction, temperature: 0.7 }
        });

        if (response.text) return response.text;
      } catch (err) {
        console.warn("Client Gemini direct call skipped/failed, falling back...", err);
      }
    }

    // 2. Try backend endpoint /api/chat if running with Node server
    try {
      const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || window.location.origin).replace(/\/$/, '');
      const response = await fetch(`${apiBaseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage, products, chatHistory })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.text) return data.text;
      }
    } catch (e) {
      // Backend unavailable (e.g. static FTP host)
    }

    // 3. Fallback: Smart client-side Fragrance Sommelier matching for static FTP hosting
    const query = userMessage.toLowerCase();
    
    // Search products by notes, name, category, or inspiredBy
    const matches = products.filter(p => {
      const nameMatch = p.name.toLowerCase().includes(query);
      const catMatch = p.category?.toLowerCase().includes(query);
      const inspiredMatch = p.inspiredBy?.toLowerCase().includes(query);
      const notesMatch = p.notes && (
        p.notes.top?.some(n => query.includes(n.toLowerCase())) ||
        p.notes.middle?.some(n => query.includes(n.toLowerCase())) ||
        p.notes.base?.some(n => query.includes(n.toLowerCase()))
      );
      const genderMatch = p.gender && query.includes(p.gender.toLowerCase());
      return nameMatch || catMatch || inspiredMatch || notesMatch || genderMatch;
    });

    const recommended = matches.length > 0 ? matches.slice(0, 3) : products.slice(0, 3);

    let reply = `Welcome to *Mubaraka Maison De Parfum*. Based on your preferences, here are our top luxury recommendations:\n\n`;
    recommended.forEach(p => {
      const inspiration = p.inspiredBy ? ` (Inspired by ${p.inspiredBy})` : '';
      reply += `- [Product: ${p.name}]${inspiration}: ${p.description || 'A masterpiece of oriental and modern perfumery.'}\n\n`;
    });
    reply += `Would you like to explore delicate floral accords, rich oud oils, or long-lasting diffusion molecules?`;

    return reply;
  }
};

