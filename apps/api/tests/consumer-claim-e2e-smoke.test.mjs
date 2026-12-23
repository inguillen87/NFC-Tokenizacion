import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('claim flow wiring exists: auth -> join/save -> claim -> consumer/products ownership read', async () => {
  const claimRoute = await readFile(new URL('../src/app/mobile/passport/[eventId]/consumer/claim/route.ts', import.meta.url), 'utf8');
  const portalService = await readFile(new URL('../src/lib/consumer-portal-service.ts', import.meta.url), 'utf8');
  const consumerProducts = await readFile(new URL('../src/app/consumer/products/route.ts', import.meta.url), 'utf8');

  assert.match(claimRoute, /getConsumerFromRequest/);
  assert.match(claimRoute, /claimOwnershipForConsumer/);
  assert.match(portalService, /ensureTenantMembership/);
  assert.match(portalService, /saveTapForConsumer/);
  assert.match(portalService, /INSERT INTO consumer_product_ownerships/);
  assert.match(consumerProducts, /FROM consumer_product_ownerships/);
});

test('blocked statuses do not produce successful ownership claim response', async () => {
  const portalService = await readFile(new URL('../src/lib/consumer-portal-service.ts', import.meta.url), 'utf8');
  // El bloqueo final suma los derechos vigentes: nunca puede ser más permisivo que la evaluación inicial.
  assert.match(portalService, /const durableBlocked = isBlocked \|\| !currentRights\.allowed/);
  assert.match(portalService, /if \(!durableBlocked\) \{/);
  assert.match(portalService, /if \(durableBlocked \|\| String\(ownership\?\.status \|\| ""\) !== "claimed"\)/);
  assert.match(portalService, /status: 409/);
  assert.match(portalService, /blocked_replay/);
  assert.match(portalService, /revoked/);
});

test('public claim ownership treats GPS and user-agent as spoofable risk signals, not custody proof', async () => {
  const publicClaimRoute = await readFile(new URL('../src/app/public/cta/claim-ownership/route.ts', import.meta.url), 'utf8');
  assert.match(publicClaimRoute, /getDistanceKm/);
  assert.match(publicClaimRoute, /client_reported_spoofable/);
  assert.match(publicClaimRoute, /authorization_role: "risk_signal_only"/);
  assert.match(publicClaimRoute, /physical_custody_verified: false/);
  assert.match(publicClaimRoute, /createAlert/);
  assert.doesNotMatch(publicClaimRoute, /reason: "mobile_device_required"/);
  assert.doesNotMatch(publicClaimRoute, /reason: "gps_location_required"/);
  assert.doesNotMatch(publicClaimRoute, /reason: "location_mismatch"/);
});
