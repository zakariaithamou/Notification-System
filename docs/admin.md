# University administration

Sign in at /admin/login. Set ADMIN_USERNAME and a dedicated ADMIN_PASSWORD alongside SESSION_SECRET. ADMIN_API_KEY remains available to administrative integrations. Until ADMIN_PASSWORD is configured, the login accepts ADMIN_API_KEY for compatibility. Use separate random secrets. Restart the application and workers after deployment. Previously issued OTP codes must be requested again.

GET /api/departments returns a data array and pagination metadata. Use page (20 records per page), q, active and channel. Department credentials are displayed once. POST /api/departments/{id} accepts an action of rotate, revoke or reset. Reset invalidates dashboard sessions and trusted devices. It leaves integration keys unchanged. Revocation replaces the stored key hash without returning a replacement. Rotate to issue a new key.

GET /api/admin/metrics requires the admin cookie. It returns one dataset with summary, timeline and totals under data. Use days (7, 15, 30 or 90), departmentId and channel. Times use Africa/Casablanca. The history period uses creation time, including for scheduled notifications. The delivery rate counts notifications with a sent timestamp and at least one delivery confirmation or a delivered/opened status, divided by all notifications with a sent timestamp.

Audit events cover sign-in attempts for the configured account and department mutations. Ten failed attempts in five minutes temporarily limit that account. The API actor represents the shared admin key. A started event without a final outcome needs investigation. Health reads MongoDB, RabbitMQ queue depth and consumers, and schedules overdue by two minutes. It does not send messages or check provider availability.

## Local verification

Run node --import tsx --test tests/admin.test.ts, npx tsc --noEmit and npm run lint. For integration testing use isolated databases, a dedicated RabbitMQ instance and a test mail provider. Exercise creation, first login and password change, deactivation with an existing session, rotation and revocation, and confirm that neither responses nor audit events expose stored hashes. Check the createdAt index and query plans on representative data before release.

## Department Activity

/admin/audit displays department authentication events collected from deployment onward. Counts cover the current Casablanca day across all departments. History filters apply to the list only. Sign-outs reflect explicit logout requests. Unknown email addresses are not stored. Administrator records remain separate for login rate limiting and auditing.
