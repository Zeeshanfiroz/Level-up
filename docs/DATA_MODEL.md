# Data model

Existing identity schema: User, Account, Session and Verification. Better Auth owns identity records. User deletion cascades to accounts and sessions.

M01 guest data: a unique nonempty identifier, a title of 1–120 characters and a completion boolean. Maximum 200 tasks in the versioned local storage key `levelup:guest:tasks:v1`. Guest data is untrusted and is not an account record or reward event. No database migration is required in M01.

M02 onward must define ownership, foreign keys, unique constraints, transaction boundaries and deletion behavior before protected workflows are enabled.

M02 adds UserSettings, keyed by User.id with a cascading foreign key. It stores time zone, daily capacity in minutes (15–1440), and theme preference (system, light, dark). Missing rows return defaults without writing. Writes use an ownership-scoped atomic upsert. The signed-in workspace applies the saved account theme. The public landing page and guest area share a separate browser-local theme.

M03 private tasks have a UUID, owner, title, optional category, tags, priority, due date and estimated minutes. The due date is a PostgreSQL DATE. Completion uses a server timestamp. A conditional update preserves that timestamp across duplicate completion requests. The list index follows the owner, creation timestamp and UUID cursor. Owner deletion cascades to tasks. An owner and guest ID uniquely identify a copied guest record.

Each routine belongs to a user and retains the time zone used at creation. Its schedule versions cover half-open ranges of local calendar dates. The database enforces one latest schedule per routine and one entry per routine and local date. An entry references the specific schedule version used for its target. Concurrent schedule edits check a revision number inside a transaction. Pauses and schedule changes become effective tomorrow or at the scheduled start for a future routine.

Subtasks reference their parent task and cascade on deletion. Each task has at most 50 numbered checklist positions. Creation locks the owned parent and uses a client-generated UUID for safe retries. Checklist changes are scoped to the parent and its authenticated owner.

Goals and milestones use calendar dates. Goal progress is the number of completed milestones divided by total milestones, rounded to a whole percent. A goal without milestones displays an empty state. Composite foreign keys enforce owner equality on linked tasks, routines and time blocks. Blocks store UTC instants. The booking transaction locks the owner row before testing for overlapping half-open intervals and writing the change. Adjacent blocks may share an endpoint. Revisions detect concurrent edits.
