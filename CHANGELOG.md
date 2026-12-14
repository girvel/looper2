# Project Roadmap / Changelog

## TODO NOW

- [ ] Redirect /auth -> / when authorized
- [ ] Add manifest.json for Android PWA
- [ ] Just random scrolling when clicking on #yt tasks
- [ ] Clicking outside should not minimize multiline tasks; minimize only on load & manually
- [ ] Up/down arrows & multiline tasks
- [ ] On iPhone gap between tags and remainder is too large, tags div is only ~50% of the screen height
- [ ] Set up backups
- [ ] Writing in multiline tasks messes with the scroll
- [ ] Clicking on a multiline task should scroll so you can see its extended contents
- [ ] Switching to another tag and back resets scroll, it should not
- [ ] Scheduled tasks shown above the recent ones, instead they should be sorted by their reappearance time
- [x] On iphone, tasks div has horizontal scroll
- [x] Reset error (like "Task already exists" on tasks submit)
- [x] Multiline triple dot should be brighter
- [x] Can not add tasks in mobile looper
- [x] Login resets too frequently
- [x] Adding a task does not update scroll
- [x] Shift+Enter in input field

## Queue

- [ ] App description in /auth
- [ ] Replace "clear" button with "submit" on mobile, return multiline tasks
- [ ] When creating a tag (and maybe editing it), the next field maybe should start to include its first subtag
- [ ] @mon + @tue in one task
- [ ] Newbie-friendly alternatives for @cron
- [ ] RU alternatives for @ expressions
- [ ] Registering!!
- [ ] Ability to hide tags
- [ ] Ability to quickly insert current date/time
- [ ] Front/Back limitation: '#' character in tag name required
- [ ] Bug: on resize (for some reason only after refresh), textareas have a wrong height
- [ ] On wide screens, display tags in a column to the left
- [ ] Animate pressing on the header (for iphone webapp)
- [ ] Reset checkbox if response errored
- [ ] If HTTP error "task already exists", ensure it exists on front-end
- [ ] Research functionality of iOS webapp, s.a. offline stuff & background fetching of tasks
- [ ] Buffer unsent tasks in a cookie?
- [ ] Drag and drop tasks
- [ ] Search tasks
- [ ] -- all done -- + seeing schedule
- [ ] Cron is slow and not vendored
- [ ] setTimeout for scroll & such introduces 1-frame lag
- [ ] Experiment with notifications
- [ ] light mode
  - [ ] autodetection?

## v0.5 Shared tasks

Data remodel: tasks can be fetched not only from your own account, but from the connected ones; checking for duplicates => separate tables with different indexes for completed and non-completed tasks? Or not?

- [ ] Shared tasks
- [ ] Push multiple tasks at once (for the shortcut)
- [ ] Removing tasks by resetting them to ""

## v0.4 Tag ordering

- [ ] Tag & release 0.3.1
- [ ] Ordered collection of tags (like #nodep -> #extra) -- EPIC tags
- [ ] Tag descriptions
    - [ ] Editable

## v0.3.3 More UX

- [ ] Optimization: don't send completed & unscheduled tasks if not asked for it
- [ ] word wrap for the selected tag
- [ ] `@at(<YYYY-MM-DD>)` for upcoming tasks
- [ ] Display "X upcoming" for the tasks upcoming the next day
- [ ] Changing @-expressions does not toggle tasks' checkboxes immediately when in completed mode

## v0.3.2 Misha fixes

- [x] Task erasure should delete a task
- [x] Multiline tasks, the lower lines are hidden
- [x] Indicator for presence of details
- [x] "Enter" on phones
- [ ] Scroll down to fit the expanded details if needed
- [ ] `?` button that displays help
- [ ] i18n: idioms, remainder, `-- all done --`
- [ ] Suggestion to install as an app

## v0.3.1 UI/UX

- [x] Scroll the feed down by default
- [x] Fix the title link: make it trigger a reload
- [x] Scroll down both the page & the tasks by default
- [x] Tags like @daily, @monday (@mon)
- [x] Scroll tasks when the scroll is at the bottom and the new task is added
- [x] If the task already exists and it is not completed, don't add the duplicate
- [x] Buffer for iphone shortcut
- [x] Remainder depends on task editing
- [x] displayMode === undefined is cringe
- [x] Recalculate "N completed, M scheduled" reactively
- [x] Gray the new non-@ task when displaying scheduled tasks
- [x] Remove annoying 2px margins between task textboxes
- [x] Display new task even if it's immediately grayed out
- [x] Compress JSON
- [x] Bigger min height for the scrollable region
- [x] Scroll shadow
- [x] Successfully submitting a task should not trigger refresh
- [x] Usability issues:
    - [x] Min height for task div
    - [x] Don't scroll down when pressing the "X completed"
    - [x] Reset texterea height to 1 when submitting a task
    - [x] -- all done -- and X completed, X scheduled are clickable only if the count > 0
- [x] Selected tag becomes editable
    - [x] `(+)` button
    - [x] Removing tags by erasing them
- [x] Scrollable frame
- [x] Bug: completing a task when displaying completed tasks makes it opaque
- [x] Unknown command error
- [x] iPhone shortcut for sharing
- [x] selected tag should go to URL?
- [x] See schedule button
- [x] Write README
- [x] Catch error on renaming tasks to empty
- [x] Disallow space-filled tasks in backend
    - [x] Error messages in front-end
- [x] bug: complete the task, uncomplete it, look at `<completed>` -- tag's there. F5 fixes things
- [x] Dim tasks that are moved to another tag, not remove them
- [x] Uncomplete tasks
- [x] Rerendering of any kind is generally messy (different scroll issues, flickering, etc.). Update manually/consider virtual DOM?
- [x] disable checkbox hover on phones
- [x] Disallow recreating special tags
- [x] Expressions:
    - [x] Expressions like @every(2 days)
    - [x] Expressions like @every(Friday)
    - [x] Cron expressions
- [x] Prevent renames w/ unchanged tasks
- [x] Display completed tasks on click to "all done"
- [x] Display a clickable span like "...228 upcoming"
- [x] binding:"required" for most of DTOs
- [x] Checked checkboxes on iphone don't look right
- [x] Splits by 1+ spaces, strip space
- [x] Clear input button for phones
- [x] Sort by completion time and then ID (front)
- [x] Selected tag goes to URL
- [x] Any unknown @ expression => task does not get completed ever

## v0.3.0 Auth & safety

Security milestone: restricts access with a password, provides a daily DB backup logic.

- [x] Auth
    - [x] The page
    - [x] Primitive /api/auth
    - [x] Auth middleware
    - [x] Check users against a DB
    - [x] Store token in a gitignored file
    - [x] Configure deploy to use a token
    - [x] Redirect if the JWT is invalid
    - [x] /api/auth HTTPS only
    - [x] Disallow empty username
    - [x] Auth with `[Enter]`
    - [x] Display wrong user/password pair error
    - [x] Redesign auth page
- [x] Special token for iPhone
    - [x] Think about how to issue it
- [x] Backup DB
    - [x] Test the backup script
- [x] Report errors in UI
- [x] Deploy
    - [x] Update prod DB
    - [x] Test it works
    - [x] Test the iphone shortcut works

## v0.2.1 (Main features polished)

- [x] Code
    - [x] When finished editing a task, autosort it
    - [x] Tags/subtags consider spacing
    - [x] bug: editing the task + adding another one => hides edits
    - [x] Move between task entries with arrows
    - [x] `<completed>` pseudo-tag
    - [x] When switching to the tag and textarea is empty, or when submitting the task: set textarea to `<first subtag or tag><space>`
    - [x] `<all>` pseudo-tag
    - [x] Autoupdate state
    - [x] GIN_MODE=release, attach all required middleware by hand
- [x] Review
    - [x] Research commonly used Gin middleware
    - [x] Review error handling in endpoints
    - [x] Review
    - [x] Think about the JS refactor
- [x] Done in review
    - [x] Cache busting in Release mode (with startup time)
    - [x] Clean the root directory: remove unused files

## v0.2.0 (Main features) -- DONE

Introduces tags, periods, allows editing tasks

- [x] Table with tags
- [x] Display tags
- [x] Sort by tags in the frontend
- [x] Make tags appear prettier: use a meaningful tag, highlight on hover, space separator
- [x] Handle repeating subtags
- [x] Handle tags with no subtags
- [x] Display subtags in a hover hint
- [x] Edit tags with `:Tag <name> [subtags...]`
- [x] Remove tags with `:TagRemove <name>`
- [x] Feed should contain only unsorted tags
- [x] Ligatures (like <-, =>)
- [x] Editing tasks
- [x] Don't remove tasks, instead set "completed" field
- [x] Repetitive (looping) tasks

## v0.1.1 (Primitive but polished) -- DONE

- [x] UI tweaks:
    - [x] Smaller font
    - [x] Ditch fancy checkboxes, use `[ ]` instead
    - [x] Remove textearea borders, maybe highlight with color
    - [x] `-- all done --`
- [x] Review JS code

## v0.1.0 (Primitive task tracking) -- DONE

The most basic thing possible: an editable list of tasks.

- [x] Task manipulation API
    - [x] Create tasks
    - [x] Get tasks
    - [x] Finish tasks
- [x] HTML rendering
    - [x] HTML hello world
    - [x] Render the list of tasks
    - [x] Finish tasks
    - [x] Add new tasks
    - [x] Dark/TUI theme
- [x] Deploy
    - [x] Docker compose
    - [x] Deploy to VPS
    - [x] Bind to iPhone
        - [x] Research the best way
    - [x] Fix the iPhone bullshit
- [x] Polish & review
    - [x] Multiple go files
    - [x] Review (include todos)

## Never

- [ ] Emulate vim text editing: everything is editable
    - [ ] Or BIG IDEA: all of tasks is a single file
- [ ] Swagger
- [ ] published/shared tags (for the wishlist) ??
- [ ] README: installation & usage

## Later

- [ ] Use one large textbox
    - [ ] Manual task ordering
    - [ ] Highlighting periods
    - [ ] Highlighted & clickable links
- [ ] Go multi-user
- [ ] Backup cleanup
- [ ] Dim @ directives
- [ ] Disable autofocus on #input for Android
- [ ] Consider something like pseudo tag `<today>`
- [ ] RU ui
- [ ] Consider Ansible for deployment
- [ ] Don't fetch ALL the tasks (only with @ or no completion date or completed in the last month?)
- [ ] Don't deploy to ~
- [ ] Typescript?
- [ ] Gestures (swipe tasks) for phones
    - [ ] Research usability features for iPhone/phones
- [ ] Push backup to remote
- [ ] Tasks for the future
    - [ ] Autotags like @tomorrow
- [ ] Render tasks for printing
- [ ] Reorganize URLs:
    girvel.xyz/looper: looper2
    girvel.xyz/fallen: the game page
    girvel.xyz/cv: my CV, empty for now
    girvel.xyz/taste: top of games, cartoons, movies & tv shows
- [ ] Safety: async locks for submitInput & changeTask
- [ ] Multiline tasks: shift+enter adds line break; needs `pre` for task labels
- [ ] Bug: tags that do not start with # don't go to URL
- [ ] Validate expressions before adding/changing tasks
- [ ] getActivationTime -> cron expressions in backend too
