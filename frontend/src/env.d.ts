/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly MALWAREBAZAAR_API_KEY?: string;
  readonly UPSTASH_REDIS_REST_URL?: string;
  readonly UPSTASH_REDIS_REST_TOKEN?: string;
  readonly KV_REST_API_URL?: string;
  readonly KV_REST_API_TOKEN?: string;
  readonly VIRUSTOTAL_API?: string;
  readonly GOOGLE_SAFE_BROWSING_API_KEY?: string;
  readonly HYBRID_ANALYSIS_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "punycode/punycode.js" {
  const punycode: { toUnicode(input: string): string };
  export default punycode;
}

// psl 1.15.0 ships declarations but omits them from its export map.
declare module "psl" {
  export const parse: typeof import("../../node_modules/psl/types/index.d.ts").parse;
}
