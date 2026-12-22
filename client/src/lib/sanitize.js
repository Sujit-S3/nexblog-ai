import DOMPurify from 'dompurify';
/** Sanitize stored post HTML before rendering (stored-XSS protection). */
export const sanitizeHtml = (html) => DOMPurify.sanitize(html || '', { USE_PROFILES: { html: true } });
