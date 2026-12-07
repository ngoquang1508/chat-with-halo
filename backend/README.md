# Backend deployment limitations

Group membership, socket joins, and message operations are serialized by an in-memory per-conversation lock. Run exactly one Node.js server process for these guarantees; multiple workers, replicas, or servers do not share this lock and can expose messages to removed members. A distributed lock or database-backed authorization and event delivery design is required before scaling out.

Group disband requires MongoDB transaction support (a replica set or sharded cluster); it fails with HTTP 503 when transactions are unavailable. Other membership changes and system messages are not transactional and can be partially applied on a database error or process crash.

Message visibility uses millisecond timestamps. A message created in the same millisecond as a join can be visible to the new member even if it was created immediately before the join. This boundary is not safe for strict historical isolation.

Integration tests for these operations require an isolated MongoDB instance and have not been run in this environment.
