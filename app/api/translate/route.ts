import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as dotenv from 'dotenv';
import { RandoranSDK } from '@/src/lib/sdk/randoran';

dotenv.config();

// Initialize the Gemini API client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Randoran Monetization SDK
const randoran = new RandoranSDK(
    process.env.RANDORAN_BASE_URL || 'https://randoran.com',
    process.env.INTERNAL_API_SECRET || '',
    'transcribator'
);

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

        // --- MONETIZATION GATE ---
        const userId = req.headers.get('x-user-id') || 'demo_user'; // In production, get from Auth
        try {
            const status = await randoran.getUserStatus(userId);
            if (!status.isPro && (status.balance.paid_credits + status.balance.free_credits) <= 0) {
                return NextResponse.json(
                    { error: 'Insufficient credits', topUpUrl: randoran.getTopUpUrl() },
                    { status: 402 }
                );
            }
            // Deduct 1 credit
            const type = status.balance.free_credits > 0 ? 'free' : 'paid';
            await randoran.useCredits(userId, 1, type);
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Unknown error';
            console.error('Monetization error:', errorMessage);
            return NextResponse.json({ error: 'Monetization server unreachable' }, { status: 500 });
        }
        // -------------------------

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
    } catch (error: unknown) {
        console.error('Translation error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Translation failed';
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        );
    }
}
