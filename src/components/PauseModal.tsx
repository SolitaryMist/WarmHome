import React from 'react';
import { ROOMS, VASE_SPOTS } from '../game/houseLayout';

interface PauseModalProps {
  exploredCount: number;
  placedVaseCount: number;
  onResume: () => void;
  onReset: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  exploredCount,
  placedVaseCount,
  onResume,
  onReset,
  onReturnTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#231912]/55 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#fbf7ef] p-6 text-[#3a2a1e] shadow-[0_20px_50px_rgba(35,25,18,0.35)] ring-1 ring-[#8a6445]/25">
        <h2 id="pause-title" className="font-display text-2xl font-bold text-[#3a2a1e]">
          三角小屋暂停
        </h2>
        <p className="mt-1 text-xs text-[#7c5f48]">
          随时使用方向键、WASD 或直接点击房间带小人串门。
        </p>

        {/* Tabular stats */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f1e9dc] p-3.5">
          <div>
            <div className="text-[11px] font-medium text-[#7c5f48]">已探索房间</div>
            <div className="mt-0.5 text-xl font-bold tabular-nums text-[#3a2a1e]">
              {exploredCount} / {ROOMS.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#7c5f48]">门口已摆花瓶</div>
            <div className="mt-0.5 text-xl font-bold tabular-nums text-[#3a2a1e]">
              {placedVaseCount} / {VASE_SPOTS.length}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-1 text-xs leading-relaxed text-[#5c4534]">
          <div>· 移动：WASD / 方向键、点击任意房间或拖拽小人</div>
          <div>· 互动：靠近沙发、电视、柜子、床、灶台或浴缸后按 E</div>
          <div>· 花瓶：点击右上角「摆花瓶」或直接点击大门口花台</div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-xl bg-[#c2593f] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ac4a31] cursor-pointer"
          >
            继续游玩
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReset}
              className="rounded-xl bg-[#eadfce] px-3 py-2 text-xs font-semibold text-[#4c3728] transition-colors hover:bg-[#dfd1bc] cursor-pointer"
            >
              重置小屋
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="rounded-xl bg-[#eadfce] px-3 py-2 text-xs font-semibold text-[#4c3728] transition-colors hover:bg-[#dfd1bc] cursor-pointer"
            >
              返回封面
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
