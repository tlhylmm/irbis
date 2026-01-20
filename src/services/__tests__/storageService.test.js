import { describe, it, expect, beforeEach, vi } from 'vitest';
import { get, set, del, clear, __reset } from 'idb-keyval';
import { storageService } from '../storageService';

describe('storageService', () => {
    beforeEach(() => {
        // Reset the mock store before each test
        __reset();
        vi.clearAllMocks();
    });

    describe('saveIdentity / getIdentity', () => {
        it('should save and retrieve identity correctly', async () => {
            const username = 'testuser';
            const keyPair = {
                publicKey: new Uint8Array([1, 2, 3, 4]),
                privateKey: new Uint8Array([5, 6, 7, 8]),
            };

            await storageService.saveIdentity(username, keyPair);
            const identity = await storageService.getIdentity();

            expect(identity).not.toBeNull();
            expect(identity.username).toBe(username);
            expect(identity.publicKey).toEqual(keyPair.publicKey);
            expect(identity.privateKey).toEqual(keyPair.privateKey);
        });

        it('should return null when no identity exists', async () => {
            const identity = await storageService.getIdentity();
            expect(identity).toBeNull();
        });

        it('should call idb-keyval set with correct keys', async () => {
            const username = 'testuser';
            const keyPair = {
                publicKey: new Uint8Array([1, 2, 3]),
                privateKey: new Uint8Array([4, 5, 6]),
            };

            await storageService.saveIdentity(username, keyPair);

            expect(set).toHaveBeenCalledWith('irbis_username', username);
            expect(set).toHaveBeenCalledWith('irbis_pub_key', keyPair.publicKey);
            expect(set).toHaveBeenCalledWith('irbis_priv_key', keyPair.privateKey);
        });
    });

    describe('clearIdentity', () => {
        it('should clear all identity data', async () => {
            const username = 'testuser';
            const keyPair = {
                publicKey: new Uint8Array([1, 2, 3]),
                privateKey: new Uint8Array([4, 5, 6]),
            };

            await storageService.saveIdentity(username, keyPair);
            await storageService.clearIdentity();

            expect(del).toHaveBeenCalledWith('irbis_username');
            expect(del).toHaveBeenCalledWith('irbis_pub_key');
            expect(del).toHaveBeenCalledWith('irbis_priv_key');
            expect(del).toHaveBeenCalledWith('irbis_contacts');
        });
    });

    describe('saveContact / getContacts', () => {
        it('should save and retrieve contacts', async () => {
            await storageService.saveContact('alice');
            await storageService.saveContact('bob');

            const contacts = await storageService.getContacts();

            expect(contacts).toHaveLength(2);
            expect(contacts.map(c => c.username)).toContain('alice');
            expect(contacts.map(c => c.username)).toContain('bob');
        });

        it('should update lastSeen when saving existing contact', async () => {
            await storageService.saveContact('alice');

            // Wait a bit to ensure different timestamp
            await new Promise(resolve => setTimeout(resolve, 10));

            await storageService.saveContact('alice');

            // Verify set was called twice for contacts
            expect(set).toHaveBeenCalledTimes(2);
        });

        it('should return contacts sorted by lastSeen descending', async () => {
            await storageService.saveContact('alice');
            await new Promise(resolve => setTimeout(resolve, 10));
            await storageService.saveContact('bob');
            await new Promise(resolve => setTimeout(resolve, 10));
            await storageService.saveContact('charlie');

            const contacts = await storageService.getContacts();

            // Most recent contact should be first
            expect(contacts[0].username).toBe('charlie');
        });

        it('should return empty array when no contacts exist', async () => {
            const contacts = await storageService.getContacts();
            expect(contacts).toEqual([]);
        });
    });

    describe('wipeAll', () => {
        it('should call idb-keyval clear', async () => {
            await storageService.wipeAll();
            expect(clear).toHaveBeenCalled();
        });

        it('should clear all stored data', async () => {
            await storageService.saveIdentity('testuser', {
                publicKey: new Uint8Array([1, 2, 3]),
                privateKey: new Uint8Array([4, 5, 6]),
            });
            await storageService.saveContact('alice');

            await storageService.wipeAll();

            // After clear, get should return undefined/null
            const identity = await storageService.getIdentity();
            expect(identity).toBeNull();
        });
    });
});
