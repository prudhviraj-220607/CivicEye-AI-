import { httpsCallable } from 'firebase/functions';
import { AI_DISCLAIMER } from '../lib/constants';
import { assertFirebaseConfigured, functions } from '../lib/firebase';
import type { AIAnalysisResult, IssueCategoryId, SeverityLevel } from '../types';

interface AnalyzeIssueRequest {
  imageBase64: string;
  mimeType: string;
  userHintCategory?: IssueCategoryId;
}

interface AnalyzeIssueResponse {
  detectedIssue: string;
  category: IssueCategoryId;
  severity: SeverityLevel;
  confidence?: number;
  explanation: string;
  disclaimer?: string;
  analyzedAt?: string;
  model?: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      if (commaIndex === -1) {
        reject(new Error('Failed to encode image for AI analysis.'));
        return;
      }
      resolve(result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Sends the uploaded image to the secure server-side Firebase Cloud Function (`analyzeCivicIssue`),
 * which calls the Google Gemini API using a server-only secret key.
 * Never calls Gemini directly from the browser and never invents fake AI results.
 */
export async function analyzeIssueImage(
  file: File,
  userHintCategory?: IssueCategoryId
): Promise<AIAnalysisResult> {
  assertFirebaseConfigured();
  const imageBase64 = await fileToBase64(file);

  const callable = httpsCallable<AnalyzeIssueRequest, AnalyzeIssueResponse>(
    functions!,
    'analyzeCivicIssue'
  );

  const response = await callable({
    imageBase64,
    mimeType: file.type,
    userHintCategory,
  });

  const data = response.data;
  if (!data || !data.category || !data.severity || !data.explanation) {
    throw new Error('AI service returned an incomplete response. Please try again or classify manually.');
  }

  return {
    detectedIssue: data.detectedIssue || 'Civic infrastructure issue',
    category: data.category,
    severity: data.severity,
    confidence: typeof data.confidence === 'number' ? data.confidence : undefined,
    explanation: data.explanation,
    disclaimer: data.disclaimer || AI_DISCLAIMER,
    analyzedAt: data.analyzedAt || new Date().toISOString(),
    model: data.model,
  };
}
