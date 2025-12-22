import { create } from 'zustand';
import { supabase } from '../services/supabaseClient';
import { cryptoService } from '../services/cryptoService';
import { storageService } from '../services/storageService';

export const useAuthStore = create((set, get) => ({
    user: null, // The Supabase Auth User
    profile: null, // The public profile (username, public key)
    session: null,
    isAuthenticated: false,
    isLoading: true,
    loadingMessage: 'INITIALIZING SYSTEM...',

    // Actions
    setLoading: (loading, message = '') => set({ isLoading: loading, loadingMessage: message }),

    // Initialize: Check for session and local keys
    init: async () => {
        set({ isLoading: true, loadingMessage: 'CHECKING BIOMETRICS...' });

        // Init Crypto
        await cryptoService.init();

        // Check Supabase Session
        const { data: { session } } = await supabase.auth.getSession();

        if (session) {
            // Check Local Identity
            const identity = await storageService.getIdentity();
            if (identity && identity.username) {
                set({
                    user: session.user,
                    session: session,
                    isAuthenticated: true,
                    profile: identity,
                    isLoading: false
                });
                return;
            }
        }

        set({ isLoading: false, isAuthenticated: false, user: null, session: null, profile: null });
    },

    // Signup
    signup: async (username, password) => {
        set({ isLoading: true, loadingMessage: 'GENERATING ENTROPY...' });

        try {
            const email = `${username}@irbis.net`; // Fake email for Supabase Auth

            // 1. Supabase Auth Signup
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
            });

            if (authError) throw authError;

            // 2. Generate Keys
            set({ loadingMessage: 'FORGING KEYS...' });
            const keyPair = cryptoService.generateKeyPair();
            const publicKeyBase64 = cryptoService.toBase64(keyPair.publicKey);

            // 3. Store in Supabase Profiles
            // Wait for user record to be created (sometimes takes a ms if trigger, but we are doing manual insert)
            const { error: profileError } = await supabase
                .from('profiles')
                .insert([
                    {
                        id: authData.user.id,
                        username: username,
                        public_key: publicKeyBase64
                    }
                ]);

            if (profileError) throw profileError;

            // 4. Store Locally
            await storageService.saveIdentity(username, keyPair);

            set({
                user: authData.user,
                isAuthenticated: true,
                profile: { username, publicKey: keyPair.publicKey, privateKey: keyPair.privateKey }
            });

        } catch (error) {
            console.error("Signup Failed:", error);
            throw error;
        } finally {
            set({ isLoading: false });
        }
    },

    // Login
    login: async (username, password) => {
        set({ isLoading: true, loadingMessage: 'AUTHENTICATING...' });

        try {
            const email = `${username}@irbis.net`;

            // 1. Supabase Auth Login
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (authError) throw authError;

            // 2. Retrieve Local Keys
            const identity = await storageService.getIdentity();

            if (!identity || identity.username !== username) {
                // If no local keys, we might be on a new device.
                // For strict security/this demo, we could regen keys or block.
                // Let's regen keys to allow "Recovery" of account but loss of history.
                set({ loadingMessage: 'NEW DEVICE DETECTED. REKEYING...' });

                const keyPair = cryptoService.generateKeyPair();
                const publicKeyBase64 = cryptoService.toBase64(keyPair.publicKey);

                // Update Remote Profile
                const { error: updateError } = await supabase
                    .from('profiles')
                    .update({ public_key: publicKeyBase64 })
                    .eq('id', authData.user.id);

                if (updateError) throw updateError;

                // Save Local
                await storageService.saveIdentity(username, keyPair);

                set({
                    user: authData.user,
                    isAuthenticated: true,
                    profile: { username, publicKey: keyPair.publicKey, privateKey: keyPair.privateKey }
                });

            } else {
                // Normal Login
                set({
                    user: authData.user,
                    isAuthenticated: true,
                    profile: identity
                });
            }

        } catch (error) {
            console.error("Login Failed:", error);
            throw error;
        } finally {
            set({ isLoading: false });
        }
    },

    logout: async () => {
        set({ isLoading: true, loadingMessage: 'TERMINATING SESSION...' });
        await supabase.auth.signOut();
        set({ user: null, session: null, isAuthenticated: false, profile: null, isLoading: false });
    },

    panic: async () => {
        set({ isLoading: true, loadingMessage: 'EXECUTING PANIC PROTOCOL...' });
        await storageService.wipeAll();
        await supabase.auth.signOut();
        // clear cookies manually if needed or reload
        set({ user: null, session: null, isAuthenticated: false, profile: null, isLoading: false });
        window.location.reload();
    }
}));
