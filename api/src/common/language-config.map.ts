export interface LanguageConfig {
  code: string;
  dictateCode: string;
  bulbulCode: string;
  speaker: string;
  displayName: string;
}

export const SUPPORTED_LANGUAGES: Record<string, LanguageConfig> = {
  'hi-IN': {
    code: 'hi-IN',
    dictateCode: 'hi-IN',
    bulbulCode: 'hi-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Hindi / Hinglish',
  },
  'ta-IN': {
    code: 'ta-IN',
    dictateCode: 'ta-IN',
    bulbulCode: 'ta-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Tamil',
  },
  'te-IN': {
    code: 'te-IN',
    dictateCode: 'te-IN',
    bulbulCode: 'te-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Telugu',
  },
  'kn-IN': {
    code: 'kn-IN',
    dictateCode: 'kn-IN',
    bulbulCode: 'kn-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Kannada',
  },
  'ml-IN': {
    code: 'ml-IN',
    dictateCode: 'ml-IN',
    bulbulCode: 'ml-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Malayalam',
  },
  'bn-IN': {
    code: 'bn-IN',
    dictateCode: 'bn-IN',
    bulbulCode: 'bn-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Bengali',
  },
  'mr-IN': {
    code: 'mr-IN',
    dictateCode: 'mr-IN',
    bulbulCode: 'mr-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Marathi',
  },
  'gu-IN': {
    code: 'gu-IN',
    dictateCode: 'gu-IN',
    bulbulCode: 'gu-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Gujarati',
  },
  'or-IN': {
    code: 'or-IN',
    dictateCode: 'or-IN',
    bulbulCode: 'od-IN', // Bulbul TTS uses od-IN while Dictate uses or-IN
    speaker: 'aparna_hi_customer',
    displayName: 'Odia',
  },
  'pa-IN': {
    code: 'pa-IN',
    dictateCode: 'pa-IN',
    bulbulCode: 'pa-IN',
    speaker: 'aparna_hi_customer',
    displayName: 'Punjabi',
  },
};

export function getLanguageConfig(langCode?: string | null): LanguageConfig {
  if (!langCode) return SUPPORTED_LANGUAGES['hi-IN'];
  if (langCode === 'od-IN') return SUPPORTED_LANGUAGES['or-IN'];
  return SUPPORTED_LANGUAGES[langCode] ?? SUPPORTED_LANGUAGES['hi-IN'];
}

export function getLocalizedFallbackSummary(
  brandName: string,
  lawCode: string,
  langCode?: string | null,
): string {
  const code = getLanguageConfig(langCode).code;
  if (code === 'hi-IN') {
    return `Aapka ${brandName} ke khilaf legal email ${lawCode} ke under ready hai. Unhe 48 ghante mein reply karna hoga — neeche Open in Gmail Web dabakar abhi bhej dijiye.`;
  }
  return `Your ${brandName} legal escalation is ready under ${lawCode}. They must reply within 48 hours — tap Open in Gmail Web below to send it now.`;
}
