import { get, set, del, clear } from 'idb-keyval';

// Key constants
const PRIVATE_KEY = 'irbis_priv_key';
const PUBLIC_KEY = 'irbis_pub_key';
const USERNAME_KEY = 'irbis_username';
const CONTACTS_KEY = 'irbis_contacts';

export const storageService = {
    // --- Auth & Identity ---
    saveIdentity: async (username, keyPair) => {
        // We store the keys as Uint8Arrays directly (idb-keyval handles binary)
        // or we can store them as base64 strings if we prefer easier debugging.
        // Let's store as objects to keep it clean.
        await set(USERNAME_KEY, username);
        await set(PUBLIC_KEY, keyPair.publicKey);
        await set(PRIVATE_KEY, keyPair.privateKey);
    },

    getIdentity: async () => {
        const username = await get(USERNAME_KEY);
        const publicKey = await get(PUBLIC_KEY);
        const privateKey = await get(PRIVATE_KEY);

        if (username && publicKey && privateKey) {
            return { username, publicKey, privateKey };
        }
        return null;
    },

    clearIdentity: async () => {
        await del(USERNAME_KEY);
        await del(PUBLIC_KEY);
        await del(PRIVATE_KEY);
        // Also clear contacts on panic/logout
        await del(CONTACTS_KEY);
    },

    // --- Contacts (Local Sidebar) ---
    saveContact: async (contactUsername) => {
        const contacts = (await get(CONTACTS_KEY)) || {};
        contacts[contactUsername] = {
            username: contactUsername,
            lastSeen: Date.now()
        };
        await set(CONTACTS_KEY, contacts);
    },

    getContacts: async () => {
        const contacts = (await get(CONTACTS_KEY)) || {};
        // Return array sorted by lastSeen desc
        return Object.values(contacts).sort((a, b) => b.lastSeen - a.lastSeen);
    },

    // --- Global Wipe (Panic) ---
    wipeAll: async () => {
        await clear(); // Wipes everything in this IDB database
    }
};
