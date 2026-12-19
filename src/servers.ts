// A phone can follow more than one Bambuddy server. The app tells them apart
// with a server_key (a UUID); "" is the phone's original server, from before
// there could be more than one.

const SERVER_KEY = /^[A-Za-z0-9-]{1,64}$/;

export const isServerKey = (s: string) => SERVER_KEY.test(s);

/** POST /v1/poll-credentials body. */
export interface PollCredentialsBody {
  relay_token?: string;
  server_url?: string;
  api_key?: string;
  /** Absent or "" for the original server. */
  server_key?: string;
}

/** What a poll-credentials request asks for: poll a server with this key, or stop polling it (server null). */
export interface PollCredentials {
  serverKey: string;
  server: { url: string; apiKey: string } | null;
}

export function pollCredentials(body: PollCredentialsBody): PollCredentials | { error: string } {
  const serverKey = body.server_key ?? "";
  if (typeof serverKey !== "string" || (serverKey !== "" && !isServerKey(serverKey))) return { error: "bad server_key" };
  if (!body.server_url || !body.api_key) return { serverKey, server: null };
  let server: URL;
  try {
    server = new URL(body.server_url);
  } catch {
    return { error: "bad server_url" };
  }
  if (server.protocol !== "https:") return { error: "Bambuddy must be reachable over https for background updates" };
  return { serverKey, server: { url: server.origin + server.pathname.replace(/\/?$/, "/"), apiKey: body.api_key } };
}

/** POST /v1/hook/<relay_token>[/<server_key>]: whose webhook a path is (server_key "" for the key-less form), or null if it isn't one. */
export function hookTarget(parts: string[]): { relayToken: string; serverKey: string } | { error: string } | null {
  if (parts[0] !== "v1" || parts[1] !== "hook" || !parts[2] || parts.length > 4) return null;
  const serverKey = parts[3] ?? "";
  if (serverKey && !isServerKey(serverKey)) return { error: "bad server_key" };
  return { relayToken: parts[2], serverKey };
}
