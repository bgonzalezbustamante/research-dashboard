export type ReleaseNoteSection = {
  title: string
  items: string[]
}

export type ReleaseNote = {
  version: string
  codename: string
  status?: string
  releasedOn: string
  comparison: string
  summary: string
  sections: ReleaseNoteSection[]
}

export const releases: ReleaseNote[] = [
  {
    version: 'v1.0.0-rc.7',
    codename: 'Winter Spruce',
    status: 'In development',
    releasedOn: 'Release date TBC',
    comparison: 'Changes since rc.6',
    summary:
      'Winter Spruce makes milestone planning more flexible: committed days can be any number from 1 to 15.',
    sections: [
      {
        title: 'Planning',
        items: [
          'Committed days on a milestone can be any number from 1 to 15, instead of only 5, 10 or 15. Leave the field blank for no planning allocation.',
          'Ticking a commitment as added to FlowSavvy/Calendar is now a single checkbox on each card and milestone, instead of separate Mark added / Mark not added buttons.',
          'Planned vs actual keeps the days of milestones you have completed, and new dated events start on the period you are looking at.',
        ],
      },
      {
        title: 'Dashboard',
        items: [
          'Weekly signals now includes Overdue milestones, next to workload and coffee.',
          'The Research pipeline comes straight after, with a count of papers at each stage and how close each paper’s next milestone is.',
          'The Current planning period card is gone; the Planning page shows period capacity.',
          'The yearly planned figures count conferences, Teaching, holidays and completed milestones.',
        ],
      },
      {
        title: 'Other papers',
        items: [
          'Publications by other authors can have a citation, an abstract, a publication index, and preprint, code and dataset links, like your own papers. Partner sites can show them.',
        ],
      },
      {
        title: 'Public figures',
        items: [
          'Sick days are no longer published. Partner sites show them like any other day.',
          'The public average of coffees per working day counts only days with work.',
        ],
      },
      {
        title: 'Saving and deleting',
        items: [
          'Forms keep everything you typed when something is wrong or the connection drops, and say why next to the button.',
          'A double click no longer saves twice, and every delete asks you to confirm.',
          'Wrong dates and conflicting choices are explained instead of being dropped without notice.',
          'If someone else changed the same website text while you had it open, you are told instead of overwriting it.',
          'Filters clear properly when you press Reset, and Hours keeps your day, week, month or year view after saving.',
        ],
      },
      {
        title: 'When something goes wrong',
        items: [
          'If a page cannot be loaded, the menu stays available and you can try again. Missing papers and unknown addresses have their own page too.',
        ],
      },
    ],
  },
  {
    version: 'v1.0.0-rc.6',
    codename: 'Steady Orchard',
    status: 'Release candidate',
    releasedOn: '24 Nov 2026',
    comparison: 'Changes since rc.5',
    summary:
      'Steady Orchard lets your own papers join collections, adds the document registry behind the verification site, and tightens security and accuracy across the Dashboard.',
    sections: [
      {
        title: 'Sharing publications with other sites',
        items: [
          'Your own papers can join collections, so partner sites show them alongside other people’s papers. Choose a paper’s collections in its Website settings.',
          'Each collection on the Other papers tab lists your papers in it and how many of them are public.',
        ],
      },
      {
        title: 'Document registry',
        items: [
          'A new Documents page registers documents you sign, so their QR codes resolve on the verification site straight away.',
          'The signing tool’s Register on the Dashboard button opens the Documents page with the document’s details filled in, ready to confirm.',
          'You can revoke a document with a short public note, and the 12 historical validation records live here too.',
          'The verification site can find a signed document from the PDF itself, and the same PDF can no longer be registered twice.',
        ],
      },
      {
        title: 'Fixes',
        items: [
          'Hours and citation totals on Papers and the Home page now count every record, however many there are.',
          'Editing a paper keeps all its links, including ones the form does not show.',
          'Editing a citation snapshot can no longer save your changes onto a different snapshot.',
          'Search engines can now list only the Academic API page; the sign-in page, release notes and everything behind sign-in stay out of search results.',
          'Tighter database permissions and account checks, a safer sign-out and invitation page, and browser security headers on every page.',
          'Starting a backup can no longer run it twice while GitHub is still preparing the first run.',
          'Dates no longer shift by a day when your browser is in a time zone behind Europe, and Planning’s default fortnight follows Amsterdam time.',
          'The Home page counts every work session, however many there are, and Hours and Home load sessions more efficiently.',
          'When only part of a change can be saved, such as a paper’s language or your account name, the page now says which part.',
        ],
      },
    ],
  },
  {
    version: 'v1.0.0-rc.5',
    codename: 'Ancient Glacier',
    status: 'Previous release candidate',
    releasedOn: '7 Nov 2026',
    comparison: 'Changes since rc.4',
    summary:
      'Ancient Glacier helps the sites that use the Academic API adopt the curated publication feeds, and tightens several safeguards found in the rc.4 review.',
    sections: [
      {
        title: 'Sharing publications with other sites',
        items: [
          'A ready-made Academic API package lets your other websites show curated publications and keep them up to date automatically, without copying data by hand.',
          'Each collection on the Other papers tab shows how many of its publications are public, and how a site displays them.',
          'The Academic API page lists every site that uses it, including the sites planned to show publications next.',
        ],
      },
      {
        title: 'Safeguards',
        items: [
          'Links on papers, conferences and software must now be complete web addresses, checked by the database as well as the forms.',
          'Website Editors can have up to 20 suggestions awaiting review at a time, and see how many they have.',
          'Your own changes to other people’s papers, including approvals and deletions, now appear in the Access audit trail, which also shows which details each edit changed.',
        ],
      },
      {
        title: 'Look and feel',
        items: [
          'Page introductions, descriptions and messages now use the full width of the page, and the public release notes and Academic API pages match the Dashboard’s width.',
        ],
      },
    ],
  },
  {
    version: 'v1.0.0-rc.4',
    codename: 'Velvet Torch',
    status: 'Previous release candidate',
    releasedOn: '6 Nov 2026',
    comparison: 'Changes since rc.3',
    summary:
      'Velvet Torch replaces Coauthor access with a focused Website Editor role for colleagues and adds a curated library of other people’s papers for the Academic Website and related sites.',
    sections: [
      {
        title: 'Access',
        items: [
          'Invited colleagues can now be Website Editors: they see only the papers assigned to them and can keep their citations and publication index accurate on the Academic Website, without access to the wider Dashboard.',
          'Titles, authors, visibility, public addresses, Featured status and Key highlights stay with the Dashboard Owner, and every change by a colleague is recorded in the Access audit trail.',
          'Existing Coauthor assignments carry over as Website Editor assignments, so nobody needs a new invitation.',
        ],
      },
      {
        title: 'Other people’s papers',
        items: [
          'Papers now has an Other papers tab: a library of publications by other authors for the Academic Website and related sites, kept separate from your own papers, Planning and analytics.',
          'Each publication stays private until you publish it with a stable public address, and you can group publications into collections so each site shows its own selection, with optional links to related projects.',
          'Website Editors can suggest publications for review and keep their own entries up to date after you publish them; you see which entries they changed, and the public address, collections and visibility stay with you.',
          'New public data feeds share these publications, and each Project’s related publications, without changing any existing public data.',
        ],
      },
      {
        title: 'Look and feel',
        items: [
          'The Dashboard header and sign-in pages now show the University of Oxford mark from the Dashboard icon, the same affiliation marks as the Academic Website (Leiden University, Universidad Diego Portales and the Oxford Computational Political Science Group), Empiria Lab and OBPEX. They appear in grey and take their colours on hover.',
        ],
      },
      {
        title: 'Reliability and maintenance',
        items: [
          'A pre-release review found no serious issues and tightened several safeguards: publication links and author names are checked more strictly, approving or saving a publication no longer overwrites a colleague’s newer edit, and older Dashboard actions now check for the Owner before saving.',
          'The public-data, build, audit and secret-scanning checks were re-run successfully, and a development-only tooling advisory was patched without affecting the live Dashboard.',
        ],
      },
    ],
  },
  {
    version: 'v1.0.0-rc.3',
    codename: 'Bold Ridge',
    status: 'Previous release candidate',
    releasedOn: '3 Nov 2026',
    comparison: 'Changes since rc.2',
    summary:
      'Bold Ridge brings the Catholic Calendar into the Dashboard Home, sharpens Paper status and citation views, and makes Hours labels safer to maintain over time.',
    sections: [
      {
        title: 'Catholic Calendar',
        items: [
          'The Dashboard Home now gives the Catholic Calendar its own compact section using the standalone Calendar’s composed display style.',
          'Compact controls let the Academic Website turn its Calendar feature on or off and independently test unusually long displays.',
          'Home is less repetitive after removing four summary mini-cards, and Teaching season now uses the same compact On/Off control style.',
        ],
      },
      {
        title: 'Public integration',
        items: [
          'Both Calendar controls are available through the Academic API without exposing private Dashboard settings.',
          'Two public data feeds now share milestone and planning capacity information, including full Paper titles and FlowSavvy milestone tracking. Private Paper titles are intentionally public here, while internal notes and identifiers remain hidden; each Paper’s Milestones section now says so.',
        ],
      },
      {
        title: 'Papers and Hours',
        items: [
          'Conference records now support Guest lectures and use clearer coloured event labels.',
          'Paper status cards now focus on the five main workflow groups; Paper milestones come before submission history, publication-index filters include Dataset, and Papers can be sorted by Google Scholar citations.',
          'Papers, Projects, Conferences and Teaching now have easier page navigation, with searches and relevant filters for browsing growing records.',
          'Working Hours now shows the matching Penguin Timeline state for the selected day, while activity and location labels use shorter paginated lists and can be safely consolidated; recorded sessions move to the new canonical activity or location and old labels remain read-only historical records.',
          'A new Activity relationships view maps Project and Teaching label assignments alongside the labels actually used for Papers, highlights missing or conflicting Project relationships, and Hours analytics now summarises time by major activity instead of by Paper.',
        ],
      },
      {
        title: 'Reliability and maintenance',
        items: [
          'Patched newly reported production dependency issues, including critical Next.js security fixes, and re-ran the public-data, build, audit and secret-scanning checks successfully.',
          'Tightened access checks so Coauthors cannot change a Paper’s language, and recorded explicitly that private Dashboard functions cannot be called anonymously.',
          'The known development-only linting advisory remains isolated from production rather than applying npm\'s breaking forced downgrade.',
        ],
      },
    ],
  },
  {
    version: 'v1.0.0-rc.2',
    codename: 'Rustic Peak',
    status: 'Previous release candidate',
    releasedOn: '5 Oct 2026',
    comparison: 'Changes since rc.1',
    summary:
      'Rustic Peak makes planning reflect real commitments more faithfully, expands the public data used by companion applications, and adds central software and backup oversight.',
    sections: [
      {
        title: 'Planning and dashboard',
        items: [
          'Conference attendance and trips, Teaching schedules, holidays and other dated commitments now feed Planning automatically, without double-counting repeated presentations at the same conference.',
          'The Annual timeline is now a navigable 12-month calendar, and overdue paper milestones are more visible from the Dashboard.',
        ],
      },
      {
        title: 'Public data and software',
        items: [
          'Companion applications can use richer work, availability, Teaching-season and software data through the existing public interface, with private operational details kept out.',
          'Software Ecosystem provides one place to track maintained applications and tools, including versions, development stages, visibility and public links.',
        ],
      },
      {
        title: 'Backup operations',
        items: [
          'A protected Backups view now shows backup health for Research Dashboard, Supervision Portal and Household Finances and allows authorised manual runs.',
          'Restore, decryption and retention remain separate from Research Dashboard and continue to be handled by the dedicated backup repository.',
        ],
      },
      {
        title: 'Reliability and maintenance',
        items: [
          'Automated checks now cover the public data contract, consumer validation and backup integration more thoroughly.',
          'Release checks confirmed a clean production dependency audit and a full repository-history secret scan with no leaks found.',
        ],
      },
    ],
  },
  {
    version: 'v1.0.0-rc.1',
    codename: 'Distant Forge',
    status: 'Previous release candidate',
    releasedOn: '1 Oct 2026',
    comparison: 'Changes since beta.5',
    summary:
      'Distant Forge makes Research Dashboard the administrative source behind the public academic website and CV tooling, while strengthening paper workflows, structured academic records, planning, and the public/private data boundary.',
    sections: [
      {
        title: 'Papers and public website',
        items: [
          'Moved public-website controls into each Paper workspace and retired the separate Website editing area.',
          'Added clearer publication metadata and public resources, including controlled publication index and language, Project and SI File links, preferred citations, Key highlights, and the latest stored Google Scholar citation snapshot.',
          'Reworked Paper workspaces around submissions, milestones, citations, projects and conference presentations, with new Reframing and VOR typesetting workflow states.',
          'Derived paper start dates from recorded research activity and simplified paper ordering around publication date, start date and recent updates.',
        ],
      },
      {
        title: 'Projects, conferences and teaching',
        items: [
          'Added structured Projects with roles, funding information, dates, status, public visibility, linked publications and conference presentations, plus private project-hour tracking.',
          'Moved conference presentations into a dedicated Conferences area with date ranges, short event names, presentation-specific authors and the controlled types Conference paper, Keynote and Workshop.',
          'Added a Teaching Portfolio with academic levels, controlled teaching roles, cumulative teaching/student counts, public visibility and private activity tracking.',
        ],
      },
      {
        title: 'Planning and dashboard',
        items: [
          'Made dated Paper milestones the source for new research-capacity planning, while keeping teaching, conference, holiday and administrative blocked time as manual planning items.',
          'Added FlowSavvy/Calendar tracking to milestone-backed research and blocked time, with compact actions for keeping calendar state up to date.',
          'Expanded Papers requiring attention to a top ten and added an Overdue milestones card that links directly to the oldest overdue paper.',
          'Simplified weekly workload reporting by removing redundant dashboard cards and showing net weekly time alongside gross workload.',
        ],
      },
      {
        title: 'Academic API and public data',
        items: [
          'Added the public Academic API page at /api to explain the read-only academic data available to downstream applications.',
          'Documented Academic Website and Academic CV Studio as consumers while keeping private workflow, ownership and activity data unavailable to anonymous users.',
          'Added public work analytics for Activity over time, average net working time and average coffees per working day without exposing raw work sessions.',
          'Added automated compatibility checks so public fields, controlled values and privacy boundaries cannot drift silently.',
        ],
      },
      {
        title: 'Reliability and maintenance',
        items: [
          'Improved linking between Dashboard accounts and bibliographic authors so existing and future author relationships stay in sync.',
          'Added permanent pull-request and main-branch verification covering lint, public API compatibility and the production build.',
          'Updated vulnerable development dependencies reported by npm audit and confirmed the audit, lint and production build are clean.',
        ],
      },
    ],
  },
  {
    version: 'v0.1.0-beta.5',
    codename: 'Red Raven',
    status: 'Previous beta',
    releasedOn: '24 Sep 2026',
    comparison: 'What changed since beta.4',
    summary:
      'Red Raven extends yearly work analytics with top-activity and FTE-equivalent measures, while hardening large work-session datasets and dependency security.',
    sections: [
      {
        title: 'Dashboard analytics',
        items: [
          'Added five compact yearly top-activity cards beneath Major activity distribution, ranking Hours activity labels by recorded non-Break time.',
          'Added FTE-equivalent estimates beneath each top activity using a 40-hour week, with the current-year 2,080-hour reference prorated through the current day and completed years using the full annual denominator.',
        ],
      },
      {
        title: 'Reliability',
        items: [
          'Paginated yearly work-session reads in Hours and Dashboard analytics so datasets above Supabase’s 1,000-row response limit remain complete.',
          'Used deterministic work-session ordering across pagination batches to prevent late-day sessions from disappearing as the dataset grows.',
        ],
      },
      {
        title: 'Security and maintenance',
        items: [
          'Upgraded Next.js from 16.3.2 to exactly pinned 16.3.6 for GHSA-vcvr-r3jv-pc5j / CVE-2026-94545 after confirming the Dashboard does not use the affected Node.js next/og ImageResponse path.',
          'Updated the transitive ESLint development dependency js-yaml from 4.3.1 to 4.3.2 to resolve GHSA-2883-xcg3-v3hh and clear the remaining npm audit finding.',
        ],
      },
    ],
  },
  {
    version: 'v0.1.0-beta.4',
    codename: 'Golden Vale',
    releasedOn: '27 Aug 2026',
    comparison: 'What changed since beta.3',
    summary:
      'Golden Vale improves list navigation and yearly research analytics, while refining activity classification, dashboard presentation and local development configuration.',
    sections: [
      {
        title: 'Development and configuration',
        items: [
          'Corrected local Supabase Auth redirect configuration so localhost and 127.0.0.1 development URLs use HTTP consistently.',
          'Updated the application release identity to v0.1.0-beta.4 "Golden Vale".',
        ],
      },
      {
        title: 'Release notes',
        items: [
          'Added release-date metadata to release notes and displayed each date as a compact tag alongside release status.',
        ],
      },
      {
        title: 'Navigation',
        items: [
          'Simplified the authenticated navbar by removing the separate profile-name label and showing the signed-in account name directly on the Account button.',
        ],
      },
      {
        title: 'Papers and authors',
        items: [
          'Added pagination to the Papers list with 10 papers per page while preserving search, status, archive and sort selections across pages.',
          'Added pagination to the Author Directory with 10 authors per page.',
          'Added Author Directory ordering by alphabetical name or by number of associated papers.',
          'Refined the Dashboard research-pipeline ranking after dated milestones to prioritise Revise round, Writing, Under review, then all other statuses.',
        ],
      },
      {
        title: 'Hours and Dashboard analytics',
        items: [
          'Added owner-managed major activity classification for Hours labels: Research, Teaching, Administration and Outreach, with Break sessions assigned to Breaks automatically.',
          'Added a yearly major-activity pie chart to Cross-module analytics, positioned between the activity heatmap and Citation yield.',
          'Kept existing unclassified historical activity visible as a separate warning rather than assigning categories automatically.',
          'Compacted the major-activity control within Hours activity-label cards and added a small confirmation notice after a classification is saved.',
          'Refined the major-activity chart palette with pastel tomato for Research, blue for Teaching, softer Administration tones, gold Outreach and green Breaks.',
          'Added the yearly total of recorded coffees and average coffees per working day beneath the major-activity distribution.',
          'Moved the yearly Activity over time heatmap from Hours into Dashboard Cross-module analytics, between Monthly workload and Major activity distribution.',
        ],
      },
    ],
  },
  {
    version: 'v0.1.0-beta.3',
    codename: 'Misty Delta',
    releasedOn: '26 Aug 2026',
    comparison: 'What changed since beta.2',
    summary:
      'Misty Delta turns the Research Dashboard from a single-user workspace into a controlled collaborative environment, while also improving Hours, Planning, paper workspaces and personal account management.',
    sections: [
      {
        title: 'Collaboration and access',
        items: [
          'Added Viewer access for people who need to consult the dashboard without changing its data.',
          'Added paper-specific Coauthor access so collaborators can work only on the papers assigned to them.',
          'Viewer and Coauthor access can be combined: a collaborator can read the wider dashboard while editing only their assigned papers.',
          'Added an Owner-only Access area for managing accounts, Viewer access and Coauthor paper assignments.',
          'Added invitation and onboarding flows so new collaborators can create their account from an email invitation.',
          'Added an Owner-visible access history covering invitations, Viewer permissions, Coauthor assignments and managed-account changes.',
        ],
      },
      {
        title: 'Personal accounts and security',
        items: [
          'Added a personal Account page where every signed-in user can update their display name, email address and password.',
          'Added password recovery from the sign-in page.',
          'Standardised new and changed passwords on a minimum of 10 characters.',
          'Email changes use confirmation before the new address becomes the sign-in identity.',
          'Improved account deletion so unused profiles are removed, while profiles needed for historical attribution are preserved.',
          'Cancelled invitations now remove unused onboarding accounts automatically when one was already created.',
        ],
      },
      {
        title: 'Paper collaboration',
        items: [
          'Coauthors can update collaborative research content such as the full title, authors, abstract, venues, research links, milestones, presentations and notes.',
          'Owner-controlled workflow fields such as status, revision round, dates, history, citations and archive state remain protected.',
          'Archived papers remain visible to assigned Coauthors for reference but become read-only until restored.',
          'Notes retain their original author, and coauthors can change only notes they created themselves.',
          'Added an Author Directory for maintaining the canonical bibliographic names used across papers.',
          'Added safe Markdown and LaTeX-style rendering for research text and notes.',
        ],
      },
      {
        title: 'Hours and Planning',
        items: [
          'Added managed location labels and a default location for new work sessions.',
          'Improved the Hours layout and kept recorded coffee information visible in read-only mode.',
          'Refined Planning terminology and presentation, including FlowSavvy/Calendar wording and a clearer period-load view.',
          'Added shortcuts to standby papers and made existing planning allocations easier to move between periods.',
        ],
      },
      {
        title: 'Reliability and usability',
        items: [
          'Improved read-only behaviour so Viewer accounts cannot briefly see or use editing controls while a page loads.',
          'Kept navigation, search, date selection and filtering available even when editing is disabled.',
          'Separated personal account settings from Owner administration so users can manage their own credentials without receiving wider editing rights.',
          'Corrected Hours system-label handling so collaborator accounts no longer receive Owner-only Break labels.',
          'Removed unnecessary direct-table privileges and added active-account checks beneath the application interface.',
        ],
      },
    ],
  },
  {
    version: 'v0.1.0-beta.2',
    codename: 'Ember Orchard',
    releasedOn: '24 Aug 2026',
    comparison: 'What changed since beta.1',
    summary:
      'Ember Orchard focused on making working-time analytics more consistent and useful across Hours, Planning and the main Dashboard.',
    sections: [
      {
        title: 'Hours and workload',
        items: [
          'Unified day, week, month and year working-time calculations so the same definitions are used throughout the application.',
          'Improved the Hours page layout by placing the selected day and daily log together.',
          'Added weekly workload indicators to help identify unusually light or heavy working weeks.',
          'Added a weekly coffee signal based on recorded daily coffee counts.',
        ],
      },
      {
        title: 'Dashboard and Planning',
        items: [
          'Changed planning indicators from committed days to planned hours, using one planned working day as eight hours.',
          'Added direct links from Planning allocations to their associated paper workspaces.',
          'Reused the same Hours calculations for Dashboard workload summaries, reducing differences between modules.',
        ],
      },
      {
        title: 'Navigation and development',
        items: [
          'Changed the signed-in identity shown in the interface from the email address to the user’s full name.',
          'Added local project configuration to make database development and future migrations more reproducible.',
        ],
      },
    ],
  },
  {
    version: 'v0.1.0-beta.1',
    codename: 'Ember Willow',
    releasedOn: '22 Aug 2026',
    comparison: 'First beta release',
    summary:
      'Ember Willow established the first production-ready version of the Research Dashboard and brought Papers, Hours, Planning and the executive Dashboard into one authenticated workspace.',
    sections: [
      {
        title: 'Papers',
        items: [
          'Added paper workspaces with workflow status, milestones, submission and revision history, presentations, notes, links, citations and archiving.',
          'Connected papers with recorded working hours so research time can be analysed alongside project progress.',
        ],
      },
      {
        title: 'Hours',
        items: [
          'Added daily logs with manual work sessions, activity labels, breaks, locations, coffee counts and optional paper links.',
          'Added daily, weekly, monthly and annual summaries, including a GitHub-style yearly activity heatmap.',
        ],
      },
      {
        title: 'Planning',
        items: [
          'Added biweekly planning periods for the first and second half of each month.',
          'Added 5-, 10- and 15-day paper commitments plus blocked time for teaching, conferences, holidays and administrative work.',
          'Added monthly and annual planning views and planned-versus-actual research comparisons.',
        ],
      },
      {
        title: 'Dashboard and production',
        items: [
          'Added executive indicators for active papers, workload, planning and research priorities.',
          'Added cross-module analytics and citation-yield summaries for papers with recorded hours.',
          'Added authenticated access, database security rules and production deployment on the custom dashboard domain.',
        ],
      },
    ],
  },
]

export const currentRelease =
  releases.find(
    (release) =>
      release.status ===
      'Current beta'
  ) ?? releases[0]
