interface ImportMetaEnv {
  readonly PUBLIC_NEWSLETTER_FORM_ENDPOINT?: string;
  readonly PUBLIC_GA4_MEASUREMENT_ID?: string;
  readonly PUBLIC_LINKEDIN_PARTNER_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
