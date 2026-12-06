import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flower2,
  Home,
  LocateFixed,
  MapPin,
  Maximize2,
  Moon,
  Pause,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CameraMode } from '../game/camera';
import {
  FOOD_DISHES,
  FloorNumber,
  HouseInteractiveState,
  ROOMS,
  RoomId,
  VASE_SPOTS,
  VASE_STYLES,
  VaseStyleId,
} from '../game/houseLayout';
import { MoveInput } from '../game/navigation';
import { NeighborId } from '../game/neighbor';
import { HudSnapshot } from './HouseCanvas';

interface GameHudProps {
  hud: HudSnapshot;
  houseState: HouseInteractiveState;
  cameraMode: CameraMode;
  exploredCount: number;
  muted: boolean;
  vaseTrayOpen: boolean;
  selectedVaseSpot: number;
  onGoPark: () => void;
  onGoTent: () => void;
  onGoYard: () => void;
  onGoNeighbor: (id: NeighborId) => void;
  onSelectFloor: (floor: FloorNumber) => void;
  onSelectRoom: (roomId: RoomId) => void;
  onToggleCameraMode: () => void;
  onInteract: () => void;
  onToggleNight: () => void;
  onToggleMute: () => void;
  onToggleVaseTray: () => void;
  onSelectVaseSpot: (spotIdx: number) => void;
  onPlaceVase: (spotIdx: number, styleId: VaseStyleId | null) => void;
  onResetCharacter: () => void;
  onPause: () => void;
  onVirtualKey: (dir: keyof MoveInput, pressed: boolean) => void;
}

const POSE_LABELS: Record<HudSnapshot['pose'], string> = {
  idle: '悠闲站立',
  walk: '散步中',
  climb: '爬楼梯中',
  sit: '坐着休息中',
  sleep: '小憩中',
  eat: '大口干饭中',
  brush_wash: '刷牙洗脸中',
  swing: '荡秋千中',
  bounce: '跳蹦床中',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  houseState,
  cameraMode,
  exploredCount,
  muted,
  vaseTrayOpen,
  selectedVaseSpot,
  onGoPark,
  onGoTent,
  onGoYard,
  onGoNeighbor,
  onSelectFloor,
  onSelectRoom,
  onToggleCameraMode,
  onInteract,
  onToggleNight,
  onToggleMute,
  onToggleVaseTray,
  onSelectVaseSpot,
  onPlaceVase,
  onResetCharacter,
  onPause,
  onVirtualKey,
}) => {
  const [roomMenuOpen, setRoomMenuOpen] = useState(false);
  const [roomMenuTab, setRoomMenuTab] = useState<'home' | 'neighbors'>('home');

  const placedVaseCount = houseState.vases.filter(Boolean).length;
  const isNight = houseState.isNight;

  const panelClass = isNight
    ? 'bg-[#261f1a]/92 text-[#f6ece0] ring-1 ring-[#d8b791]/25 shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
    : 'bg-[#fcf8f0]/94 text-[#3a2a1e] ring-1 ring-[#8a6445]/22 shadow-[0_8px_24px_rgba(62,44,28,0.12)]';

  const subTextClass = isNight ? 'text-[#cbb69d]' : 'text-[#7c5f48]';

  const carriedDish = houseState.carryingFood
    ? FOOD_DISHES.find((d) => d.id === houseState.carryingFood) ?? null
    : null;

  const interactLabel = (() => {
    const item = hud.nearestInteractable;
    if (!item) return null;
    if (
      hud.pose === 'sit' ||
      hud.pose === 'sleep' ||
      hud.pose === 'swing' ||
      hud.pose === 'bounce' ||
      hud.pose === 'eat' ||
      hud.pose === 'brush_wash'
    ) {
      return item.actionLabelOn;
    }
    if (item.kind === 'dining_table') {
      if (carriedDish) {
        return `把${carriedDish.name}端上饭桌开吃`;
      }
      return houseState.diningDishes.length > 0 ? '坐下享用桌上热饭' : '坐到饭桌旁';
    }
    if (item.kind === 'food_tray') {
      return carriedDish ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'chimney_peek') {
      return houseState.chimneyRingTimer > 0 ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'duck_pond') {
      return houseState.duckFeedTimer > 0 ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'picnic_tent') {
      return houseState.tentLampOn ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'tv') return houseState.tvOn ? item.actionLabelOn : item.actionLabelOff;
    if (item.kind === 'cabinet') {
      return houseState.openCabinets[item.id] ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'stove') {
      return houseState.stoveLit[item.id] ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'bathtub') {
      return houseState.bathBubbles ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'crate') {
      return houseState.warehouseLampOn ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'front_door') {
      return houseState.frontDoorOpen ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'neighbor_npc') {
      if (carriedDish) {
        return `请${item.name}吃${carriedDish.name}`;
      }
      const shortName = item.name.replace('邻居', '');
      return hud.followingNeighbors.includes(shortName) ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'mailbox') {
      return houseState.mailboxOpen ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'cat') {
      return houseState.catHappyTimer > 0 ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'gramophone') {
      return houseState.gramophoneOn ? item.actionLabelOn : item.actionLabelOff;
    }
    if (item.kind === 'bubble_machine') {
      return houseState.bubbleMachineOn ? item.actionLabelOn : item.actionLabelOff;
    }
    return item.actionLabelOff;
  })();

  const handleUtilityClick = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    fn();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Room Plaque + Outdoor & Floor Switcher */}
        <div className="pointer-events-auto relative flex flex-col gap-2">
          <div className={`flex flex-wrap items-center gap-3 rounded-xl px-3.5 py-2 ${panelClass}`}>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold tracking-wide sm:text-base whitespace-nowrap">
                  {hud.room.name}
                </span>
                <span className={`text-xs ${subTextClass} whitespace-nowrap`}>
                  · {POSE_LABELS[hud.pose]}
                </span>
              </div>
              <div className={`text-[11px] tabular-nums ${subTextClass}`}>
                {carriedDish ? (
                  <span className="font-semibold text-[#c2593f]">
                    正端着：{carriedDish.name} · 可去餐厅吃或请邻居小晴/小宇吃！
                  </span>
                ) : (
                  <>
                    已逛区域 {exploredCount}/{ROOMS.length} · 门口花瓶 {placedVaseCount}/{VASE_SPOTS.length}
                    {hud.followingNeighbors.length > 0
                      ? ` · 邻居${hud.followingNeighbors.join('、')}同行中`
                      : ''}
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#8a6445]/12 p-0.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onGoPark)}
                aria-label="去鸭子池塘公园"
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.room.id === 'park_pond'
                    ? 'bg-[#468287] text-[#fffdf9]'
                    : isNight
                    ? 'text-[#decab2] hover:bg-[#ffffff]/10'
                    : 'text-[#396b70] hover:bg-[#468287]/14'
                }`}
              >
                池塘
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onGoTent)}
                aria-label="走进露营大帐篷"
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.room.id === 'camping_tent'
                    ? 'bg-[#c46a3f] text-[#fffdf9]'
                    : isNight
                    ? 'text-[#decab2] hover:bg-[#ffffff]/10'
                    : 'text-[#964926] hover:bg-[#c46a3f]/14'
                }`}
              >
                帐篷
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onGoYard)}
                aria-label="出门去院子游乐场"
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.room.id === 'yard'
                    ? 'bg-[#4f8a58] text-[#fffdf9]'
                    : isNight
                    ? 'text-[#decab2] hover:bg-[#ffffff]/10'
                    : 'text-[#3f6b47] hover:bg-[#4f8a58]/14'
                }`}
              >
                院子
              </button>
              {([1, 2, 3, 4] as FloorNumber[]).map((f) => {
                const active =
                  hud.floor === f &&
                  !hud.room.isOutdoor &&
                  hud.room.id !== 'neighbor_house';
                const label = f === 4 ? '烟囱' : `${f}F`;
                const ariaLabel = f === 4 ? '爬进屋顶烟囱' : `前往${f}楼`;
                return (
                  <button
                    key={f}
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(() => onSelectFloor(f))}
                    aria-label={ariaLabel}
                    className={`rounded-md px-2 py-1 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#c2593f] text-[#fffdf9]'
                        : isNight
                        ? 'text-[#decab2] hover:bg-[#ffffff]/10'
                        : 'text-[#5f4634] hover:bg-[#8a6445]/12'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(() => onGoNeighbor('xiaoqing'))}
                aria-label="去找邻居小晴"
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.room.id === 'neighbor_yard' || hud.room.id === 'neighbor_house'
                    ? 'bg-[#3d787d] text-[#fffdf9]'
                    : isNight
                    ? 'text-[#cde5e3] hover:bg-[#ffffff]/10'
                    : 'text-[#2e6368] hover:bg-[#3d787d]/15'
                }`}
              >
                小晴
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(() => onGoNeighbor('xiaoyu'))}
                aria-label="去找邻居小宇（同款三层小屋）"
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.room.id.startsWith('twin_')
                    ? 'bg-[#4677a0] text-[#fffdf9]'
                    : isNight
                    ? 'text-[#cde2f5] hover:bg-[#ffffff]/10'
                    : 'text-[#315d82] hover:bg-[#4677a0]/16'
                }`}
              >
                小宇
              </button>
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-expanded={roomMenuOpen}
              aria-label="房间直达列表"
              onClick={handleUtilityClick(() => {
                setRoomMenuOpen((v) => {
                  const next = !v;
                  if (next) {
                    const inNeighborArea =
                      hud.room.id === 'neighbor_yard' ||
                      hud.room.id === 'neighbor_house' ||
                      hud.room.id.startsWith('twin_');
                    setRoomMenuTab(inNeighborArea ? 'neighbors' : 'home');
                  }
                  return next;
                });
              })}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                roomMenuOpen
                  ? 'bg-[#c2593f] text-white'
                  : isNight
                  ? 'bg-[#ffffff]/10 text-[#efe2d2] hover:bg-[#ffffff]/16'
                  : 'bg-[#8a6445]/10 text-[#4f392a] hover:bg-[#8a6445]/18'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>去房间</span>
            </button>
          </div>

          {/* Compact Room Directory Dropdown */}
          {roomMenuOpen && (
            <div className={`w-72 rounded-xl p-3 sm:w-80 ${panelClass}`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-[#8a6445]/12 p-0.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(() => setRoomMenuTab('home'))}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      roomMenuTab === 'home'
                        ? 'bg-[#c2593f] text-white'
                        : isNight
                        ? 'text-[#decab2] hover:bg-[#ffffff]/10'
                        : 'text-[#5f4634] hover:bg-[#8a6445]/12'
                    }`}
                  >
                    我家与草坪
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(() => setRoomMenuTab('neighbors'))}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      roomMenuTab === 'neighbors'
                        ? 'bg-[#4677a0] text-white'
                        : isNight
                        ? 'text-[#cde2f5] hover:bg-[#ffffff]/10'
                        : 'text-[#315d82] hover:bg-[#4677a0]/14'
                    }`}
                  >
                    小晴与小宇家
                  </button>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="关闭房间列表"
                  onClick={handleUtilityClick(() => setRoomMenuOpen(false))}
                  className="rounded p-1 hover:bg-[#8a6445]/15 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-2">
                {([4, 3, 2, 1] as FloorNumber[]).map((floorNum) => {
                  const floorRooms = ROOMS.filter((r) => {
                    const isNeighborRoom =
                      r.id === 'neighbor_yard' ||
                      r.id === 'neighbor_house' ||
                      r.id.startsWith('twin_');
                    return r.floor === floorNum && (roomMenuTab === 'neighbors' ? isNeighborRoom : !isNeighborRoom);
                  });
                  if (floorRooms.length === 0) return null;
                  return (
                    <div key={floorNum}>
                      <div className={`mb-1 text-[11px] font-medium ${subTextClass}`}>
                        {roomMenuTab === 'neighbors'
                          ? floorNum === 4
                            ? '小宇家屋顶 · 同款可爬烟囱'
                            : floorNum === 3
                            ? '小宇家三楼 · 同款三角阁楼'
                            : floorNum === 2
                            ? '小宇家二楼 · 同款方正房间'
                            : '邻里小院 · 小晴茶室 · 小宇家一楼'
                          : floorNum === 4
                          ? '屋顶 · 砖砌大烟囱（顺爬梯进入）'
                          : floorNum === 3
                          ? '三楼 · 三角屋顶阁楼'
                          : floorNum === 2
                          ? '二楼 · 方正房间'
                          : '一楼（含餐厅）· 室外草坪与帐篷'}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {floorRooms.map((room) => {
                          const isCurrent = hud.room.id === room.id;
                          return (
                            <button
                              key={room.id}
                              type="button"
                              tabIndex={-1}
                              onClick={handleUtilityClick(() => {
                                onSelectRoom(room.id);
                                setRoomMenuOpen(false);
                              })}
                              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#c2593f] text-white'
                                  : isNight
                                  ? 'bg-[#ffffff]/10 text-[#f2e7d8] hover:bg-[#ffffff]/18'
                                  : 'bg-[#8a6445]/10 text-[#473325] hover:bg-[#8a6445]/20'
                              }`}
                            >
                              {room.shortName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Follow/Overview Camera Toggle + Compact Utility Actions */}
        <div className={`pointer-events-auto flex items-center gap-1.5 rounded-xl p-1.5 ${panelClass}`}>
          <button
            type="button"
            tabIndex={-1}
            onClick={handleUtilityClick(onToggleCameraMode)}
            aria-label={cameraMode === 'follow' ? '切换到全景查看' : '切换到跟随小人视角'}
            aria-pressed={cameraMode === 'overview'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              cameraMode === 'follow'
                ? isNight
                  ? 'bg-[#4f8a58] text-white hover:bg-[#467c4e]'
                  : 'bg-[#4f8a58]/16 text-[#2f6137] hover:bg-[#4f8a58]/24'
                : 'bg-[#3d6b82] text-white hover:bg-[#335b70]'
            }`}
          >
            {cameraMode === 'follow' ? (
              <>
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>全景查看</span>
              </>
            ) : (
              <>
                <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                <span>跟随小人</span>
              </>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={handleUtilityClick(onToggleVaseTray)}
            aria-label="摆放门口花瓶"
            aria-pressed={vaseTrayOpen}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              vaseTrayOpen
                ? 'bg-[#c2593f] text-white'
                : isNight
                ? 'bg-[#ffffff]/10 text-[#f5e9da] hover:bg-[#ffffff]/16'
                : 'bg-[#c2593f]/12 text-[#8f3924] hover:bg-[#c2593f]/20'
            }`}
          >
            <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>摆花瓶</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={handleUtilityClick(onToggleNight)}
            aria-label={isNight ? '切换到白天' : '切换到夜晚'}
            title={isNight ? '切换到白天' : '切换到夜晚'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isNight ? 'hover:bg-[#ffffff]/12' : 'hover:bg-[#8a6445]/12'
            }`}
          >
            {isNight ? <Sun className="h-4 w-4 text-[#f5cb6e]" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={handleUtilityClick(onToggleMute)}
            aria-label={muted ? '开启音效' : '关闭音效'}
            title={muted ? '开启音效' : '关闭音效'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isNight ? 'hover:bg-[#ffffff]/12' : 'hover:bg-[#8a6445]/12'
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={handleUtilityClick(onResetCharacter)}
            aria-label="回到大门口"
            title="回到大门口"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isNight ? 'hover:bg-[#ffffff]/12' : 'hover:bg-[#8a6445]/12'
            }`}
          >
            <Home className="h-4 w-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={handleUtilityClick(onPause)}
            aria-label="暂停与小屋指南"
            title="暂停 [P]"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isNight ? 'hover:bg-[#ffffff]/12' : 'hover:bg-[#8a6445]/12'
            }`}
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Perimeter Row: Doorway Vase Tray (left) + Centered Contextual Interaction Prompt + Mobile D-Pad */}
      <div className="relative flex flex-col items-center gap-2 sm:block sm:min-h-[44px]">
        {/* Doorway Vase Decorator Panel (anchored bottom-left on desktop) */}
        {vaseTrayOpen && (
          <div className="pointer-events-auto sm:absolute sm:bottom-0 sm:left-0">
            <div className={`w-[320px] max-w-[92vw] rounded-xl p-3.5 sm:w-[368px] ${panelClass}`}>
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold">大门口花瓶摆放</div>
                  <div className={`text-[11px] ${subTextClass}`}>
                    先选门廊位置，再挑选喜欢的花瓶样式
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="关闭花瓶托盘"
                  onClick={handleUtilityClick(onToggleVaseTray)}
                  className="rounded p-1 hover:bg-[#8a6445]/15 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 4 Porch Pedestal Selector Tabs */}
              <div className="mb-2.5 grid grid-cols-4 gap-1">
                {VASE_SPOTS.map((spot, idx) => {
                  const active = selectedVaseSpot === idx;
                  const hasVase = !!houseState.vases[idx];
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      tabIndex={-1}
                      onClick={handleUtilityClick(() => onSelectVaseSpot(idx))}
                      className={`rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                        active
                          ? 'bg-[#c2593f] text-white'
                          : isNight
                          ? 'bg-[#ffffff]/10 text-[#efe2d2] hover:bg-[#ffffff]/18'
                          : 'bg-[#8a6445]/10 text-[#4a3627] hover:bg-[#8a6445]/18'
                      }`}
                    >
                      {spot.label.replace('门廊', '')}
                      {hasVase ? ' · 满' : ''}
                    </button>
                  );
                })}
              </div>

              {/* 5 Vase Style Choices + Remove */}
              <div className="grid grid-cols-3 gap-1.5">
                {VASE_STYLES.map((style) => {
                  const selected = houseState.vases[selectedVaseSpot] === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      tabIndex={-1}
                      onClick={handleUtilityClick(() => onPlaceVase(selectedVaseSpot, style.id))}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#c2593f] text-white'
                          : isNight
                          ? 'bg-[#ffffff]/10 text-[#f3e8da] hover:bg-[#ffffff]/18'
                          : 'bg-[#8a6445]/8 text-[#3e2d20] hover:bg-[#8a6445]/16'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/15"
                        style={{ backgroundColor: style.flowerColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{style.name}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleUtilityClick(() => onPlaceVase(selectedVaseSpot, null))}
                  className={`rounded-lg px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    houseState.vases[selectedVaseSpot] === null
                      ? 'bg-[#6b5a4d] text-white'
                      : isNight
                      ? 'bg-[#ffffff]/8 text-[#cbb69d] hover:bg-[#ffffff]/14'
                      : 'bg-[#8a6445]/8 text-[#785c47] hover:bg-[#8a6445]/16'
                  }`}
                >
                  收起花瓶
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Always-Centered Contextual Interaction Prompt */}
        <div className="pointer-events-auto flex items-center justify-center sm:absolute sm:bottom-0 sm:left-1/2 sm:-translate-x-1/2">
          {hud.nearestInteractable && interactLabel ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={handleUtilityClick(onInteract)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#c2593f] px-4 py-2 text-xs font-semibold text-[#fffdf9] shadow-[0_6px_18px_rgba(194,89,63,0.34)] transition-transform duration-150 hover:bg-[#ac4a31] active:scale-[0.98] whitespace-nowrap cursor-pointer sm:text-sm"
            >
              <span className="rounded bg-[#ffffff]/20 px-1.5 py-0.5 text-[11px] font-bold">E</span>
              <span>{interactLabel}</span>
            </button>
          ) : (
            <div className={`hidden rounded-lg px-3.5 py-1.5 text-xs whitespace-nowrap sm:block ${panelClass}`}>
              {hud.room.description}
            </div>
          )}
        </div>

        {/* Compact Touch D-Pad (shown on small mobile screens only) */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:hidden">
          {(['left', 'up', 'down', 'right'] as const).map((dir) => {
            const Icon =
              dir === 'left'
                ? ChevronLeft
                : dir === 'right'
                ? ChevronRight
                : dir === 'up'
                ? ChevronUp
                : ChevronDown;
            const aria =
              dir === 'left'
                ? '向左走'
                : dir === 'right'
                ? '向右走'
                : dir === 'up'
                ? '上楼'
                : '下楼';
            return (
              <button
                key={dir}
                type="button"
                tabIndex={-1}
                aria-label={aria}
                onPointerDown={() => onVirtualKey(dir, true)}
                onPointerUp={() => onVirtualKey(dir, false)}
                onPointerLeave={() => onVirtualKey(dir, false)}
                onPointerCancel={() => onVirtualKey(dir, false)}
                className={`flex h-11 w-11 items-center justify-center rounded-xl active:scale-95 ${panelClass}`}
              >
                <Icon className="h-5 w-5" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
