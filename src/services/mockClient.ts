export class ServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = 'SERVICE_ERROR') {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
  }
}

export interface MockRequestOptions {
  /** Probability [0..1] of simulating a transient network error. Defaults to 0.04 for reads, 0 for writes unless specified. */
  errorRate?: number;
  /** Override latency range in milliseconds. Defaults to 300-900 ms. */
  minMs?: number;
  maxMs?: number;
  /** Force a controlled failure to verify ErrorState UI. */
  forceError?: boolean;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

export async function withMockNetwork<T>(
  operation: () => T | Promise<T>,
  options: MockRequestOptions = {},
): Promise<T> {
  const minMs = options.minMs ?? 300;
  const maxMs = options.maxMs ?? 900;
  const latency = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  await sleep(latency);

  const errorRate = options.errorRate ?? 0;
  if (options.forceError || (errorRate > 0 && Math.random() < errorRate)) {
    throw new ServiceError(
      'Koneksi ke layanan WisataKita sempat terganggu. Silakan coba muat ulang.',
      'TRANSIENT_NETWORK_ERROR',
    );
  }

  return await operation();
}
