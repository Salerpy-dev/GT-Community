declare namespace Cloudflare {
  interface Env {
    GT_OWNER_SHA256?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
