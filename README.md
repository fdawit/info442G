## Quality

### Accessibility
**Why it matters:** many people looking for food help are older adults, have disabilities, or use only a phone or a screen reader. If they can't finish the questionnaire or read a result, the app fails the people it's built for.

- **Labels and grouping:** every form field has a visible label. Questionnaire answers are grouped with `fieldset` and `legend`, so screen readers read the question before its answers.
- **Messages are announced:** errors and status messages (invalid ZIP, location problems, failed loads, expired answers, a missing answer) use `role="alert"`. The documents checklist count uses `aria-live`, so screen readers announce changes as they happen.
- **No silent failures:** clicking Next without an answer explains what's missing ("Please choose an answer to continue.") instead of doing nothing (#72).
- **Keyboard:** everything works without a mouse, and every control has a clearly visible focus outline. Map pins can be reached and selected with Tab and Enter, and each has a label ("Result 1: name").
- **State is exposed:** toggle buttons report their state with `aria-expanded` (Filters) and `aria-pressed` (List/Map), and the navbar marks the current page.
- **Contrast:** text meets the WCAG AA 4.5:1 contrast ratio. Where our light grey fell short, we changed it to the regular text color.
- **Tested:** an axe audit (WCAG 2.1 A and AA) of all 10 page types (home, list and map results, resource details, About, the questionnaire, the benefits plan, two program pages, and Not Found) found 0 violations.

### Security and privacy
**Why it matters:** the benefits questions ask about income, pregnancy, children and the benefits a household already gets. That information is sensitive, and the safest way to protect it is to never collect it. We also protect users from injected content and leaked browsing data.

- **Nothing to steal:** no accounts or passwords, and no personal information is ever sent to a server.
- **Answers stay on the device:** questionnaire answers are kept in memory while answering, then in a cookie that expires after 60 minutes (`SameSite=Lax`). Document checklist ticks are saved in the browser's local storage. The last searched ZIP is kept in session storage only until the tab closes. Location is only requested when the user clicks "Use my location."
- **The database is read-only to the public:** the front end only holds Supabase's publishable key. Row Level Security policies allow reading program information but not changing it, so the key can't be used to edit or delete data.
- **No injected HTML:** the app never inserts raw HTML. React escapes all text coming from the city data and Supabase, which blocks script injection.
- **Safe outside links:** links that open a new tab use `rel="noreferrer"`, so the other site can't see where the user came from or control our tab.
- **Input is checked before use:** a ZIP code must be exactly 5 digits before any search or database query runs.

### Robustness
**Why it matters:** the app depends on two outside services (the City of Seattle's data and Supabase) and on whatever users type. When something goes wrong, the user should get a clear next step, not a blank page or a wrong answer.

- **Every load has a loading, error and empty state:** for example "Loading...", "Unable to load benefit programs. Please try again.", "Unable to load the map. Please try again." and "No resources found. Please try another zip code or change your filters."
- **Missing data doesn't break pages:** any empty field shows "Not available." Mailing addresses without coordinates show no map instead of a broken one.
- **No out-of-date results:** each data load checks whether the user has already moved on, so a slow response can't overwrite a newer page.
- **Storage failures are caught:** reads and writes to browser storage are wrapped in `try`/`catch`, so private browsing or blocked storage doesn't crash the app. It just doesn't remember ticks.
- **Location fallbacks:** "Use my location" gives up after 15 seconds and explains what to do if permission is denied or no location is found, so the user can type a ZIP instead.
- **Honest matching:** when the app can't be sure (for example "Prefer not to say," or a ZIP only partly in Seattle), the program goes under "You might qualify" instead of guessing. If the income figures can't load, the income question is skipped and the results are marked as general.
- **Consistent inputs:** income ranges never overlap, so every income has exactly one answer (#71). Changing household size clears the income answer, since its ranges depend on household size.
- **Expired sessions:** if the saved answers have expired, the results page says so and links back to the questionnaire.
- **Every address works:** refreshing or opening a shared link loads the right page on Vercel (#59), and unknown addresses show our own Not Found page.

### Responsivity
**Why it matters:** many of the people we're serving reach the internet mainly by phone.

- **Flexible layouts:** flexbox wrapping and CSS grid adapt from 320px phones to 1920px desktops, and content is capped at a readable width on large screens.
- **Tested at 320px wide:** no page scrolls sideways, and text is at least 14px.
- **Touch-friendly:** controls are native inputs, selects and buttons, so phones show their own pickers. ZIP boxes use `inputMode="numeric"` to bring up the number keypad.