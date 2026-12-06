// PLACEHOLDER for future Stripe billing. See README.md in this folder.
// Until billing exists, every client is allowed to generate content.
import "server-only";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function canGenerate(clientId: string): Promise<boolean> {
  return true;
}
