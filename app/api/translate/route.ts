import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as dotenv from 'dotenv';

dotenv.config();

// Initialize the Gemini API client
// It will throw an error if GEMINI_API_KEY is not set in the environment
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
    try {
        const { text, targetLanguage } = await req.json();

        if (!text || !targetLanguage) {
            return NextResponse.json(
                { error: 'Missing text or target language.' },
                { status: 400 }
            );
        }

        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json(
                { error: 'Translation API key is not configured.' },
                { status: 500 }
            );
        }

        // Use a widely available model, gemini-1.5-flash is good for quick translation tasks
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        // Construct the prompt
        // We instruct it to return ONLY the translation, without any extra conversation.
        const prompt = `Translate the following text into ${targetLanguage}. 
Return *only* the translated text, nothing else. Do not wrap it in quotes or markdown blocks.

Text to translate:
${text}`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        return NextResponse.json({ translation: responseText.trim() });
    } catch (error: any) {
        console.error('Translation error:', error);
        return NextResponse.json(
            { error: 'Translation failed', details: error.message },
            { status: 500 }
        );
    }
}
