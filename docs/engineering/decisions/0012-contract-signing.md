# Sign contracts in the portal with a typed name

## Decision

A client signs a contract in the portal by typing their full name and position and agreeing to the terms. The owner chose this in December 2026. The person is already signed in with their own account and second step, so the account says who they are. The typed name shows that they meant to sign.

A contract is `draft`, `waiting`, `changes` or `signed`. "Ended" and "ending soon" are worked out from the last day in the agency's time zone and never stored, so nothing has to run at midnight.

Every signature belongs to the version that was on screen. Each request names that version, and one made from an older page is refused. Sending locks the text. Taking a contract back, or the client asking for changes, clears the signatures, because nobody agreed to what comes next. After both sides have signed, the text can't change and the contract can't be deleted. Paper contracts are the exception: nobody signed them here, so a wrong upload can be taken out, and what was typed about one (title, type, value and dates) can be put right. Its PDF and its client stay, and the history and Tracking keep each change.

Either side may sign first. The sender signs as they send when they are the one who signs. Connected apps can write, send and take back a contract but never sign one, so a contract sent through an app waits for the sender's signature too. If the colleague asked to sign has been deactivated, the Director can sign. If the client's signer has left, their company's owner can.

The text is stored as fields by section, not as a finished page. The same parts are drawn on the form, the preview, the page and in print, and headings follow the contract's own language. "Print or save as PDF" uses the browser's print window, so no server renders pages. An uploaded PDF is never changed. Its signatures are added on a last page when it is printed.

## Consequences

- This is a simple electronic signature. Whether it is enough for a certain contract or country is a legal question for the agency.
- The standard wording is a starting point and not legal advice. A lawyer and native speakers should read it before agencies rely on it.
- Emails name the contract and link to it. They carry no text and no attachment.
- A client loses sight of a contract while it is a draft again. Its old link says that it isn't available any more.
- Private demos can write and sign contracts within their limits, but can't upload PDFs.

## Verification and reversal

`apps/api/test/api/contracts/` covers permissions, versions, signing and reminders, and `apps/api/test/api/isolation/contracts.test.ts` covers other agencies. `packages/db/test/contracts.test.ts` covers the table rules. The browser journeys are in `apps/web/e2e/contracts/`. To hide contracts, take the tab and the routes out and keep the tables: they hold signed agreements. Revisit this if a client needs a qualified signature or a certificate from outside.
