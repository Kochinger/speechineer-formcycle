import type { SdkLanguage } from '@speechineer/js';

/**
 * Options for the formcycle adapter.
 * Demo: `apiKey` + `account`. Production (AP 9): `token` from a token server.
 */
export interface InitOptions {
  /** Unsigned workspace API key, development only. */
  apiKey?: string;
  /** Signed token, or a function that fetches one per session. Takes precedence over `apiKey`. */
  token?: string | (() => string | Promise<string>);
  /** End user / desk the sessions are attributed to. A string becomes `{ key }`. */
  account?: string | { key: string; pseudonym?: string };
  /** Language of the generated field prompts and of the SDK's user messages. */
  language?: SdkLanguage;
}

export function init(options: InitOptions): void {
  // AP 0–4: Scanner → Schema-Mapper → Sitzung → Filler (see docs/entwicklungsplan.md)
  void options;
}
