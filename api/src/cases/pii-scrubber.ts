/**
 * Scrubs accidental sensitive PII (16-digit card numbers, 12-digit Aadhaar,
 * and 4-6 digit OTPs) before persisting to DB or sending to LLM/Prism.
 */
export function scrubPii(text: string): string {
  return text
    .replace(/\b(?:\d[ -]*?){16}\b/g, '[CARD_REDACTED]')
    .replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, '[AADHAAR_REDACTED]')
    .replace(/\b(?:otp|pin)\s*(?:is|:|-)?\s*\d{4,6}\b/gi, '[OTP_REDACTED]');
}
