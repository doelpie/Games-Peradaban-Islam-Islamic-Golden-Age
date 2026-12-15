import {
  BUILDABLE_BLUEPRINTS,
  INITIAL_BUILD_PLOTS,
  INTERACTIVE_CHALLENGES,
  MORAL_BACKGROUNDS,
  PRAYER_SEQUENCE,
  PROFESSIONS,
  STORY_MISSIONS,
  WORLD_LANDMARKS,
} from './content';
import {
  AabbCollider,
  BuildableType,
  CharacterConfig,
  GameSessionState,
  ProfessionId,
  VehicleState,
} from './types';

export const WORLD_BOUNDS = 64;

export function createInitialSession(config: CharacterConfig): GameSessionState {
  const bg = MORAL_BACKGROUNDS[config.moralBackground];
  const eraBonusDinar = config.storyEra === 'daulah_khilafah' ? 40 : 0;
  const eraProsperity = config.storyEra === 'daulah_khilafah' ? 48 : 26;

  return {
    character: config,
    profession: bg.defaultProfession,
    dinar: bg.startingDinar + eraBonusDinar,
    ilmu: bg.startingIlmu,
    amanah: bg.startingAmanah,
    stamina: 100,
    ummahProsperity: eraProsperity,
    prayerIndex: 1, // Dzuhur bright daylight start
    prayersCompletedToday: 1,
    dayCount: 1,
    plots: INITIAL_BUILD_PLOTS.map((p) => ({ ...p })),
    currentMissionIndex: 0,
    completedMissionIds: [],
    completedChallengeIds: [],
    infaqTotal: 0,
    hisbahWarnings: 0,
    lastFeedback: {
      title:
        config.storyEra === 'pra_daulah'
          ? 'Bismillah — Memulai Perjuangan Ilmu & Dakwah'
          : 'Bismillah — Hidup dalam Naungan Daulah Islam',
      detail: `Selamat datang di Madinatul Nur, ${config.name}. Jaga adab syar’i, jalankan profesi halal, dan makmurkan kota.`,
      tone: 'info',
    },
    chapterCompleted: false,
  };
}

export function getActiveMission(state: GameSessionState) {
  const list = STORY_MISSIONS[state.character.storyEra];
  if (state.currentMissionIndex >= list.length) {
    return null;
  }
  return list[state.currentMissionIndex];
}

function advanceMissionIfEligible(
  next: GameSessionState,
  trigger: {
    type: 'perform_prayer' | 'complete_challenge' | 'build_structure' | 'give_infaq';
    landmarkId?: string;
    builtType?: BuildableType;
  },
): GameSessionState {
  const active = getActiveMission(next);
  if (!active) return next;

  let matched = false;
  if (active.targetType === trigger.type) {
    if (
      active.targetLandmarkId &&
      trigger.landmarkId &&
      active.targetLandmarkId !== trigger.landmarkId
    ) {
      matched = false;
    } else if (
      active.requiredBuildable &&
      trigger.builtType &&
      active.requiredBuildable !== trigger.builtType
    ) {
      matched = false;
    } else {
      matched = true;
    }
  }

  if (!matched) return next;

  const list = STORY_MISSIONS[next.character.storyEra];
  const nextIndex = next.currentMissionIndex + 1;
  const allDone = nextIndex >= list.length;

  return {
    ...next,
    dinar: next.dinar + active.rewardDinar,
    ilmu: next.ilmu + active.rewardIlmu,
    ummahProsperity: Math.min(100, next.ummahProsperity + active.rewardProsperity),
    currentMissionIndex: nextIndex,
    completedMissionIds: [...next.completedMissionIds, active.id],
    chapterCompleted: allDone || next.chapterCompleted,
    lastFeedback: {
      title: allDone
        ? `Tahniah! Seluruh Misi Utama Selesai (+${active.rewardDinar} Dinar)`
        : `Misi Selesai: ${active.title} (+${active.rewardDinar} Dinar)`,
      detail: allDone
        ? 'Engkau telah menuntaskan rangkaian misi utama! Lanjutkan bebas membangun kota dan beramal di Open World.'
        : active.shariaPrinciple,
      tone: 'berkah',
    },
  };
}

export function performCongregationalPrayer(state: GameSessionState): GameSessionState {
  const currentPrayer = PRAYER_SEQUENCE[state.prayerIndex];
  const nextPrayerIdx = (state.prayerIndex + 1) % PRAYER_SEQUENCE.length;
  const wrappedDay = nextPrayerIdx === 0;

  let updated: GameSessionState = {
    ...state,
    amanah: Math.min(100, state.amanah + 8),
    ilmu: state.ilmu + 8,
    stamina: 100,
    prayerIndex: nextPrayerIdx,
    prayersCompletedToday: wrappedDay ? 1 : state.prayersCompletedToday + 1,
    dayCount: wrappedDay ? state.dayCount + 1 : state.dayCount,
    lastFeedback: {
      title: `Shalat ${currentPrayer} Berjamaah & Halaqah Tsaqafah`,
      detail: 'Ruhiyah kembali segar (+8 Amanah, +8 Ilmu). Shaf ikhwan dan akhwat tertata rapi sesuai sunnah.',
      tone: 'berkah',
    },
  };

  updated = advanceMissionIfEligible(updated, {
    type: 'perform_prayer',
    landmarkId: 'lm_masjid',
  });
  return updated;
}

export function switchProfession(
  state: GameSessionState,
  profession: ProfessionId,
): GameSessionState {
  const info = PROFESSIONS[profession];
  return {
    ...state,
    profession,
    lastFeedback: {
      title: `Profesi Aktif: ${info.title}`,
      detail: info.shariaGuideline,
      tone: 'info',
    },
  };
}

export function performHalalWorkShift(
  state: GameSessionState,
  landmarkId: string,
): GameSessionState {
  const landmark = WORLD_LANDMARKS.find((l) => l.id === landmarkId);
  const prof = PROFESSIONS[state.profession];
  const isMatchingWorkplace = landmark?.kind === prof.landmarkKind;

  const dinarEarned = isMatchingWorkplace
    ? prof.stipendDinar
    : Math.round(prof.stipendDinar * 0.65);
  const ilmuEarned = isMatchingWorkplace ? prof.ilmuGain : Math.round(prof.ilmuGain * 0.6);

  return {
    ...state,
    dinar: state.dinar + dinarEarned,
    ilmu: state.ilmu + ilmuEarned,
    amanah: Math.min(100, state.amanah + 2),
    ummahProsperity: Math.min(100, state.ummahProsperity + 2),
    lastFeedback: {
      title: `Amal Profesi Halal: +${dinarEarned} Dinar · +${ilmuEarned} Ilmu`,
      detail: `Kasab thayyib sebagai ${prof.title} dijalankan dengan jujur dan amanah.`,
      tone: 'berkah',
    },
  };
}

export function resolveShariaChallenge(
  state: GameSessionState,
  challengeId: string,
  choiceId: string,
): GameSessionState {
  const challenge = INTERACTIVE_CHALLENGES.find((c) => c.id === challengeId);
  if (!challenge) return state;

  const choice = challenge.choices.find((c) => c.id === choiceId);
  if (!choice) return state;

  const hasProfBonus = state.profession === challenge.professionBonus && choice.isHalalCompliant;
  const bonusDinar = hasProfBonus ? 20 : 0;
  const bonusIlmu = hasProfBonus ? 6 : 0;

  const landmark = WORLD_LANDMARKS.find((l) => l.kind === challenge.landmarkKind);

  if (!choice.isHalalCompliant) {
    return {
      ...state,
      dinar: Math.max(0, state.dinar + choice.dinarDelta),
      ilmu: Math.max(0, state.ilmu + choice.ilmuDelta),
      amanah: Math.max(0, state.amanah + choice.amanahDelta),
      ummahProsperity: Math.max(0, state.ummahProsperity + choice.prosperityDelta),
      hisbahWarnings: state.hisbahWarnings + 1,
      lastFeedback: {
        title: `Teguran Syar’i (Hisbah): ${choice.rulingTag}`,
        detail: choice.explanation,
        tone: 'teguran',
      },
    };
  }

  let updated: GameSessionState = {
    ...state,
    dinar: Math.max(0, state.dinar + choice.dinarDelta + bonusDinar),
    ilmu: state.ilmu + choice.ilmuDelta + bonusIlmu,
    amanah: Math.min(100, state.amanah + choice.amanahDelta),
    ummahProsperity: Math.min(100, state.ummahProsperity + choice.prosperityDelta),
    completedChallengeIds: state.completedChallengeIds.includes(challengeId)
      ? state.completedChallengeIds
      : [...state.completedChallengeIds, challengeId],
    lastFeedback: {
      title: `Keputusan Syar’i Tepat (+${choice.dinarDelta + bonusDinar} Dinar)`,
      detail: choice.explanation,
      tone: 'berkah',
    },
  };

  updated = advanceMissionIfEligible(updated, {
    type: 'complete_challenge',
    landmarkId: landmark?.id,
  });

  return updated;
}

export function canConstructOnPlot(
  state: GameSessionState,
  plotId: string,
  buildType: BuildableType,
): { ok: boolean; reason?: string } {
  const plot = state.plots.find((p) => p.id === plotId);
  if (!plot) return { ok: false, reason: 'Kavling tidak ditemukan.' };
  if (plot.builtType !== null) {
    return { ok: false, reason: 'Kavling ini sudah dibangun fasilitas.' };
  }
  const bp = BUILDABLE_BLUEPRINTS[buildType];
  if (state.dinar < bp.costDinar) {
    return {
      ok: false,
      reason: `Dinar belum mencukupi (butuh ${bp.costDinar} Dinar, tersedia ${state.dinar} Dinar).`,
    };
  }
  if (state.ilmu < bp.ilmuRequired) {
    return {
      ok: false,
      reason: `Ilmu belum mencukupi (butuh ${bp.ilmuRequired} Ilmu, tersedia ${state.ilmu} Ilmu).`,
    };
  }
  return { ok: true };
}

export function constructBuildingOnPlot(
  state: GameSessionState,
  plotId: string,
  buildType: BuildableType,
  tickNow = 1,
): GameSessionState {
  const check = canConstructOnPlot(state, plotId, buildType);
  if (!check.ok) {
    return {
      ...state,
      lastFeedback: {
        title: 'Pembangunan Belum Dapat Dilakukan',
        detail: check.reason || 'Syarat belum terpenuhi.',
        tone: 'teguran',
      },
    };
  }

  const bp = BUILDABLE_BLUEPRINTS[buildType];
  const profDiscount = state.profession === 'arsitek_umat' ? 15 : 0;
  const finalCost = Math.max(0, bp.costDinar - profDiscount);

  const nextPlots = state.plots.map((p) =>
    p.id === plotId ? { ...p, builtType: buildType, builtAtTick: tickNow } : p,
  );

  let updated: GameSessionState = {
    ...state,
    dinar: state.dinar - finalCost,
    amanah: Math.min(100, state.amanah + bp.amanahGain),
    ummahProsperity: Math.min(100, state.ummahProsperity + bp.prosperityGain),
    plots: nextPlots,
    lastFeedback: {
      title: `Alhamdulillah! ${bp.title} Berdiri`,
      detail: `${bp.shariaRuleSummary} (${bp.benefitSummary})`,
      tone: 'berkah',
    },
  };

  updated = advanceMissionIfEligible(updated, {
    type: 'build_structure',
    builtType: buildType,
  });

  return updated;
}

export function giveZakatOrInfaq(state: GameSessionState, amountDinar: number): GameSessionState {
  const cleanAmount = Math.floor(amountDinar);
  if (cleanAmount <= 0 || state.dinar < cleanAmount) {
    return {
      ...state,
      lastFeedback: {
        title: 'Infaq Tidak Valid',
        detail: 'Pastikan jumlah Dinar yang diinfaqkan mencukupi.',
        tone: 'teguran',
      },
    };
  }

  const prosperityBoost = Math.max(2, Math.round(cleanAmount / 15));
  let updated: GameSessionState = {
    ...state,
    dinar: state.dinar - cleanAmount,
    infaqTotal: state.infaqTotal + cleanAmount,
    amanah: Math.min(100, state.amanah + 5),
    ummahProsperity: Math.min(100, state.ummahProsperity + prosperityBoost),
    lastFeedback: {
      title: `Infaq & Wakaf Tunai ${cleanAmount} Dinar Diterima Baitul Mal`,
      detail: `Harta tidak akan berkurang karena sedekah. Kemakmuran umat meningkat +${prosperityBoost}.`,
      tone: 'berkah',
    },
  };

  updated = advanceMissionIfEligible(updated, { type: 'give_infaq' });
  return updated;
}

export function buildWorldColliders(statePlots = INITIAL_BUILD_PLOTS): AabbCollider[] {
  const colliders: AabbCollider[] = WORLD_LANDMARKS.map((lm) => ({
    id: lm.id,
    minX: lm.x - lm.colliderHalfW,
    maxX: lm.x + lm.colliderHalfW,
    minZ: lm.z - lm.colliderHalfD,
    maxZ: lm.z + lm.colliderHalfD,
  }));

  for (const plot of statePlots) {
    if (plot.builtType !== null) {
      colliders.push({
        id: plot.id,
        minX: plot.x - 5.2,
        maxX: plot.x + 5.2,
        minZ: plot.z - 5.2,
        maxZ: plot.z + 5.2,
      });
    }
  }

  return colliders;
}

export function resolveCircleAabbMove(
  startX: number,
  startZ: number,
  desiredX: number,
  desiredZ: number,
  radius: number,
  colliders: AabbCollider[],
): { x: number; z: number; collided: boolean } {
  let x = Math.max(-WORLD_BOUNDS, Math.min(WORLD_BOUNDS, desiredX));
  let z = Math.max(-WORLD_BOUNDS, Math.min(WORLD_BOUNDS, desiredZ));
  let collided = false;

  for (const box of colliders) {
    const closestX = Math.max(box.minX, Math.min(x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        x = startX;
        z = startZ;
      }
    }
  }

  return { x, z, collided };
}

export function stepVehicleKinematics(
  vehicle: VehicleState,
  throttleInput: number, // -1..1
  steerInput: number, // -1..1
  dt: number,
  colliders: AabbCollider[],
): { next: VehicleState; hitObstacle: boolean } {
  const maxForwardSpeed = vehicle.kind === 'ambulance' ? 22 : 19;
  const maxReverseSpeed = -8;
  const accel = 20;
  const drag = 5.5;

  let speed = vehicle.speed;
  if (Math.abs(throttleInput) > 0.01) {
    speed += throttleInput * accel * dt;
  } else {
    const decay = Math.exp(-drag * dt);
    speed *= decay;
    if (Math.abs(speed) < 0.08) speed = 0;
  }

  speed = Math.max(maxReverseSpeed, Math.min(maxForwardSpeed, speed));

  let heading = vehicle.heading;
  if (Math.abs(speed) > 0.35) {
    const steerDir = speed >= 0 ? 1 : -1;
    const turnRate = 2.1 * Math.min(1, Math.abs(speed) / 6);
    heading += steerInput * turnRate * steerDir * dt;
  }

  const desiredX = vehicle.x - Math.sin(heading) * speed * dt;
  const desiredZ = vehicle.z - Math.cos(heading) * speed * dt;

  const resolved = resolveCircleAabbMove(
    vehicle.x,
    vehicle.z,
    desiredX,
    desiredZ,
    1.8,
    colliders,
  );

  if (resolved.collided) {
    speed *= -0.2;
  }

  return {
    next: {
      ...vehicle,
      x: resolved.x,
      z: resolved.z,
      heading,
      speed,
    },
    hitObstacle: resolved.collided,
  };
}
