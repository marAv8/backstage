# Backstage — support, in good hands

An independent event-support workflow prototype. All bookings, guests, companies, requests, and policies are fictional. It is not affiliated with TicketManager or Ticketmaster.

## Public demo

https://backstage-marina.vercel.app — no login required.

Two clearly labeled paths are available:

- **Fast replay (default):** a stateless Vercel function applies deterministic extraction, makes a genuine MCP client/server call over the SDK's in-memory transport, applies routing rules, and prepares the response. It does not execute n8n or call OpenAI. History and simulated review decisions are saved in the visitor's browser only.
- **Run with n8n:** the separate Render service executes the real webhook → interpretation → stdio MCP lookup → routing → draft workflow. It uses free compute and can take several minutes to initialize after sleeping. Visitor-scoped histories can reset when the service restarts.

The n8n workflow is downloadable from the public playbook. A saved local execution screenshot is labeled as historical evidence. No OpenAI key is deployed for anonymous replay; the initial three approved live calls have been used. Additional paid testing is not enabled.

The source repository is https://github.com/marAv8/backstage (private). The n8n service is hosted at https://backstage-marina.onrender.com; its editor is not exposed.

## What runs for real in n8n mode

1. A local browser submits a support request to the application.
2. The server creates a persisted run and calls an authenticated **n8n webhook**.
3. n8n invokes four separate HTTP stages: interpret → look up → route → draft.
4. Interpretation uses either labeled deterministic replay or OpenAI structured output.
5. A genuine **MCP client** connects to a read-only MCP server over stdio and calls `get_booking` against fictional records.
6. Deterministic rules determine urgency and queue from the extraction and source record.
7. A prepared response waits for approval or rejection in the interface.
8. The review decision and stage timestamps are saved locally.

Approval records a **simulated handoff**; no email, CRM write, refund, transfer, or customer-facing message exists. The AI extracts the request; routing and drafting remain deterministic. Missing records and instruction-override requests route to manual review. Event timing is a fixed synthetic snapshot, not a live clock.

## Design

Warm paper, electric orange, sage evidence cards, and an illustrated 2.5D ticket. The ticket floats softly, buttons have tactile depth, and workflow nodes animate as real steps complete. Reduced-motion preferences disable the animations. Desktop uses an inbox/workflow/evidence layout; mobile stacks the work and makes scenarios horizontally scrollable.

## Local runtime

App: http://127.0.0.1:3020
n8n editor: http://127.0.0.1:5679 (editor account setup is separate; workflow execution already works)

```sh
npm install
npm run dev
```

The local `.env.local` contains `BACKSTAGE_TOKEN` and an optional server-side `OPENAI_API_KEY`. It and `runtime/` are ignored. Never commit or publish them. The bridge token is imported into n8n as an encrypted header-auth credential; the workflow JSON contains only the credential reference.

The isolated Docker container is `backstage-n8n`, using the official `n8nio/n8n:2.43.7` image, a `backstage_n8n_data` volume and loopback-only port 5679. Diagnostics are disabled. To restart it:

```sh
docker start backstage-n8n
```

The container uses `host.docker.internal:3020` for the local app bridge. The MCP server exposes only `get_booking` and cannot write data. It does not connect to AutConnect or any live ticket system.

The workflow source is `workflows/support-triage.json`. For a fresh local n8n instance, configure a header-auth credential named `Backstage local bridge` with `x-backstage-token` equal to your local `BACKSTAGE_TOKEN`, import the workflow, and publish it. No application key is included in the workflow file.

## Measured results

Initial integration verification on October 16, 2026:

- Six replay scenarios passed through real n8n and MCP and matched authored priority/queue expectations.
- Three live OpenAI extractions passed the same checks: urgent ticket access, billing, and instruction override.
- Live response usage: 235, 218, and 215 total tokens respectively.
- A fourth live request was blocked by the application budget.
- Duplicate approval and unauthenticated internal-bridge requests were rejected.
- Workflow-service interruption was tested separately and surfaced as a failed run.

These are smoke tests on a small synthetic dataset, not a production benchmark. n8n performance and timings are local observations. The interface shows actual local runs, including failed tests. Full results are in ignored `runtime/end-to-end-results.json`.

## Test budget

The initial approved allowance was three live API calls. That allowance has been used. The app persists attempted live calls in local run data, so restarting the app does not replenish the budget. Replay remains available and still executes n8n and MCP. Do not delete run data to bypass the limit; obtain approval before increasing the allowance.

## Checks

```sh
npm test
```

`tests/end-to-end.mjs` contains the initial integration harness. It includes three paid calls and should not be rerun with the exhausted allowance. Unit tests make no model requests.

## Scope and deployment

The hosted build uses Vercel for the public interface and fast replay function, with a separate Docker service for Express, real n8n and stdio MCP. n8n binds only to container loopback and has no public editor route. Browser cookies isolate visitor histories; same-origin checks protect browser mutations; a private owner cookie gates live mode. Hosted live testing is disabled at the already-used three-call allowance, and no OpenAI key is needed for public replay. Additional paid calls require fresh approval and a durable quota before enablement.

`render.yaml` selects Render's free service (no persistent disk). Free hosting sleeps when idle and history may reset on restart. This is explicitly disclosed in the UI. It is a demo, not production storage. Use a paid disk and durable usage accounting before enabling additional live calls. Rate limits cap total run starts at 30 per minute per process; runs are retained in bounded memory/file storage.

Set BACKSTAGE_PUBLIC_ORIGIN to the final Vercel origin. Set generated BACKSTAGE_SESSION_SECRET and BACKSTAGE_OWNER_KEY privately. Never add OPENAI_API_KEY for anonymous replay. The Vercel website is in website/; adjust its fixed backend rewrite to the actual Render service origin before release. No local credentials, historical messages or n8n account database are packaged in the container.

## Updating the public site

Run `npm run sync:site` after changing shared fixtures, routing, replay logic or interface files. It copies the shared source into the standalone Vercel website. Then deploy from `website/`. Render is linked to GitHub for backend deployments; Vercel was published with the CLI and its Git integration is not connected.

`tests/instant.test.mjs` checks all six serverless scenarios through real MCP client/server calls and verifies live-mode and origin rejection. `tests/hosted-check.mjs` is a replay-only integration check for a running n8n deployment; set BACKSTAGE_TEST_URL to the public origin. Neither uses OpenAI.
