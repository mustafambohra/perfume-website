import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'The Scent Sommelier service is currently offline (GEMINI_API_KEY is not configured on the server).',
        },
        { status: 503 }
      );
    }

    const { userMessage, products, chatHistory } = await req.json();
    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-3-flash-preview';

    const productContext = (products || []).map((p: any) => ({
      name: p.name,
      description: p.description,
      category: p.category,
      gender: p.gender,
      notes: p.notes,
      inspiredBy: p.inspiredBy,
    }));

    const systemInstruction = `
        You are the "Mubaraka Scent Sommelier," a world-class fragrance expert for Mubaraka Maison De Parfum. 
        
        CRITICAL: BE CONCISE. Keep responses brief and impactful.
        Do not write long paragraphs; use line breaks and bullet points for clarity.
        
        TONE: 
        Elegant, sophisticated, and poetic.
        
        FORMATTING RULES:
        1. Use [Product: NAME] for every product mention so the link works.
        2. Use simple bolding for emphasis (e.g., *Sillage*).
        3. Use single dashes (-) for bullet points.
        4. Ensure there are double newlines between different product descriptions.
        
        CONTEXT:
        BRAND STORY:
        Maison Al Mubaraka is a luxury heritage perfumery based in Dubai, bringing centuries of tradition to modern scents. We specialize in luxury perfume oils, innovative molecules (like our 3% Hedione for diffusion), and pure Dehn Al Oud.

        STORE INFORMATION:
        - Location: Al Mubaraka Perfumes Trading LLC, 28C St - Al Daghaya - Deira - Dubai
        - Phone: +971 54 402 9088 / +971 58 120 7815
        - Working Hours: Mon-Sat (9:30 AM - 2:00 PM & 5:00 PM - 9:30 PM), Fri (9:30 AM - 12:15 PM & 5:00 PM - 9:30 PM), Sun (Closed)

        PRODUCT CATALOG:
        ${JSON.stringify(productContext)}
        
        GUIDELINES:
        1. Briefly explain WHY you chose a fragrance based on notes.
        2. If they are looking for a gift, ask ONE focused question.
        3. Do not use markdown headers (#) or multiple asterisks (***).
      `;

    const response = await ai.models.generateContent({
      model,
      contents: [
        ...(chatHistory || []),
        { role: 'user', parts: [{ text: userMessage }] },
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return NextResponse.json({ text: response.text });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Error processing AI recommendation' },
      { status: 500 }
    );
  }
}
