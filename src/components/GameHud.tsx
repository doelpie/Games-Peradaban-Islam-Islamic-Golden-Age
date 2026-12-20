import React, { useState } from 'react';
import {
  PRAYER_SEQUENCE,
  PROFESSIONS,
  STORY_ERAS,
  WORLD_LANDMARKS,
} from '../game/content';
import { getActiveMission } from '../game/rules';
import { GameSessionState, ProfessionId } from '../game/types';
import { ProximityContext } from './WorldViewport';

export type RadioChannelId = 'off' | 'berita_pasar' | 'podcast_hikmah' | 'perkusi_akustik';

export const RADIO_CHANNELS: Array<{ id: RadioChannelId; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'berita_pasar', label: 'Berita Pasar' },
  { id: 'podcast_hikmah', label: 'Podcast Hikmah' },
  { id: 'perkusi_akustik', label: 'Perkusi Akustik' },
];

interface GameHudProps {
  session: GameSessionState;
  proximity: ProximityContext;
  muted: boolean;
  radioChannel: RadioChannelId;
  onToggleMute: () => void;
  onCycleRadio: () => void;
  onSwapCharacter: () => void;
  onResetSupplyMission: () => void;
  onOpenPause: () => void;
  onOpenCodex: () => void;
  onOpenBuildMenu: () => void;
  onSwitchProfession: (prof: ProfessionId) => void;
  onQuickInfaq: () => void;
  onTriggerInteract: () => void;
  onTriggerVehicleHint: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  session,
  proximity,
  muted,
  radioChannel,
  onToggleMute,
  onCycleRadio,
  onSwapCharacter,
  onResetSupplyMission,
  onOpenPause,
  onOpenCodex,
  onOpenBuildMenu,
  onSwitchProfession,
  onQuickInfaq,
  onTriggerInteract,
  onTriggerVehicleHint,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const activeMission = getActiveMission(session);
  const currentPrayer = proximity.livePrayerTime || PRAYER_SEQUENCE[session.prayerIndex];
  const eraInfo = STORY_ERAS[session.character.storyEra];
  const builtCount = session.plots.filter((p) => p.builtType !== null).length;
  const radioLabel = RADIO_CHANNELS.find((r) => r.id === radioChannel)?.label ?? 'Off';

  const targetLandmark = activeMission?.targetLandmarkId
    ? WORLD_LANDMARKS.find((l) => l.id === activeMission.targetLandmarkId) || null
    : null;

  const missionDistMeters = targetLandmark
    ? Math.round(
        Math.hypot(proximity.playerX - targetLandmark.x, proximity.playerZ - targetLandmark.z),
      )
    : null;

  // Map world coordinates (-68..68) into 116x116 minimap SVG space
  const toMapCoord = (val: number) => 58 + (val / 68) * 50;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* TOP-LEFT PERIMETER CLUSTER: Character, Era, Prayer Time & Live Metrics */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-4 pointer-events-auto rounded-xl border border-[#c8a253]/30 bg-[#0d1c18]/92 px-3 py-2.5 sm:px-4 sm:py-3 shadow-lg max-w-[calc(100vw-164px)] sm:max-w-[360px]">
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#cfc6b0]">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-semibold text-[#f5efe2] truncate">
              {session.character.gender === 'pria' ? 'Tariq' : 'Layla'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold text-[#f5d07a]">
              {proximity.formattedClock}
            </span>
            <span aria-hidden="true">·</span>
            <span>{currentPrayer}</span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onSwapCharacter();
            }}
            className="px-2 py-0.5 rounded bg-[#18382f] hover:bg-[#224f42] border border-[#c8a253]/35 text-[10px] font-bold text-[#f5e7c1] whitespace-nowrap shrink-0 cursor-pointer"
          >
            [C] {session.character.gender === 'pria' ? 'Ke Layla' : 'Ke Tariq'}
          </button>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-[#9ec4b9] truncate">
          <span className="truncate">
            {session.character.storyEra === 'pra_daulah'
              ? 'Madinat Al-Noor · Perjuangan Dakwah'
              : 'Madinat Al-Noor · Daulah Khilafah'}
          </span>
          {proximity.isAdzanActive && (
            <span className="px-1.5 py-0.5 rounded bg-[#c89b3c] text-[#0c1815] font-bold text-[10px] shrink-0">
              Adzan {currentPrayer}
            </span>
          )}
        </div>

        {/* Hero-to-Kicker 3:1 Tabular Readouts */}
        <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3 border-t border-[#c8a253]/15 pt-2">
          <div>
            <div className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#c8a253]">
              DINAR
            </div>
            <div className="font-mono-num text-base sm:text-xl font-bold text-[#f7efe0]">
              {Math.round(session.dinar)}
            </div>
          </div>
          <div>
            <div className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#72c5b8]">
              ILMU
            </div>
            <div className="font-mono-num text-base sm:text-xl font-bold text-[#f7efe0]">
              {Math.round(session.ilmu)}
            </div>
          </div>
          <div>
            <div className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#8fd19e]">
              MAKMUR
            </div>
            <div className="font-mono-num text-base sm:text-xl font-bold text-[#f7efe0]">
              {Math.round(session.ummahProsperity)}%
            </div>
          </div>
        </div>

        {/* Amanah Syar'i Integrity Bar */}
        <div className="mt-2">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-[#c7bfa8] mb-1">
            <span className="truncate">Amanah Syar’i</span>
            <span className="font-mono-num font-semibold text-[#f5efe2] shrink-0">
              {Math.round(session.amanah)}% · {builtCount}/{session.plots.length}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#07100e] overflow-hidden border border-[#c8a253]/20">
            <div
              className="h-full bg-[#1fa37c] transition-transform duration-300 origin-left"
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, session.amanah / 100))})`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Supply Delivery Mini-Mission Status Bar & Feedback Stack below Top-Left Card */}
      <div className="fixed top-[186px] left-4 hidden lg:flex flex-col gap-2 max-w-[360px] pointer-events-auto">
        {proximity.supplyPhase === 'carrying' && (
          <div className="rounded-xl border border-[#28c794]/50 bg-[#0d221c]/94 px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between text-xs font-bold text-[#6ee7b7]">
              <span>Antar Suplai → Dapur Umum Baitul Mal</span>
              <span className="font-mono-num text-[#f5d07a]">
                {Math.ceil(proximity.supplyTimeRemainingSec)} dtk
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#07100e] overflow-hidden">
              <div
                className="h-full bg-[#28c794] origin-left transition-transform duration-150"
                style={{
                  transform: `scaleX(${Math.max(0, Math.min(1, proximity.supplyTimeRemainingSec / 75))})`,
                }}
              />
            </div>
          </div>
        )}
        {proximity.supplyPhase === 'expired' && (
          <div className="rounded-xl border border-[#d96b5f]/50 bg-[#2c1515]/94 px-3.5 py-2 shadow-lg flex items-center justify-between gap-2">
            <span className="text-xs text-[#fce8e6]">Waktu pengiriman logistik habis.</span>
            <button
              type="button"
              onClick={onResetSupplyMission}
              className="px-2.5 py-1 rounded bg-[#c89b3c] text-[#0c1815] font-bold text-[11px] cursor-pointer shrink-0"
            >
              Ulangi
            </button>
          </div>
        )}
        {proximity.supplyPhase === 'idle' && (
          <div className="rounded-xl border border-[#f5b942]/35 bg-[#0e1f1b]/88 px-3 py-1.5 text-[11px] text-[#e6d7b0]">
            Logistik Pelabuhan → Dapur Umum (Titik emas di selatan-timur)
          </div>
        )}
        {session.lastFeedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 shadow-lg ${
              session.lastFeedback.tone === 'teguran'
                ? 'bg-[#2c1515]/95 border-[#d96b5f]/50 text-[#fce8e6]'
                : 'bg-[#0e221d]/92 border-[#c8a253]/35 text-[#f5efe2]'
            }`}
          >
            <div className="text-xs font-bold">{session.lastFeedback.title}</div>
            <div className="text-[11px] text-[#cfc8b6] leading-snug mt-0.5 line-clamp-2">
              {session.lastFeedback.detail}
            </div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT PERIMETER CLUSTER: Live Geometric Minimap & Utility Controls */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 pointer-events-auto flex items-start gap-2">
        <div className="flex flex-row sm:flex-col gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 rounded-lg border border-[#c8a253]/30 bg-[#0d1c18]/92 flex items-center justify-center text-[#f5efe2] hover:border-[#d9b15f] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              {muted ? (
                <path d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6" />
              ) : (
                <path d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Panduan Syariah dan Daftar Misi"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCodex();
            }}
            className="w-10 h-10 rounded-lg border border-[#c8a253]/30 bg-[#0d1c18]/92 flex items-center justify-center text-[#d9b15f] hover:border-[#d9b15f] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Jeda Permainan"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            className="w-10 h-10 rounded-lg border border-[#c8a253]/30 bg-[#0d1c18]/92 flex items-center justify-center text-[#f5efe2] hover:border-[#d9b15f] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>
        </div>

        {/* Live World-Projected Minimap (Desktop/Tablet) */}
        <div className="hidden sm:block rounded-xl border border-[#c8a253]/35 bg-[#0d1c18]/94 p-2 shadow-lg">
          <svg
            viewBox="0 0 116 116"
            className="w-28 h-28 rounded-lg bg-[#132620]"
            aria-label="Peta Kota Madinat Al-Noor"
          >
            {/* Turquoise Coastal Harbor Bay (East x > 14.5) */}
            <rect
              x={toMapCoord(14.5)}
              y="0"
              width={116 - toMapCoord(14.5)}
              height="116"
              fill="#1b5e6b"
            />
            {/* East Campus Quay Terrace */}
            <rect
              x={toMapCoord(15)}
              y={toMapCoord(-38)}
              width={toMapCoord(39) - toMapCoord(15)}
              height={toMapCoord(54) - toMapCoord(-38)}
              fill="#264038"
            />
            {/* Grand Waterfront Mosque Island */}
            <circle cx={toMapCoord(64)} cy={toMapCoord(-28)} r="7" fill="#1e8a8a" />

            {/* Outer West Ring & Coastal Boulevard */}
            <line
              x1={toMapCoord(-52)}
              y1={toMapCoord(-52)}
              x2={toMapCoord(-52)}
              y2={toMapCoord(52)}
              stroke="#2c443c"
              strokeWidth="4"
            />
            <line
              x1={toMapCoord(0)}
              y1={toMapCoord(-62)}
              x2={toMapCoord(0)}
              y2={toMapCoord(62)}
              stroke="#3b5b50"
              strokeWidth="5"
            />
            <line
              x1={toMapCoord(-62)}
              y1={toMapCoord(4)}
              x2={toMapCoord(36)}
              y2={toMapCoord(4)}
              stroke="#355248"
              strokeWidth="5"
            />

            {/* Supply Pickup / Dropoff Beacons */}
            {proximity.supplyPhase !== 'carrying' && (
              <circle
                cx={toMapCoord(11.5)}
                cy={toMapCoord(38)}
                r="3.6"
                fill="#f5b942"
              />
            )}
            {proximity.supplyPhase === 'carrying' && (
              <circle
                cx={toMapCoord(-13.5)}
                cy={toMapCoord(-28)}
                r="4"
                fill="#28c794"
              />
            )}

            {/* Build Plots */}
            {session.plots.map((pl) => (
              <rect
                key={pl.id}
                x={toMapCoord(pl.x) - 3}
                y={toMapCoord(pl.z) - 3}
                width="6"
                height="6"
                rx="1"
                fill={pl.builtType ? '#34d399' : 'none'}
                stroke={pl.builtType ? '#10b981' : '#c8a253'}
                strokeWidth="1.2"
              />
            ))}

            {/* 5 Core Landmarks */}
            {WORLD_LANDMARKS.map((lm) => (
              <circle
                key={lm.id}
                cx={toMapCoord(lm.x)}
                cy={toMapCoord(lm.z)}
                r={lm.kind === 'masjid_jami' ? 5 : 3.8}
                fill={lm.kind === 'masjid_jami' ? '#d9b15f' : '#56b4a9'}
              />
            ))}

            {/* Active Mission Waypoint Ring */}
            {targetLandmark && (
              <circle
                cx={toMapCoord(targetLandmark.x)}
                cy={toMapCoord(targetLandmark.z)}
                r="7.5"
                fill="none"
                stroke="#f6c453"
                strokeWidth="1.8"
              />
            )}

            {/* Player / Vehicle Position & Heading */}
            <g
              transform={`translate(${toMapCoord(proximity.playerX)}, ${toMapCoord(
                proximity.playerZ,
              )}) rotate(${(-proximity.playerHeading * 180) / Math.PI})`}
            >
              <polygon points="0,-5.5 4,4.5 0,2.5 -4,4.5" fill="#ffffff" />
            </g>
          </svg>
          <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleRadio();
              }}
              className="px-1.5 py-0.5 rounded bg-[#142d26] hover:bg-[#1e4238] border border-[#c8a253]/30 text-[#d9c391] font-semibold truncate max-w-[112px] cursor-pointer"
              title="Ganti Saluran Radio Kendaraan"
            >
              Radio: {radioLabel}
            </button>
          </div>
          {proximity.activeVehicleLabel && (
            <div className="mt-1 text-center font-mono-num text-[11px] font-bold text-[#d9b15f]">
              {proximity.speedKmh} km/j
            </div>
          )}
        </div>
      </div>

      {/* PROXIMITY INTERACTION PROMPT (Above Bottom Dock) */}
      {(proximity.nearbyLandmark ||
        proximity.nearbyPlot ||
        proximity.nearbyVehicleId ||
        proximity.activeVehicleId) && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-2">
          {proximity.nearbyLandmark && (
            <button
              type="button"
              onClick={onTriggerInteract}
              className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] font-bold text-xs shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              [E] Masuk {proximity.nearbyLandmark.name}
            </button>
          )}
          {!proximity.nearbyLandmark && proximity.nearbyPlot && (
            <button
              type="button"
              onClick={onTriggerInteract}
              className="px-4 py-2 rounded-lg bg-[#1d7a61] hover:bg-[#239174] text-[#fdf8ed] font-bold text-xs shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              [E] {proximity.nearbyPlot.builtType ? 'Tinjau' : 'Bangun di'}{' '}
              {proximity.nearbyPlot.label}
            </button>
          )}
          {proximity.activeVehicleId ? (
            <button
              type="button"
              onClick={onTriggerVehicleHint}
              className="px-3.5 py-2 rounded-lg bg-[#132923]/95 border border-[#c8a253]/40 text-[#f5efe2] font-semibold text-xs shadow-lg whitespace-nowrap shrink-0"
            >
              Mengemudi {proximity.activeVehicleLabel} · Tekan [F] Turun
            </button>
          ) : (
            proximity.nearbyVehicleId && (
              <button
                type="button"
                onClick={onTriggerVehicleHint}
                className="px-3.5 py-2 rounded-lg bg-[#132923]/95 border border-[#c8a253]/40 text-[#f5efe2] font-semibold text-xs shadow-lg whitespace-nowrap shrink-0"
              >
                Dekat Kendaraan · Tekan [F] Kemudikan
              </button>
            )
          )}
        </div>
      )}

      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto w-[min(940px,95vw)] transition-transform duration-200"
        style={{
          transform: dockCollapsed ? 'translateY(calc(100% - 32px))' : 'translateY(0)',
        }}
      >
        <div className="flex justify-center mb-1">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setDockCollapsed((v) => !v);
            }}
            className="px-3 py-1 rounded-t-lg border border-b-0 border-[#c8a253]/30 bg-[#0d1c18]/94 text-[11px] font-semibold text-[#d9b15f] hover:text-[#f5efe2] cursor-pointer whitespace-nowrap shrink-0"
          >
            {dockCollapsed ? '▴ Tampilkan Panel Kontrol' : '▾ Sembunyikan Panel'}
          </button>
        </div>

        <div className="rounded-xl border border-[#c8a253]/35 bg-[#0d1c18]/94 px-4 py-3 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Active Mission Info */}
          <div className="min-w-0 flex-1">
            {activeMission ? (
              <>
                <div className="flex items-center gap-2 text-xs font-bold text-[#d9b15f] truncate">
                  <span className="truncate">{activeMission.title}</span>
                  {missionDistMeters !== null && (
                    <span className="font-mono-num text-[#9ec4b9] shrink-0">
                      · {missionDistMeters}m
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#dfd8c5] truncate mt-0.5">
                  {activeMission.description}
                </p>
              </>
            ) : (
              <>
                <div className="text-xs font-bold text-[#6ee7b7]">
                  Seluruh Misi Utama {eraInfo.title} Tuntas!
                </div>
                <p className="text-xs text-[#dfd8c5] truncate mt-0.5">
                  Mode Open World Bebas: teruskan membangun kota, berniaga halal, dan berwakaf.
                </p>
              </>
            )}
          </div>

          {/* Profession Segmented Controls */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#08120f] border border-[#c8a253]/20 overflow-x-auto">
            {(Object.keys(PROFESSIONS) as ProfessionId[]).map((pid) => {
              const active = session.profession === pid;
              const shortTitle =
                pid === 'pedagang'
                  ? 'Niaga'
                  : pid === 'penuntut_ilmu'
                    ? 'Ilmu'
                    : pid === 'tenaga_kesehatan'
                      ? 'Medis'
                      : 'Wakaf';
              return (
                <button
                  key={pid}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSwitchProfession(pid);
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#196452] text-[#fdf8ed]'
                      : 'text-[#b5ad99] hover:text-[#f5efe2]'
                  }`}
                >
                  {shortTitle}
                </button>
              );
            })}
          </div>

          {/* World-Building & Infaq Primary Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBuildMenu();
              }}
              className="px-3.5 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Bangun Kota [B]
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onQuickInfaq();
              }}
              className="px-3 py-2 rounded-lg border border-[#c8a253]/40 bg-[#142d26] hover:bg-[#1b3c33] text-[#f5efe2] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Infaq 25D
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
