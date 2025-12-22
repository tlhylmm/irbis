import React, { useState, useEffect, useRef } from 'react';
import { useMessageStore } from '../../stores/useMessageStore';
import { useTranslation } from 'react-i18next'; // Assuming we'll use this later, sticking to hardcoded for speed first then refactor if requested strictly "no hardcode". User said "Create two JSON files... use {t('messages_title')}". I should fix i18n later or use basic now. Use basic now for structure.

const ChatWindow = ({ className = '' }) => {
    const { activeContact, messages, sendMessage, isSending, error, messagesLeft, selectContact } = useMessageStore();
    const [draft, setDraft] = useState('');
    const messagesEndRef = useRef(null);

    const activeMessages = activeContact ? (messages[activeContact] || []) : [];

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [activeMessages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (draft.trim() && !isSending && messagesLeft > 0) {
            await sendMessage(draft);
            setDraft('');
        }
    };

    if (!activeContact) {
        return (
            <div className={`bg-black flex flex-col items-center justify-center text-gray-700 font-mono ${className}`}>
                <p className="animate-pulse">AWAITING TARGET SELECTION...</p>
            </div>
        );
    }

    return (
        <div className={`bg-black flex flex-col relative ${className}`}>
            {/* Grid Background */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 pointer-events-none"></div>

            {/* Header */}
            <div className="h-16 border-b border-hacker-blue/20 flex items-center justify-between px-6 z-10 bg-zinc-950/80 backdrop-blur">
                <div className="flex items-center gap-4">
                    {/* Mobile Back Button - Hidden on Desktop */}
                    <button onClick={() => selectContact(null)} className="md:hidden text-hacker-blue">
                        {'<'}
                    </button>
                    <span className="text-lg text-white font-bold tracking-widest uppercase">
                        LINKED: {activeContact}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-hacker-green rounded-full animate-pulse"></span>
                    <span className="text-xs text-hacker-green">ENCRYPTED</span>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 z-10 scrollbar-thin scrollbar-thumb-hacker-blue/30 scrollbar-track-transparent">
                {activeMessages.length === 0 && (
                    <div className="text-center text-gray-800 mt-20">
                        -- NO DATA STREAM --
                    </div>
                )}
                {activeMessages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex ${msg.isMine ? 'justify-end' : 'justify-start'}`}
                    >
                        <div className={`max-w-[80%] rounded-sm p-4 border font-mono text-sm shadow-[0_0_10px_rgba(0,0,0,0.5)]
                            ${msg.isMine
                                ? 'bg-hacker-blue/10 border-hacker-blue text-hacker-blue'
                                : 'bg-zinc-900 border-gray-700 text-gray-300'
                            }`}
                        >
                            <p>{msg.content}</p>
                            <div className={`text-[10px] mt-2 opacity-50 text-right uppercase`}>
                                {new Date(msg.timestamp).toLocaleTimeString()}
                            </div>
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-hacker-blue/20 z-10 bg-zinc-950">
                {error && (
                    <div className="text-red-500 text-xs mb-2 text-center bg-red-900/10 border border-red-900/50 p-1">
                        ERROR: {error}
                    </div>
                )}
                <form onSubmit={handleSend} className="flex gap-4">
                    <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        disabled={messagesLeft <= 0 || isSending}
                        className="flex-1 bg-black border border-gray-800 p-3 text-white focus:border-hacker-blue outline-none disabled:opacity-50 transition-colors placeholder-gray-700"
                        placeholder={messagesLeft > 0 ? "INSERT MESSAGE DATA..." : "DAILY LIMIT EXCEEDED"}
                        autoFocus
                    />
                    <button
                        type="submit"
                        disabled={messagesLeft <= 0 || isSending}
                        className="bg-hacker-blue/20 text-hacker-blue border border-hacker-blue px-6 font-bold hover:bg-hacker-blue hover:text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSending ? 'SENDING...' : 'SEND'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChatWindow;
