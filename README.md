# Ship Swap

**Have an idea? Find the people to build it with.**

Ship Swap is a skill-exchange harbor for young builders. People bring their strengths to someone else's project and, in return, get help building their own. The goal is not passive networking or hiring freelancers: it is forming complementary crews and shipping real apps, websites, and creative projects together.

## Product principles

1. **Contribution is the currency.** People exchange skills and meaningful help instead of invoices or cash.
2. **Built to ship, not just talk.** Every Ship has a goal, stage, progress, weekly commitment, and roles needed.
3. **Match by complementarity, not popularity.** Matching considers skills, interests, availability, and working style — not follower counts.
4. **Talk first, then opt in.** The intended path is Discover → Understand the role → Talk to the Team Head → Send an Interest Request → Get accepted → Enter the Crew Workspace.
5. **Proof of work over résumés.** A Ship Profile should grow from real contributions and projects shipped.

## Current website

This repository contains a responsive, frontend-only product prototype built with HTML, CSS, and vanilla JavaScript.

### Landing page

- Ship Swap branding and the IDEA → PEOPLE → BUILD → SHIP concept.
- Sticky navigation, hero, original CSS ship/crew illustration, and responsive layout.
- Four-step product explanation.
- Example Ship cards with category, stage, progress, crew size, weekly time, and open roles.
- Skill Swap, contribution-based Ship Profile, proof-of-work section, and final CTA.

### Onboarding and discovery

- Six-step full-screen onboarding:
  1. Multi-select identity cards.
  2. Grouped skills with optional Learning / Comfortable / Advanced confidence.
  3. Multi-select goals.
  4. Multi-select interests.
  5. Weekly availability and preferred collaboration times.
  6. Collaboration style.
- Progress indicator, back/continue, save-and-exit, validation, completion summary, and profile editing.
- Answers persist in browser `localStorage`.
- Personalized sample Ships and people are ranked deterministically using selected interests and skills; explanations show why a match may fit.
- Ship detail panel shows the intended deliberate join process. Question drafts and interest requests are saved locally only.

## Prototype boundaries

The Ship cards and people are sample data, not live listings or real members. Matching percentages are illustrative and are not a trained recommendation model. The prototype does not provide authentication, a database, real messaging, Team Head notifications, actual acceptance, or a Crew Workspace. The Talk to the Team Head step explains this limitation and keeps drafts on the current device; it does not send messages. Interest requests are also local demo records only.

A production release would need account and profile services, persistent Ship/project data, role and contribution tracking, secure messaging, Team Head review and acceptance, workspace permissions, moderation/reporting, and privacy controls.

## Run locally

Open `index.html` in a browser, or serve the repository root with any static web server.

## Deploy with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Select **Deploy from a branch**.
3. Choose the `main` branch and `/(root)` folder.
4. Save and wait for the GitHub Pages deployment to complete.

Ship Swap is designed around a simple idea: the right crew can make a good idea possible — without money being the thing that decides who gets to build.
