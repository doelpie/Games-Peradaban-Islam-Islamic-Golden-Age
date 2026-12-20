import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCityTimeState,
  getPrayerTimeForHour,
  INITIAL_SUPPLY_DELIVERY,
  resetSupplyDelivery,
  stepSupplyDelivery,
} from './cityCycle';

test('24-hour clock maps prayer times, golden hour, night lamps, and adzan calm pace', () => {
  assert.equal(getPrayerTimeForHour(5.0), 'Subuh');
  assert.equal(getPrayerTimeForHour(12.2), 'Dzuhur');
  assert.equal(getPrayerTimeForHour(15.5), 'Ashar');
  assert.equal(getPrayerTimeForHour(18.0), 'Maghrib');
  assert.equal(getPrayerTimeForHour(21.0), 'Isya');

  const adzan = evaluateCityTimeState(12.05);
  assert.equal(adzan.isAdzanActive, true);
  assert.ok(adzan.trafficPaceMultiplier < 0.6);

  const golden = evaluateCityTimeState(17.15);
  assert.equal(golden.formattedClock, '17:09');
  assert.ok(golden.sunIntensity > 2.0);

  const night = evaluateCityTimeState(20.5);
  assert.equal(night.isNight, true);
  assert.ok(night.lampGlow > 2.0);
});

test('supply delivery mission picks up at port warehouse, delivers to Baitul Mal, or expires on timeout', () => {
  let st = INITIAL_SUPPLY_DELIVERY;
  const pick = stepSupplyDelivery(st, st.pickupPos.x, st.pickupPos.z, 0.1);
  assert.equal(pick.event, 'picked_up');
  assert.equal(pick.next.phase, 'carrying');

  const deliver = stepSupplyDelivery(pick.next, st.dropoffPos.x, st.dropoffPos.z, 1.0);
  assert.equal(deliver.event, 'delivered');
  assert.equal(deliver.next.completedCount, 1);

  const restarted = resetSupplyDelivery(deliver.next);
  const pickedAgain = stepSupplyDelivery(restarted, restarted.pickupPos.x, restarted.pickupPos.z, 0.1);
  const expired = stepSupplyDelivery(pickedAgain.next, 0, 0, 80);
  assert.equal(expired.event, 'expired');
  assert.equal(expired.next.phase, 'expired');
});
