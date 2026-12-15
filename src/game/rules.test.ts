import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWorldColliders,
  canConstructOnPlot,
  constructBuildingOnPlot,
  createInitialSession,
  getActiveMission,
  giveZakatOrInfaq,
  performCongregationalPrayer,
  resolveCircleAabbMove,
  resolveShariaChallenge,
  stepVehicleKinematics,
} from './rules';
import { INITIAL_VEHICLES } from './content';

test('character setup initializes both Pria Pra-Daulah and Wanita Daulah Khilafah properly', () => {
  const praState = createInitialSession({
    name: 'Tariq',
    gender: 'pria',
    moralBackground: 'thalibul_ilmi',
    storyEra: 'pra_daulah',
  });
  assert.equal(praState.character.gender, 'pria');
  assert.equal(praState.character.storyEra, 'pra_daulah');
  assert.equal(praState.profession, 'penuntut_ilmu');
  assert.equal(getActiveMission(praState)?.id, 'm_pra_1');

  const daulahState = createInitialSession({
    name: 'Maryam',
    gender: 'wanita',
    moralBackground: 'tabib_khadim',
    storyEra: 'daulah_khilafah',
  });
  assert.equal(daulahState.character.gender, 'wanita');
  assert.equal(daulahState.character.storyEra, 'daulah_khilafah');
  assert.equal(daulahState.profession, 'tenaga_kesehatan');
  assert.ok(daulahState.dinar > 175);
  assert.equal(getActiveMission(daulahState)?.id, 'm_daulah_1');
});

test('sharia challenge rewards halal Mudharabah and penalizes Riba with Hisbah warning', () => {
  const initial = createInitialSession({
    name: 'Ahmad',
    gender: 'pria',
    moralBackground: 'tajir_amanah',
    storyEra: 'pra_daulah',
  });

  // Rejecting halal rules by choosing riba loan triggers Hisbah warning & reduces Amanah
  const afterRiba = resolveShariaChallenge(initial, 'ch_souq_muamalah', 'c_riba_loan');
  assert.equal(afterRiba.hisbahWarnings, 1);
  assert.ok(afterRiba.amanah < initial.amanah);
  assert.equal(afterRiba.lastFeedback?.tone, 'teguran');

  // Choosing halal Mudharabah increases Dinar, Ilmu, and Amanah
  const afterHalal = resolveShariaChallenge(initial, 'ch_souq_muamalah', 'c_mudharabah');
  assert.equal(afterHalal.hisbahWarnings, 0);
  assert.ok(afterHalal.dinar > initial.dinar);
  assert.ok(afterHalal.amanah >= initial.amanah);
  assert.equal(afterHalal.lastFeedback?.tone, 'berkah');
});

test('building construction validates Dinar & Ilmu requirements and updates 3D plot state', () => {
  let state = createInitialSession({
    name: 'Maryam',
    gender: 'wanita',
    moralBackground: 'tajir_amanah',
    storyEra: 'daulah_khilafah',
  });

  // Hospital requires 40 Ilmu, Tajir starts with 25 Ilmu -> should block until Ilmu is gained
  const earlyHospitalCheck = canConstructOnPlot(state, 'plot_barat_1', 'rumah_sakit');
  assert.equal(earlyHospitalCheck.ok, false);

  // House requires 90 Dinar and 15 Ilmu -> allowed immediately
  const houseCheck = canConstructOnPlot(state, 'plot_barat_1', 'rumah');
  assert.equal(houseCheck.ok, true);

  state = constructBuildingOnPlot(state, 'plot_barat_1', 'rumah', 100);
  const builtPlot = state.plots.find((p) => p.id === 'plot_barat_1');
  assert.equal(builtPlot?.builtType, 'rumah');

  // Cannot double-build on same plot
  const doubleCheck = canConstructOnPlot(state, 'plot_barat_1', 'masjid');
  assert.equal(doubleCheck.ok, false);
});

test('pra-daulah mission chain advances through prayer, souq dakwah, study, and building', () => {
  let state = createInitialSession({
    name: 'Zaid',
    gender: 'pria',
    moralBackground: 'thalibul_ilmi',
    storyEra: 'pra_daulah',
  });

  // Mission 1: Perform prayer at Masjid Jami
  assert.equal(getActiveMission(state)?.id, 'm_pra_1');
  state = performCongregationalPrayer(state);
  assert.equal(getActiveMission(state)?.id, 'm_pra_2');

  // Mission 2: Complete Souq muamalah challenge
  state = resolveShariaChallenge(state, 'ch_souq_muamalah', 'c_mudharabah');
  assert.equal(getActiveMission(state)?.id, 'm_pra_3');

  // Mission 3: Complete Jamiah study challenge
  state = resolveShariaChallenge(state, 'ch_jamiah_ilmu', 'c_jamiah_syari');
  assert.equal(getActiveMission(state)?.id, 'm_pra_4');

  // Mission 4: Construct a building (Masjid)
  state = constructBuildingOnPlot(state, 'plot_timur_1', 'masjid', 200);
  assert.equal(getActiveMission(state)?.id, 'm_pra_5');

  // Mission 5: Complete Mustasyfa healthcare challenge -> Chapter Complete!
  state = resolveShariaChallenge(state, 'ch_mustasyfa_medis', 'c_medis_darurat');
  assert.equal(state.chapterCompleted, true);
  assert.equal(getActiveMission(state), null);
});

test('infaq and collision / vehicle kinematics work deterministically', () => {
  const state = createInitialSession({
    name: 'Fatimah',
    gender: 'wanita',
    moralBackground: 'tabib_khadim',
    storyEra: 'daulah_khilafah',
  });
  const afterInfaq = giveZakatOrInfaq(state, 30);
  assert.equal(afterInfaq.infaqTotal, 30);
  assert.equal(afterInfaq.dinar, state.dinar - 30);

  const colliders = buildWorldColliders(state.plots);
  // Trying to walk straight into Masjid center (0, -28) should collide and push out
  const colRes = resolveCircleAabbMove(0, -18, 0, -25, 0.8, colliders);
  assert.equal(colRes.collided, true);

  // Driving vehicle forward on open road advances -Z smoothly
  const startVeh = INITIAL_VEHICLES[0];
  const stepped = stepVehicleKinematics(startVeh, 1, 0, 0.05, colliders);
  assert.ok(stepped.next.speed > 0);
  assert.ok(stepped.next.z < startVeh.z);
});
