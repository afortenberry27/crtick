/**
 * Sign-in used by onboarding. This is a local stand-in until the Supabase backend lands:
 * the shape mirrors `useAuth()` from the backend work (email + 6-digit code), so swapping it is one file.
 * Any well-formed email and any 6 digits are accepted; nothing leaves the device.
 */
export type Provider = 'apple' | 'google';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

export async function sendEmailCode(email: string): Promise<void> {
  if (!isEmail(email)) throw new Error("That email doesn't look right. Check it and try again.");
  await wait(400);
}

export async function verifyEmailCode(email: string, code: string): Promise<{ email: string }> {
  if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code from the email.');
  await wait(400);
  return { email: email.trim().toLowerCase() };
}

export async function continueWithProvider(_provider: Provider): Promise<{ email: string | null }> {
  await wait(300);
  return { email: null };
}
