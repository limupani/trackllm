# Evaluation rules

SRS FR-016 to FR-023, BR-03, NFR-014. SDS 5.2 (`EvaluationService`, `Rule`).

## When it runs

After `POST /api/ingest` has stored a trace and sent its `201` reply, `IngestService` calls `EvaluationService.evaluate(traceId)` inside `setImmediate` (D8). The whole evaluation is inside try/catch. A failure is logged (`evaluation failed`, trace id only) and the trace stays stored without a result (UC-SYS-01 step 5a).

## Rule-based checks (P1, T08)

Each rule is a small module exporting `{ name, check(trace, settings) }`. `check` returns `null` when the trace passes, or `{ rule: name }` when it fails. Rules never throw on normal input.

| Rule name | Fails when | Requirement |
|---|---|---|
| `empty_response` | `response` is `null`, empty, or only whitespace | FR-016 |
| `too_short` | trimmed `response` is shorter than `minResponseLength` characters. **Skipped** when `empty_response` already failed, so one empty answer is not counted twice. | FR-017 |
| `error_keyword` | `response` contains any phrase from `errorKeywords`, ignoring case | FR-018 |

- Traces with `status: "error"` are **skipped**: no checks, but an `evaluation_results` row is still written with `rules_flagged = 0` and `failed_rules = NULL` (FR-019).
- Results: `rules_flagged = 1` when at least one rule failed. `failed_rules` = JSON array of the failed rule names in the order above, for example `["too_short","error_keyword"]`, or `NULL`.
- **One result per trace** (D25): `trace_id` is the primary key. Evaluating a trace again replaces its rule columns (`rules_flagged`, `failed_rules`, `evaluated_at`) with an upsert; the judge columns are kept.
- A trace is **flagged** (BR-03, FR-020) when `rules_flagged = 1` or it has a manual flag.

## Settings: `server/config/rules.json` (D9)

```json
{
  "minResponseLength": 20,
  "errorKeywords": [
    "an error occurred",
    "internal server error",
    "something went wrong",
    "rate limit exceeded",
    "as an ai language model",
    "i'm sorry, but i can't",
    "i cannot assist with",
    "i'm unable to help with"
  ]
}
```

These are starting values. Matching is plain lowercase substring search, not a regular expression. The phrases are deliberately specific: a single word such as "error" would flag good answers that explain errors.

## Test data (T08)

`server/test/fixtures/responses.json` holds at least 10 good and 10 bad responses, each with the rule names it should fail. The test runs every rule over it. This is the "known-good and known-bad responses" check from the proposal.

## LLM-as-a-Judge (P3, backlog B1)

Off by default (`JUDGE_ENABLED=false`, FR-021). When on: after the rule checks, for successful traces only, `JudgeScorer` sends the prompt, the response and a rubric to the judge model through the SDK's `OpenAIAdapter`, using the server's own key. It accepts only an integer from 1 to 5 plus a short explanation. Anything else, a time-out or an error sets `judge_state = 'failed'` (FR-023). Reference: Zheng et al., NeurIPS 2023. Do not build this in FYP-I.
