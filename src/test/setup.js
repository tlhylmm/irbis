import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock idb-keyval for storage tests
vi.mock('idb-keyval', () => {
    const store = new Map();
    return {
        get: vi.fn((key) => Promise.resolve(store.get(key))),
        set: vi.fn((key, value) => {
            store.set(key, value);
            return Promise.resolve();
        }),
        del: vi.fn((key) => {
            store.delete(key);
            return Promise.resolve();
        }),
        clear: vi.fn(() => {
            store.clear();
            return Promise.resolve();
        }),
        // Expose store for test inspection
        __store: store,
        __reset: () => store.clear(),
    };
});

// Mock Supabase client
vi.mock('../services/supabaseClient', () => ({
    supabase: {
        auth: {
            getSession: vi.fn(() => Promise.resolve({ data: { session: null } })),
            signUp: vi.fn(),
            signInWithPassword: vi.fn(),
            signOut: vi.fn(() => Promise.resolve()),
        },
        from: vi.fn(() => ({
            select: vi.fn(() => ({
                eq: vi.fn(() => ({
                    single: vi.fn(() => Promise.resolve({ data: null, error: null })),
                })),
            })),
            insert: vi.fn(() => Promise.resolve({ error: null })),
            delete: vi.fn(() => ({
                eq: vi.fn(() => Promise.resolve({ error: null })),
            })),
        })),
        channel: vi.fn(() => ({
            on: vi.fn(() => ({
                subscribe: vi.fn(),
            })),
        })),
        removeChannel: vi.fn(),
    },
}));

// Mock i18n
vi.mock('../i18n', () => ({
    default: {
        t: (key) => key,
    },
}));
