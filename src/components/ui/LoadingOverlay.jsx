import React from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useTranslation } from 'react-i18next';

const LoadingOverlay = () => {
    const { t } = useTranslation();
    const { isLoading, loadingMessage } = useAuthStore();

    if (!isLoading) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
            {/* Glitch Effect Container */}
            <div className="relative">
                <h1 className="text-4xl md:text-6xl font-mono font-bold text-hacker-blue animate-pulse tracking-widest">
                    {t('app.title')}
                </h1>
                <div className="absolute top-0 left-0 w-full h-full bg-hacker-blue opacity-20 blur-lg animate-pulse"></div>
            </div>

            {/* Loading Bar */}
            <div className="mt-8 w-64 h-2 bg-gray-900 border border-gray-700 relative overflow-hidden">
                <div className="absolute top-0 left-0 h-full w-full bg-hacker-blue origin-left animate-[progress_2s_ease-in-out_infinite]"></div>
            </div>

            <p className="mt-4 text-hacker-green font-mono text-sm animate-pulse">
                {loadingMessage || t('loading.initializing')}
            </p>

            {/* Decorative Terminal Lines */}
            <div className="absolute bottom-10 left-10 text-xs text-gray-600 font-mono hidden md:block">
                <p>{'>'} {t('loading.system_check')}</p>
                <p>{'>'} {t('loading.encryption')}</p>
                <p>{'>'} {t('loading.connection')}</p>
            </div>
        </div>
    );
};

export default LoadingOverlay;
