# Security

## Reporting a vulnerability

Do not open a public issue. E-mail the maintainers at the address listed in the repository's profile (for the Government of
Alberta deployment: the AIDE team), with the steps to reproduce, the affected version (commit) and what an attacker could do.
We answer within five working days.

## What is in scope

- The web service, the REST API and the MCP server (`app/`): identity, API keys, share links, access to other people's jobs.
- The workers and jobs (`app/*-worker.mjs`, `pipeline/`, `presenter/`): what they run and what they can reach.
- The deployment scripts (`deploy/`): service accounts, IAM, secrets.

## How the service protects data

- Identity order, lockdown and API keys: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#3-identity-and-access).
- Keys are stored only as SHA-256 hashes; the full key is shown once.
- One private bucket per person, public access prevention enforced; the only public way into a film is a revocable share link,
  for Unclassified films only.
- Paid services have spend limits; the presenter job keeps a ledger so nothing is paid twice.

## Known gaps

The settings `DATABASE_URL` and `ENT_TOOLS_API_KEY` are plain environment variables on the services (docs/ARCHITECTURE.md). Never commit a key, a password, a database
URL or a token; secrets belong in Secret Manager.
