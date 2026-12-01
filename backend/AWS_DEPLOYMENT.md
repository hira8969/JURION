# JURION Backend on AWS Elastic Beanstalk

This guide deploys the existing Express API without Docker to an Elastic Beanstalk single-instance environment using the Node.js 22 on Amazon Linux 2023 platform and its default Nginx proxy. The frontend remains on AWS Amplify at `https://jurion.amplify.app`. No AWS resources or secrets are created by this repository.

## Deployment status and safe payment mode

For the first production deployment without Razorpay live credentials, set:

```text
NODE_ENV=production
PAYMENT_PROVIDER=disabled
```

In this mode, payment order creation, payment verification/capture, webhook processing, user refund requests, and admin refund processing return HTTP `503` with error code `payments_disabled`. Payment history and invoices remain read-only and available. No sandbox order, payment record, payment capture, refund mutation, or wallet credit can be created through those disabled payment operations. Existing wallet balance and non-payment credit operations are unchanged.

When payments are enabled, use `PAYMENT_PROVIDER=razorpay` only with live keys. Production rejects sandbox payments, and Razorpay order creation fails closed if its credentials are missing; it does not fall back to sandbox. Live refund reconciliation is not implemented yet: do not represent an in-app refund record as money returned by Razorpay until a gateway refund adapter and reconciliation flow are added.

## Required environment variables

Configure these as Elastic Beanstalk environment properties or secret references. Do not add real values to this file, `.env`, the deployment ZIP, or source control.

| Variable | Required value / rule |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGO_URI` | MongoDB Atlas `mongodb+srv://` connection string for a persistent replica set |
| `MONGO_DB_NAME` | Production database name, for example `jurion` |
| `JWT_ACCESS_SECRET` | Unique random secret, at least 32 characters; generate 64 bytes or more |
| `JWT_REFRESH_SECRET` | A different unique random secret, at least 32 characters |
| `PAYMENT_PROVIDER` | `disabled` until live Razorpay is ready, otherwise `razorpay` |
| `AI_PROVIDER` | `sandbox`, `openai`, or `gemini`; sandbox is not live AI service |
| `AI_API_KEY` | Required for `openai` or `gemini`; keep in Secrets Manager |

`PORT` is supplied by the Elastic Beanstalk Node.js platform. The server binds to `0.0.0.0` and retains `5000` only as a local default. Do not set `PORT` to a fixed value in deployment configuration.

For the expected Amplify frontend, production CORS includes `https://jurion.amplify.app` by default. Use `CORS_ORIGINS` as a comma-separated list to add exact extra origins; do not use `*`.

Generate separate JWT values locally with Node.js and store them directly in AWS Secrets Manager. Do not paste the generated output into chat or commit it:

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('base64url'))"
```

## Optional environment variables

| Variable | Default / behavior |
| --- | --- |
| `API_PREFIX` | `/api/v1` |
| `CORS_ORIGINS` | Additional exact origins; Amplify origin is included by default |
| `TRUST_PROXY` | Set `true` behind Elastic Beanstalk's Nginx proxy |
| `TRUST_PROXY_HOPS` | Set to `1` for the single trusted Nginx proxy hop; must be a positive integer when proxy trust is enabled |
| `REDIS_URL` | Optional. When set, readiness also pings Redis. It is not currently connected to the Express rate-limit store. |
| `AI_MODEL` | `gpt-4o-mini` |
| `AI_EMBEDDING_MODEL` | `text-embedding-3-small` |
| `OPENAI_API_KEY`, `GEMINI_API_KEY` | Provider-specific alternatives to `AI_API_KEY` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Required only when `PAYMENT_PROVIDER=razorpay`; production requires an `rzp_live_` key ID |
| `JURION_ENABLE_LEGAL_API` | Defaults to `false`; leave disabled unless the token and written commercial approval are ready |
| `INDIANKANOON_API_TOKEN` | Required only when the legal API connector is enabled |
| `JURION_COMMERCIAL_APPROVAL_VERIFIED` | Must be `true` before enabling the legal connector |
| `UPLOAD_MAX_FILE_SIZE_MB` | Defaults to `15` |
| `PUBLIC_SIGNUP_ENABLED` | Must remain unset or `false`; production currently has no transactional email delivery |

Do not set `DEV_SEED_ADMIN` in production. The seed utility refuses to create an admin in production. It no longer contains a default admin password. Development-only seed credentials are `DEV_SEED_ADMIN_EMAIL` and `DEV_SEED_ADMIN_PASSWORD`.

## MongoDB Atlas

1. Create a production Atlas cluster in a region close to the Elastic Beanstalk environment.
2. Create a least-privilege database user and a replica-set-backed database. Wallet and payment transactions require replica-set transaction support.
3. Restrict Atlas Network Access to the Elastic Beanstalk instance's stable egress address or a properly configured private network. Avoid a public `0.0.0.0/0` allow rule.
4. Put the full `MONGO_URI` in AWS Secrets Manager and grant the Elastic Beanstalk instance profile permission to retrieve it.
5. Set `MONGO_DB_NAME` as a non-secret environment property.

Production validation requires an Atlas SRV URI. Connection failures abort startup; production never falls back to the ephemeral development memory database.

## Elastic Beanstalk setup

1. From the `backend` directory, create the deployment archive described below. Its root must contain `package.json` and `src/server.js` directly, not an extra `backend/` folder.
2. In Elastic Beanstalk, create an application and a **single-instance** web server environment. Choose **Node.js 22 running on 64bit Amazon Linux 2023**. Keep the default Nginx proxy.
3. Configure the environment's service role and EC2 instance profile with only the permissions it needs. The instance profile needs access to the configured Secrets Manager secret ARNs.
4. Add the required environment variables and secret references. Set `TRUST_PROXY=true` and `TRUST_PROXY_HOPS=1` for the default Nginx-to-Node path. Do not set `PUBLIC_SIGNUP_ENABLED=true`.
5. Upload the ZIP as the initial application version. The included `Procfile` runs `npm start`; Elastic Beanstalk installs dependencies from the root `package.json` and lock file. Node 22 is selected by the platform branch.
6. Wait for the deployment to finish, then check Elastic Beanstalk events and instance logs. Confirm the API endpoints below from a client outside the instance.
7. Configure TLS and a custom API domain at the AWS ingress/DNS layer before directing production frontend traffic to the API. Keep `CORS_ORIGINS` limited to the Amplify domain and any approved additional origins.

To make a ZIP from Windows PowerShell while preserving the archive-root layout, use the provided `jurion-backend.zip` artifact from this workspace, or create a fresh one from an explicit staging directory. Never zip the repository root: it also contains unrelated apps and local files.

Elastic Beanstalk's `PORT` variable is used by this server. The instance listens on all interfaces (`0.0.0.0`) behind Nginx. The `Procfile` and `npm start` target `src/server.js`. Do not run `npm run seed` in production; the script refuses to bootstrap an admin there. A controlled first-admin provisioning workflow remains an operational prerequisite.

## Health checks

- `GET /api/v1/health` is the process liveness endpoint and returns `200` without exposing credentials.
- `GET /api/v1/ready` actively pings MongoDB and returns `200` only when the DB is ready; it also pings Redis if `REDIS_URL` is configured. A failed required dependency returns `503`.

**Elastic Beanstalk single-instance limitation:** its instance health reporting uses EC2 instance status checks. HTTP load-balancer health-check paths are unavailable for single-instance environments, so Elastic Beanstalk will not call `/api/v1/ready` automatically. Check the URL externally after deployment. The endpoint can be configured as an ELB health path only if the environment is later changed to a load-balanced type.

Redis is optional for this single-instance setup. If configured, a Redis outage makes `/ready` return `503`. Current Express rate limiters still use per-process memory even when Redis is configured; do not horizontally scale until a shared rate-limit store is implemented and tested.

## File storage limits

Uploads currently use local disk only. The document-analysis flow reads a TXT upload during its request and attempts to delete the temporary file afterward. It does not implement durable object storage. Elastic Beanstalk deployments replace application versions and instance replacement loses local files; local disk is not a durable client-document store. The current `STORAGE_PROVIDER` setting does not switch the upload implementation to S3.

Do not promise durable upload retention or use this setup as a repository for confidential case files. If files must be retained, implement and verify private S3 storage with encryption, least-privilege IAM, retention/deletion lifecycle, access auditing, and malware scanning before enabling that workflow.

## Production limitations to resolve

- Production signup is intentionally unavailable until transactional email delivery exists.
- The development seed admin is blocked in production. A controlled first-admin provisioning process is still required before admin-only operations can be managed.
- Payment mutations are unavailable with `PAYMENT_PROVIDER=disabled`. Live Razorpay integration requires an approved account and live credentials. Gateway refunds are not implemented end to end.
- AI in `sandbox` mode is not a live AI provider. Configure the appropriate real provider credentials if production AI is required.
- Indian Kanoon remains disabled until an authorized token and documented commercial approval are in place.
- Local uploads are temporary and non-durable, as described above.
- Redis-backed shared rate limiting is not implemented; stay at one API instance.

## Rollback

Elastic Beanstalk retains application versions. If the new version fails readiness checks or behaves incorrectly:

1. In the Elastic Beanstalk application versions list, select the last known-good version.
2. Deploy that version to the existing environment and wait for it to finish.
3. Verify `/api/v1/health`, `/api/v1/ready`, login, and the affected API operation.
4. Do not roll back MongoDB schema/data manually unless a reviewed migration plan requires it. This deployment package makes no database schema changes.

Keep deployment archives and logs out of public locations. Do not put environment values or credentials in rollback notes.
