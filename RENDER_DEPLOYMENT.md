# SmartCourier — Render deployment

This guide deploys the existing Express + PostgreSQL application. It does not migrate the app to another framework.

## Blueprint

The repository includes `render.yaml` for:
- Render Web Service: `smartcourier-web`, Node runtime, Singapore region.
- Render PostgreSQL: `smartcourier-db`, Singapore region.
- Internal database connection via Render's `connectionString`.
- `npm ci` build.
- `npm run db:migrate` as the pre-deploy command.
- `npm start` start command.
- `/api/health` health check.
- Render-generated `JWT_SECRET`.

Review the instance and database plans and the current price shown by Render before applying the Blueprint. Creating paid resources incurs charges. Do not apply it until the owner approves the displayed cost.

## Deploy steps

1. In Render, choose **New → Blueprint** and connect `minhquy03/-SmartCourier`.
2. Select branch `render-deployment-prep` for this prepared deployment configuration.
3. Review the Web Service and PostgreSQL resources, region (Singapore), plans, and estimated charges. Do not apply if the plan or cost is unexpected.
4. Apply the Blueprint only after approving the cost. Render supplies `DATABASE_URL` internally and generates `JWT_SECRET`.
5. Wait for the first deploy and confirm the service health check at `/api/health` reports both server and database healthy.
6. Create the first administrator once, using Render's service Shell. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` as temporary service environment variables first; use a unique password of at least 12 characters. Run `npm run admin:create` once. Remove the temporary `ADMIN_PASSWORD` variable immediately after successful creation. Do not put credentials in Git, Blueprint YAML, chat, or screenshots.
7. Sign in at `/admin/login`. Create driver and dispatcher accounts through the Admin interface/API as needed.
8. Test a newly created parcel and its public `/track/<token>` link. Confirm status updates and reports use the same production database.
9. Configure a backup/restore policy before using real operational data. Test restore into a separate database before relying on backups.

## Important operational notes

- The server listens on `0.0.0.0` and uses Render's `PORT`.
- Migrations run before deployment, not on every server boot. Migrations in this project are additive; still review migration output and take a backup before production schema changes.
- Keep the database private; use Render's internal connection string from the same region.
- The current app uses simulated notifications only. It does not send real SMS or email.
- Public tracking is token-based status tracking, not live GPS.
- Do not import browser `localStorage` demo data into production without reviewing the preview and explicitly confirming the import.
- The current Bootstrap, Bootstrap Icons, Chart.js, and Inter references still use external CDNs. The application can deploy while those hosts are reachable, but the earlier browser QA environment blocked them. Vendoring these assets locally remains a separate reliability task.
- Do not enable automatic deployment from `main` until the deployment branch has passed the acceptance checks and its changes have been reviewed/merged.
