/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActiveModalKind, ActivityModal } from './components/ActivityModal';
import { GameHud, RADIO_CHANNELS, RadioChannelId } from './components/GameHud';
import { TitleScreen } from './components/TitleScreen';
import { ProximityContext, WorldViewport } from './components/WorldViewport';
import { soundEngine } from './game/audio';
import { PRAYER_SEQUENCE, WORLD_LANDMARKS } from './game/content';
import {
  constructBuildingOnPlot,
  createInitialSession,
  getActiveMission,
  giveZakatOrInfaq,
  performCongregationalPrayer,
  performHalalWorkShift,
  resolveShariaChallenge,
  switchProfession,
} from './game/rules';
import {
  BuildableType,
  BuildPlot,
  CharacterConfig,
  GameScreenState,
  GameSessionState,
  ProfessionId,
  WorldLandmark,
} from './game/types';

const DEFAULT_CONFIG: CharacterConfig = {
  name: 'Tariq Al-Mansur',
  gender: 'pria',
  moralBackground: 'thalibul_ilmi',
  storyEra: 'pra_daulah',
};

export default function App() {
  const isAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [draftConfig, setDraftConfig] = useState<CharacterConfig>(DEFAULT_CONFIG);
  const [screenState, setScreenState] = useState<GameScreenState>(
    isAutostart ? 'playing' : 'title',
  );
  const [session, setSession] = useState<GameSessionState>(() =>
    createInitialSession(DEFAULT_CONFIG),
  );
  const [activeModal, setActiveModal] = useState<ActiveModalKind>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [radioChannel, setRadioChannel] = useState<RadioChannelId>('off');
  const [supplyResetToken, setSupplyResetToken] = useState<number>(0);
  const [proximity, setProximity] = useState<ProximityContext>({
    nearbyLandmark: null,
    nearbyPlot: null,
    nearbyVehicleId: null,
    activeVehicleId: null,
    activeVehicleLabel: null,
    speedKmh: 0,
    playerX: -2.2,
    playerZ: 20,
    playerHeading: -0.34,
    formattedClock: '17:08',
    livePrayerTime: 'Ashar',
    isAdzanActive: false,
    isNight: false,
    supplyPhase: 'idle',
    supplyTimeRemainingSec: 75,
    supplyCompletedCount: 0,
  });

  // Mirror game state machine onto document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  const handleStartGame = useCallback(() => {
    const cleanName = draftConfig.name.trim() || 'Hamba Allah';
    const finalCfg: CharacterConfig = { ...draftConfig, name: cleanName };
    setDraftConfig(finalCfg);
    setSession(createInitialSession(finalCfg));
    setActiveModal(null);
    setScreenState('playing');
    document.body.dataset.state = 'playing';
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.playBerkahChime();
  }, [draftConfig]);

  const handleSwapCharacter = useCallback(() => {
    setSession((prev) => {
      const nextGender = prev.character.gender === 'pria' ? 'wanita' : 'pria';
      const nextName = nextGender === 'pria' ? 'Tariq Al-Mansur' : 'Layla Azzahra';
      return {
        ...prev,
        character: {
          ...prev.character,
          gender: nextGender,
          name: nextName,
        },
        lastFeedback: {
          title: `Berpindah ke ${nextName}`,
          detail:
            nextGender === 'pria'
              ? 'Spesialisasi: Kemudi logistik, navigasi pelabuhan & investigasi lapangan.'
              : 'Spesialisasi: Audit data ekonomi halal, diplomasi warga & koordinasi Baitul Mal.',
          tone: 'info',
        },
      };
    });
    soundEngine.playRadioSwitch();
  }, []);

  const handleCycleRadio = useCallback(() => {
    setRadioChannel((prev) => {
      const idx = RADIO_CHANNELS.findIndex((c) => c.id === prev);
      const next = RADIO_CHANNELS[(idx + 1) % RADIO_CHANNELS.length];
      setSession((s) => ({
        ...s,
        lastFeedback: {
          title: `Radio: ${next.label}`,
          detail:
            next.id === 'off'
              ? 'Saluran audio kendaraan dimatikan.'
              : next.id === 'berita_pasar'
                ? 'Menyampaikan update harga kebutuhan pokok & suplai pelabuhan bebas monopoli.'
                : next.id === 'podcast_hikmah'
                  ? 'Kajian singkat etika muamalah, amanah jabatan & sejarah peradaban.'
                  : 'Iringan perkusi & instrumen akustik tenang tanpa lirik melalaikan.',
          tone: 'info',
        },
      }));
      return next.id;
    });
    soundEngine.playRadioSwitch();
  }, []);

  // Keyboard shortcuts for Title start (Enter/Space) and Gameplay modals (Esc/P, B, C, J, M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (screenState === 'title') {
        if (!inInput && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (inInput) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (activeModal && activeModal.type !== 'pause' && activeModal.type !== 'victory') {
          setActiveModal(null);
        } else if (screenState === 'playing') {
          setScreenState('paused');
          setActiveModal({ type: 'pause' });
        } else if (screenState === 'paused') {
          setScreenState('playing');
          setActiveModal(null);
        }
        return;
      }

      if (screenState !== 'playing') return;

      if (e.code === 'KeyB') {
        e.preventDefault();
        setActiveModal((prev) =>
          prev?.type === 'build'
            ? null
            : { type: 'build', initialPlotId: proximity.nearbyPlot?.id },
        );
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        handleSwapCharacter();
      } else if (e.code === 'KeyJ') {
        e.preventDefault();
        setActiveModal((prev) => (prev?.type === 'codex' ? null : { type: 'codex' }));
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setMuted(soundEngine.toggleMute());
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenState, activeModal, handleStartGame, handleSwapCharacter, proximity.nearbyPlot]);

  const checkVictoryTransition = useCallback(
    (prev: GameSessionState, next: GameSessionState) => {
      if (!prev.chapterCompleted && next.chapterCompleted) {
        setScreenState('gameover');
        setActiveModal({ type: 'victory' });
      }
    },
    [],
  );

  const handleInteractLandmark = useCallback((landmark: WorldLandmark) => {
    setActiveModal({ type: 'landmark', landmark });
  }, []);

  const handleInteractPlot = useCallback((plot: BuildPlot) => {
    setActiveModal({ type: 'build', initialPlotId: plot.id });
  }, []);

  const activeMission = getActiveMission(session);
  const missionTargetPos = useMemo(() => {
    if (!activeMission) return null;
    if (activeMission.targetLandmarkId) {
      const lm = WORLD_LANDMARKS.find((l) => l.id === activeMission.targetLandmarkId);
      if (lm) return { x: lm.x, z: lm.z };
    }
    if (activeMission.targetType === 'build_structure') {
      const openPlot = session.plots.find((p) => p.builtType === null);
      if (openPlot) return { x: openPlot.x, z: openPlot.z };
    }
    return null;
  }, [activeMission, session.plots]);

  const activeGender =
    screenState === 'title' ? draftConfig.gender : session.character.gender;
  const activePrayerTime = PRAYER_SEQUENCE[session.prayerIndex];

  const handleSupplyEvent = useCallback((event: 'picked_up' | 'delivered' | 'expired') => {
    if (event === 'picked_up') {
      soundEngine.playBerkahChime();
      setSession((prev) => ({
        ...prev,
        lastFeedback: {
          title: 'Suplai Pangan Dimuat!',
          detail: 'Antarkan segera ke Dapur Umum Baitul Mal (penanda hijau di barat-utara) sebelum waktu habis.',
          tone: 'info',
        },
      }));
    } else if (event === 'delivered') {
      soundEngine.playBuildConstruct();
      setSession((prev) => ({
        ...prev,
        dinar: prev.dinar + 90,
        amanah: Math.min(100, prev.amanah + 8),
        ummahProsperity: Math.min(100, prev.ummahProsperity + 4),
        lastFeedback: {
          title: 'Amanah Suplai Tuntas (+90 Dinar)',
          detail: 'Pangan tiba di Dapur Umum Baitul Mal tepat waktu. Skor Amanah bertambah +8%!',
          tone: 'berkah',
        },
      }));
    } else {
      soundEngine.playHisbahWarning();
      setSession((prev) => ({
        ...prev,
        amanah: Math.max(0, prev.amanah - 2),
        lastFeedback: {
          title: 'Waktu Pengiriman Habis',
          detail: 'Silakan tekan Ulangi untuk mengambil paket suplai baru di gudang pelabuhan.',
          tone: 'teguran',
        },
      }));
    }
  }, []);

  const handleHisbahTrafficWarning = useCallback(() => {
    soundEngine.playHisbahWarning();
    setSession((prev) => ({
      ...prev,
      amanah: Math.max(0, prev.amanah - 3),
      hisbahWarnings: prev.hisbahWarnings + 1,
      lastFeedback: {
        title: 'Teguran Al-Muhtasib (Hisbah)',
        detail: 'Berkendaralah secara tertib dan jaga keselamatan pejalan kaki di trotoar.',
        tone: 'teguran',
      },
    }));
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0d1715]">
      {/* Isolated Persistent 3D Open-World Viewport */}
      <WorldViewport
        screenState={screenState}
        gender={activeGender}
        prayerTime={activePrayerTime}
        plots={session.plots}
        missionTargetPos={missionTargetPos}
        interactionModalOpen={activeModal !== null}
        supplyResetToken={supplyResetToken}
        onProximityUpdate={setProximity}
        onInteractLandmark={handleInteractLandmark}
        onInteractPlot={handleInteractPlot}
        onSupplyEvent={handleSupplyEvent}
        onHisbahTrafficWarning={handleHisbahTrafficWarning}
      />

      {/* Title & Character/Era Setup Overlay */}
      {screenState === 'title' && (
        <TitleScreen
          draftConfig={draftConfig}
          onChangeConfig={setDraftConfig}
          onStartGame={handleStartGame}
        />
      )}

      {/* Playing HUD Overlay */}
      {screenState !== 'title' && (
        <GameHud
          session={session}
          proximity={proximity}
          muted={muted}
          radioChannel={radioChannel}
          onToggleMute={() => setMuted(soundEngine.toggleMute())}
          onCycleRadio={handleCycleRadio}
          onSwapCharacter={handleSwapCharacter}
          onResetSupplyMission={() => setSupplyResetToken((t) => t + 1)}
          onOpenPause={() => {
            setScreenState('paused');
            setActiveModal({ type: 'pause' });
          }}
          onOpenCodex={() => setActiveModal({ type: 'codex' })}
          onOpenBuildMenu={() =>
            setActiveModal({ type: 'build', initialPlotId: proximity.nearbyPlot?.id })
          }
          onSwitchProfession={(prof: ProfessionId) =>
            setSession((prev) => switchProfession(prev, prof))
          }
          onQuickInfaq={() => {
            setSession((prev) => {
              const next = giveZakatOrInfaq(prev, 25);
              if (next.infaqTotal > prev.infaqTotal) {
                soundEngine.playBerkahChime();
              } else {
                soundEngine.playHisbahWarning();
              }
              checkVictoryTransition(prev, next);
              return next;
            });
          }}
          onTriggerInteract={() => {
            if (proximity.nearbyLandmark) {
              setActiveModal({ type: 'landmark', landmark: proximity.nearbyLandmark });
            } else if (proximity.nearbyPlot) {
              setActiveModal({ type: 'build', initialPlotId: proximity.nearbyPlot.id });
            }
          }}
          onTriggerVehicleHint={() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }));
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF' }));
          }}
        />
      )}

      {/* Focused Modal Card for Landmark Activities, 3D Building, Codex, Pause & Victory */}
      <ActivityModal
        modal={activeModal}
        session={session}
        onClose={() => {
          setActiveModal(null);
          if (screenState === 'paused' || screenState === 'gameover') {
            setScreenState('playing');
          }
        }}
        onPerformPrayer={() => {
          setSession((prev) => {
            const next = performCongregationalPrayer(prev);
            soundEngine.playBerkahChime();
            checkVictoryTransition(prev, next);
            return next;
          });
          setActiveModal(null);
        }}
        onPerformWorkShift={(landmarkId: string) => {
          setSession((prev) => {
            const next = performHalalWorkShift(prev, landmarkId);
            soundEngine.playBerkahChime();
            return next;
          });
        }}
        onResolveChallenge={(challengeId: string, choiceId: string) => {
          setSession((prev) => {
            const next = resolveShariaChallenge(prev, challengeId, choiceId);
            if (next.lastFeedback?.tone === 'teguran') {
              soundEngine.playHisbahWarning();
            } else {
              soundEngine.playBerkahChime();
              setActiveModal(null);
            }
            checkVictoryTransition(prev, next);
            return next;
          });
        }}
        onConstructBuilding={(plotId: string, buildType: BuildableType) => {
          setSession((prev) => {
            const next = constructBuildingOnPlot(prev, plotId, buildType, Date.now());
            const newlyBuilt =
              next.plots.find((p) => p.id === plotId)?.builtType === buildType;
            if (newlyBuilt) {
              soundEngine.playBuildConstruct();
              setActiveModal(null);
            } else {
              soundEngine.playHisbahWarning();
            }
            checkVictoryTransition(prev, next);
            return next;
          });
        }}
        onGiveInfaq={(amount: number) => {
          setSession((prev) => {
            const next = giveZakatOrInfaq(prev, amount);
            if (next.infaqTotal > prev.infaqTotal) {
              soundEngine.playBerkahChime();
            } else {
              soundEngine.playHisbahWarning();
            }
            return next;
          });
        }}
        onRestartSession={() => {
          setSession(createInitialSession(session.character));
          setActiveModal(null);
          setScreenState('playing');
          soundEngine.playBerkahChime();
        }}
        onReturnToTitle={() => {
          setActiveModal(null);
          setScreenState('title');
        }}
      />
    </div>
  );
}
