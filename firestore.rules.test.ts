/**
 * AgriSmart AI — Firestore Security Rules Verification Spec
 * Documents the 12 "Dirty Dozen" adversarial payloads and expected PERMISSION_DENIED outcomes.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-User PII Read on /users/{userId}',
    operation: 'get',
    path: '/users/farmerA',
    actorUid: 'farmerB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Unscoped Collection List Scrape on /farms',
    operation: 'list',
    path: '/farms',
    actorUid: 'farmerB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Identity Spoofing on /farms create',
    operation: 'create',
    path: '/farms/farm_spoof',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerB', name: 'Spoofed Farm' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Shadow Ghost Field Injection (isAdmin) on /users update',
    operation: 'update',
    path: '/users/farmerA',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Unverified Email Write on /farms create',
    operation: 'create',
    path: '/farms/farm_unverified',
    actorUid: 'farmerA',
    emailVerified: false,
    payload: { ownerId: 'farmerA', name: 'Unverified Farm' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Orphaned Field Creation with non-existent farmId',
    operation: 'create',
    path: '/fields/field_orphan',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerA', farmId: 'non_existent_farm', name: 'Plot 1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Cross-Tenant Field Attachment to Farmer A farm',
    operation: 'create',
    path: '/fields/field_hijack',
    actorUid: 'farmerB',
    emailVerified: true,
    payload: { ownerId: 'farmerB', farmId: 'farmerA_farm1', name: 'Hijack Plot' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Document ID Poisoning (>128 chars or invalid characters)',
    operation: 'create',
    path: `/farms/${'a'.repeat(140)}$invalid`,
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerA', name: 'Poison Farm' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Client Timestamp Forgery on /sensorReadings create',
    operation: 'create',
    path: '/sensorReadings/reading_forged',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Out-of-Range Sensor Moisture Poisoning (999%)',
    operation: 'create',
    path: '/sensorReadings/reading_poison',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerA', soilMoisture: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Terminal State Tampering on COMPLETED /irrigationLogs',
    operation: 'update',
    path: '/irrigationLogs/completed_log_1',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { status: 'RUNNING' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Immutable Owner Transfer on /devices update',
    operation: 'update',
    path: '/devices/esp32_01',
    actorUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerB' },
    expected: 'PERMISSION_DENIED',
  },
];
