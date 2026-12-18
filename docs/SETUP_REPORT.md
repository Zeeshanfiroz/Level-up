# Setup verification

Inspected on 9–10 December 2026, Asia/Calcutta. Local application and database checks completed on 10 December.

## System and tooling

| Item                          | Actual observation                                                                                     | Status                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------- |
| Windows                       | x64, build 26200, display version 25H2. Windows registry reports the legacy ProductName Windows 10 Pro | VERIFIED                  |
| Workspace                     | C:\Users\ADMIN\OneDrive\Desktop\Level up                                                               | VERIFIED                  |
| Git                           | 2.49.0.windows.1, main, origin Zeeshanfiroz/Level-up, initial repository has no commits                | VERIFIED                  |
| VS Code                       | 1.145.0 x64                                                                                            | VERIFIED                  |
| Node.js                       | Updated from 22.16.0 to 26.14.0 using official winget installer with user approval                     | VERIFIED                  |
| npm                           | Updated from 10.9.2 to 11.21.3 with Node.js                                                            | VERIFIED                  |
| Codex desktop package         | 26.1201.5006.0                                                                                         | VERIFIED                  |
| Desktop-bundled Codex runtime | 0.174.0-alpha.17                                                                                       | VERIFIED                  |
| Standalone npm Codex CLI      | 0.163.0                                                                                                | VERIFIED                  |
| Existing Codex Node runtime   | 24.22.3, inspected as a temporary compatible fallback                                                  | VERIFIED                  |
| WSL                           | Ubuntu-24.04, default WSL2                                                                             | VERIFIED                  |
| Docker Desktop                | 4.102.0 installed. Linux engine 29.10.1 and Compose 5.8.1 verified                                     | VERIFIED                  |
| PostgreSQL                    | Compose PostgreSQL 18 container healthy on 127.0.0.1:5432                                              | VERIFIED                  |
| Browser installation          | Chrome 159.0.8154.59 and Edge 158.0.4370.61 detected                                                   | VERIFIED                  |
| GitHub CLI                    | Unavailable, connected GitHub tools and Git available                                                  | CONFIGURED BUT UNVERIFIED |
| actionlint                    | 1.7.12, official archive checksum verified                                                             | VERIFIED                  |

## Codex configuration

Modified C:\Users\ADMIN\.codex\config.toml after preserving a byte-for-byte backup at C:\Users\ADMIN\.codex\config.toml.levelup-20261209-185857.bak.

| Setting                | Value                                                                                 | Status                 |
| ---------------------- | ------------------------------------------------------------------------------------- | ---------------------- |
| model                  | gpt-6.2-astra, present in this account's local model catalog                          | VERIFIED               |
| model_reasoning_effort | high                                                                                  | VERIFIED               |
| sandbox_mode           | workspace-write                                                                       | VERIFIED               |
| approval_policy        | on-request                                                                            | VERIFIED               |
| features.goals         | true                                                                                  | VERIFIED               |
| Extra High CLI profile | C:\Users\ADMIN\.codex\levelup-review.config.toml sets model_reasoning_effort to xhigh | VERIFIED               |
| Browser capabilities   | Existing browser and computer-use features enabled                                    | VERIFIED               |
| Active chat settings   | Current chat may retain explicit model and permission overrides                       | MANUAL ACTION REQUIRED |

TOML parsing and strict-config doctor succeeded on both installed runtimes. The Extra High profile was accepted by `codex -p levelup-review mcp list`. Unrelated plugin, project trust, notification, and Windows sandbox settings were preserved. The current chat uses automatic approval review under its managed permissions, which can override file defaults.

Agent execution is provided by normal Codex work mode with shell and file tools. There is no invented agent_mode key. Goals and browser features were verified through the installed feature list.

The CLI doctor reports a degraded diagnostic state with warnings about sandbox provisioning, background-server socket, legacy chat records, disk space, filesystem performance, and terminal capabilities. These warnings need to be interpreted alongside the working desktop session. Security exclusions and permission weakening were not applied.

Open a new chat in this project to apply defaults. In the composer model selector choose GPT-6.2 Astra and High, or Extra High for architecture and security review. For the terminal review profile, run the following from the project.

```powershell
codex -p levelup-review
```

## Persistent Goal activation

Goals are supported and enabled. A durable objective is activated per chat. Enter the following in the Codex chat composer after the product specification is ready, replacing the bracketed requirement with a concrete approved milestone.

```text
/goal Implement [approved milestone] from docs/PRODUCT_SPEC.md, run npm run verify and npm run verify:security, fix failures, and update docs/PROGRESS.md. Preserve user work and require explicit approval before production deployment or paid resources.
```

Use `/goal` to inspect the active goal, `/goal pause` to pause, `/goal resume` to continue, and `/goal clear` to remove it. Goal feature enablement and creation of a specific active objective are separate steps. [Official Goals guide](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)

The model and supported reasoning levels were checked against the local catalog and official documentation. [OpenAI model guide](https://developers.openai.com/api/docs/guides/latest-model) [Codex configuration reference](https://developers.openai.com/codex/config-reference/)

## Created and modified files

- Root configuration includes package.json, lockfile after successful installation, tsconfig.json, Next.js, PostCSS, ESLint, Prettier, Vitest, Playwright, shadcn/ui, Docker Compose, Git ignore rules, editor conventions, .nvmrc, README.md, and AGENTS.md.
- src/app now contains the public landing page, guest preview, authenticated workspace, account and authentication routes and operational probes.
- src/components/ui contains the shadcn-compatible Button primitive. src/lib contains class merging.
- src/server contains environment validation, server-only database access, and Better Auth initialization.
- prisma contains the application schema and 14 reviewed migrations.
- tests contains unit, PostgreSQL integration, and desktop/mobile browser verification.
- scripts/init-env.mjs creates private local credentials without overwriting existing values.
- .github/workflows/ci.yml defines local quality gates with read-only permissions and immutable action references.
- docs contains PRODUCT_SPEC, ARCHITECTURE, ROADMAP, PROGRESS, TEST_REPORT, PERFORMANCE, THREAT_MODEL, KNOWN_LIMITATIONS, RELEASE_CHECKLIST, and this report.
- Ignored .env and .local contain generated credentials and local verification tooling.

## Verification and remaining work

Docker Desktop and the Compose database were verified again on December 18. Hosted verification through PR #17 and the populated restore drill are recorded in [the test report](TEST_REPORT.md). Use [the release checklist](RELEASE_CHECKLIST.md) for the current status of external controls.
