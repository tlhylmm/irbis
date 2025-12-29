import { create } from 'zustand';
import { supabase } from '../services/supabaseClient';
import { cryptoService } from '../services/cryptoService';
import { storageService } from '../services/storageService';
import { useAuthStore } from './useAuthStore';
import i18n from '../i18n';

const t = (key) => i18n.t(key);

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
    unreadContacts: new Set(), // Track contacts with unread messages
    isLoadingMessages: false, // Loading state for fetching messages

    messagesLeft: 5,
    isSending: false,
    error: null,

    // Initialize: Load contacts and limit
    init: async () => {
        set({ isLoadingMessages: true });
        const contacts = await storageService.getContacts();
        set({ contacts });

        // Load Message Limit (Cookie)
        const limitParams = getCookie('irbis_msg_limit');
        if (limitParams) {
            const [count, date] = limitParams.split('|');
            set({ messagesLeft: parseInt(count, 10) });
        } else {
            set({ messagesLeft: 5 });
        }

        // Check for Pending Messages (Offline Support)
        const profile = useAuthStore.getState().profile;
        if (profile?.username) {
            const { data: pendingMessages } = await supabase
                .from('messages')
                .select('*')
                .eq('recipient_username', profile.username);

            if (pendingMessages && pendingMessages.length > 0) {
                console.log(`[OFFLINE] Found ${pendingMessages.length} pending messages.`);
                for (const msg of pendingMessages) {
                    await get().handleIncomingMessage(msg, true); // true = mark as unread
                }
            }
        }

        set({ isLoadingMessages: false });

        // Subscribe to incoming messages
        get().subscribeToMessages();
    },

    // Switch Chat - clears unread for this contact
    selectContact: (username) => {
        const { unreadContacts } = get();
        if (username && unreadContacts.has(username)) {
            const newUnread = new Set(unreadContacts);
            newUnread.delete(username);
            set({ unreadContacts: newUnread });
        }
        set({ activeContact: username, error: null });
    },

    // Mark contact as read
    markAsRead: (username) => {
        const { unreadContacts } = get();
        if (unreadContacts.has(username)) {
            const newUnread = new Set(unreadContacts);
            newUnread.delete(username);
            set({ unreadContacts: newUnread });
        }
    },

    // Add a manual contact (starts a chat)
    addContact: async (username) => {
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
            set({ error: t('errors.limit_reached') });
            return;
        }

        if (!activeContact) return;

        set({ isSending: true, error: null });

        try {
            // 1. Check if recipient exists
            const { data: recipientData, error: profileError } = await supabase
                .from('profiles')
                .select('public_key')
                .eq('username', activeContact)
                .single();

            if (profileError || !recipientData) {
                set({ error: t('chat.recipient_not_found') });
                set({ isSending: false });
                return;
            }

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
                id: Date.now(),
                sender: myProfile.username,
                content: content,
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
            setCookie('irbis_msg_limit', `${newCount}|${Date.now()}`, 24);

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
                await get().handleIncomingMessage(payload.new, true);
            })
            .subscribe((status) => {
                if (import.meta.env.DEV) {
                    console.log("REALTIME MSG RECEIVED", payload);
                }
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

    handleIncomingMessage: async (msgRow, markUnread = false) => {
        const { profile: myProfile } = useAuthStore.getState();
        const { activeContact, unreadContacts } = get();
        if (!myProfile) return;

        try {
            // 1. Fetch Sender Public Key
            const { data: senderData } = await supabase
                .from('profiles')
                .select('public_key')
                .eq('username', msgRow.sender_username)
                .single();

            if (!senderData) {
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

            // 4. Mark as unread if not currently viewing this contact
            if (markUnread && msgRow.sender_username !== activeContact) {
                const newUnread = new Set(unreadContacts);
                newUnread.add(msgRow.sender_username);
                set({ unreadContacts: newUnread });
            }

            // 5. Update Contacts
            await storageService.saveContact(msgRow.sender_username);
            set({ contacts: await storageService.getContacts() });

            // 6. DELETE from Server (Blind Courier)
            await supabase
                .from('messages')
                .delete()
                .eq('id', msgRow.id);

            console.log(`[SECURE] Message ${msgRow.id} burned from server.`);

        } catch (e) {
            console.error("Incoming Msg Error", e);
            try {
                await supabase.from('messages').delete().eq('id', msgRow.id);
            } catch (_) { /* ignore */ }
        }
    },

    reset: () => set({ messages: {}, contacts: [], activeContact: null, unreadContacts: new Set() })
}));
