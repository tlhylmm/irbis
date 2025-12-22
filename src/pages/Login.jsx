import React, { useState } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { useTranslation } from 'react-i18next';

const Login = () => {
    const { t } = useTranslation();
    const { login, signup } = useAuthStore();
    const [isSignup, setIsSignup] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (username.length < 3) {
            setError("Username must be at least 3 chars");
            return;
        }

        // Regex for lowercase alphanumeric
        if (!/^[a-z0-9]+$/.test(username)) {
            setError("Username must be lowercase letters and numbers only.");
            return;
        }

        try {
            if (isSignup) {
                await signup(username, password);
            } else {
                await login(username, password);
            }
        } catch (err) {
            setError(err.message || 'Authentication Failed');
        }
    };

    return (
        <div className="min-h-screen bg-black text-hacker-blue font-mono flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Grid */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
            <div className="absolute inset-0 grid grid-cols-[repeat(20,minmax(0,1fr))] grid-rows-[repeat(20,minmax(0,1fr))] opacity-10 pointer-events-none">
                {/* Just grid lines simulated via CSS in index.css or simple borders here if needed, keeping it clean for now */}
            </div>

            <div className="w-full max-w-md bg-zinc-900/50 border border-hacker-blue/30 p-8 shadow-[0_0_20px_rgba(0,240,255,0.1)] backdrop-blur-sm relative z-10">
                <h2 className="text-3xl font-bold text-center mb-8 tracking-wider">
                    {isSignup ? 'NEW IDENTITY' : 'ACCESS TERMINAL'}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-xs uppercase text-gray-500 mb-1">Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value.toLowerCase())}
                            className="w-full bg-black border border-gray-700 focus:border-hacker-blue text-white p-3 outline-none transition-colors"
                            placeholder="user01"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase text-gray-500 mb-1">Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-black border border-gray-700 focus:border-hacker-blue text-white p-3 outline-none transition-colors"
                            placeholder="********"
                        />
                    </div>

                    {error && (
                        <div className="text-red-500 text-sm border border-red-900 bg-red-900/20 p-2 text-center animate-pulse">
                            [ERROR]: {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="w-full bg-hacker-blue/10 border border-hacker-blue text-hacker-blue py-3 hover:bg-hacker-blue hover:text-black transition-all duration-300 uppercase tracking-widest font-bold"
                    >
                        {isSignup ? 'ESTABLISH LINK' : 'CONNECT'}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-gray-500">
                    <button
                        onClick={() => setIsSignup(!isSignup)}
                        className="hover:text-white underline decoration-dotted underline-offset-4"
                    >
                        {isSignup ? 'Has Access Code? Login' : 'Need Identity? Register'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
