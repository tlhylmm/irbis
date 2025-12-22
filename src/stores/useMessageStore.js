import { create } from 'zustand';
import { supabase } from '../services/supabaseClient';
import { cryptoService } from '../services/cryptoService';
import { storageService } from '../services/storageService';
import { useAuthStore } from './useAuthStore';

// Helper to manage cookies
const setCookie = (name, value, hours) => {
    let expires = "";
    if (hours) {
        const date = new Date();
        date.setTime(date.getTime() + (hours * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    document.cookie = name + "=" + (value || "") + expires + "; path=/";
}

const getCookie = (name) => {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) == ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) == 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
}

export const useMessageStore = create((set, get) => ({
    contacts: [], // List of local contacts
    activeContact: null, // Username of currently open chat
    messages: {}, // Map: { username: [messageObjects] } - ephemeral memory only
    subscription: null, // Track realtime subscription

    messagesLeft: 5,
    isSending: false,
    error: null,

    // Initialize: Load contacts and limit
    init: async () => {
        const contacts = await storageService.getContacts();
        set({ contacts });

        // Load Message Limit (Cookie)
        const limitParams = getCookie('irbis_msg_limit');
        if (limitParams) {
            const [count, date] = limitParams.split('|');
            // If stored date is still today (dumb check, or 24h check)
            // Prompt said "5 messages per 24 hours".
            // Let's simplified check: if Cookie exists, use it. If not, reset.
            // We set cookie to expire in 24h on first send.
            set({ messagesLeft: parseInt(count, 10) });
        } else {
            set({ messagesLeft: 5 });
        }

        // Check for Pending Messages (Offline Support)
        const { data: pendingMessages } = await supabase
            .from('messages')
            .select('*')
            .eq('recipient_username', useAuthStore.getState().profile.username);

        if (pendingMessages && pendingMessages.length > 0) {
            console.log(`[OFFLINE] Found ${pendingMessages.length} pending messages.`);
            for (const msg of pendingMessages) {
                await get().handleIncomingMessage(msg);
            }
        }

        // Subscribe to incoming messages
        get().subscribeToMessages();
    },

    // Switch Chat
    selectContact: (username) => {
        set({ activeContact: username, error: null });
    },

    // Add a manual contact (starts a chat)
    addContact: async (username) => {
        // Basic check if already exists
        const { contacts } = get();
        if (!contacts.find(c => c.username === username)) {
            await storageService.saveContact(username);
            set({ contacts: await storageService.getContacts(), activeContact: username });
        } else {
            set({ activeContact: username });
        }
    },

    // Send Message
    sendMessage: async (content) => {
        const { activeContact, messagesLeft } = get();
        const { profile: myProfile } = useAuthStore.getState();

        if (messagesLeft <= 0) {
            set({ error: "LIMIT REACHED: 5 messages / 24h" });
            return;
        }

        if (!activeContact) return;

        set({ isSending: true, error: null });

        try {
            // 1. Fetch Recipient Public Key
            const { data: recipientData, error: profileError } = await supabase
                .from('profiles')
                .select('public_key')
                .eq('username', activeContact)
                .single();

            if (profileError || !recipientData) throw new Error("RECIPIENT_NOT_FOUND");

            // 2. Encrypt
            const myPrivKey = myProfile.privateKey;
            const recipientPubKey = new Uint8Array(cryptoService.fromBase64(recipientData.public_key));

            const { encryptedContent, nonce } = cryptoService.encrypt(content, myPrivKey, recipientPubKey);

            // 3. Send to Supabase
            const { error: sendError } = await supabase
                .from('messages')
                .insert([{
                    sender_username: myProfile.username,
                    recipient_username: activeContact,
                    encrypted_content: encryptedContent,
                    nonce: nonce
                }]);

            if (sendError) throw sendError;

            // 4. Update Local State (Ephemeral)
            const newMessage = {
                id: Date.now(), // Temp ID
                sender: myProfile.username,
                content: content, // We store the plain text in memory for display
                isMine: true,
                timestamp: new Date()
            };

            get().addMessageToStore(activeContact, newMessage);

            // 5. Update Contacts (Bump to top)
            await storageService.saveContact(activeContact);
            set({ contacts: await storageService.getContacts() });

            // 6. Update Limit
            const newCount = messagesLeft - 1;
            set({ messagesLeft: newCount });

            // Update cookie (simple logic: if not set, set for 24h. If set, update val keep expiry?)
            // Simplest: Set cookie with current expiry? 
            // Let's just reset 24h window on every message for simplicity or just simpler:
            // Proper: 5 msgs per rolling 24h? Or fixed? Prompt: "per 24 hours".
            // Implementation: Set cookie 'irbis_msg_limit=4|Timestamp' expires in 24h.
            // If cookie exists, only update the count part.
            const existingCookie = getCookie('irbis_msg_limit');
            if (!existingCookie) {
                setCookie('irbis_msg_limit', `${newCount}|${Date.now()}`, 24);
            } else {
                // Re-set with same logic, simpler to just overwrite for now as "Limit resets 24h after first msg"
                // Or just update content
                setCookie('irbis_msg_limit', `${newCount}|${Date.now()}`, 24);
            }

        } catch (err) {
            console.error("Send Failed", err);
            set({ error: err.message });
        } finally {
            set({ isSending: false });
        }
    },

    // Helper to append message to memory map (with duplicate check)
    addMessageToStore: (contactUsername, message) => {
        const { messages } = get();
        const current = messages[contactUsername] || [];
        // Prevent duplicates based on message ID
        if (current.some(m => m.id === message.id)) {
            console.log("[DUPLICATE] Skipping message", message.id);
            return;
        }
        set({
            messages: {
                ...messages,
                [contactUsername]: [...current, message]
            }
        });
    },

    // Realtime Subscription
    subscribeToMessages: () => {
        const { profile: myProfile } = useAuthStore.getState();
        const { subscription } = get();

        if (!myProfile) return;
        if (subscription) return; // Already subscribed

        console.log("INITIALIZING REALTIME SUBSCRIPTION...");

        const newSub = supabase
            .channel('public:messages')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `recipient_username=eq.${myProfile.username}`
            }, async (payload) => {
                console.log("REALTIME MSG RECEIVED", payload);
                await get().handleIncomingMessage(payload.new);
            })
            .subscribe((status) => {
                console.log("REALTIME STATUS:", status);
            });

        set({ subscription: newSub });
    },

    unsubscribe: () => {
        const { subscription } = get();
        if (subscription) {
            console.log("UNSUBSCRIBING REALTIME...");
            supabase.removeChannel(subscription);
            set({ subscription: null });
        }
    },

    handleIncomingMessage: async (msgRow) => {
        const { profile: myProfile } = useAuthStore.getState();
        if (!myProfile) return;

        try {
            // 1. Fetch Sender Public Key
            const { data: senderData } = await supabase
                .from('profiles')
                .select('public_key')
                .eq('username', msgRow.sender_username)
                .single();

            if (!senderData) {
                // Sender doesn't exist, delete the undeliverable message
                await supabase.from('messages').delete().eq('id', msgRow.id);
                console.log(`[SECURE] Orphan message ${msgRow.id} burned.`);
                return;
            }

            const senderPubKey = new Uint8Array(cryptoService.fromBase64(senderData.public_key));

            // 2. Decrypt
            let decryptedContent;
            try {
                decryptedContent = cryptoService.decrypt(
                    msgRow.encrypted_content,
                    msgRow.nonce,
                    senderPubKey,
                    myProfile.privateKey
                );
            } catch (decryptErr) {
                console.error("Decryption failed for msg", msgRow.id, decryptErr);
                // Keys have changed (e.g., after panic). Message is unreadable.
                // Still delete it from the server to maintain security.
                await supabase.from('messages').delete().eq('id', msgRow.id);
                console.log(`[SECURE] Unreadable message ${msgRow.id} burned.`);
                return;
            }

            if (!decryptedContent) {
                await supabase.from('messages').delete().eq('id', msgRow.id);
                console.log(`[SECURE] Empty decryption for message ${msgRow.id} burned.`);
                return;
            }

            // 3. Store in Memory
            const messageObj = {
                id: msgRow.id,
                sender: msgRow.sender_username,
                content: decryptedContent,
                isMine: false,
                timestamp: new Date(msgRow.created_at)
            };

            get().addMessageToStore(msgRow.sender_username, messageObj);

            // 4. Update Contacts
            await storageService.saveContact(msgRow.sender_username);
            set({ contacts: await storageService.getContacts() });

            // 5. DELETE from Server (Blind Courier)
            await supabase
                .from('messages')
                .delete()
                .eq('id', msgRow.id);

            console.log(`[SECURE] Message ${msgRow.id} burned from server.`);

        } catch (e) {
            console.error("Incoming Msg Error", e);
            // Attempt to delete even on unexpected errors to prevent message buildup
            try {
                await supabase.from('messages').delete().eq('id', msgRow.id);
            } catch (_) { /* ignore */ }
        }
    },

    reset: () => set({ messages: {}, contacts: [], activeContact: null })
}));
