import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  type AllowedMimeType,
  type IssueCategoryId,
  type ValidatedAIResponse,
  parseGeminiAnalysisJson,
} from './validation';

const SYSTEM_PROMPT = `You are a civic infrastructure triage assistant for CivicEye AI.
Analyze the provided photograph strictly for visible public infrastructure issues.
Respond ONLY with a valid JSON object matching this exact schema (no markdown fences, no extra prose):
{
  "detectedIssue": "Short title of the visible issue (or 'No clear civic issue detected')",
  "category": "one of: potholes | garbage | streetlights | water_leakage | drainage | other",
  "severity": "one of: Low | Medium | High",
  "confidence": 0.0 to 1.0 number representing visual confidence,
  "explanation": "Concise 1-3 sentence objective description of what is visible and why this severity estimate was chosen. Do NOT claim official engineering certainty."
}

Category mapping:
- potholes: potholes, cracked asphalt, broken speed breakers, damaged roads
- garbage: overflowing bins, illegal dumping, uncollected street waste
- streetlights: broken/bent/dark streetlight poles, damaged lighting fixtures, exposed wiring
- water_leakage: burst water pipes, active valve leaks, clean water spilling on roads
- drainage: clogged storm drains, waterlogging, open manholes, sewage overflow
- other: damaged footpaths, fallen signs, broken public furniture, or unclear/unrelated images

Severity guidance:
- Low: minor cosmetic or small localized issue with low immediate hazard
- Medium: noticeable disruption, hygiene concern, or moderate risk requiring scheduled repair
- High: significant public safety hazard (deep pothole, open manhole, exposed wiring, severe flooding, major pipe burst)`;

export async function analyzeImageWithGemini(params: {
  apiKey: string;
  imageBuffer: Buffer;
  mimeType: AllowedMimeType;
  userHintCategory?: IssueCategoryId;
  modelName?: string;
}): Promise<ValidatedAIResponse> {
  const modelId = params.modelName?.trim() || 'gemini-2.5-flash';
  const genAI = new GoogleGenerativeAI(params.apiKey);
  const model = genAI.getGenerativeModel({
    model: modelId,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  });

  const hintText = params.userHintCategory
    ? `Citizen initially selected category hint: "${params.userHintCategory}". Verify independently from the image; disagree if the photo clearly shows another issue.`
    : 'Determine the most accurate category directly from the photograph.';

  const result = await model.generateContent([
    SYSTEM_PROMPT,
    hintText,
    {
      inlineData: {
        data: params.imageBuffer.toString('base64'),
        mimeType: params.mimeType,
      },
    },
  ]);

  const rawText = result.response.text();
  if (!rawText || rawText.trim().length === 0) {
    throw new Error('Gemini returned an empty response.');
  }

  return parseGeminiAnalysisJson(rawText, modelId);
}
