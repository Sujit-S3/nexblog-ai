// Single place for the public contact email shown on the Privacy Policy,
// Terms of Service, and Data Deletion pages (and used for Meta app review).
//
// TODO(owner): set VITE_CONTACT_EMAIL in the client deployment environment
// (or replace the placeholder below) with a real, monitored inbox before
// switching the Meta app to Live. The placeholder is intentionally obvious
// so it is never mistaken for a real address.
export const APP_CONTACT_EMAIL =
  import.meta.env.VITE_CONTACT_EMAIL || 'contact@nexblog.example.com';

export const LEGAL_EFFECTIVE_DATE = '22 December 2026';
