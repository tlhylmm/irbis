import React, { useEffect, useState } from 'react';
import { useMessageStore } from '../stores/useMessageStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useTranslation } from 'react-i18next';
import Sidebar from '../components/chat/Sidebar';
import ChatWindow from '../components/chat/ChatWindow';
import WelcomeModal from '../components/modals/WelcomeModal';

const Chat = () => {
    const { t } = useTranslation();
    const { init, activeContact } = useMessageStore();
    const { profile, panic } = useAuthStore();
    const [showWelcome, setShowWelcome] = useState(false);

    useEffect(() => {
        init();

        // Check if first login (no welcome_shown flag in localStorage)
        const welcomeKey = `irbis_welcome_${profile?.username}`;
        if (profile?.username && !localStorage.getItem(welcomeKey)) {
            setShowWelcome(true);
            localStorage.setItem(welcomeKey, 'true');
        }

        // Panic Button Listener
        const handleKeyDown = (e) => {
            if (e.altKey && e.key.toLowerCase() === 'x') {
                e.preventDefault();
                panic();
            }
        };

        // Before Unload Warning
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = t('chat.refresh_warning');
            return e.returnValue;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            const { unsubscribe } = useMessageStore.getState();
            unsubscribe();
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    return (
        <div className="flex h-screen w-screen bg-black overflow-hidden font-mono text-sm relative">
            {/* Welcome Modal for first-time users */}
            {showWelcome && <WelcomeModal onClose={() => setShowWelcome(false)} />}

            {/* Panic Hint - Hidden but present for reference */}
            <div className="absolute top-2 right-2 text-[10px] text-gray-800 opacity-20 hover:opacity-100 transition-opacity z-50">
                {t('chat.panic_hint')}
            </div>

            {/* Sidebar - Hidden on mobile if chat is active */}
            <Sidebar className={`w-full md:w-80 flex-shrink-0 z-20 transition-transform duration-300 absolute md:relative h-full
                ${activeContact ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}
            `} />

            {/* Chat Window - Full width on mobile, takes remaining space on desktop */}
            <ChatWindow className={`flex-1 w-full h-full transition-transform duration-300 absolute md:relative
                ${activeContact ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
            `} />
        </div>
    );
};

export default Chat;
