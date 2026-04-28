import axios from 'axios';
import { listAllAssetsForOrg, createThreat, updateAsset, incrementAssetThreatCount } from './firestoreService';
import { analyzeImageFromBase64, buildEmbeddingVector } from './visionService';
import { cosineSimilarity } from '../utils/cosineSimilarity';
import { CONSTANTS } from '../config/constants';
import { ThreatPlatform } from '../types';

/**
 * Search YouTube for potentially infringing content
 */
export async function crawlYouTube(
  keywords: string[],
  maxResults = 10
): Promise<Array<{ url: string; videoId: string; title: string; thumbnailUrl: string }>> {
  if (!process.env.YOUTUBE_API_KEY) return [];

  try {
    const query = keywords.slice(0, 5).join(' ');
    const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
      params: {
        key: process.env.YOUTUBE_API_KEY,
        q: query,
        part: 'snippet',
        type: 'video',
        maxResults,
        order: 'relevance',
      },
      timeout: 10000,
    });

    return (response.data.items || []).map((item: any) => ({
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      videoId: item.id.videoId,
      title: item.snippet.title,
      thumbnailUrl: item.snippet.thumbnails?.high?.url || '',
    }));
  } catch (err) {
    console.error('[CrawlYouTube] Error:', err);
    return [];
  }
}

/**
 * Search web using Google Custom Search
 */
export async function crawlWeb(
  keywords: string[],
  maxResults = 10
): Promise<Array<{ url: string; title: string; snippet: string }>> {
  if (!process.env.CUSTOM_SEARCH_API_KEY || !process.env.CUSTOM_SEARCH_ENGINE_ID) return [];

  try {
    const query = keywords.slice(0, 5).join(' ');
    const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
      params: {
        key: process.env.CUSTOM_SEARCH_API_KEY,
        cx: process.env.CUSTOM_SEARCH_ENGINE_ID,
        q: query,
        num: Math.min(maxResults, 10),
      },
      timeout: 10000,
    });

    return (response.data.items || []).map((item: any) => ({
      url: item.link,
      title: item.title,
      snippet: item.snippet,
    }));
  } catch (err) {
    console.error('[CrawlWeb] Error:', err);
    return [];
  }
}

/**
 * Main threat detection pipeline for an organization's assets
 */
export async function runThreatDetection(orgId: string): Promise<{ threatsFound: number }> {
  const assets = await listAllAssetsForOrg(orgId);
  if (assets.length === 0) return { threatsFound: 0 };

  let threatsFound = 0;

  for (const asset of assets) {
    if (!asset.embedding || asset.embedding.length === 0) continue;

    // Build search keywords from asset metadata
    const keywords = [
      ...(asset.metadata.detectedLogos || []),
      ...(asset.metadata.detectedLabels?.slice(0, 3) || []),
      ...(asset.metadata.geminiAnalysis?.teams || []),
      asset.metadata.geminiAnalysis?.eventType || '',
    ].filter(Boolean);

    if (keywords.length === 0) continue;

    // Crawl YouTube
    const ytResults = await crawlYouTube(keywords, 5);
    for (const result of ytResults) {
      if (!result.thumbnailUrl) continue;
      try {
        const imgRes = await axios.get(result.thumbnailUrl, { responseType: 'arraybuffer', timeout: 5000 });
        const base64 = Buffer.from(imgRes.data).toString('base64');
        const visionResult = await analyzeImageFromBase64(base64, 'image/jpeg');
        const incomingVector = buildEmbeddingVector(visionResult);
        const similarity = cosineSimilarity(asset.embedding, incomingVector);

        if (similarity >= CONSTANTS.SIMILARITY_THRESHOLD) {
          await createThreat({
            assetId: asset.id,
            orgId,
            detectedUrl: result.url,
            platform: 'youtube' as ThreatPlatform,
            platformContentId: result.videoId,
            thumbnailUrl: result.thumbnailUrl,
            cosineSimilarity: similarity,
            matchedFeatures: keywords,
            status: 'pending_review',
            notes: `Auto-detected by crawler. Title: ${result.title}`,
          });
          await incrementAssetThreatCount(asset.id);
          await updateAsset(asset.id, { status: 'flagged' });
          threatsFound++;
        }
      } catch (_) { /* skip individual failures */ }
    }

    // Update last crawled timestamp
    await updateAsset(asset.id, { lastCrawledAt: new Date() as any });
  }

  return { threatsFound };
}
