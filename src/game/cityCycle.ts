import { PrayerTimeId } from './types';

export interface CityTimeState {
  hourFloat: number; // 0..24
  formattedClock: string; // "HH:MM"
  prayerTime: PrayerTimeId;
  isAdzanActive: boolean;
  isNight: boolean; // Maghrib/Isya/pre-Subuh street lamps ON
  trafficPaceMultiplier: number; // slows calmly during Adzan
  sunElevationDeg: number;
  skyTopHex: number;
  skyHorizonHex: number;
  sunHex: number;
  sunIntensity: number;
  hemiIntensity: number;
  lampGlow: number;
}

export function getPrayerTimeForHour(hourFloat: number): PrayerTimeId {
  const h = ((hourFloat % 24) + 24) % 24;
  if (h >= 4.5 && h < 11.75) return 'Subuh';
  if (h >= 11.75 && h < 15.0) return 'Dzuhur';
  if (h >= 15.0 && h < 17.5) return 'Ashar';
  if (h >= 17.5 && h < 19.25) return 'Maghrib';
  return 'Isya';
}

const ADZAN_HOURS = [4.75, 12.0, 15.15, 17.75, 19.25];

export function evaluateCityTimeState(hourFloatRaw: number): CityTimeState {
  const h = ((hourFloatRaw % 24) + 24) % 24;
  const totalMinutes = Math.round(h * 60) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  const formattedClock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const prayerTime = getPrayerTimeForHour(h);

  // Adzan lasts ~15 in-game minutes (0.25h) after each prayer start
  const isAdzanActive = ADZAN_HOURS.some((ah) => h >= ah && h < ah + 0.28);
  const isNight = h >= 18.2 || h < 5.3;
  const trafficPaceMultiplier = isAdzanActive ? 0.38 : isNight ? 0.72 : 1.0;

  // Golden hour default around 17:15 matches the neo-Andalusian reference artwork!
  if (h >= 16.0 && h < 18.4) {
    // Rich golden-hour amber sunset
    return {
      hourFloat: h,
      formattedClock,
      prayerTime,
      isAdzanActive,
      isNight: h >= 18.0,
      trafficPaceMultiplier,
      sunElevationDeg: Math.max(4, 24 - (h - 16.0) * 8.5),
      skyTopHex: 0x6b92b5,
      skyHorizonHex: 0xf4c98e,
      sunHex: 0xffc67d,
      sunIntensity: 2.35,
      hemiIntensity: 0.78,
      lampGlow: h >= 17.3 ? 1.85 : 0.75,
    };
  }
  if (h >= 5.3 && h < 7.5) {
    // Serene coastal dawn
    return {
      hourFloat: h,
      formattedClock,
      prayerTime,
      isAdzanActive,
      isNight: false,
      trafficPaceMultiplier,
      sunElevationDeg: 8 + (h - 5.3) * 10,
      skyTopHex: 0x5c84a6,
      skyHorizonHex: 0xf2c9a6,
      sunHex: 0xffcf9e,
      sunIntensity: 1.85,
      hemiIntensity: 0.68,
      lampGlow: 0.9,
    };
  }
  if (h >= 7.5 && h < 16.0) {
    // Crisp bright coastal day
    const peak = Math.sin(((h - 6.0) / 12.0) * Math.PI);
    return {
      hourFloat: h,
      formattedClock,
      prayerTime,
      isAdzanActive,
      isNight: false,
      trafficPaceMultiplier,
      sunElevationDeg: 26 + peak * 28,
      skyTopHex: 0x4f90c7,
      skyHorizonHex: 0xdfe9ee,
      sunHex: 0xfff3d8,
      sunIntensity: 2.15,
      hemiIntensity: 0.75,
      lampGlow: 0.15,
    };
  }
  // Luminous twilight / night with warm harbor reflections & streetlamps ON
  return {
    hourFloat: h,
    formattedClock,
    prayerTime,
    isAdzanActive,
    isNight: true,
    trafficPaceMultiplier,
    sunElevationDeg: 10,
    skyTopHex: 0x0f1f30,
    skyHorizonHex: 0x263f54,
    sunHex: 0x8cb8e0,
    sunIntensity: 0.92,
    hemiIntensity: 0.48,
    lampGlow: 2.6,
  };
}

export type SupplyMissionPhase = 'idle' | 'carrying' | 'delivered' | 'expired';

export interface SupplyDeliveryState {
  phase: SupplyMissionPhase;
  timeRemainingSec: number;
  pickupPos: { x: number; z: number };
  dropoffPos: { x: number; z: number };
  completedCount: number;
  collisionsThisRun: number;
}

export const INITIAL_SUPPLY_DELIVERY: SupplyDeliveryState = {
  phase: 'idle',
  timeRemainingSec: 75,
  pickupPos: { x: 11.5, z: 38 }, // Gudang Pelabuhan Logistik
  dropoffPos: { x: -13.5, z: -28 }, // Dapur Umum Baitul Mal
  completedCount: 0,
  collisionsThisRun: 0,
};

export function stepSupplyDelivery(
  state: SupplyDeliveryState,
  playerX: number,
  playerZ: number,
  dt: number,
): { next: SupplyDeliveryState; event: 'picked_up' | 'delivered' | 'expired' | null } {
  if (state.phase === 'idle') {
    const dist = Math.hypot(playerX - state.pickupPos.x, playerZ - state.pickupPos.z);
    if (dist <= 4.6) {
      return {
        next: {
          ...state,
          phase: 'carrying',
          timeRemainingSec: 75,
          collisionsThisRun: 0,
        },
        event: 'picked_up',
      };
    }
    return { next: state, event: null };
  }

  if (state.phase === 'carrying') {
    const rem = Math.max(0, state.timeRemainingSec - dt);
    if (rem <= 0) {
      return {
        next: { ...state, phase: 'expired', timeRemainingSec: 0 },
        event: 'expired',
      };
    }
    const distDrop = Math.hypot(playerX - state.dropoffPos.x, playerZ - state.dropoffPos.z);
    if (distDrop <= 5.2) {
      return {
        next: {
          ...state,
          phase: 'delivered',
          timeRemainingSec: rem,
          completedCount: state.completedCount + 1,
        },
        event: 'delivered',
      };
    }
    return { next: { ...state, timeRemainingSec: rem }, event: null };
  }

  return { next: state, event: null };
}

export function resetSupplyDelivery(state: SupplyDeliveryState): SupplyDeliveryState {
  return {
    ...state,
    phase: 'idle',
    timeRemainingSec: 75,
    collisionsThisRun: 0,
  };
}
