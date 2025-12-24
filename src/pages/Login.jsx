import React, { useState } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { useTranslation } from 'react-i18next';
import LanguageToggle from '../components/ui/LanguageToggle';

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
            setError(t('login.error_username_length'));
            return;
        }

        // Regex for lowercase alphanumeric
        if (!/^[a-z0-9]+$/.test(username)) {
            setError(t('login.error_username_format'));
            return;
        }

        try {
            if (isSignup) {
                await signup(username, password);
            } else {
                await login(username, password);
            }
        } catch (err) {
            if (err.message === 'USERNAME_TAKEN') {
                setError(t('errors.username_taken'));
            } else {
                setError(err.message || t('errors.auth_failed'));
            }
        }
    };

    return (
        <div className="min-h-screen bg-black text-hacker-blue font-mono flex items-center justify-center p-4 relative overflow-hidden">
            {/* Language Toggle */}
            <LanguageToggle className="absolute top-4 right-4 z-20" />

            {/* Background Grid */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
            <div className="absolute inset-0 grid grid-cols-[repeat(20,minmax(0,1fr))] grid-rows-[repeat(20,minmax(0,1fr))] opacity-10 pointer-events-none"></div>

            <div className="w-full max-w-md bg-zinc-900/50 border border-hacker-blue/30 p-8 shadow-[0_0_20px_rgba(0,240,255,0.1)] backdrop-blur-sm relative z-10">
                <h2 className="text-3xl font-bold text-center mb-8 tracking-wider">
                    {isSignup ? t('login.title_signup') : t('login.title_login')}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-xs uppercase text-gray-500 mb-1">{t('login.username')}</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value.toLowerCase())}
                            className="w-full bg-black border border-gray-700 focus:border-hacker-blue text-white p-3 outline-none transition-colors"
                            placeholder={t('login.placeholder_user')}
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase text-gray-500 mb-1">{t('login.password')}</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-black border border-gray-700 focus:border-hacker-blue text-white p-3 outline-none transition-colors"
                            placeholder={t('login.placeholder_pass')}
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
                        {isSignup ? t('login.button_signup') : t('login.button_login')}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-gray-500">
                    <button
                        onClick={() => setIsSignup(!isSignup)}
                        className="hover:text-white underline decoration-dotted underline-offset-4"
                    >
                        {isSignup ? t('login.switch_to_login') : t('login.switch_to_signup')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
