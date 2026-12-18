# ADR 0002 · One goal model for personal plans and optional templates

Accepted. Goals can stand alone or own a plan. A dated plan uses inclusive civil dates, and the duration shortcuts have no special storage semantics. Calendar bookings are separate UTC intervals. The focus timer captures a goal when a session starts so later task changes cannot rewrite attribution.

An optional challenge extends an ordinary goal with versioned schedule slots. A user must choose the Job-Ready example to load its specialized content. Existing records remain linked through the same goal ID.

A single planner shares capacity across active goals. Planning and explicit approval are separate operations. The server preserves edited and omitted steps during regeneration and rechecks the context under an owner lock at approval. A short preview keeps the search bounded. Users may need to schedule in several passes for long goals.

Related evidence appears in the [planning tests](../../tests/integration/roadmap.test.ts), [personal plan migration tests](../../tests/integration/personal-plans.test.ts) and [browser tests](../../tests/e2e/personal-plans.spec.ts).
