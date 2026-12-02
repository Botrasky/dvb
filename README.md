# ZEUS Cybersecurity Portfolio

ZEUS is a cybersecurity portfolio and writeup library for Vathanak Botra Dos. It combines practical lab notes, portfolio and education details, and a security-tools area with a consent-based phishing URL scanner.

Production site: [zeuswriteups.vercel.app](https://zeuswriteups.vercel.app)

## What is included

- Dashboard with security writeups, topic navigation, learning paths, and publisher threat briefs.
- Writeup library with filtering and individual lab walkthroughs.
- Author and portfolio pages covering experience, education, certifications, and projects.
- Phishing scanner that validates URLs locally before querying configured reputation providers.
- Light and dark themes with responsive layouts and reduced-motion support.

## Routes

| Route                      | Purpose                              |
| -------------------------- | ------------------------------------ |
| `/`                        | Cybersecurity dashboard              |
| `/writeups/`               | Writeup library                      |
| `/author/`                 | About the author                     |
| `/portfolio/`              | Portfolio, education, and milestones |
| `/tools/phishing-scanner/` | Consent-based URL scanner            |

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Astro will print the local development URL. The production-style server can be checked with:

```bash
npm run build
npm run preview
```

## Scanner provider configuration

Provider keys are server-side environment variables. Never commit them or expose them in browser code.

| Variable                       | Provider             | Required |
| ------------------------------ | -------------------- | -------- |
| `VIRUSTOTAL_API`               | VirusTotal           | Optional |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Google Safe Browsing | Optional |
| `HYBRID_ANALYSIS_API_KEY`      | Hybrid Analysis      | Optional |

The scanner still runs when a provider is not configured and reports unavailable coverage rather than inventing a verdict. It requires explicit consent in the request, accepts JSON POST requests only, validates the URL server-side, and does not return submitted URLs in the response.

### Abuse protection

The scanner applies a bounded sliding-window limit of 10 requests per client per 60 seconds. Requests beyond the limit receive HTTP `429` with `Retry-After` and rate-limit headers. This implementation is dependency-free and protects each warm serverless instance; a distributed Vercel Firewall or shared rate-limit store is needed if enforcement must span every instance globally.

## Quality checks

Run the same checks used by CI before opening a pull request:

```bash
npm run test:scanner
npm run check
npm run build
npm run check:routes
npm run format:check
```

`npm run test:scanner` covers URL normalization, Unicode and homograph analysis, scoring, provider mapping, verdict fusion, request validation, and rate limiting.

## Deployment

The project is an Astro server build using the Vercel adapter. Deploy it through the connected Vercel project or with the Vercel CLI after configuring the server-side provider variables in the deployment environment.

Do not put provider keys in `PUBLIC_` variables, committed files, screenshots, or client-side scripts.

## Security and responsible use

The scanner is intended for defensive research and URLs you are authorized to inspect. Keep provider credentials private, use the smallest necessary request budget during testing, and avoid scanning sensitive URLs without permission. Report suspected vulnerabilities privately to the project owner rather than attempting unauthorized access.

## Contributing

1. Create a focused branch from the latest `main`.
2. Make the smallest change that satisfies the requested behavior.
3. Update `documentation/PROGRESS.md` when changing implementation files.
4. Run the quality checks above.
5. Open a pull request describing the change, verification, and any remaining limitations.

Project architecture and historical implementation notes live under [`documentation/`](documentation/), including [`documentation/architecture.md`](documentation/architecture.md) and [`documentation/PROGRESS.md`](documentation/PROGRESS.md).
