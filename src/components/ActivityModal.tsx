import React, { useState } from 'react';
import {
  BUILDABLE_BLUEPRINTS,
  INTERACTIVE_CHALLENGES,
  PRAYER_SEQUENCE,
  PROFESSIONS,
  STORY_ERAS,
  STORY_MISSIONS,
} from '../game/content';
import { canConstructOnPlot } from '../game/rules';
import {
  BuildableType,
  BuildPlot,
  GameSessionState,
  WorldLandmark,
} from '../game/types';

export type ActiveModalKind =
  | { type: 'landmark'; landmark: WorldLandmark }
  | { type: 'build'; initialPlotId?: string }
  | { type: 'codex' }
  | { type: 'pause' }
  | { type: 'victory' }
  | null;

interface ActivityModalProps {
  modal: ActiveModalKind;
  session: GameSessionState;
  onClose: () => void;
  onPerformPrayer: () => void;
  onPerformWorkShift: (landmarkId: string) => void;
  onResolveChallenge: (challengeId: string, choiceId: string) => void;
  onConstructBuilding: (plotId: string, buildType: BuildableType) => void;
  onGiveInfaq: (amount: number) => void;
  onRestartSession: () => void;
  onReturnToTitle: () => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  modal,
  session,
  onClose,
  onPerformPrayer,
  onPerformWorkShift,
  onResolveChallenge,
  onConstructBuilding,
  onGiveInfaq,
  onRestartSession,
  onReturnToTitle,
}) => {
  const firstOpenPlot =
    session.plots.find((p) => p.builtType === null)?.id || session.plots[0].id;
  const [selectedPlotId, setSelectedPlotId] = useState<string>(firstOpenPlot);

  if (!modal) return null;

  // 1. PAUSE MODAL
  if (modal.type === 'pause') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060e0c]/82 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="w-full max-w-md rounded-xl border border-[#c8a253]/40 bg-[#0e1f1b] p-6 shadow-2xl"
        >
          <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-[#f5efe2]">
            Permainan Dijeda
          </h2>
          <p className="mt-1 text-xs text-[#b9c6c0]">
            {session.character.name} ·{' '}
            {session.character.storyEra === 'pra_daulah'
              ? 'Fase Perjuangan Dakwah'
              : 'Fase Daulah Khilafah Islam'}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-lg bg-[#091411] p-3 border border-[#c8a253]/20">
            <div>
              <div className="text-[10px] text-[#c8a253] font-semibold">DINAR</div>
              <div className="font-mono-num text-lg font-bold text-[#f5efe2]">
                {Math.round(session.dinar)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#72c5b8] font-semibold">ILMU</div>
              <div className="font-mono-num text-lg font-bold text-[#f5efe2]">
                {Math.round(session.ilmu)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#8fd19e] font-semibold">MISI</div>
              <div className="font-mono-num text-lg font-bold text-[#f5efe2]">
                {session.completedMissionIds.length}/5
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] font-bold text-sm cursor-pointer"
            >
              Lanjutkan Permainan
            </button>
            <button
              type="button"
              onClick={onRestartSession}
              className="w-full py-2.5 px-4 rounded-lg border border-[#c8a253]/30 bg-[#132923] hover:bg-[#19362e] text-[#f5efe2] font-semibold text-sm cursor-pointer"
            >
              Mulai Ulang Sesi Ini
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="w-full py-2.5 px-4 rounded-lg border border-[#c8a253]/20 bg-[#091411] hover:bg-[#11221d] text-[#cfc8b6] font-semibold text-sm cursor-pointer"
            >
              Ganti Karakter &amp; Alur Cerita
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. CHAPTER VICTORY MODAL ('gameover' dataset state)
  if (modal.type === 'victory') {
    const builtTotal = session.plots.filter((p) => p.builtType !== null).length;
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060e0c]/85 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-modal-title"
          className="w-full max-w-lg rounded-xl border border-[#d9b15f]/55 bg-[#0e1f1b] p-6 shadow-2xl"
        >
          <h2
            id="victory-modal-title"
            className="font-display text-2xl font-bold text-[#f6efe0]"
          >
            Tahniah! Babak Peradaban Tuntas
          </h2>
          <p className="mt-1.5 text-sm text-[#cfc8b6] leading-relaxed">
            Alhamdulillah, engkau telah menyelesaikan seluruh misi utama pada{' '}
            <span className="font-semibold text-[#f5efe2]">
              {STORY_ERAS[session.character.storyEra].title}
            </span>{' '}
            dengan tetap berpegang teguh pada aturan syariat Islam.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-[#091411] p-3.5 border border-[#c8a253]/25">
            <div>
              <div className="text-[10px] font-semibold text-[#c8a253]">HARTA HALAL</div>
              <div className="font-mono-num text-xl font-bold text-[#f5efe2]">
                {Math.round(session.dinar)} D
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-[#72c5b8]">DERAJAT ILMU</div>
              <div className="font-mono-num text-xl font-bold text-[#f5efe2]">
                {Math.round(session.ilmu)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-[#8fd19e]">FASILITAS BERDIRI</div>
              <div className="font-mono-num text-xl font-bold text-[#f5efe2]">
                {builtTotal}/{session.plots.length}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] font-bold text-sm cursor-pointer"
            >
              Lanjut Eksplorasi &amp; Bangun Kota
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="py-2.5 px-4 rounded-lg border border-[#c8a253]/35 bg-[#132923] hover:bg-[#19362e] text-[#f5efe2] font-semibold text-sm cursor-pointer"
            >
              Coba Alur Cerita Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. 3D CITY BUILDING & WAKAF CONSTRUCTION MODAL
  if (modal.type === 'build') {
    const activePlotId = modal.initialPlotId || selectedPlotId;
    const activePlot: BuildPlot =
      session.plots.find((p) => p.id === activePlotId) || session.plots[0];

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060e0c]/82 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="build-modal-title"
          className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#c8a253]/40 bg-[#0e1f1b] p-5 md:p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#c8a253]/20">
            <div>
              <h2
                id="build-modal-title"
                className="font-display text-xl md:text-2xl font-bold text-[#f5efe2]"
              >
                Tata Kota &amp; Pembangunan Fasilitas Syar’i
              </h2>
              <p className="text-xs text-[#b9c6c0] mt-0.5">
                Pilih kavling kota untuk membangun Rumah, Masjid, Sekolah, atau Rumah Sakit di dunia 3D.
                {session.profession === 'arsitek_umat' &&
                  ' (Bonus Profesi Arsitek Wakaf: Hemat 15 Dinar per bangunan)'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-[#c8a253]/30 text-xs font-semibold text-[#dfd8c5] hover:text-white cursor-pointer"
            >
              Tutup [Esc]
            </button>
          </div>

          {/* Plot Selector */}
          <div className="mt-4">
            <span className="block text-xs font-semibold text-[#d9b15f] mb-2">
              1. Pilih Lokasi Kavling di Kota ({session.plots.filter((p) => p.builtType !== null).length}/
              {session.plots.length} Terbangun)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {session.plots.map((pl) => {
                const isSelected = pl.id === activePlot.id;
                const builtTitle = pl.builtType
                  ? BUILDABLE_BLUEPRINTS[pl.builtType].title
                  : 'Lahan Siap Bangun';
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      modal.initialPlotId = undefined;
                      setSelectedPlotId(pl.id);
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#173d33] border-[#d9b15f]'
                        : 'bg-[#091411] border-[#c8a253]/20 hover:border-[#c8a253]/45'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#f5efe2] truncate">{pl.label}</div>
                    <div className="text-[11px] text-[#9ec4b9] truncate mt-0.5">{builtTitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Blueprint Selector */}
          <div className="mt-5">
            <span className="block text-xs font-semibold text-[#d9b15f] mb-2">
              2. Pilih Bangunan untuk {activePlot.label}
            </span>

            {activePlot.builtType !== null ? (
              <div className="rounded-lg bg-[#091411] border border-[#34d399]/35 p-4 text-sm text-[#dfd8c5]">
                Kavling ini telah berdiri{' '}
                <span className="font-bold text-[#6ee7b7]">
                  {BUILDABLE_BLUEPRINTS[activePlot.builtType].title}
                </span>
                . Silakan pilih kavling lain yang masih kosong untuk membangun fasilitas tambahan.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(Object.keys(BUILDABLE_BLUEPRINTS) as BuildableType[]).map((bType) => {
                  const bp = BUILDABLE_BLUEPRINTS[bType];
                  const check = canConstructOnPlot(session, activePlot.id, bType);
                  const effectiveCost =
                    session.profession === 'arsitek_umat'
                      ? Math.max(0, bp.costDinar - 15)
                      : bp.costDinar;

                  return (
                    <div
                      key={bType}
                      className="rounded-lg border border-[#c8a253]/25 bg-[#091411] p-3.5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#f5efe2]">{bp.title}</h3>
                          <span className="font-mono-num text-xs font-semibold text-[#d9b15f] shrink-0">
                            {effectiveCost} Dinar · {bp.ilmuRequired} Ilmu
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#b9c6c0] leading-relaxed">
                          {bp.shariaRuleSummary}
                        </p>
                        <p className="mt-1 text-[11px] text-[#8fd19e]">{bp.benefitSummary}</p>
                      </div>

                      <div className="mt-3">
                        <button
                          type="button"
                          disabled={!check.ok}
                          onClick={() => onConstructBuilding(activePlot.id, bType)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                            check.ok
                              ? 'bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] cursor-pointer'
                              : 'bg-[#162420] text-[#7c8b85] cursor-not-allowed'
                          }`}
                        >
                          {check.ok ? `Bangun ${bp.title}` : check.reason}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 4. SHARIA CODEX & MISSION LOG MODAL
  if (modal.type === 'codex') {
    const era = STORY_ERAS[session.character.storyEra];
    const missions = STORY_MISSIONS[session.character.storyEra];

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060e0c]/82 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="codex-modal-title"
          className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl border border-[#c8a253]/40 bg-[#0e1f1b] p-5 md:p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#c8a253]/20">
            <div>
              <h2 id="codex-modal-title" className="font-display text-xl font-bold text-[#f5efe2]">
                Dustur Syariah &amp; Rangkaian Misi
              </h2>
              <p className="text-xs text-[#9ec4b9] mt-0.5">{era.title}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-[#c8a253]/30 text-xs font-semibold text-[#dfd8c5] cursor-pointer"
            >
              Tutup
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <h3 className="text-xs font-bold text-[#d9b15f]">
              Prinsip Hukum Syara’ pada Alur Ini
            </h3>
            {era.systemRulesSummary.map((rule, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-[#091411] border border-[#c8a253]/15 px-3.5 py-2.5 text-xs text-[#dfd8c5]"
              >
                {rule}
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2">
            <h3 className="text-xs font-bold text-[#d9b15f]">Daftar Misi Perjalanan</h3>
            {missions.map((m, idx) => {
              const done = session.completedMissionIds.includes(m.id);
              const current = idx === session.currentMissionIndex;
              return (
                <div
                  key={m.id}
                  className={`rounded-lg border p-3 ${
                    done
                      ? 'bg-[#0c211b] border-[#34d399]/35'
                      : current
                        ? 'bg-[#15332b] border-[#d9b15f]'
                        : 'bg-[#091411] border-[#c8a253]/15 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#f5efe2]">{m.title}</span>
                    <span className="font-mono-num text-[#d9b15f]">
                      {done ? 'Selesai' : current ? 'Aktif' : 'Menunggu'} · +{m.rewardDinar}D
                    </span>
                  </div>
                  <p className="text-xs text-[#cfc8b6] mt-1">{m.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 5. LANDMARK INTERACTION MODAL (Masjid, Souq, Jamiah, Mustasyfa, Baitul Mal)
  const { landmark } = modal;
  const challenge = INTERACTIVE_CHALLENGES.find((c) => c.landmarkKind === landmark.kind);
  const currentPrayer = PRAYER_SEQUENCE[session.prayerIndex];
  const profInfo = PROFESSIONS[session.profession];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060e0c]/82 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="landmark-modal-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#c8a253]/45 bg-[#0e1f1b] p-5 md:p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#c8a253]/20">
          <div>
            <h2
              id="landmark-modal-title"
              className="font-display text-xl md:text-2xl font-bold text-[#f5efe2]"
            >
              {landmark.name}
            </h2>
            <p className="text-xs text-[#9ec4b9] mt-0.5">{landmark.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#c8a253]/30 text-xs font-semibold text-[#dfd8c5] hover:text-white cursor-pointer"
          >
            Keluar [Esc]
          </button>
        </div>

        {/* Masjid Jami Special Worship & Halaqah Section */}
        {landmark.kind === 'masjid_jami' ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg bg-[#091411] border border-[#c8a253]/25 p-4">
              <h3 className="text-sm font-bold text-[#d9b15f]">
                Shalat {currentPrayer} Berjamaah &amp; Halaqah Pembinaan Ilmu
              </h3>
              <p className="mt-1 text-xs text-[#cfc8b6] leading-relaxed">
                Masjid adalah jantung peradaban Islam: tempat shalat berjamaah dengan pemisahan shaf
                ikhwan dan akhwat yang terjaga, majelis halaqah tsaqafah, serta musyawarah kemaslahatan umat.
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onPerformPrayer}
                  className="py-2.5 px-4 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] font-bold text-xs cursor-pointer"
                >
                  Tunaikan Shalat {currentPrayer} &amp; Ikuti Halaqah (+8 Amanah, +8 Ilmu)
                </button>
                <button
                  type="button"
                  onClick={() => onGiveInfaq(30)}
                  className="py-2.5 px-4 rounded-lg border border-[#c8a253]/35 bg-[#132923] hover:bg-[#19362e] text-[#f5efe2] font-semibold text-xs cursor-pointer"
                >
                  Infaq Kemakmuran Masjid (30 Dinar)
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Halal Profession Work Action */}
            <div className="rounded-lg bg-[#091411] border border-[#c8a253]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#f5efe2]">
                  Amal Profesi: {profInfo.title}
                </div>
                <div className="text-[11px] text-[#b9c6c0] mt-0.5">
                  {profInfo.shariaGuideline}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onPerformWorkShift(landmark.id)}
                className="py-2 px-3.5 rounded-lg bg-[#196452] hover:bg-[#1f7a64] text-[#fdf8ed] font-bold text-xs shrink-0 cursor-pointer"
              >
                Kerjakan Tugas Halal
              </button>
            </div>

            {/* Interactive Sharia Dilemma / Case Study */}
            {challenge && (
              <div className="rounded-lg bg-[#091411] border border-[#c8a253]/30 p-4">
                <div className="text-xs font-bold text-[#d9b15f]">
                  Uji Keputusan Hukum Syara’: {challenge.title}
                </div>
                <p className="mt-1.5 text-xs text-[#eae3d2] leading-relaxed">
                  {challenge.scenario}
                </p>
                <p className="mt-1.5 text-[11px] text-[#9ec4b9] leading-relaxed">
                  Rujukan Fiqih: {challenge.referenceNote}
                </p>

                <div className="mt-3.5 space-y-2">
                  {challenge.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onResolveChallenge(challenge.id, ch.id)}
                      className="w-full text-left p-3 rounded-lg border border-[#c8a253]/25 bg-[#10231e] hover:border-[#d9b15f] hover:bg-[#152e27] transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#f5efe2]">{ch.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
