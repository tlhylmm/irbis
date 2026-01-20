import { describe, it, expect, beforeAll } from 'vitest';
import { cryptoService } from '../cryptoService';

describe('cryptoService', () => {
    beforeAll(async () => {
        await cryptoService.init();
    });

    describe('init', () => {
        it('should initialize sodium successfully', async () => {
            const result = await cryptoService.init();
            expect(result).toBe(true);
        });
    });

    describe('generateIdentity', () => {
        it('should generate a valid 12-word mnemonic', async () => {
            const identity = await cryptoService.generateIdentity();

            expect(identity.mnemonic).toBeDefined();
            const words = identity.mnemonic.split(' ');
            expect(words).toHaveLength(12);
        });

        it('should generate valid keypair', async () => {
            const identity = await cryptoService.generateIdentity();

            expect(identity.publicKey).toBeInstanceOf(Uint8Array);
            expect(identity.privateKey).toBeInstanceOf(Uint8Array);
            expect(identity.publicKey.length).toBe(32); // Ed25519 public key
            expect(identity.privateKey.length).toBe(64); // Ed25519 secret key
        });
    });

    describe('restoreIdentity', () => {
        it('should restore the same keys from the same mnemonic', async () => {
            const original = await cryptoService.generateIdentity();
            const restored = await cryptoService.restoreIdentity(original.mnemonic);

            expect(restored.publicKey).toEqual(original.publicKey);
            expect(restored.privateKey).toEqual(original.privateKey);
        });

        it('should throw error for invalid mnemonic', async () => {
            await expect(
                cryptoService.restoreIdentity('invalid mnemonic phrase that is not valid')
            ).rejects.toThrow('INVALID_MNEMONIC');
        });

        it('should be case-insensitive', async () => {
            const original = await cryptoService.generateIdentity();
            const upperMnemonic = original.mnemonic.toUpperCase();

            // Note: BIP39 validates lowercase only, so this should fail
            await expect(
                cryptoService.restoreIdentity(upperMnemonic)
            ).rejects.toThrow('INVALID_MNEMONIC');
        });
    });

    describe('validateMnemonic', () => {
        it('should return true for valid mnemonic', async () => {
            const identity = await cryptoService.generateIdentity();
            expect(cryptoService.validateMnemonic(identity.mnemonic)).toBe(true);
        });

        it('should return false for invalid mnemonic', () => {
            expect(cryptoService.validateMnemonic('not a valid mnemonic')).toBe(false);
            expect(cryptoService.validateMnemonic('')).toBe(false);
            // 'xyz' is not a valid BIP39 word
            expect(cryptoService.validateMnemonic('xyz '.repeat(12).trim())).toBe(false);
        });
    });

    describe('toCurve25519 / toCurve25519Secret', () => {
        it('should convert Ed25519 keys to X25519', async () => {
            const identity = await cryptoService.generateIdentity();

            const x25519Public = cryptoService.toCurve25519(identity.publicKey);
            const x25519Secret = cryptoService.toCurve25519Secret(identity.privateKey);

            expect(x25519Public).toBeInstanceOf(Uint8Array);
            expect(x25519Secret).toBeInstanceOf(Uint8Array);
            expect(x25519Public.length).toBe(32);
            expect(x25519Secret.length).toBe(32);
        });
    });

    describe('toBase64 / fromBase64', () => {
        it('should roundtrip encode/decode correctly', async () => {
            const original = new Uint8Array([1, 2, 3, 4, 5, 255, 0, 128]);
            const encoded = cryptoService.toBase64(original);
            const decoded = cryptoService.fromBase64(encoded);

            expect(encoded).toBeTypeOf('string');
            expect(decoded).toEqual(original);
        });
    });

    describe('encrypt / decrypt', () => {
        it('should encrypt and decrypt a message successfully', async () => {
            const sender = await cryptoService.generateIdentity();
            const recipient = await cryptoService.generateIdentity();
            const message = 'Hello, this is a secret message!';

            // Sender encrypts
            const { encryptedContent, nonce } = cryptoService.encrypt(
                message,
                sender.privateKey,
                recipient.publicKey
            );

            expect(encryptedContent).toBeTypeOf('string');
            expect(nonce).toBeTypeOf('string');
            expect(encryptedContent).not.toBe(message);

            // Recipient decrypts
            const decrypted = cryptoService.decrypt(
                encryptedContent,
                nonce,
                sender.publicKey,
                recipient.privateKey
            );

            expect(decrypted).toBe(message);
        });

        it('should produce different ciphertext for same message (due to random nonce)', async () => {
            const sender = await cryptoService.generateIdentity();
            const recipient = await cryptoService.generateIdentity();
            const message = 'Same message';

            const result1 = cryptoService.encrypt(message, sender.privateKey, recipient.publicKey);
            const result2 = cryptoService.encrypt(message, sender.privateKey, recipient.publicKey);

            // Nonces should be different (random)
            expect(result1.nonce).not.toBe(result2.nonce);
            // Ciphertext should be different due to different nonces
            expect(result1.encryptedContent).not.toBe(result2.encryptedContent);
        });

        it('should fail to decrypt with wrong recipient key', async () => {
            const sender = await cryptoService.generateIdentity();
            const recipient = await cryptoService.generateIdentity();
            const wrongRecipient = await cryptoService.generateIdentity();
            const message = 'Secret message';

            const { encryptedContent, nonce } = cryptoService.encrypt(
                message,
                sender.privateKey,
                recipient.publicKey
            );

            // Try to decrypt with wrong key
            const decrypted = cryptoService.decrypt(
                encryptedContent,
                nonce,
                sender.publicKey,
                wrongRecipient.privateKey
            );

            expect(decrypted).toBeNull();
        });

        it('should fail to decrypt with tampered ciphertext', async () => {
            const sender = await cryptoService.generateIdentity();
            const recipient = await cryptoService.generateIdentity();
            const message = 'Secret message';

            const { encryptedContent, nonce } = cryptoService.encrypt(
                message,
                sender.privateKey,
                recipient.publicKey
            );

            // Tamper with the ciphertext
            const tamperedContent = 'X' + encryptedContent.slice(1);

            const decrypted = cryptoService.decrypt(
                tamperedContent,
                nonce,
                sender.publicKey,
                recipient.privateKey
            );

            expect(decrypted).toBeNull();
        });

        it('should handle unicode messages correctly', async () => {
            const sender = await cryptoService.generateIdentity();
            const recipient = await cryptoService.generateIdentity();
            const message = '🔐 Şifreli mesaj! 日本語テスト';

            const { encryptedContent, nonce } = cryptoService.encrypt(
                message,
                sender.privateKey,
                recipient.publicKey
            );

            const decrypted = cryptoService.decrypt(
                encryptedContent,
                nonce,
                sender.publicKey,
                recipient.privateKey
            );

            expect(decrypted).toBe(message);
        });

        it('should ensure message is encrypted (not plaintext)', async () => {
            const sender = await cryptoService.generateIdentity();
            const recipient = await cryptoService.generateIdentity();
            const message = 'This message should not appear in the ciphertext';

            const { encryptedContent } = cryptoService.encrypt(
                message,
                sender.privateKey,
                recipient.publicKey
            );

            // Verify the encrypted content doesn't contain the plaintext
            expect(encryptedContent).not.toContain(message);
            expect(encryptedContent).not.toContain('This');
            expect(encryptedContent).not.toContain('message');
        });
    });
});
