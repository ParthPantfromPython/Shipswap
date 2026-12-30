# Ship Swap

**Have an idea? Find the people to build it with.**

Ship Swap is a skill-exchange community for curious makers, beginners and experienced builders, designed for people aged **10 and up**. Members bring their strengths to each other's projects, learn as they go, and build real things together. Contribution—not popularity or money—is the way crews move forward.

## Product structure

The **GitHub Pages website is the primary Ship Swap front door**. The separate Lovable project, **Shipmates & Ideas**, remains an alternate full-featured workspace. Neither project replaces the other.

Both frontends now use the **same Lovable Cloud Supabase backend** for member accounts and shared application data. A Ship, profile, saved listing, conversation, interest request, notification or task created in one frontend is stored in that shared backend and can be read by the other frontend subject to the same Row Level Security (RLS) policies.

- Primary site: https://parthpantfrompython.github.io/Shipswap/
- GitHub repository: https://github.com/ParthPantfromPython/Shipswap
- Alternate Lovable workspace preview: https://id-preview--482e2033-264a-4586-aac8-e1f46e9dc5dc.lovable.app
- Lovable project editor: https://lovable.dev/projects/482e2033-264a-4586-aac8-e1f46e9dc5dc

The two sites use the same account database, but browser sessions are scoped to each website origin. A member may need to sign in again when switching between the GitHub Pages domain and the Lovable domain.

## Founding principles

1. **Contribution is the currency.** People exchange skills and meaningful help instead of invoices or cash.
2. **Built to ship, not just talk.** Every Ship has a goal, stage, progress and roles people can understand.
3. **Match by complementarity, not popularity.** Suggestions compare skills and interests rather than follower counts.
4. **Talk first, then opt in.** Discover → Understand the role → Talk to the Team Head → Send an Interest Request → Get accepted → Enter the Crew Workspace.
5. **Proof of work over résumés.** A Builder Profile should grow from real contributions and projects shipped.
6. **Welcoming at every skill level.** Learning is a contribution; new builders should not need professional experience to participate.

## Frontend stack

- Static HTML, CSS and vanilla JavaScript for the primary GitHub Pages site.
- Supabase JavaScript client 2.121.0.
- Lovable Cloud Supabase Auth, Postgres and Data API for shared persistence.
- script.js handles the original landing page, sign-in and six-step onboarding.
- shipswap-workspace.js renders the expanded dashboard and live member workspace.
- workspace-upgrade.css adds the bento-style design system and responsive workspace layout.
- .github/workflows/deploy.yml builds the Pages artifact and publishes it in a separate job.

## Shared backend configuration

The browser client is configured in supabase-client.js and points to the same Lovable Cloud Supabase project used by the Lovable frontend. It contains only a **publishable key**, which is intended for browser use.

**Never put a Supabase secret key or service-role key in this repository or any browser bundle.** The Lovable app's server-side service-role key remains server-side and is not used by this static site.

### Shared tables used by the two frontends

| Table | Purpose |
|---|---|
| profiles | Builder identity, structured skills, goals, interests, availability, profile headline and onboarding completion |
| ships | Project descriptions, stages, progress, role needs, visibility, collaboration type and crew target |
| ship_members | Ship owner and accepted crew memberships |
| conversations | Private pre-join conversation between a member and a Ship owner |
| messages | Messages inside those conversations |
| join_requests | Formal interest requests and Team Head decisions |
| saved_ships | A member's saved Ship shortlist |
| notifications | Shared notification inbox |
| ship_tasks | Next steps and task status inside a Ship workspace |

The current GitHub frontend uses these Lovable schema names and structures; it no longer writes to the original GitHub-only ship_roles, ship_conversations, ship_interest_requests or ship_workspace_messages tables.

### Legacy backend

The original standalone Supabase project named Shipswap (project ref hmcywsxpuwhbisdcvmiw) is **not used by the current frontend after the shared-backend switch**. It has been left untouched as a legacy backup. No rows or authentication credentials were copied from it. Accounts that existed only in that old project must be recreated or separately migrated before they can sign in to the shared workspace; the same email address alone does not automatically move an account between Supabase projects.

## What the GitHub Pages website now includes

### Public landing page

- Ship Swap identity and the IDEA → PEOPLE → BUILD → SHIP journey.
- Responsive hero illustration, sticky navigation, project inspiration, SkillSwap, proof-of-work profile section and final call to action.
- A polished bento-inspired visual system that works on desktop, tablet and mobile.

### Account and Builder Profile

- Email/password sign-up and sign-in through the shared Supabase Auth project.
- Six-step onboarding: identity, skills with optional confidence levels, goals, interests, weekly availability and preferred times, and collaboration style.
- Profile data stored in the same profiles table as Shipmates & Ideas.
- Profile editing and sign-out.

### Member workspace

- Dashboard with profile progress, Ships led, crews joined, requests and recommended opportunities.
- Opportunities and Explore pages with search, category filtering and saved Ships.
- Transparent skill-based match suggestions (a deterministic heuristic, not an AI model).
- People directory based on completed member profiles; sample people are not shown as real users.
- SkillSwap suggestions for complementary skills.
- My Ships, a personal My Work queue, interest request inbox, saved Ships, conversations, notifications, Builder Profile and Settings.
- Create and publish Ships using the same ships schema as Lovable.
- Talk to the Team Head, send an interest request after starting a conversation, accept/decline requests, and add accepted members to a crew.
- Crew task list backed by ship_tasks.

The Lovable workspace has additional React-side components. The GitHub frontend uses the same backend records but its UI is a separately implemented client—not a copy of the Lovable source tree.

## Authentication redirect setup

For email confirmation links to return to the GitHub Pages website, its URL must be allow-listed in the shared Lovable Cloud Supabase Auth redirect configuration.

Add:

https://parthpantfrompython.github.io/Shipswap/

to the shared backend's **Authentication → URL Configuration → Redirect URLs**. Keep the Lovable app's existing redirect URLs too. The GitHub Pages sign-up flow requests a redirect back to the page where sign-up began, but the backend still has to allow that URL.

## Age range and safety boundaries

The design and language are intended to welcome people aged 10 and up without treating the product as a children's game. The workspace includes privacy reminders and encourages younger members to involve a parent or trusted adult.

**This UI reminder is not a complete child-safety or legal-compliance system.** Before inviting children to use public profiles or private collaboration features, the product still needs server-enforced age/guardian controls, age-appropriate visibility and messaging rules, reporting/blocking, moderation workflows, and a tested escalation process. Do not describe the platform as COPPA-compliant or fully child-safe until those controls have actually been implemented and reviewed.

## Deploy with GitHub Pages

The .github/workflows/deploy.yml workflow runs on pushes to main. It packages the static site in a build job, then publishes the artifact in a separate deploy job.

Deployment history: https://github.com/ParthPantfromPython/Shipswap/actions

## Verification boundaries

The JavaScript files have been checked for syntax, the HTML has been checked for duplicate IDs and correct script loading order, and the workspace code has been checked against the Lovable schema types. A live end-to-end test with two real member accounts and a live browser visual inspection has not yet been completed. The current schema does not include task due dates or a separate milestones table; the roadmap stage, Ship journal and task board use the existing shared fields.

Ship Swap is built around one idea: the right crew can make a good idea possible—without money or popularity deciding who gets to build.
