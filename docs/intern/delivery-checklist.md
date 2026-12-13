# Intern delivery checklist

Use this as a working checklist for the Software Developer Intern assessment. Check items only after completing and verifying them.

## Before implementation

- [ ] Confirm the email receipt timestamp and calculate the 72-hour deadline.
- [ ] Confirm the final submission destination; the email contains a placeholder for “Email / Submission Link” but no actual destination.
- [ ] Confirm the chosen problem, target users, MVP workflows, and out-of-scope items.
- [ ] Make sure MongoDB, Express.js, React.js, and Node.js all have a clear purpose in the design.
- [ ] Break work into small milestones and leave time for validation and README preparation.

## Application readiness

- [ ] A user can complete the main workflow from the React UI.
- [ ] Data created through the UI is stored in MongoDB and remains after a page reload.
- [ ] API endpoints validate required fields, lengths, allowed values, dates, and identifiers.
- [ ] Missing records and invalid requests return useful HTTP status codes and safe error messages.
- [ ] Database unavailable or connection failure is handled and documented.
- [ ] Authorization checks protect organization data if authentication and organization membership are implemented.
- [ ] No credentials, tokens, or private environment files are committed.
- [ ] Known limitations are listed honestly.

## Code0 activity record

Document **3–5 actual Code0-assisted activities**. Include independent verification and outcome. Add dates or file references if useful for the candidate's own notes.

| # | Task and context | How Code0 helped | What I independently verified | Outcome |
| --- | --- | --- | --- | --- |
| 1 |  |  |  |  |
| 2 |  |  |  |  |
| 3 |  |  |  |  |
| 4 (optional) |  |  |  |  |
| 5 (optional) |  |  |  |  |

Do not describe a planned interaction as completed. If a suggestion was rejected or changed, record the final implementation and how it was checked.

## Repository and README

- [ ] Repository visibility is public and the repository link opens while signed out.
- [ ] README describes the problem, features, technologies, architecture, setup, and run commands.
- [ ] README includes screenshots or a short demo link.
- [ ] README describes Code0 use and includes 3–5 completed activities with verification and outcomes.
- [ ] README lists test or manual verification results and known limitations.
- [ ] Setup instructions include environment variables and database requirements.
- [ ] Example environment files contain placeholders only.
- [ ] No generated build output, dependency folders, local databases, or secret files are committed.
- [ ] All demo and repository links have been opened and checked.

## Final handoff

- [ ] Candidate can explain each major component and a request's path from the React UI to MongoDB and back.
- [ ] Candidate can explain validation, authentication/authorization decisions, and known limitations.
- [ ] Share the public GitHub link and demo links before the calculated deadline.
