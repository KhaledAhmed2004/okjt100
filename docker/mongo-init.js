/**
 * mongo-init.js — MongoDB replica set initialization script
 *
 * This script runs automatically when the MongoDB container starts for the
 * first time (via docker-entrypoint-initdb.d). It initializes a single-node
 * replica set named "rs0" which is required for multi-document transactions.
 *
 * Modules that require transactions:
 *   - support-ticket (ticket creation with first message)
 *   - connections (accept/reject with chat creation)
 *   - chat (message operations)
 *   - groups (join/leave with notifications)
 */

try {
  const status = rs.status();
  if (status.ok === 1) {
    print('[mongo-init] Replica set rs0 already initialized, skipping.');
  }
} catch (e) {
  // Not yet initialized — during docker-entrypoint-initdb.d, mongod only binds
  // to 127.0.0.1, so rs.initiate with host "mongodb:27017" can fail here.
  // Wrap in try/catch so initdb succeeds and docker-compose healthcheck
  // initiates rs0 once mongod is listening on --bind_ip_all.
  print('[mongo-init] Attempting replica set rs0 initialization...');
  try {
    const result = rs.initiate({
      _id: 'rs0',
      members: [{ _id: 0, host: 'mongodb:27017' }],
    });
    if (result.ok === 1) {
      print('[mongo-init] Replica set rs0 initialized successfully.');
    } else {
      print('[mongo-init] WARNING: rs.initiate() result: ' + JSON.stringify(result));
    }
  } catch (initErr) {
    print('[mongo-init] Deferring rs0 init to healthcheck: ' + initErr.message);
  }
}
