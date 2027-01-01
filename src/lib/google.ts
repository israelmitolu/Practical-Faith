import { HOME } from "./home";
import { GOOGLE_CLIENT_ID } from "./sync/config";

/*
 * Signing in with Google straight from the app's own address. Going through Supabase would
 * have Google say "to continue to" Supabase's address, which nobody recognises. Google sends
 * back a token that says who they are, and Supabase checks it.
 */

/** What we sent them off with, to be sure that what comes back is the answer to it. */
const PENDING_KEY = "google_sign_in";

const random = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\W/g, "");

const sha256 = async (text: string) => {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

/** Google only answers to addresses it's been told about, so previews go the other way. */
export const canAskGoogle = () => location.origin === HOME && GOOGLE_CLIENT_ID !== "";

export const askGoogle = async () => {
  const [state, nonce] = [random(), random()];
  const hashed = await sha256(nonce);
  localStorage.setItem(PENDING_KEY, JSON.stringify({ state, nonce }));
  const query = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${HOME}/`,
    response_type: "id_token",
    scope: "openid email profile",
    state,
    nonce: hashed,
  });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
};

/** What Google said, or null if this isn't someone coming back from it. */
export type Answer = { token: string; nonce: string } | "failed" | null;

/** `pending` is what was kept when they left. */
export const readAnswer = (hash: string, pending: string | null): Answer => {
  const params = new URLSearchParams(hash.slice(1));
  const token = params.get("id_token");
  if (!params.has("state") || (!token && !params.has("error"))) return null;
  try {
    const { state, nonce } = JSON.parse(pending ?? "null");
    // Otherwise a link someone sends could sign them in to that person's account.
    return token && state && nonce && params.get("state") === state ? { token, nonce } : "failed";
  } catch {
    return "failed";
  }
};

/** Takes the answer out of the address, before anything else can read or keep it. */
const takeAnswer = (): Answer => {
  if (typeof window === "undefined") return null;
  try {
    const answer = readAnswer(location.hash, localStorage.getItem(PENDING_KEY));
    if (!answer) return null;
    history.replaceState(history.state, "", location.pathname);
    localStorage.removeItem(PENDING_KEY);
    return answer;
  } catch {
    return null;
  }
};

/** From when the app opened. */
export const googleAnswer = takeAnswer();
