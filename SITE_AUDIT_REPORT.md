# Solis Green Website Audit

**Reviewed:** 16 December 2026  
**Target:** https://www.solisgreenindia.in/  
**Review type:** live browser inspection, focused on customer-facing pages, mobile rendering at the browser's available viewport, public navigation and visible content; local source/configuration review for claim consistency and routing.

## Executive summary

The 87 URLs in the published `sitemap.xml` were opened individually in the browser. All 87 rendered a page with a page title and a page-specific first-level heading; none showed a 404 or application-error screen. Town pages generally have distinct local headings, service content, FAQs, and quote controls. I also visually checked the home, contact, 3 kW price, and services pages at the available narrow mobile viewport.

The main risks are offer accuracy and clarity, not a site-wide outage. The homepage and several high-intent price pages prominently advertise a flat ₹78,000 subsidy while the same pages say the application portal is currently closed. The Ministry's scheme rules describe Central Financial Assistance for eligible residential systems as 60% of benchmark cost for the first 2 kW, 40% for the additional kW, capped at 3 kW; ₹78,000 is the current maximum example for eligible installations, not a flat benefit for every visitor or system. Commercial and industrial customers are not eligible for this residential CFA. See [MNRE scheme guidelines](https://mnre.gov.in/static/uploads/2025/07/fa89c9df8a171d9bfb30e3c7124fd12e.pdf#page=5) and [MNRE eligibility/exclusions](https://mnre.gov.in/static/uploads/2025/07/fa89c9df8a171d9bfb30e3c7124fd12e.pdf#page=5).

## Findings and recommendations

### High priority: make subsidy status consistent everywhere

- **Observed:** The global banner says the portal is closed to new applications after the 1 crore active-application limit. Yet the 3 kW page hero says “Claim the flat ₹78,000” and the trust strip calls it “Flat Direct Bank Credit”; the page's lower sections later qualify this as conditional on portal availability. The 5 kW and subsidy pages repeat benefit-first copy. The homepage hero also presents ₹78,000 without the portal-closed qualification.
- **Why it matters:** Visitors may read the hero as a currently available, assured grant. Under MNRE's published CFA framework, the benefit is eligibility-dependent, calculated by capacity, and capped; MNRE says the portal is limited to 1 crore active applications. A closed portal status makes an unqualified call to “claim” especially confusing.
- **Recommendation:** Put the status directly beside every subsidy amount: “Up to ₹78,000 for eligible residential DCR systems, subject to portal availability and MNRE/KSEB approval.” Replace “flat,” “guaranteed subsidy quote,” and “claim now” language with conditional, accurate wording. Keep the non-DCR option clearly labeled as not subsidy-eligible. Date-stamp the status and link to the official portal/MNRE notice. Review this wording on the homepage, subsidy guides, price pages, district pages, town pages, comparison pages, and the Tata partner pages.

### High priority: fix the misleading “40% subsidy” price caption

- **Observed:** `/services/` has a residential price table whose footnote reads “Prices after 40% government subsidy”; the nearby pricing guide elsewhere states the ₹78,000 maximum in rupees. `/contact/quote` also exposes “40% Subsidy” without enough explanation. The residential programme uses 60% of benchmark cost for the first 2 kW and 40% for the additional 1 kW, with a cap; it is not a blanket 40% discount on the listed EPC price. Commercial/industrial installations do not receive this residential CFA.
- **Recommendation:** Replace the percent-only footnote with the rupee CFA calculation, eligible system sizes, residential-only caveat, DCR condition, portal availability, and “subject to approval.” Ensure commercial and industrial pages never imply this central subsidy applies to them.

### High priority: substantiate and qualify savings, loan, and service guarantees

- **Observed:** Multiple pages use absolute or near-absolute language such as “eliminate your bi-monthly electricity bills,” “zero upfront cost,” “savings completely cover your EMI,” “24/7 uninterrupted electricity,” and “guaranteed subsidy quote.” These outcomes depend on tariff, load profile, roof shading, grid/export rules, loan approval and terms, battery sizing, and service availability. Some pages also assert a specific 6% SBI rate; official MNRE material describes low-interest loans “around 7%,” while actual bank products/rates and eligibility can vary.
- **Recommendation:** Present a realistic range with assumptions and an “estimate, not a guarantee” note. For loans, show the bank, current rate source/date, tenure, loan amount, eligibility and EMI assumptions. For hybrid backup, state supported loads and estimated hours under a specified battery/load profile. Verify 24/7 support and 24-hour visits operationally before using those promises.

### Medium priority: simplify the Services mobile hero

- **Observed:** On `/services/` at the available mobile viewport, large ghosted text in the hero background is visible behind the main title, making the first screen look cluttered and reducing text contrast. The contact and price page mobile heroes were legible in the same viewport.
- **Recommendation:** Use a clean solar image without baked-in text, or remove the text-bearing background layer; apply a consistent dark overlay and check contrast at mobile width. Review the hero crop at desktop and small-screen sizes.

### Medium priority: make the privacy notice match actual data flows

- **Observed:** The privacy policy says inquiry data is used exclusively for proposals, subsidy estimates and KSEB applications, and does not explain processors or retention. The site's shared form code sends leads to Firebase/Firestore and FormSubmit; career forms upload resumes and save applicant data via Firebase. Forms collect contact details and some quote flows request KSEB consumer numbers. The policy was last updated October 2026.
- **Recommendation:** Update the notice to name the relevant processors and purposes, describe retention/deletion and access handling, explain which fields are required and why, and make a privacy contact address consistent with the site's main email. Confirm the wording with whoever owns privacy/legal review. Avoid asking for a KSEB consumer number until it is needed, or make it optional at the quote stage.

### Medium priority: verify live hiring status

- **Observed:** The Careers landing page advertises an active Solar Sales Person role, while the sitemap also publishes 11 other individual job pages and their application forms. The site does not make the live/closed status obvious on every detail page in the browser review.
- **Recommendation:** Confirm each listing is actually open. Mark closed roles clearly, remove them from the sitemap and listing UI when closed, and add a closing date/status to the individual job pages.

### Lower priority: improve auditability and consistency

- The sitemap contains 87 URLs and loads correctly. `/sitemap_index.xml` returned a 404 during a separate exploratory check, but the site links to `/sitemap.xml`, which is the valid sitemap; treat this as harmless unless another external integration depends on the index URL.
- Legacy paths such as `/learn/*`, `/residential-solar/`, `/contact/contact.html`, and old project/town aliases redirect to canonical pages. These redirects worked; several learn routes redirect to the generic Useful Resources page rather than a matching article. If those article paths are used in campaigns or indexed externally, redirect each to the closest relevant guide instead.
- The site's customer-facing pages use several distinct page templates. Consolidate shared pricing, subsidy, contact, office-hours and support claims into reusable content values so they cannot drift between pages.

## Page coverage

Each path below is listed in the live `sitemap.xml` and was opened in the browser. “Loaded” means the browser showed a page rather than a 404/error; it does not mean every claim on that page was independently fact-checked. District/city landing pages, price/guide pages, service pages, projects, careers, contact pages, and resource pages were reviewed by title, H1, headings, visible text/controls and shared-claim consistency. Form submissions were not sent.

- [`/`](https://www.solisgreenindia.in/) — loaded in browser
- [`/solar-installation-cost-kerala/`](https://www.solisgreenindia.in/solar-installation-cost-kerala/) — loaded in browser
- [`/pm-suryaghar-subsidy-kerala/`](https://www.solisgreenindia.in/pm-suryaghar-subsidy-kerala/) — loaded in browser
- [`/on-grid-solar/`](https://www.solisgreenindia.in/on-grid-solar/) — loaded in browser
- [`/hybrid-solar/`](https://www.solisgreenindia.in/hybrid-solar/) — loaded in browser
- [`/3kw-solar-system-kerala-price/`](https://www.solisgreenindia.in/3kw-solar-system-kerala-price/) — loaded in browser
- [`/3kw-vs-5kw-solar-system-kerala/`](https://www.solisgreenindia.in/3kw-vs-5kw-solar-system-kerala/) — loaded in browser
- [`/5kw-solar-system-kerala-price/`](https://www.solisgreenindia.in/5kw-solar-system-kerala-price/) — loaded in browser
- [`/about/`](https://www.solisgreenindia.in/about/) — loaded in browser
- [`/best-solar-company-in-kerala/`](https://www.solisgreenindia.in/best-solar-company-in-kerala/) — loaded in browser
- [`/careers/`](https://www.solisgreenindia.in/careers/) — loaded in browser
- [`/careers/solar-sales-person/`](https://www.solisgreenindia.in/careers/solar-sales-person/) — loaded in browser
- [`/careers/accounts-assistant/`](https://www.solisgreenindia.in/careers/accounts-assistant/) — loaded in browser
- [`/careers/customer-support-executive/`](https://www.solisgreenindia.in/careers/customer-support-executive/) — loaded in browser
- [`/careers/electrical-technician/`](https://www.solisgreenindia.in/careers/electrical-technician/) — loaded in browser
- [`/careers/internship-program/`](https://www.solisgreenindia.in/careers/internship-program/) — loaded in browser
- [`/careers/marketing-executive/`](https://www.solisgreenindia.in/careers/marketing-executive/) — loaded in browser
- [`/careers/office-administrator/`](https://www.solisgreenindia.in/careers/office-administrator/) — loaded in browser
- [`/careers/sales-executive/`](https://www.solisgreenindia.in/careers/sales-executive/) — loaded in browser
- [`/careers/solar-installation-technician/`](https://www.solisgreenindia.in/careers/solar-installation-technician/) — loaded in browser
- [`/careers/solar-project-engineer/`](https://www.solisgreenindia.in/careers/solar-project-engineer/) — loaded in browser
- [`/careers/solar-site-supervisor/`](https://www.solisgreenindia.in/careers/solar-site-supervisor/) — loaded in browser
- [`/careers/store-keeper/`](https://www.solisgreenindia.in/careers/store-keeper/) — loaded in browser
- [`/cities/`](https://www.solisgreenindia.in/cities/) — loaded in browser
- [`/contact/`](https://www.solisgreenindia.in/contact/) — loaded in browser
- [`/contact/locations/`](https://www.solisgreenindia.in/contact/locations/) — loaded in browser
- [`/pm-suryaghar-subsidy-kottayam/`](https://www.solisgreenindia.in/pm-suryaghar-subsidy-kottayam/) — loaded in browser
- [`/pm-suryaghar-subsidy-pathanamthitta/`](https://www.solisgreenindia.in/pm-suryaghar-subsidy-pathanamthitta/) — loaded in browser
- [`/privacy-policy/`](https://www.solisgreenindia.in/privacy-policy/) — loaded in browser
- [`/projects/`](https://www.solisgreenindia.in/projects/) — loaded in browser
- [`/projects/karunagappally/`](https://www.solisgreenindia.in/projects/karunagappally/) — loaded in browser
- [`/projects/kollam/`](https://www.solisgreenindia.in/projects/kollam/) — loaded in browser
- [`/projects/thiruvalla/`](https://www.solisgreenindia.in/projects/thiruvalla/) — loaded in browser
- [`/services/`](https://www.solisgreenindia.in/services/) — loaded in browser
- [`/services/commercial-solar/`](https://www.solisgreenindia.in/services/commercial-solar/) — loaded in browser
- [`/services/industrial-solar/`](https://www.solisgreenindia.in/services/industrial-solar/) — loaded in browser
- [`/services/solar-maintenance/`](https://www.solisgreenindia.in/services/solar-maintenance/) — loaded in browser
- [`/solar-company-in-alappuzha/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/) — loaded in browser
- [`/solar-company-in-alappuzha/alappuzha/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/alappuzha/) — loaded in browser
- [`/solar-company-in-alappuzha/ambalapuzha/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/ambalapuzha/) — loaded in browser
- [`/solar-company-in-alappuzha/chengannur/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/chengannur/) — loaded in browser
- [`/solar-company-in-alappuzha/cherthala/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/cherthala/) — loaded in browser
- [`/solar-company-in-alappuzha/haripad/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/haripad/) — loaded in browser
- [`/solar-company-in-alappuzha/kayamkulam/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/kayamkulam/) — loaded in browser
- [`/solar-company-in-alappuzha/kuttanad/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/kuttanad/) — loaded in browser
- [`/solar-company-in-alappuzha/mavelikkara/`](https://www.solisgreenindia.in/solar-company-in-alappuzha/mavelikkara/) — loaded in browser
- [`/solar-company-in-kollam/`](https://www.solisgreenindia.in/solar-company-in-kollam/) — loaded in browser
- [`/solar-company-in-kollam/anchal/`](https://www.solisgreenindia.in/solar-company-in-kollam/anchal/) — loaded in browser
- [`/solar-company-in-kollam/chadayamangalam/`](https://www.solisgreenindia.in/solar-company-in-kollam/chadayamangalam/) — loaded in browser
- [`/solar-company-in-kollam/karunagappally/`](https://www.solisgreenindia.in/solar-company-in-kollam/karunagappally/) — loaded in browser
- [`/solar-company-in-kollam/kollam/`](https://www.solisgreenindia.in/solar-company-in-kollam/kollam/) — loaded in browser
- [`/solar-company-in-kollam/kottarakara/`](https://www.solisgreenindia.in/solar-company-in-kollam/kottarakara/) — loaded in browser
- [`/solar-company-in-kollam/paravur/`](https://www.solisgreenindia.in/solar-company-in-kollam/paravur/) — loaded in browser
- [`/solar-company-in-kollam/punalur/`](https://www.solisgreenindia.in/solar-company-in-kollam/punalur/) — loaded in browser
- [`/solar-company-in-kottayam/`](https://www.solisgreenindia.in/solar-company-in-kottayam/) — loaded in browser
- [`/solar-company-in-kottayam/changanacherry/`](https://www.solisgreenindia.in/solar-company-in-kottayam/changanacherry/) — loaded in browser
- [`/solar-company-in-kottayam/erattupetta/`](https://www.solisgreenindia.in/solar-company-in-kottayam/erattupetta/) — loaded in browser
- [`/solar-company-in-kottayam/ettumanoor/`](https://www.solisgreenindia.in/solar-company-in-kottayam/ettumanoor/) — loaded in browser
- [`/solar-company-in-kottayam/kanjirappally/`](https://www.solisgreenindia.in/solar-company-in-kottayam/kanjirappally/) — loaded in browser
- [`/solar-company-in-kottayam/kottayam-town/`](https://www.solisgreenindia.in/solar-company-in-kottayam/kottayam-town/) — loaded in browser
- [`/solar-company-in-kottayam/kumarakom/`](https://www.solisgreenindia.in/solar-company-in-kottayam/kumarakom/) — loaded in browser
- [`/solar-company-in-kottayam/kuravilangad/`](https://www.solisgreenindia.in/solar-company-in-kottayam/kuravilangad/) — loaded in browser
- [`/solar-company-in-kottayam/pala/`](https://www.solisgreenindia.in/solar-company-in-kottayam/pala/) — loaded in browser
- [`/solar-company-in-kottayam/vaikom/`](https://www.solisgreenindia.in/solar-company-in-kottayam/vaikom/) — loaded in browser
- [`/solar-company-in-pathanamthitta/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/) — loaded in browser
- [`/solar-company-in-pathanamthitta/adoor/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/adoor/) — loaded in browser
- [`/solar-company-in-pathanamthitta/elanthoor/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/elanthoor/) — loaded in browser
- [`/solar-company-in-pathanamthitta/konni/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/konni/) — loaded in browser
- [`/solar-company-in-pathanamthitta/kozhencherry/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/kozhencherry/) — loaded in browser
- [`/solar-company-in-pathanamthitta/mallappally/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/mallappally/) — loaded in browser
- [`/solar-company-in-pathanamthitta/pandalam/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/pandalam/) — loaded in browser
- [`/solar-company-in-pathanamthitta/ranni/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/ranni/) — loaded in browser
- [`/solar-company-in-pathanamthitta/thiruvalla/`](https://www.solisgreenindia.in/solar-company-in-pathanamthitta/thiruvalla/) — loaded in browser
- [`/solar-company-near-me/`](https://www.solisgreenindia.in/solar-company-near-me/) — loaded in browser
- [`/solar-consultant-kerala/`](https://www.solisgreenindia.in/solar-consultant-kerala/) — loaded in browser
- [`/solar-consultant-near-me/`](https://www.solisgreenindia.in/solar-consultant-near-me/) — loaded in browser
- [`/solar-installation-cost-kottayam/`](https://www.solisgreenindia.in/solar-installation-cost-kottayam/) — loaded in browser
- [`/solar-installation-cost-pathanamthitta/`](https://www.solisgreenindia.in/solar-installation-cost-pathanamthitta/) — loaded in browser
- [`/non-dcr-solar-panel-price-kerala/`](https://www.solisgreenindia.in/non-dcr-solar-panel-price-kerala/) — loaded in browser
- [`/solar-installation-kerala/`](https://www.solisgreenindia.in/solar-installation-kerala/) — loaded in browser
- [`/solar-installer-near-me/`](https://www.solisgreenindia.in/solar-installer-near-me/) — loaded in browser
- [`/solar-loan-kerala/`](https://www.solisgreenindia.in/solar-loan-kerala/) — loaded in browser
- [`/solar-subsidy/`](https://www.solisgreenindia.in/solar-subsidy/) — loaded in browser
- [`/useful-resources/`](https://www.solisgreenindia.in/useful-resources/) — loaded in browser
- [`/tps-kerala-solar-partner/`](https://www.solisgreenindia.in/tps-kerala-solar-partner/) — loaded in browser
- [`/tata-power-solaroof-kerala/`](https://www.solisgreenindia.in/tata-power-solaroof-kerala/) — loaded in browser
- [`/contact/quote`](https://www.solisgreenindia.in/contact/quote) — loaded in browser

## Out of scope and limits

- “Every page” here means all 87 public URLs published in the sitemap, plus the legacy aliases named above. Static project files that are admin, analytics, login, lead-management, or internal costing tools are not included in the public-page pass; `robots.txt` disallows some of these, but robots rules are not authentication and do not prove they are secure. A separate authorized security/access-control review should verify that private data and admin routes require real server-side authentication and correct database rules.
- I did not submit quote, contact, hiring or KSEB forms, so end-to-end delivery to the inbox/database is not confirmed. I did not verify the truth of customer counts, reviews, partner status, prices, support staffing, address/phone operation, savings, or every local FAQ against business records. These need owner confirmation.
- Visual review used the in-app browser's narrow viewport. This is not a full cross-browser, desktop, tablet, accessibility, performance, SEO, or security penetration audit.

## Suggested order of work

1. Correct subsidy wording and availability state across high-intent pages.
2. Correct the 40% price footnote and separate residential CFA from business pricing.
3. Qualify savings/loan/backup guarantees and check the current commercial terms.
4. Fix the Services mobile hero artwork/contrast.
5. Bring the privacy notice in line with the actual processors and lead/applicant data collected.
6. Confirm job status and remove stale postings.
7. Run a separate, authorized form-delivery and admin-access review.

