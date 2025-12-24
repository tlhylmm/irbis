import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/useAuthStore';
import Login from './pages/Login';
import LoadingOverlay from './components/ui/LoadingOverlay';
import Chat from './pages/Chat';
import MnemonicDisplayModal from './components/modals/MnemonicDisplayModal';
import RecoveryModal from './components/modals/RecoveryModal';

function App() {
    const { init, isAuthenticated, isLoading, showMnemonicModal, needsRecovery } = useAuthStore();

    useEffect(() => {
        init();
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
