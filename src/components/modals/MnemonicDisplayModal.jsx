import React, { useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useTranslation } from 'react-i18next';

const MnemonicDisplayModal = () => {
    const { t } = useTranslation();
    const { generatedMnemonic, confirmMnemonic, cancelSignup, isLoading } = useAuthStore();
    const [confirmed, setConfirmed] = useState(false);
    const [copied, setCopied] = useState(false);

    if (!generatedMnemonic) return null;

    const words = generatedMnemonic.split(' ');

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(generatedMnemonic);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const handleConfirm = async () => {
        try {
            await confirmMnemonic();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-zinc-900 border border-red-500/50 p-6 shadow-[0_0_30px_rgba(255,0,0,0.2)]">
                {/* Warning Header */}
                <div className="text-center mb-6">
                    <div className="text-red-500 text-xs tracking-widest mb-2">⚠ {t('mnemonic.alert')} ⚠</div>
                    <h2 className="text-xl text-white font-bold tracking-wider">{t('mnemonic.title')}</h2>
                    <p className="text-gray-400 text-sm mt-2">{t('mnemonic.description')}</p>
                </div>

                {/* Mnemonic Grid */}
                <div className="grid grid-cols-3 gap-2 mb-4 bg-black/50 p-4 border border-gray-800">
                    {words.map((word, index) => (
                        <div key={index} className="flex items-center gap-2 bg-zinc-800/50 p-2 rounded">
                            <span className="text-gray-500 text-xs w-4">{index + 1}.</span>
                            <span className="text-hacker-blue font-mono">{word}</span>
                        </div>
                    ))}
                </div>

                {/* Copy Button */}
                <button
                    onClick={handleCopy}
                    className={`w-full py-2 mb-4 text-sm tracking-wider border transition-all ${copied
                            ? 'border-green-500 text-green-500 bg-green-500/10'
                            : 'border-gray-600 text-gray-400 hover:text-white hover:border-gray-400'
                        }`}
                >
                    {copied ? '✓ ' + t('mnemonic.copied') : '📋 ' + t('mnemonic.copy_button')}
                </button>

                {/* Warning Box */}
                <div className="bg-red-900/20 border border-red-900 p-3 mb-6 text-center">
                    <p className="text-red-400 text-xs">🔒 {t('mnemonic.warning')}</p>
                </div>

                {/* Confirmation Checkbox */}
                <label className="flex items-center gap-3 mb-6 cursor-pointer group">
                    <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => setConfirmed(e.target.checked)}
                        className="w-5 h-5 accent-hacker-blue"
                    />
                    <span className="text-gray-300 text-sm group-hover:text-white transition-colors">
                        {t('mnemonic.confirm_checkbox')}
                    </span>
                </label>

                {/* Buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={cancelSignup}
                        className="flex-1 py-3 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
                    >
                        {t('mnemonic.cancel')}
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!confirmed || isLoading}
                        className={`flex-1 py-3 font-bold tracking-wider transition-all ${confirmed
                                ? 'bg-hacker-blue/10 border border-hacker-blue text-hacker-blue hover:bg-hacker-blue hover:text-black'
                                : 'bg-gray-800 border border-gray-700 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        {isLoading ? t('mnemonic.confirming') : t('mnemonic.confirm')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MnemonicDisplayModal;
