import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";

function getSecretEncryptionKey(): Buffer {
  const secretEncryptionKey = useRuntimeConfig().secret.encryptionKey;
  if (!secretEncryptionKey) {
    throw new Error("NUXT_SECRET_ENCRYPTION_KEY is not set");
  }
  if (secretEncryptionKey.length !== 64) {
    throw new Error("NUXT_SECRET_ENCRYPTION_KEY must be 64 hex characters (32 bytes)");
  }
  return Buffer.from(secretEncryptionKey, "hex");
}

/**
 * Encrypts a plaintext string using AES-256-GCM
 * @param plaintext - The string to encrypt
 * @returns Encrypted string in format: iv:authTag:encrypted
 */
export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(
    ALGORITHM,
    getSecretEncryptionKey(),
    iv,
  );

  let encrypted = cipher.update(plaintext, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:encrypted
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

/**
 * Decrypts an encrypted string using AES-256-GCM
 * @param encrypted - The encrypted string in format: iv:authTag:encrypted
 * @returns Decrypted plaintext string
 */
export function decryptSecret(encrypted: string): string {
  const [ivHex, authTagHex, encryptedHex] = encrypted.split(":");

  if (!ivHex || !authTagHex || !encryptedHex) {
    throw new Error("Invalid encrypted format");
  }

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getSecretEncryptionKey(),
    Buffer.from(ivHex, "hex"),
  );

  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

  let decrypted = decipher.update(encryptedHex, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}
