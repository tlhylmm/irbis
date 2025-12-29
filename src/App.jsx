import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/useAuthStore';
import Login from './pages/Login';
import LoadingOverlay from './components/ui/LoadingOverlay';
import Chat from './pages/Chat';
import MnemonicDisplayModal from './components/modals/MnemonicDisplayModal';
import RecoveryModal from './components/modals/RecoveryModal';

// Tab title obfuscation when not focused
const REAL_TITLE = 'IRBIS';
const HIDDEN_TITLE = '**********';

function App() {
    const { init, isAuthenticated, isLoading, showMnemonicModal, needsRecovery } = useAuthStore();

    useEffect(() => {
        init();

        // Handle tab visibility change for encrypted feeling
        const handleVisibilityChange = () => {
            if (document.hidden) {
                document.title = HIDDEN_TITLE;
            } else {
                document.title = REAL_TITLE;
            }
        };

        // Set initial title
        document.title = REAL_TITLE;

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [init]);

    if (isLoading) {
        return <LoadingOverlay />;
    }

    return (
        <>
            <LoadingOverlay />

            {/* Mnemonic Display Modal (Signup) */}
            {showMnemonicModal && <MnemonicDisplayModal />}

            {/* Recovery Modal (Login without local keys) */}
            {needsRecovery && <RecoveryModal />}

            <BrowserRouter>
                <Routes>
                    <Route
                        path="/login"
                        element={!isAuthenticated && !needsRecovery ? <Login /> : <Navigate to="/" />}
                    />
                    <Route
                        path="/"
                        element={isAuthenticated ? <Chat /> : <Navigate to="/login" />}
                    />
                </Routes>
            </BrowserRouter>
        </>
    )
}

export default App;
