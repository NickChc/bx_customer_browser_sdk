export interface IdentifyOptions {
  /** The challenge issued by the application's backend for the current action. */
  challengeId: string;
  /** A path on the application's own HTTPS origin, for example /observe. */
  endpoint: string;
  signal?: AbortSignal;
}

export type IdentifyResult =
  { status: 'observed'; eventId: string } | { status: 'unavailable' } | { status: 'cancelled' };

export function identify(options: IdentifyOptions): Promise<IdentifyResult>;
