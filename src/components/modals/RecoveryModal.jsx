import React, { useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useTranslation } from 'react-i18next';

const RecoveryModal = () => {
    const { t } = useTranslation();
    const { needsRecovery, restoreWithMnemonic, cancelRecovery, isLoading } = useAuthStore();
    const [words, setWords] = useState(Array(12).fill(''));
    const [error, setError] = useState('');

    if (!needsRecovery) return null;

    const handleWordChange = (index, value) => {
        const newWords = [...words];
        newWords[index] = value.toLowerCase().trim();
        setWords(newWords);
        setError('');
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pastedText = e.clipboardData.getData('text');
        const pastedWords = pastedText.toLowerCase().trim().split(/\s+/);

        if (pastedWords.length === 12) {
            setWords(pastedWords);
        }
    };

    const handleRestore = async () => {
        const mnemonic = words.join(' ').trim();

        if (words.some(w => !w)) {
            setError(t('recovery.error_incomplete'));
            return;
        }

        try {
            await restoreWithMnemonic(mnemonic);
        } catch (err) {
            if (err.message === 'INVALID_MNEMONIC') {
                setError(t('recovery.error_invalid'));
            } else if (err.message === 'MNEMONIC_MISMATCH') {
                setError(t('recovery.error_mismatch'));
            } else {
                setError(err.message || 'Recovery failed');
            }
        }
    };

    return (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-zinc-900 border border-hacker-blue/50 p-6 shadow-[0_0_30px_rgba(0,240,255,0.1)]">
                {/* Header */}
                <div className="text-center mb-6">
                    <div className="text-hacker-blue text-xs tracking-widest mb-2">🔐 {t('recovery.subtitle')}</div>
                    <h2 className="text-xl text-white font-bold tracking-wider">{t('recovery.title')}</h2>
                    <p className="text-gray-400 text-sm mt-2">{t('recovery.description')}</p>
                </div>

                {/* Word Inputs */}
                <div
                    className="grid grid-cols-3 gap-2 mb-6"
                    onPaste={handlePaste}
                >
                    {words.map((word, index) => (
                        <div key={index} className="flex items-center gap-1">
                            <span className="text-gray-500 text-xs w-4">{index + 1}.</span>
                            <input
                                type="text"
                                value={word}
                                onChange={(e) => handleWordChange(index, e.target.value)}
                                className="flex-1 bg-black border border-gray-700 focus:border-hacker-blue text-white p-2 text-sm outline-none transition-colors font-mono"
                                placeholder={t('recovery.placeholder')}
                                autoComplete="off"
                            />
                        </div>
                    ))}
                </div>

                {/* Tip */}
                <div className="text-center text-gray-500 text-xs mb-4">
                    💡 {t('recovery.paste_tip')}
                </div>

                {/* Error */}
                {error && (
                    <div className="text-red-500 text-sm border border-red-900 bg-red-900/20 p-2 text-center mb-4 animate-pulse">
                        [ERROR]: {error}
                    </div>
                )}

                {/* Buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={cancelRecovery}
                        className="flex-1 py-3 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
                    >
                        {t('recovery.logout')}
                    </button>
                    <button
                        onClick={handleRestore}
                        disabled={isLoading}
                        className="flex-1 py-3 font-bold tracking-wider bg-hacker-blue/10 border border-hacker-blue text-hacker-blue hover:bg-hacker-blue hover:text-black transition-all disabled:opacity-50"
                    >
                        {isLoading ? t('recovery.restoring') : t('recovery.button')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RecoveryModal;
