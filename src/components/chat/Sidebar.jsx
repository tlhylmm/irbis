import React, { useState } from 'react';
import { useMessageStore } from '../../stores/useMessageStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useTranslation } from 'react-i18next';
import LanguageToggle from '../ui/LanguageToggle';

const Sidebar = ({ className = '' }) => {
    const { t } = useTranslation();
    const { contacts, selectContact, activeContact, addContact, messagesLeft } = useMessageStore();
    const { profile } = useAuthStore();
    const [newContact, setNewContact] = useState('');

    const handleAdd = (e) => {
        e.preventDefault();
        if (newContact.trim() && newContact !== profile.username) {
            addContact(newContact.trim().toLowerCase());
            setNewContact('');
        }
    };

    return (
        <div className={`bg-zinc-950 border-r border-hacker-blue/20 flex flex-col h-full ${className}`}>
            {/* Header */}
            <div className="p-4 border-b border-hacker-blue/20">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold tracking-widest text-hacker-blue animate-pulse-fast">
                        {t('chat.sidebar_title')}
                    </h2>
                    <LanguageToggle />
                </div>
                <div className="text-xs text-gray-500 font-mono mt-1">
                    ID: {profile?.username}
                </div>
            </div>

            {/* Add Contact */}
            <form onSubmit={handleAdd} className="p-4 border-b border-hacker-blue/10">
                <input
                    className="w-full bg-black border border-gray-800 text-sm p-2 text-white focus:border-hacker-blue outline-none"
                    placeholder={t('chat.add_contact_placeholder')}
                    value={newContact}
                    onChange={e => setNewContact(e.target.value)}
                />
            </form>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {contacts.length === 0 && (
                    <div className="text-center text-gray-700 text-sm py-8">
                        {t('chat.no_contacts')}
                    </div>
                )}
                {contacts.map(contact => (
                    <button
                        key={contact.username}
                        onClick={() => selectContact(contact.username)}
                        className={`w-full text-left p-3 font-mono text-sm transition-all
                            ${activeContact === contact.username
                                ? 'bg-hacker-blue/20 text-hacker-blue border-l-2 border-hacker-blue'
                                : 'text-gray-400 hover:bg-zinc-900 hover:text-white border-l-2 border-transparent'
                            }`}
                    >
                        <div className="flex justify-between items-center">
                            <span>{contact.username}</span>
                            {activeContact === contact.username && (
                                <span className="text-[10px] text-hacker-blue/70">{t('chat.selected')}</span>
                            )}
                        </div>
                    </button>
                ))}
            </div>

            {/* Footer Status */}
            <div className="p-4 border-t border-hacker-blue/20 text-xs text-gray-500 font-mono">
                <span className={messagesLeft === 0 ? "text-red-500" : "text-hacker-green"}>{messagesLeft}/5</span> {t('chat.messages_left')}
            </div>
        </div>
    );
};

export default Sidebar;
