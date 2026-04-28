import vision from '@google-cloud/vision';
import { CONSTANTS } from '../config/constants';
import { padVector, normalizeVector } from '../utils/cosineSimilarity';

const client = new vision.ImageAnnotatorClient();

export interface VisionResult {
  labels: Array<{ name: string; confidence: number }>;
  objects: string[];
  logos: string[];
  text: string;
}

/**
 * Run Vision API annotation on a GCS image path
 */
export async function analyzeImageFromGCS(gcsUri: string): Promise<VisionResult> {
  const request = {
    image: { source: { imageUri: gcsUri } },
    features: [
      { type: 'LABEL_DETECTION' as const, maxResults: 15 },
      { type: 'OBJECT_LOCALIZATION' as const, maxResults: 20 },
      { type: 'LOGO_DETECTION' as const, maxResults: 10 },
      { type: 'TEXT_DETECTION' as const },
    ],
  };

  const [result] = await client.annotateImage(request as any);

  return {
    labels: (result.labelAnnotations || []).map((l: any) => ({
      name: l.description || '',
      confidence: l.score || 0,
    })),
    objects: (result.localizedObjectAnnotations || []).map((o: any) => o.name || ''),
    logos: (result.logoAnnotations || []).map((l: any) => l.description || ''),
    text: result.textAnnotations?.[0]?.description || '',
  };
}

/**
 * Run Vision API annotation on a base64-encoded image
 */
export async function analyzeImageFromBase64(base64: string, mimeType: string): Promise<VisionResult> {
  const request = {
    image: { content: base64 },
    features: [
      { type: 'LABEL_DETECTION' as const, maxResults: 15 },
      { type: 'OBJECT_LOCALIZATION' as const, maxResults: 20 },
      { type: 'LOGO_DETECTION' as const, maxResults: 10 },
      { type: 'TEXT_DETECTION' as const },
    ],
  };

  const [result] = await client.annotateImage(request as any);

  return {
    labels: (result.labelAnnotations || []).map((l: any) => ({
      name: l.description || '',
      confidence: l.score || 0,
    })),
    objects: (result.localizedObjectAnnotations || []).map((o: any) => o.name || ''),
    logos: (result.logoAnnotations || []).map((l: any) => l.description || ''),
    text: result.textAnnotations?.[0]?.description || '',
  };
}

/**
 * Convert Vision API results into a normalized 512-dim embedding vector
 */
export function buildEmbeddingVector(vision: VisionResult): number[] {
  const features: number[] = [];

  // Labels → top-15 confidence scores (weighted 1.5x)
  const labelScores = vision.labels.slice(0, 15).map((l) => l.confidence * 1.5);
  features.push(...labelScores);

  // Objects → one-hot style (20 entries, 1 if present, 0 if not)
  const commonObjects = ['Person', 'Ball', 'Goal', 'Stadium', 'Crowd', 'Jersey', 'Helmet',
    'Racket', 'Bat', 'Net', 'Track', 'Court', 'Field', 'Ring', 'Pool',
    'Bicycle', 'Car', 'Trophy', 'Flag', 'Scoreboard'];
  const objectFeatures = commonObjects.map((obj) => (vision.objects.includes(obj) ? 1.0 : 0.0));
  features.push(...objectFeatures);

  // Logos → presence indicator (10 entries)
  for (let i = 0; i < 10; i++) {
    features.push(vision.logos[i] ? 1.0 : 0.0);
  }

  // Text length indicator (normalized 0-1)
  features.push(Math.min(vision.text.length / 500, 1.0));

  // Pad/truncate to 512 dims then normalize
  const padded = padVector(features, CONSTANTS.EMBEDDING_DIMENSIONS);
  return normalizeVector(padded);
}
