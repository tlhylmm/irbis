import _sodium from 'libsodium-wrappers';

let sodium;

export const cryptoService = {
    // Initialize sodium - must be called before anything else
    init: async () => {
        if (!sodium) {
            await _sodium.ready;
            sodium = _sodium;
        }
        return true;
    },

    // Generate Ed25519 Keypair (Identity)
    generateKeyPair: () => {
        return sodium.crypto_sign_keypair();
    },

    // Convert Ed25519 Public Key to X25519 (for encryption)
    toCurve25519: (ed25519PublicKey) => {
        try {
            return sodium.crypto_sign_ed25519_pk_to_curve25519(ed25519PublicKey);
        } catch (e) {
            console.error("Key conversion failed", e);
            return null;
        }
    },

    // Convert Ed25519 Secret Key to X25519 (for decryption)
    toCurve25519Secret: (ed25519SecretKey) => {
        try {
            return sodium.crypto_sign_ed25519_sk_to_curve25519(ed25519SecretKey);
        } catch (e) {
            console.error("Secret key conversion failed", e);
            return null;
        }
    },

    // Utils: Uint8Array <-> Base64
    toBase64: (uint8Array) => {
        return sodium.to_base64(uint8Array, sodium.base64_variants.ORIGINAL);
    },

    fromBase64: (base64String) => {
        return sodium.from_base64(base64String, sodium.base64_variants.ORIGINAL);
    },

    // Encrypt Message
    // derived from: crypto_box_easy(message, nonce, recipient_x25519, sender_x25519_secret)
    // We need:
    // 1. My Private Key (Ed25519) -> Convert to X25519
    // 2. Recipient Public Key (Ed25519) -> Convert to X25519
    encrypt: (message, myPrivateEdKey, recipientPublicEdKey) => {
        const mySecretX = cryptoService.toCurve25519Secret(myPrivateEdKey);
        const peerPublicX = cryptoService.toCurve25519(recipientPublicEdKey);

        const nonce = sodium.randombytes_buf(sodium.crypto_box_NONCEBYTES);
        const ciphertext = sodium.crypto_box_easy(message, nonce, peerPublicX, mySecretX);

        return {
            encryptedContent: cryptoService.toBase64(ciphertext),
            nonce: cryptoService.toBase64(nonce)
        };
    },

    // Decrypt Message
    decrypt: (encryptedContentBase64, nonceBase64, senderPublicEdKey, myPrivateEdKey) => {
        const ciphertext = cryptoService.fromBase64(encryptedContentBase64);
        const nonce = cryptoService.fromBase64(nonceBase64);

        const peerPublicX = cryptoService.toCurve25519(senderPublicEdKey);
        const mySecretX = cryptoService.toCurve25519Secret(myPrivateEdKey);

        try {
            const decrypted = sodium.crypto_box_open_easy(ciphertext, nonce, peerPublicX, mySecretX);
            return sodium.to_string(decrypted);
        } catch (e) {
            console.error("Decryption failed", e);
            return null;
        }
    }
};
