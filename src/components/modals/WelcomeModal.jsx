import React from 'react';
import { useTranslation } from 'react-i18next';

const ASCII_ART = `...................................
.............::....==:.............
.............+*....-#+:............
...........::#*:...-##::...........
.......:...:-*+:::::***::.::.......
......:*::.*####*:+#####:::#::.....
......=*:::######:######+:=#=:.....
.....::==::######-######-:--::.....
....:+#####+####*:+####=#####*.....
....:######+:--::::::::#######:....
....:*#####*::-#####::-######*.....
....::*####::=#######-:#####*:.....
.....:.::::=##########=:-=-:::.....
........:-##############-::........
........:################::........
........:-##############*:.........
........:::=##########*:::.........\n............::::::::::.............`;

const WelcomeModal = ({ onClose }) => {
    const { t } = useTranslation();

    return (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-lg bg-zinc-900 border border-hacker-blue/50 p-6 shadow-[0_0_30px_rgba(0,240,255,0.2)] my-4">
                {/* Header */}
                <div className="text-center mb-6">
                    <h2 className="text-2xl text-hacker-blue font-bold tracking-wider animate-pulse">
                        {t('welcome.title')}
                    </h2>
                    <pre className="text-hacker-blue text-[10px] sm:text-[12px] font-mono mt-2 leading-tight">
                        {ASCII_ART}
                    </pre>
                    <p className="text-gray-400 text-sm mt-2 italic">
                        {t('welcome.subtitle')}
                    </p>
                </div>

                {/* Content */}
                <div className="space-y-4 mb-6">
                    <p className="text-hacker-green text-sm font-mono">
                        → {t('welcome.line1')}
                    </p>
                    <p className="text-white text-sm font-mono">
                        → {t('welcome.line2')}
                    </p>
                    <p className="text-yellow-500 text-sm font-mono">
                        → {t('welcome.line3')}
                    </p>
                    <p className="text-red-400 text-sm font-mono">
                        → {t('welcome.line4')}
                    </p>
                </div>

                {/* Tip Box */}
                <div className="bg-hacker-blue/10 border border-hacker-blue/30 p-3 mb-6 text-center">
                    <p className="text-hacker-blue text-sm">
                        💡 {t('welcome.tip')}
                    </p>
                </div>

                {/* Button */}
                <button
                    onClick={onClose}
                    className="w-full py-3 font-bold tracking-wider bg-hacker-blue/10 border border-hacker-blue text-hacker-blue hover:bg-hacker-blue hover:text-black transition-all"
                >
                    {t('welcome.button')}
                </button>
            </div>
        </div>
    );
};

export default WelcomeModal;
