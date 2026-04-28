import { GoogleGenerativeAI, Part } from '@google/generative-ai';
import { withRetry } from '../utils/helpers';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export interface GeminiAnalysis {
  teams: string[];
  athletes: string[];
  eventType: string;
  sport: string;
  isBroadcastContent: boolean;
  isOfficialContent: boolean;
  confidenceScore: number;
  contentDescription: string;
}

const SPORTS_ANALYSIS_PROMPT = `
You are an expert sports content analyst. Analyze this sports media image and respond ONLY with valid JSON.

Identify and return:
{
  "teams": ["array of team names visible"],
  "athletes": ["array of athlete names if recognizable"],
  "eventType": "one of: match_highlight, training, press_conference, broadcast_segment, fan_content, advertisement, ceremony, other",
  "sport": "sport name",
  "isBroadcastContent": true/false (official TV/stream broadcast),
  "isOfficialContent": true/false (official organization content vs fan-captured),
  "confidenceScore": 0.0-1.0,
  "contentDescription": "one-sentence description"
}

Return ONLY JSON. No markdown, no explanation.
`;

/**
 * Analyze sports image content using Gemini 1.5 Flash
 */
export async function analyzeImageContext(
  imageBase64: string,
  mimeType: string
): Promise<GeminiAnalysis> {
  return withRetry(async () => {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const imagePart: Part = {
      inlineData: { data: imageBase64, mimeType: mimeType as any },
    };

    const result = await model.generateContent([SPORTS_ANALYSIS_PROMPT, imagePart]);
    const text = result.response.text().trim();

    // Strip markdown fences if present
    const jsonText = text.replace(/^```json\n?/, '').replace(/\n?```$/, '');

    try {
      return JSON.parse(jsonText) as GeminiAnalysis;
    } catch {
      // Return a default safe response if parsing fails
      return {
        teams: [],
        athletes: [],
        eventType: 'other',
        sport: 'unknown',
        isBroadcastContent: false,
        isOfficialContent: false,
        confidenceScore: 0.5,
        contentDescription: 'Sports content (analysis unavailable)',
      };
    }
  }, 3, 1000);
}

/**
 * Analyze a suspected infringing URL/description for context
 */
export async function analyzeThreatContext(
  originalDescription: string,
  suspectedUrl: string
): Promise<{ isThreat: boolean; confidence: number; reasoning: string }> {
  return withRetry(async () => {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
You are a copyright infringement analyst. Given the original content description and a suspected infringing URL, assess if this is likely unauthorized redistribution.

Original content: ${originalDescription}
Suspected URL: ${suspectedUrl}

Respond ONLY with JSON:
{
  "isThreat": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');

    try {
      return JSON.parse(text);
    } catch {
      return { isThreat: false, confidence: 0.5, reasoning: 'Analysis inconclusive' };
    }
  }, 3, 1000);
}
