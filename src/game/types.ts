export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type CharacterGender = 'pria' | 'wanita';

export type MoralBackgroundId = 'thalibul_ilmi' | 'tajir_amanah' | 'tabib_khadim';

export type StoryEraId = 'pra_daulah' | 'daulah_khilafah';

export type ProfessionId = 'pedagang' | 'penuntut_ilmu' | 'tenaga_kesehatan' | 'arsitek_umat';

export type BuildableType = 'rumah' | 'masjid' | 'sekolah' | 'rumah_sakit';

export type PrayerTimeId = 'Subuh' | 'Dzuhur' | 'Ashar' | 'Maghrib' | 'Isya';

export type LandmarkKind =
  | 'masjid_jami'
  | 'souq_market'
  | 'jamiah_campus'
  | 'mustasyfa_hospital'
  | 'baitul_mal';

export interface CharacterConfig {
  name: string;
  gender: CharacterGender;
  moralBackground: MoralBackgroundId;
  storyEra: StoryEraId;
}

export interface BuildableBlueprint {
  type: BuildableType;
  title: string;
  arabicTerm: string;
  costDinar: number;
  ilmuRequired: number;
  prosperityGain: number;
  amanahGain: number;
  shariaRuleSummary: string;
  benefitSummary: string;
}

export interface BuildPlot {
  id: string;
  label: string;
  district: string;
  x: number;
  z: number;
  rotationY: number;
  builtType: BuildableType | null;
  builtAtTick: number | null;
}

export interface WorldLandmark {
  id: string;
  kind: LandmarkKind;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  colliderHalfW: number;
  colliderHalfD: number;
}

export interface MissionStep {
  id: string;
  era: StoryEraId;
  order: number;
  title: string;
  description: string;
  shariaPrinciple: string;
  targetType:
    | 'visit_landmark'
    | 'complete_challenge'
    | 'build_structure'
    | 'perform_prayer'
    | 'give_infaq';
  targetLandmarkId?: string;
  requiredBuildable?: BuildableType;
  rewardDinar: number;
  rewardIlmu: number;
  rewardProsperity: number;
}

export interface ShariaChoice {
  id: string;
  label: string;
  isHalalCompliant: boolean;
  rulingTag: 'Wajib / Mandub' | 'Mubah Berkah' | 'Haram — Riba / Gharar' | 'Haram — Melanggar Adab';
  explanation: string;
  dinarDelta: number;
  ilmuDelta: number;
  amanahDelta: number;
  prosperityDelta: number;
}

export interface InteractiveChallenge {
  id: string;
  landmarkKind: LandmarkKind;
  era: StoryEraId | 'both';
  professionBonus: ProfessionId;
  title: string;
  scenario: string;
  referenceNote: string;
  choices: ShariaChoice[];
}

export interface VehicleState {
  id: string;
  kind: 'sedan' | 'ambulance' | 'van';
  label: string;
  x: number;
  z: number;
  heading: number;
  speed: number;
  colorHex: number;
}

export interface AabbCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface GameSessionState {
  character: CharacterConfig;
  profession: ProfessionId;
  dinar: number;
  ilmu: number;
  amanah: number; // 0..100 spiritual & sharia adherence integrity
  stamina: number; // 0..100
  ummahProsperity: number; // 0..100+
  prayerIndex: number; // 0..4 corresponding to PRAYER_SEQUENCE
  prayersCompletedToday: number;
  dayCount: number;
  plots: BuildPlot[];
  currentMissionIndex: number;
  completedMissionIds: string[];
  completedChallengeIds: string[];
  infaqTotal: number;
  hisbahWarnings: number;
  lastFeedback: {
    title: string;
    detail: string;
    tone: 'berkah' | 'teguran' | 'info';
  } | null;
  chapterCompleted: boolean;
}
