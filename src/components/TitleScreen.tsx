import React from 'react';
import { MORAL_BACKGROUNDS, STORY_ERAS } from '../game/content';
import { CharacterConfig, CharacterGender, MoralBackgroundId, StoryEraId } from '../game/types';

interface TitleScreenProps {
  draftConfig: CharacterConfig;
  onChangeConfig: (next: CharacterConfig) => void;
  onStartGame: () => void;
}

const GENDER_OPTIONS: Array<{
  id: CharacterGender;
  label: string;
  defaultName: string;
  attireNote: string;
}> = [
  {
    id: 'pria',
    label: 'Pria (Ikhwan)',
    defaultName: 'Tariq Al-Fatih',
    attireNote: 'Busana Gamis/Koko sopan & Peci sesuai adab syar’i',
  },
  {
    id: 'wanita',
    label: 'Wanita (Akhwat)',
    defaultName: 'Maryam Az-Zahra',
    attireNote: 'Busana Jilbab/Abaya & Khimar syar’i menutup aurat',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  draftConfig,
  onChangeConfig,
  onStartGame,
}) => {
  const selectedBg = MORAL_BACKGROUNDS[draftConfig.moralBackground];
  const selectedEra = STORY_ERAS[draftConfig.storyEra];

  const handleGenderChange = (gender: CharacterGender) => {
    const opt = GENDER_OPTIONS.find((g) => g.id === gender)!;
    const isDefaultName =
      draftConfig.name === 'Tariq Al-Fatih' || draftConfig.name === 'Maryam Az-Zahra';
    onChangeConfig({
      ...draftConfig,
      gender,
      name: isDefaultName ? opt.defaultName : draftConfig.name,
    });
  };

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-8 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(9, 20, 17, 0.92) 0%, rgba(9, 20, 17, 0.72) 44%, rgba(9, 20, 17, 0.08) 100%)',
      }}
    >
      {/* Left-Third Asymmetric Title Lockup & Character Setup Plaque */}
      <main className="pointer-events-auto w-full max-w-[540px] max-h-[calc(100vh-76px)] overflow-y-auto rounded-xl border border-[#c8a253]/35 bg-[#0e1e1a]/95 p-5 md:p-6 shadow-2xl">
        {/* Custom Inline SVG Emblem & Display Lockup */}
        <div className="flex items-center gap-3.5 pb-4 border-b border-[#c8a253]/20">
          <svg
            viewBox="0 0 48 48"
            className="w-11 h-11 shrink-0 text-[#d9b15f]"
            aria-hidden="true"
          >
            <rect
              x="9"
              y="9"
              width="30"
              height="30"
              stroke="currentColor"
              strokeWidth="2"
              fill="rgba(22, 102, 83, 0.35)"
            />
            <rect
              x="9"
              y="9"
              width="30"
              height="30"
              transform="rotate(45 24 24)"
              stroke="currentColor"
              strokeWidth="2"
              fill="rgba(217, 177, 95, 0.14)"
            />
            <path
              d="M27.5 16.5a8 8 0 1 0 0 15 6.5 6.5 0 1 1 0-15z"
              fill="currentColor"
            />
          </svg>
          <div>
            <h1
              className="font-display text-2xl md:text-[26px] font-bold tracking-wide text-[#f6efe0]"
              style={{ textWrap: 'balance' }}
            >
              Madinatul Nur: Al-Hayah
            </h1>
            <p className="text-xs text-[#c7bfa8]">
              Simulasi 3D Open World Peradaban, Dakwah &amp; Muamalah Islam
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* 1. Gender & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-semibold text-[#d9b15f] mb-1.5">
                Pilih Karakter
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#091411] border border-[#c8a253]/20">
                {GENDER_OPTIONS.map((g) => {
                  const active = draftConfig.gender === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleGenderChange(g.id)}
                      className={`py-2 px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#196452] text-[#fdf8ed]'
                          : 'text-[#b8b09c] hover:text-[#f5efe2]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="character-name-input"
                className="block text-xs font-semibold text-[#d9b15f] mb-1.5"
              >
                Nama Karakter
              </label>
              <input
                id="character-name-input"
                type="text"
                maxLength={28}
                value={draftConfig.name}
                onChange={(e) =>
                  onChangeConfig({ ...draftConfig, name: e.target.value })
                }
                placeholder="Masukkan nama..."
                className="w-full rounded-lg bg-[#091411] border border-[#c8a253]/25 px-3 py-2 text-sm text-[#f5efe2] focus:outline-none focus:border-[#d9b15f]"
              />
            </div>
          </div>

          <p className="text-xs text-[#9cb5ad]">
            {GENDER_OPTIONS.find((g) => g.id === draftConfig.gender)?.attireNote}
          </p>

          {/* 2. Moral Background */}
          <div>
            <span className="block text-xs font-semibold text-[#d9b15f] mb-1.5">
              Latar Belakang Moral &amp; Keahlian Awal
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#091411] border border-[#c8a253]/20">
              {(Object.keys(MORAL_BACKGROUNDS) as MoralBackgroundId[]).map((bgId) => {
                const bg = MORAL_BACKGROUNDS[bgId];
                const active = draftConfig.moralBackground === bgId;
                const shortLabel =
                  bgId === 'thalibul_ilmi'
                    ? 'Penuntut Ilmu'
                    : bgId === 'tajir_amanah'
                      ? 'Saudagar Halal'
                      : 'Tabib Umat';
                return (
                  <button
                    key={bgId}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...draftConfig, moralBackground: bgId })
                    }
                    className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#196452] text-[#fdf8ed]'
                        : 'text-[#b8b09c] hover:text-[#f5efe2]'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 text-xs text-[#cfc8b6]">
              <span className="font-semibold text-[#f5efe2]">{selectedBg.title}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono-num">{selectedBg.startingDinar} Dinar</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono-num">{selectedBg.startingIlmu} Ilmu</span>
              <p className="mt-0.5 text-[#a7b5af] leading-relaxed">{selectedBg.summary}</p>
            </div>
          </div>

          {/* 3. Story Path / Era Selection */}
          <div>
            <span className="block text-xs font-semibold text-[#d9b15f] mb-1.5">
              Pilih Alur Cerita Peradaban
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(STORY_ERAS) as StoryEraId[]).map((eraId) => {
                const era = STORY_ERAS[eraId];
                const active = draftConfig.storyEra === eraId;
                return (
                  <button
                    key={eraId}
                    type="button"
                    onClick={() => onChangeConfig({ ...draftConfig, storyEra: eraId })}
                    className={`text-left rounded-lg p-3 border transition-colors ${
                      active
                        ? 'bg-[#163a31] border-[#d9b15f] text-[#fdf8ed]'
                        : 'bg-[#091411] border-[#c8a253]/20 text-[#b8b09c] hover:border-[#c8a253]/45'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#f5efe2]">
                      {eraId === 'pra_daulah'
                        ? 'Perjuangan Dakwah (Pra-Daulah)'
                        : 'Daulah Khilafah Islam Tegak'}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-[#b9c6c0]">
                      {era.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#b9c6c0] leading-relaxed">
              {selectedEra.description}
            </p>
          </div>

          {/* Start CTA */}
          <div className="pt-1">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartGame();
              }}
              className="w-full py-3 px-5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-[#0c1815] font-bold text-sm tracking-wide transition-colors cursor-pointer"
            >
              Mulai Kehidupan di Madinatul Nur
            </button>
          </div>
        </div>
      </main>

      {/* Flat borderless inline control hint in bottom safe margin */}
      <div className="pointer-events-none text-xs text-[#e6decb] hud-stroke">
        WASD Jalan &amp; Kemudi · Shift Lari · Spasi Lompat · F Kendaraan · E Interaksi · B Bangun Fasilitas · Esc Jeda
      </div>
    </div>
  );
};
