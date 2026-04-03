/**
 * Wrapper around fetch() that adds timeout support via AbortController.
 * Shared by blockscout.ts and provider.ts to avoid duplicating timeout logic.
 */
export async function fetchWithTimeout(
  url: string,
  options?: RequestInit & { timeout?: number },
): Promise<Response> {
  const { timeout = 5000, ...fetchOptions } = options ?? {};
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...fetchOptions, signal: controller.signal });
    return response;
  } catch (error) {
    if ((error instanceof DOMException || error instanceof Error) && (error as { name?: string }).name === 'AbortError') {
      throw new Error(`Request timed out after ${timeout}ms`, { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
