export const formatClientErrorMessage = (err: unknown): string => {
  if (!err) return 'StyleAI encountered an issue. Please try again.';

  const errStr =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? err.message
      : typeof err === 'object'
      ? JSON.stringify(err)
      : String(err);

  const lower = errStr.toLowerCase();

  if (errStr.includes('413') || lower.includes('payload too large') || lower.includes('too large')) {
    return 'The uploaded image is too large to process. Please try a smaller photo (under 10 MB).';
  }

  if (errStr.includes('401') || lower.includes('authentication required') || lower.includes('session expired')) {
    return 'Your session has expired. Please sign in again to continue using StyleAI.';
  }

  if (
    errStr.includes('503') ||
    errStr.includes('UNAVAILABLE') ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded')
  ) {
    return 'The AI styling service is temporarily busy. Your selections and previous results are preserved—please try again in a moment.';
  }

  if (
    errStr.includes('429') ||
    errStr.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit')
  ) {
    return 'StyleAI has temporarily reached its AI usage limit. Please wait a moment and try again.';
  }

  if (errStr.includes('ApiError:') || errStr.includes('{"error":')) {
    return 'The AI styling service encountered a temporary error. Please try again in a moment.';
  }

  if (
    lower.includes('aborterror') ||
    lower.includes('timed out') ||
    lower.includes('timeout')
  ) {
    return 'This styling request took too long. Please try again; your previous results are preserved.';
  }

  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Unable to reach the StyleAI server. Please check your connection and try again.';
  }

  return errStr || 'An error occurred while processing your request. Please try again.';
};

export async function safeParseJsonResponse<T = Record<string, unknown>>(
  response: Response
): Promise<{ data: T | null; errorMessage: string | null }> {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      const data = (await response.json()) as T;
      return { data, errorMessage: null };
    } catch {
      return {
        data: null,
        errorMessage: 'Received an unreadable response from the server. Please try again.',
      };
    }
  }

  if (response.status === 413) {
    return {
      data: null,
      errorMessage: 'The uploaded image is too large to process. Please try a smaller photo.',
    };
  }

  return {
    data: null,
    errorMessage: `Server returned an unexpected error (HTTP ${response.status}). Please try again.`,
  };
}
