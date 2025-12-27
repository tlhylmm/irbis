import { create } from 'zustand';
import { supabase } from '../services/supabaseClient';
import { cryptoService } from '../services/cryptoService';
import { storageService } from '../services/storageService';
import i18n from '../i18n';

// Helper to get translated loading messages
const t = (key) => i18n.t(key);

export const useAuthStore = create((set, get) => ({
    user: null, // The Supabase Auth User
    profile: null, // The public profile (username, public key)
    session: null,
    isAuthenticated: false,
    isLoading: true,
    loadingMessage: '',

    // Mnemonic flow states
    showMnemonicModal: false,
    generatedMnemonic: null,
    pendingSignupData: null, // { username, password, keyPair }

    // Recovery flow states
    needsRecovery: false,
    pendingLoginUser: null, // Supabase auth user waiting for recovery
    serverPublicKey: null, // Public key from server to verify against

    // Actions
    setLoading: (loading, message = '') => set({ isLoading: loading, loadingMessage: message }),

    // Initialize: Check for session and local keys
    init: async () => {
        set({ isLoading: true, loadingMessage: t('loading.checking_biometrics') });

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
            } else {
                // Session exists but no local keys - need recovery
                const { data: profileData } = await supabase
                    .from('profiles')
                    .select('username, public_key')
                    .eq('id', session.user.id)
                    .single();

                if (profileData) {
                    set({
                        isLoading: false,
                        needsRecovery: true,
                        pendingLoginUser: session.user,
                        serverPublicKey: profileData.public_key
                    });
                    return;
                }
            }
        }

        set({ isLoading: false, isAuthenticated: false, user: null, session: null, profile: null });
    },

    // Signup - Step 1: Generate mnemonic and show modal
    signup: async (username, password) => {
        set({ isLoading: true, loadingMessage: t('loading.generating_entropy') });

        try {
            const email = `${username}@irbis.net`; // Fake email for Supabase Auth

            // 1. Check if username exists
            const { data: existingProfile } = await supabase
                .from('profiles')
                .select('username')
                .eq('username', username)
                .single();

            if (existingProfile) {
                throw new Error('USERNAME_TAKEN');
            }

            // 2. Generate Identity (mnemonic + keys)
            set({ loadingMessage: t('loading.forging_keys') });
            const identity = await cryptoService.generateIdentity();

            // 3. Store pending data and show mnemonic modal
            set({
                isLoading: false,
                showMnemonicModal: true,
                generatedMnemonic: identity.mnemonic,
                pendingSignupData: {
                    username,
                    password,
                    email,
                    publicKey: identity.publicKey,
                    privateKey: identity.privateKey
                }
            });

        } catch (error) {
            console.error("Signup Failed:", error);
            set({ isLoading: false });
            throw error;
        }
    },

    // Signup - Step 2: User confirmed mnemonic, complete signup
    confirmMnemonic: async () => {
        const { pendingSignupData } = get();
        if (!pendingSignupData) return;

        set({ isLoading: true, loadingMessage: t('loading.establishing_identity') });

        try {
            const { username, password, email, publicKey, privateKey } = pendingSignupData;
            const publicKeyBase64 = cryptoService.toBase64(publicKey);

            // 1. Supabase Auth Signup
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
            });

            if (authError) throw authError;

            // 2. Store in Supabase Profiles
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

            // 3. Store Locally
            await storageService.saveIdentity(username, { publicKey, privateKey });

            set({
                user: authData.user,
                isAuthenticated: true,
                profile: { username, publicKey, privateKey },
                showMnemonicModal: false,
                generatedMnemonic: null,
                pendingSignupData: null
            });

        } catch (error) {
            console.error("Confirm Mnemonic Failed:", error);
            throw error;
        } finally {
            set({ isLoading: false });
        }
    },

    // Cancel signup (close mnemonic modal)
    cancelSignup: () => {
        set({
            showMnemonicModal: false,
            generatedMnemonic: null,
            pendingSignupData: null
        });
    },

    // Login
    login: async (username, password) => {
        set({ isLoading: true, loadingMessage: t('loading.authenticating') });

        try {
            const email = `${username}@irbis.net`;

            // 1. Supabase Auth Login
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (authError) throw authError;

            // 2. Check for Local Keys
            const identity = await storageService.getIdentity();

            if (identity && identity.username === username) {
                // Normal Login - keys exist locally
                set({
                    user: authData.user,
                    isAuthenticated: true,
                    profile: identity,
                    isLoading: false
                });
            } else {
                // No local keys - need recovery
                set({ loadingMessage: t('loading.identity_not_found') });

                // Fetch server public key for verification
                const { data: profileData } = await supabase
                    .from('profiles')
                    .select('public_key')
                    .eq('id', authData.user.id)
                    .single();

                set({
                    isLoading: false,
                    needsRecovery: true,
                    pendingLoginUser: authData.user,
                    serverPublicKey: profileData?.public_key || null
                });
            }

        } catch (error) {
            console.error("Login Failed:", error);
            set({ isLoading: false });
            throw error;
        }
    },

    // Restore identity from mnemonic
    restoreWithMnemonic: async (mnemonic, username) => {
        const { pendingLoginUser, serverPublicKey } = get();

        set({ isLoading: true, loadingMessage: t('loading.restoring_identity') });

        try {
            // 1. Restore keys from mnemonic
            const restored = await cryptoService.restoreIdentity(mnemonic.trim().toLowerCase());
            const restoredPublicKeyBase64 = cryptoService.toBase64(restored.publicKey);

            // 2. Verify against server public key
            if (serverPublicKey && restoredPublicKeyBase64 !== serverPublicKey) {
                throw new Error('MNEMONIC_MISMATCH');
            }

            // 3. Get username from profile if not provided
            let finalUsername = username;
            if (!finalUsername && pendingLoginUser) {
                const { data: profileData } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('id', pendingLoginUser.id)
                    .single();
                finalUsername = profileData?.username;
            }

            // 4. Save locally
            await storageService.saveIdentity(finalUsername, {
                publicKey: restored.publicKey,
                privateKey: restored.privateKey
            });

            set({
                user: pendingLoginUser,
                isAuthenticated: true,
                profile: {
                    username: finalUsername,
                    publicKey: restored.publicKey,
                    privateKey: restored.privateKey
                },
                needsRecovery: false,
                pendingLoginUser: null,
                serverPublicKey: null
            });

        } catch (error) {
            console.error("Restore Failed:", error);
            set({ isLoading: false });
            throw error;
        } finally {
            set({ isLoading: false });
        }
    },

    // Cancel recovery (logout)
    cancelRecovery: async () => {
        await supabase.auth.signOut();
        set({
            needsRecovery: false,
            pendingLoginUser: null,
            serverPublicKey: null,
            user: null,
            session: null,
            isAuthenticated: false,
            profile: null
        });
    },

    logout: async () => {
        set({ isLoading: true, loadingMessage: t('loading.terminating_session') });
        await supabase.auth.signOut();
        set({ user: null, session: null, isAuthenticated: false, profile: null, isLoading: false });
    },

    panic: async () => {
        set({ isLoading: true, loadingMessage: t('loading.executing_panic') });
        await storageService.wipeAll();
        await supabase.auth.signOut();
        set({ user: null, session: null, isAuthenticated: false, profile: null, isLoading: false });
        window.location.reload();
    }
}));
