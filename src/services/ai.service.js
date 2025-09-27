import OpenAI from 'openai';
import { logger } from '../utils/logger.js';
import { config } from 'dotenv';
config();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// verifyCases(name, context, candidates) => returns array of {title,url,type,confidence}
export async function verifyCases(name, context, candidates) {
    if (!candidates || candidates.length === 0) return [];
    logger.info(`🤖 Verifying ${candidates.length} candidates for ${name} with LLM...`);

    const promptParts = candidates.map((c, i) => `Result ${i + 1}:
Title: ${c.title}
Snippet: ${c.snippet}
URL: ${c.link}
`);

    const prompt = `SYSTEM:
You are a professional legal investigator specialized in India. Given the name: ${name} and context: ${context.city || ''} ${context.dob || ''}, classify each search result.

USER:
For each of the following search results, answer:
1) Does it refer to the same person? (yes/no)
2) Does it indicate a Fraud Case or Legal Case? Only tag if clearly indicated.
3) Provide 1-2 sentences as evidence, quoting the snippet/title.
Return only valid JSON in this schema:

[
  {
    "title": "<result title>",
    "url": "<result url>",
    "same_person": true|false,
    "type": "Fraud Case"|"Legal Case"|null,
    "evidence": "<quoted snippet or title>",
    "confidence": 0.0-1.0
  }
]

Results:
${promptParts.join('\n')}`;

    function sanitizeLLMResponse(text) {
        return text
            .replace(/```json/gi, '')
            .replace(/```/gi, '')
            .trim();
    }

    try {
        const resp = await client.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 800
        });

        logger.info('✅ LLM response received.', resp);

        const text = resp.choices?.[0]?.message?.content || '[]';
        const sanitized = sanitizeLLMResponse(text);

        logger.info(`📤 LLM raw response: ${text.substring(0, 150)}...`);
        try {
            const parsed = JSON.parse(sanitized);
            logger.info(`✅ Parsed ${parsed.length} verified cases from LLM.`);
            return parsed.map(p => ({ title: p.title, url: p.url, type: p.type, confidence: p.confidence || 0.9 }));
        } catch (err) {
            logger.warn('AI verifier returned non-JSON, falling back to empty', err.message);
            return [];
        }
    } catch (err) {
        logger.error('AI verifier failed', err);
        return [];
    }
}