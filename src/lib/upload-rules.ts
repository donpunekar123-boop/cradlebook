// Shared by client inputs and server checks (src/lib/uploads.ts).
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;
export const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";
export const ACCEPT_PHOTOS = "image/jpeg,image/png,image/webp";
/** Where the browser puts files on Vercel before a form's server action takes them in. */
export const INCOMING_PREFIX = "incoming/";
/** Hidden form field carrying direct-uploaded files for a file input named `field`. */
export const blobField = (field: string) => `${field}__blob`;
