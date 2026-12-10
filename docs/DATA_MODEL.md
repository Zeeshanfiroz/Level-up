# Data model

Existing identity schema: User, Account, Session and Verification. Better Auth owns identity records. User deletion cascades to accounts and sessions.

M01 guest data: a unique nonempty identifier, a title of 1–120 characters and a completion boolean. Maximum 200 tasks in the versioned local storage key `levelup:guest:tasks:v1`. Guest data is untrusted and is not an account record or reward event. No database migration is required in M01.

M02 onward must define ownership, foreign keys, unique constraints, transaction boundaries and deletion behavior before protected workflows are enabled.

M02 adds UserSettings, keyed by User.id with a cascading foreign key. It stores time zone, daily capacity in minutes (15–1440), and theme preference (system, light, dark). Missing rows return defaults without writing. Writes use an ownership-scoped atomic upsert. Time zone is validated at the application boundary. Manual theme application remains pending.
