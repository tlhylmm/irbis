import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/useAuthStore';
import Login from './pages/Login';
import LoadingOverlay from './components/ui/LoadingOverlay';
import Chat from './pages/Chat';

// Placeholder Chat if Chat.jsx not ready yet, but I'll create Chat.jsx next
// For now I'll import Chat, but if it fails I'll need to create it immediately.
// Actually, I'll create a simple Chat.jsx dummy in this same turn to avoid import errors.

function App() {
    const { init, isAuthenticated, isLoading } = useAuthStore();

    useEffect(() => {
        init();
    }, [init]);

    if (isLoading) {
        return <LoadingOverlay />;
    }

    return (
        <>
            <LoadingOverlay />
            <BrowserRouter>
                <Routes>
                    <Route
                        path="/login"
                        element={!isAuthenticated ? <Login /> : <Navigate to="/" />}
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
