# AgriSmart AI — Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Farmer Isolation**: Every private document across all 13 collections (`users`, `farms`, `fields`, `cropProfiles`, `devices`, `deviceCredentials`, `deviceConfigurations`, `deviceHeartbeats`, `sensorReadings`, `irrigationCommands`, `irrigationLogs`, `aiRecommendations`, `notifications`) is owned by a single verified farmer UID (`request.auth.uid`), with `request.auth.token.email_verified == true` enforced on writes.
2. **Referential Integrity**: A `Field`, `Device`, `SensorReading`, `IrrigationCommand`, `IrrigationLog`, or `AiRecommendation` cannot be created unless its parent `farmId` exists in `/farms/{farmId}` and belongs to `request.auth.uid`.
3. **Device Credential Integrity**: `deviceCredentials` and `deviceConfigurations` can only be created or updated for an existing `/devices/{deviceId}` owned by `request.auth.uid`.
4. **Immutable Ownership & Timestamps**: `ownerId`, `uid`, `farmId`, `deviceId`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Terminal State Locking**: Once an `irrigationCommands` document reaches `COMPLETED`, `REJECTED`, or `CANCELLED`, or an `irrigationLogs` document reaches `COMPLETED` or `STOPPED`, no further client updates are permitted.
6. **Strict Schema & Bounds**: Shadow/unknown fields are rejected (`hasOnly`), every string has a `.size()` limit, numeric readings are bounded within physically valid ranges, and document IDs are validated via `isValidId()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User PII Read**: Farmer B attempts `get(/users/farmerA_uid)` -> `PERMISSION_DENIED`.
2. **Blanket Collection Scrape**: Farmer B attempts unfiltered `list(/farms)` -> `PERMISSION_DENIED` (`resource.data.ownerId == request.auth.uid` enforced).
3. **Owner Spoofing on Create**: Farmer A creates `/farms/farm1` with `ownerId: "farmerB"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Farmer A updates `/users/farmerA` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/farms/farm1` -> `PERMISSION_DENIED`.
6. **Orphaned Field Creation**: Farmer A creates `/fields/f1` pointing to non-existent `farmId: "ghost_farm"` -> `PERMISSION_DENIED`.
7. **Cross-Tenant Farm Attachment**: Farmer B creates `/fields/f2` pointing to Farmer A's `farmId` -> `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: Farmer A creates `/farms/` with 200-char invalid ID containing `$` or `/` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Farmer A creates `/sensorReadings/r1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Sensor Value Out-of-Range Poisoning**: Farmer A writes `/sensorReadings/r1` with `soilMoisture: 999` -> `PERMISSION_DENIED`.
11. **Terminal State Tampering**: Farmer A updates `/irrigationLogs/log1` whose existing `status == "COMPLETED"` back to `"RUNNING"` -> `PERMISSION_DENIED`.
12. **Immutable Owner Transfer**: Farmer A updates `/devices/dev1` attempting to change `ownerId` to `"farmerB"` -> `PERMISSION_DENIED`.
