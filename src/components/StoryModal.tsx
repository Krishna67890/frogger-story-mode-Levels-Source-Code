import React from 'react';

interface StoryModalProps {
  title: string;
  speaker: string;
  avatarEmoji: string;
  message: string;
  onClose: () => void;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  title,
  speaker,
  avatarEmoji,
  message,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-slate-900 via-purple-950 to-slate-950 border-2 border-emerald-500/50 rounded-2xl p-6 text-white shadow-2xl shadow-emerald-900/40">
        <div className="flex items-center gap-4 mb-4 border-b border-white/10 pb-3">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-3xl shadow-inner">
            {avatarEmoji}
          </div>
          <div>
            <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">{title}</span>
            <h3 className="text-xl font-bold text-white">{speaker}</h3>
          </div>
        </div>

        <div className="bg-black/40 rounded-xl p-4 border border-white/10 mb-6 min-h-[90px] flex items-center">
          <p className="text-slate-200 text-base leading-relaxed italic">"{message}"</p>
        </div>

        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition-all transform active:scale-95"
          >
            Continue Adventure ➔
          </button>
        </div>
      </div>
    </div>
  );
};
