/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActiveModalKind, ActivityModal } from './components/ActivityModal';
import { GameHud } from './components/GameHud';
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
  name: 'Tariq Al-Fatih',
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
  const [proximity, setProximity] = useState<ProximityContext>({
    nearbyLandmark: null,
    nearbyPlot: null,
    nearbyVehicleId: null,
    activeVehicleId: null,
    activeVehicleLabel: null,
    speedKmh: 0,
    playerX: 0,
    playerZ: 18,
    playerHeading: 0,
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

  // Keyboard shortcuts for Title start (Enter/Space) and Gameplay modals (Esc/P, B, J, M)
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
  }, [screenState, activeModal, handleStartGame, proximity.nearbyPlot]);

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
        onProximityUpdate={setProximity}
        onInteractLandmark={handleInteractLandmark}
        onInteractPlot={handleInteractPlot}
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
          onToggleMute={() => setMuted(soundEngine.toggleMute())}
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
