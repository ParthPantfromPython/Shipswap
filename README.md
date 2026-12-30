# Ship Swap

**Have an idea? Find the people to build it with.**

Ship Swap is a skill-exchange harbor for young builders. People bring their strengths to someone else's project and, in return, get help building their own. The goal is not passive networking or hiring freelancers: it is forming complementary crews and shipping real apps, websites, and creative projects together.

## Founding principles

1. **Contribution is the currency.** People exchange skills and meaningful help instead of invoices or cash.
2. **Built to ship, not just talk.** Every Ship has a goal, stage, progress, weekly commitment, and roles needed.
3. **Match by complementarity, not popularity.** Matching considers skills, interests, availability, and working style — not follower counts.
4. **Talk first, then opt in.** Discover → Understand the role → Talk to the Team Head → Send an Interest Request → Get accepted → Enter the Crew Workspace.
5. **Proof of work over résumés.** A Ship Profile should grow from real contributions and projects shipped.

## Stack

- Static HTML, CSS, and vanilla JavaScript frontend.
- Supabase Auth for email/password accounts.
- Supabase Postgres + Data API for profiles, Ships, roles, conversations, requests, memberships, and crew chat.
- Supabase JavaScript client **2.121.0**, pinned to the current release used by this repository.
- Row Level Security (RLS) on every application table.

## Supabase project

- Project name: `Shipswap`
- Project ref: `hmcywsxpuwhbisdcvmiw`
- Project URL: `https://hmcywsxpuwhbisdcvmiw.supabase.co`
- Browser configuration: `supabase-client.js`

The browser client contains only the project's **publishable key**, which is designed for public application code. Never put a Supabase secret key or service-role key in this repository or any browser bundle.

### Database tables

| Table | Purpose |
|---|---|
| `profiles` | Builder identity, skill confidence, goals, interests, availability, and collaboration style |
| `ships` | Project goal, stage, progress, creator, weekly commitment, capacity, category, and interests |
| `ship_roles` | Specific roles and openings needed by each Ship |
| `ship_conversations` | Deliberate pre-application conversations between a builder and Team Head |
| `ship_messages` | Private messages in those pre-application conversations |
| `ship_interest_requests` | Formal request to join a Ship, reviewed by its Team Head |
| `ship_members` | Active crew membership created after acceptance |
| `ship_workspace_messages` | Messages visible only to a Ship owner and accepted crew members |

Every application table has RLS enabled. Published Ships and their role descriptions are discoverable; profile-directory access requires sign-in and respects each profile's `is_public` flag. Profile changes are scoped to their owner. Conversation messages are restricted to their two participants. Interest requests can only be submitted by the requester, and only that Ship's Team Head can accept or decline. Accepting a request creates a crew membership through a database trigger; clients cannot directly add themselves to a crew.

The two trigger functions have browser RPC execution revoked. The Supabase security check was run after setup.

## Frontend functionality

### Landing page
- Ship Swap branding and IDEA → PEOPLE → BUILD → SHIP.
- Responsive landing page, sticky navigation, and original CSS ship/crew illustration.
- How It Works, example Ships, Skill Swap, Ship Profile / proof-of-work, and final CTA.

### Account and Ship Profile
- Email/password sign-up and sign-in through Supabase Auth.
- Six-step onboarding: identities, grouped skills with optional confidence levels, goals, interests, weekly availability and preferred times, and collaboration style.
- Profile is saved to Supabase on completion. The browser also keeps a local draft to make the flow resilient.
- Sign-out and profile editing.

### Live Ships and collaboration
- Create and publish a Ship with goal, category, stage, weekly commitment, team capacity, interests, and role slots.
- Discover published Ships and public builder profiles.
- Personalized, deterministic match percentages with explanations based on selected interests and complementary skills.
- Open a Ship and start a private conversation with its Team Head.
- Send an Interest Request only after the conversation contains a message.
- Team Head inbox supports accept or decline. Acceptance activates the member record.
- Accepted builders and the Team Head can access the Ship Crew Workspace chat.

### Demo data
If no community Ship or other public builder profile exists yet, discovery shows clearly illustrative sample Ships/people so a new account does not land on an empty screen. They are not live users or actual listings. Live listings and profiles replace the sample recommendations when available.

## Required Supabase Auth URL configuration

Hosted Supabase email confirmation is enabled by default. The sign-up code redirects to the page where the user started registration, so that URL must be allow-listed.

In **Supabase Dashboard → Authentication → URL Configuration**:

1. Set the Site URL to the deployed website URL once GitHub Pages is enabled.
2. Add the exact production URL to Redirect URLs.
3. For local development, also add the local URL you use, such as `http://127.0.0.1:5500/**` or `http://localhost:5500/**`.

For this repository, the default GitHub Pages URL (after Pages is enabled) is expected to be:

`https://parthpantfrompython.github.io/Shipswap/`

Add that exact URL to Redirect URLs and set it as the Site URL if that is the chosen production URL. If you deploy somewhere else, use that domain instead.

## Run locally

Open `index.html` directly or serve the repository root with a local static server. For example, with VS Code Live Server use `http://127.0.0.1:5500/` and add that exact pattern to Supabase Redirect URLs before testing email confirmation.

## Deploy with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Select **Deploy from a branch**.
3. Choose the `main` branch and `/(root)` folder.
4. Save and wait for the GitHub Pages deployment to complete.
5. Add the resulting website URL to Supabase Auth's Redirect URLs as described above.

## Current boundaries / next production work

The account, profile, Ship creation, role slots, conversations, interest requests, approvals, memberships, and crew message storage use the real Supabase project. This is still an early product release, not a full production collaboration suite. It does not yet include password-reset UX, profile-photo upload, notification delivery, realtime message subscriptions, project task boards, milestone management, contribution verification, report/moderation tools, or a polished dedicated Ship workspace beyond crew chat. Matching is a deterministic starting heuristic, not an ML model.

Ship Swap is built around one idea: the right crew can make a good idea possible — without money being the thing that decides who gets to build.
