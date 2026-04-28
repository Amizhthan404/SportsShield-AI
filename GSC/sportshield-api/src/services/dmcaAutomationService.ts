import { Threat, DMCAWorkflow } from '../types';
import { getThreat } from './firestoreService';

const DMCA_TEMPLATE = `
DIGITAL MILLENNIUM COPYRIGHT ACT (DMCA) TAKEDOWN NOTICE

Date: {{DATE}}
To: {{PLATFORM}} Copyright / DMCA Team
From: {{SENDER_NAME}} ({{SENDER_EMAIL}})

IDENTIFICATION OF COPYRIGHTED WORK:
The copyrighted work in question is sports media content owned by {{SENDER_NAME}}.
Content description: {{CONTENT_DESCRIPTION}}
Original content ID: {{ASSET_ID}}

IDENTIFICATION OF INFRINGING MATERIAL:
The following URL contains content that infringes upon our copyright:
URL: {{INFRINGING_URL}}
Platform: {{PLATFORM}}
Content ID on platform: {{PLATFORM_CONTENT_ID}}

STATEMENT OF GOOD FAITH:
I have a good faith belief that the use of the described material in the manner complained of is not authorized by the copyright owner, its agent, or the law.

STATEMENT OF ACCURACY:
The information in this notification is accurate, and under penalty of perjury, I am authorized to act on behalf of the copyright owner.

CONTACT INFORMATION:
Name: {{SENDER_NAME}}
Email: {{SENDER_EMAIL}}
Organization: {{ORG_NAME}}

Please remove or disable access to the infringing content immediately.

Sincerely,
{{SENDER_NAME}}
{{SENDER_EMAIL}}
{{DATE}}
`;

export function generateDMCANotice(params: {
  threat: Threat;
  assetId: string;
  orgName: string;
  senderName: string;
  contactEmail: string;
  contentDescription?: string;
}): string {
  const { threat, assetId, orgName, senderName, contactEmail, contentDescription } = params;
  const now = new Date().toISOString().split('T')[0];

  return DMCA_TEMPLATE
    .replace(/{{DATE}}/g, now)
    .replace(/{{PLATFORM}}/g, threat.platform.toUpperCase())
    .replace(/{{SENDER_NAME}}/g, senderName)
    .replace(/{{SENDER_EMAIL}}/g, contactEmail)
    .replace(/{{ORG_NAME}}/g, orgName)
    .replace(/{{ASSET_ID}}/g, assetId)
    .replace(/{{INFRINGING_URL}}/g, threat.detectedUrl)
    .replace(/{{PLATFORM_CONTENT_ID}}/g, threat.platformContentId || 'N/A')
    .replace(/{{CONTENT_DESCRIPTION}}/g, contentDescription || 'Official sports broadcast content')
    .trim();
}

export function getDMCAContactEmail(platform: string): string {
  const contacts: Record<string, string> = {
    youtube: 'copyright@youtube.com',
    twitter: 'copyright@twitter.com',
    tiktok: 'legal@tiktok.com',
    instagram: 'ip@meta.com',
    facebook: 'ip@meta.com',
    web: 'dmca@example.com',
    other: 'dmca@example.com',
  };
  return contacts[platform] || 'dmca@example.com';
}
