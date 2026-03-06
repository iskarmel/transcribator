import { GoogleGenerativeAI } from '@google/generative-ai';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        // Test base gemini-pro which almost every key has
        const result = await model.generateContent('Hi');
        console.log('Gemini-Pro works:', result.response.text());
    } catch (e) {
        console.error('Failed with gemini-pro:', e.message);
    }
}

run();
