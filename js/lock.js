// The password of the gift drawer. This code is public, so the word itself is not written here or anywhere else in the project:
// only a scrambled form of it, which can tell whether a typed word is the right one. Capital letters and spaces around it do not matter.
const SALT = '232969027feece6108e21d2df6af252c', LOCK = '4a844943a2927178eb27f960d283090b95f58ca84fbecf29281c3d9b5d56e125', TURNS = 300000;

const bytes = (hex) => Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16)), hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
export async function opens(typed) {
  const word = typed.trim().normalize('NFC').toLowerCase(); if (!word) return false; const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(SALT), iterations: TURNS }, raw, 256)) === LOCK;
}
