import React from 'react';

interface TitleOverlayProps {
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
      {/* Upper-left calm sky negative space lockup */}
      <div className="pointer-events-auto max-w-xs sm:max-w-sm">
        <div className="inline-flex flex-col items-start rounded-2xl bg-[#fbf7ef]/92 px-6 py-5 shadow-[0_12px_32px_rgba(62,44,28,0.14)] ring-1 ring-[#8a6445]/20">
          {/* Bespoke inline SVG Triangular House Emblem */}
          <div className="mb-3 flex items-center gap-3.5">
            <svg
              viewBox="0 0 56 56"
              className="h-12 w-12 shrink-0"
              aria-hidden="true"
            >
              {/* Classic rectangular house body + triangular roof */}
              <polygon
                points="28,6 52,25 4,25"
                fill="#C2593F"
                stroke="#6E3925"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect
                x="10"
                y="25"
                width="36"
                height="24"
                fill="#F8F2E7"
                stroke="#7A5033"
                strokeWidth="2.2"
              />
              <line x1="10" y1="37" x2="46" y2="37" stroke="#855A3B" strokeWidth="2" />
              <circle cx="28" cy="18" r="3" fill="#5A768C" />
              <rect x="16" y="40" width="7" height="9" rx="3" fill="#A66D42" />
              <rect x="31" y="29" width="7" height="5" rx="1" fill="#A8D0DC" />
            </svg>
            <div>
              <h1 className="font-display text-3xl font-bold tracking-wide text-[#3b291d] sm:text-4xl">
                暖暖小屋
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#7b5d46]">
                三层方屋三角顶 · 广阔草坪与两位好邻居
              </p>
            </div>
          </div>

          <p className="mb-4 text-sm leading-relaxed text-[#5c4534]">
            小人走到哪，镜头就平滑跟到哪！左边是游乐场、大帐篷和鸭子池塘，右边住着青顶茶室的邻居小晴，以及住在跟你一模一样同款三层小屋里的邻居小宇，随时去串门、上楼爬烟囱、邀他们一起玩！
          </p>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c2593f] px-6 py-2.5 text-sm font-semibold text-[#fffdf9] shadow-[0_4px_12px_rgba(194,89,63,0.35)] transition-transform duration-150 hover:bg-[#ad4b33] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            进入小屋
          </button>
        </div>
      </div>

      {/* Flat, borderless single-line control hint in bottom safe margin */}
      <div className="flex justify-center pb-1">
        <p className="rounded-lg bg-[#fbf7ef]/80 px-4 py-1.5 text-xs font-medium text-[#4d392a]">
          WASD / 方向键移动 · 摄像头自动跟随小人 · 点击任意位置走过去 · E 互动 · 右上角可切换全景
        </p>
      </div>
    </div>
  );
};
