# Security Policy

## Reporting a Vulnerability

If you discover a security or privacy issue in **HealthyCalculator**, please report it privately via **GitHub Security Advisories** or email **giahuydeeptry2007@gmail.com** rather than posting exploit details publicly.

## Firebase & Configuration Hygiene

- Never commit `public/healthy-account-config.json` or raw Google/Firebase API keys (`AIza...`) into git branches or commit history.
- Use `public/healthy-account-config.example.json` as a template for local development, or inject runtime configuration cleanly via encrypted GitHub Actions Secrets during GitHub Pages builds.
- Always restrict browser API keys in Google Cloud Console by **HTTP referrers** (`https://healthycalculator.giahuydevtrai.online/*`) and **allowed APIs** (Identity Toolkit, Token Service, Cloud Firestore), alongside `firestore.rules` ownership and `email_verified == true` enforcement.
