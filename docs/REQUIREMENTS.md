# Requirements (source of truth)

Markdown copy of the approved **SRS v1.0**: functional requirements FR-001 to FR-055 and non-functional requirements NFR-001 to NFR-024, generated from the SRS tables. The Word files in `docs/original/` are the formal documents. **If this file and the SRS disagree, stop and tell the developer** instead of choosing one.

Business rules (SRS 2.12):
- **BR-01** Cost of a trace = token counts x the price per token configured for the model. No price configured means the cost is unavailable (`null`).
- **BR-02** A trace has status `error` if the LLM call failed or timed out, otherwise `success`.
- **BR-03** A trace is **flagged** if at least one rule-based check failed OR a user flagged it manually.
- **BR-04** Use of the LLM provider (judge calls included) must follow the provider's terms and rate limits.

## How to read the tables

- **Pri** = MoSCoW priority from the SRS (Must, Should, Could).
- **Phase** = when it is delivered:
  - **P1** = core pipeline. T00 to T07 by **Saturday 5 December** (gate G0), the rest frozen on **Sunday 6 December** (gate G1) for the supervisor evaluation on **7 December**. Parts cut for time are listed in `docs/PLAN.md` and still count as P1 requirements.
  - **P2** = 8 to 25 December, before the defense (from 28 December).
  - **P3** = FYP-II (January to May). Do **not** start unless the developer asks.
- **Task** = the task file in `tasks/`. `B1` to `B4` are backlog items without a task file yet (see `tasks/README.md`).

Tests name the requirement they prove, for example `it("FR-012 rejects a missing API key")`. Criteria are in `docs/ACCEPTANCE_CRITERIA.md`.

## Functional requirements

### Instrumentation SDK (runs inside the Host Application)

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-001 | The SDK shall provide a function that a Host Application calls, instead of calling the LLM provider directly, to make an LLM request. | Must | P1 | T05 |
| FR-002 | The SDK shall forward each request to the configured LLM provider and return the provider's response or error to the Host Application unchanged. | Must | P1 | T05 |
| FR-003 | The SDK shall capture, for every call, the prompt, the response, the model name, the timestamp and the latency in milliseconds. | Must | P1 | T04 |
| FR-004 | The SDK shall capture the input, output and total token counts reported by the LLM provider. | Must | P1 | T04 |
| FR-005 | The SDK shall estimate the cost of each call from its token counts and the price per token configured for the model (BR-01), and shall record the cost as unavailable if no price is configured. | Must | P1 | T04 |
| FR-006 | The SDK shall record the status of each call as "success" or "error" (BR-02) and, for a failed call, the error message. | Must | P1 | T04 |
| FR-007 | The SDK shall send each trace to the Collector Service asynchronously after the LLM call completes. | Must | P1 | T06 |
| FR-008 | The SDK shall include the configured API key in every request it sends to the Collector Service. | Must | P1 | T06 |
| FR-009 | The SDK shall allow the Developer to configure the Collector Service address, the API key and the price per token for each model. If the address or API key is missing, the SDK shall log a configuration message and forward LLM calls without capturing traces. | Must | P1 | T04 |
| FR-010 | The SDK shall support calls to the OpenAI API. | Must | P1 | T05 |

### Collector Service

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-011 | The Collector Service shall accept trace submissions from the SDK as JSON over HTTPS (HTTP only in local development). | Must | P1 | T03 |
| FR-012 | The Collector Service shall reject a submission with a missing or invalid API key with HTTP 401 and shall store nothing. | Must | P1 | T03 |
| FR-013 | The Collector Service shall reject a submission with missing required fields with HTTP 400 and an error that names the missing fields, and shall store nothing. | Must | P1 | T03 |
| FR-014 | The Collector Service shall store each valid trace in the database with a unique ID. | Must | P1 | T03 |
| FR-015 | The Collector Service shall keep stored traces in the database file so that all of them are still available after the Collector Service restarts. | Must | P1 | T02, T03 |

### Rule-based evaluation

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-016 | The system shall flag a trace whose response is empty or contains only whitespace. | Must | P1 | T08 |
| FR-017 | The system shall flag a trace whose response is shorter than a configurable minimum number of characters. | Must | P1 | T08 |
| FR-018 | The system shall flag a trace whose response contains any configured error keyword, ignoring case. | Must | P1 | T08 |
| FR-019 | The system shall record, with each trace, which rule-based checks failed, and shall skip the checks for traces with status "error". | Must | P1 | T08 |
| FR-020 | The system shall mark a trace as flagged if at least one rule-based check failed or a user has flagged it manually (BR-03). | Must | P1 | T08, T18 |

### LLM-as-a-Judge (optional)

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-021 | The system shall allow the Developer to enable or disable LLM-as-a-Judge scoring in the server configuration, and scoring shall be disabled by default. | Could | P3 | B1 |
| FR-022 | When scoring is enabled, the system shall send the prompt, the response and a scoring rubric of each successful trace to the configured LLM provider, and shall store the returned score (an integer from 1 to 5) and short explanation with the trace. | Could | P3 | B1 |
| FR-023 | If the scoring call fails, times out or returns an invalid score, the system shall store the trace without a score and mark the scoring as failed. | Could | P3 | B1 |

### Dashboard login

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-024 | The Dashboard shall show only the Login screen to a user without an active session and shall not display any trace data to that user. | Must | P2 | T19, T20 |
| FR-025 | The system shall start a session only if the submitted username matches the configured username and the submitted password matches the stored password hash. | Must | P2 | T19, T20 |
| FR-026 | If the credentials are invalid, the system shall show "Incorrect username or password" without indicating which one was wrong. | Must | P2 | T19, T20 |
| FR-027 | The Dashboard shall provide a "Log out" control on every screen except the Login screen, which ends the session and shows the Login screen. | Must | P2 | T19, T20 |
| FR-028 | The system shall end a session after the inactivity period defined in NFR-010 and shall show the Login screen with the message "Your session has expired". | Must | P2 | T19, T20 |

### Search and filtering

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-029 | The system shall allow the user to filter traces by model name. | Must | P1 | T09, T14 |
| FR-030 | The system shall allow the user to filter traces by a date range. | Must | P1 | T09, T14 |
| FR-031 | The system shall allow the user to filter traces by a cost range in US dollars. | Must | P1 | T09, T14 |
| FR-032 | The system shall allow the user to filter traces by a latency range in milliseconds. | Must | P1 | T09, T14 |
| FR-033 | The system shall allow the user to filter traces by status ("success" or "error") and by flagged state. | Must | P1 | T09, T14 |
| FR-034 | The system shall allow the user to search the text of prompts and responses. The search shall ignore case and match any part of the text. | Must | P1 | T09, T14 |
| FR-035 | The system shall apply all active filters and the search text together, and shall provide a control that clears them all. | Must | P1 | T09, T14 |
| FR-036 | The system shall show matching traces newest first, in pages, together with the total number of matching traces. | Must | P1 | T09, T14 |

### Trace List and Trace Detail

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-037 | The Trace List shall show, for each trace, the timestamp, model, prompt preview, response preview, latency, cost, token count, status, flag indicator and judge score. | Must | P1 | T13 |
| FR-038 | The Trace List shall truncate long prompts and responses with an ellipsis. The full text shall be available on the Trace Detail screen. | Must | P1 | T13 |
| FR-039 | The Trace Detail screen shall show the full prompt and response, the model, timestamp, latency, token counts, cost and status of the selected trace, and the error message in place of the response if the status is "error". It shall provide a "Back to list" control that returns to the Trace List with its previous filters. | Must | P1 | T10, T15 |
| FR-040 | The Trace Detail screen shall show the failed rule-based checks, the judge score and explanation (or "Not scored"), and any manual flag and note. | Must | P1 | T10, T15 |

### Analytics (Overview screen)

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-041 | The Overview screen shall show the total number of requests in the selected time range, and the message "No data for this period" if there are none. | Must | P2 | T21 |
| FR-042 | The Overview screen shall show the total cost and the average cost per request in the selected time range. | Must | P2 | T21 |
| FR-043 | The Overview screen shall show the average latency in the selected time range. | Must | P2 | T21 |
| FR-044 | The Overview screen shall show the error rate, which is the percentage of requests with status "error", in the selected time range. | Must | P2 | T21 |
| FR-045 | The Overview screen shall show a chart of cost over time for the selected time range, and the exact value of a data point when the user hovers over it. | Must | P3 | B2 |
| FR-046 | The Overview screen shall show a chart of latency over time for the selected time range, and the exact value of a data point when the user hovers over it. | Must | P3 | B2 |
| FR-047 | The Overview screen shall show a chart of error rate over time for the selected time range, and the exact value of a data point when the user hovers over it. | Must | P3 | B2 |
| FR-048 | The Overview screen shall allow the user to select the time range (last 24 hours, last 7 days, last 30 days or a custom range), shall use the last 7 days by default, and shall update all statistics and charts when the range changes. | Must | P2 | T21 |
| FR-049 | The Overview screen shall provide a "Refresh" control that retrieves the latest data. | Should | P2 | T21 |

### Manual flagging

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-050 | The Dashboard shall allow a logged-in user to flag a trace manually and to enter an optional note of up to 200 characters. | Should | P2 | T18 |
| FR-051 | The Dashboard shall allow a logged-in user to remove a manual flag and its note. | Should | P2 | T18 |
| FR-052 | The system shall store the manual flag and note with the trace and show the flag in the Trace List and on the Trace Detail screen. | Should | P2 | T18 |

### Demo Application

| ID | Requirement | Pri | Phase | Task |
|---|---|---|---|---|
| FR-053 | The Demo Application shall provide a chat page where an End User can enter a message and see the LLM's response in the conversation. It shall not send an empty message. | Must | P1 | T07 |
| FR-054 | The Demo Application shall make every LLM call through the Instrumentation SDK. | Must | P1 | T07 |
| FR-055 | If an LLM call fails, the Demo Application shall show the message "Something went wrong, please try again". | Should | P1 | T07 |

## Non-functional requirements

### Performance

| ID | Requirement | How it is verified | Pri | Phase | Task |
|---|---|---|---|---|---|
| NFR-001 | The SDK shall add no more than 200 ms to an LLM call (the time added by TRACKllm, excluding the LLM provider's own response time) for 95% of calls. | Benchmark of 100 calls against a stub LLM server, with and without the SDK. The 95th percentile of the difference must be 200 ms or less. | Must | P1 | T06, T16 |
| NFR-002 | A filtered search over 10,000 stored traces shall return the first page of results within 2 seconds for 95% of requests. | Timing test with 10,000 seeded traces and 100 queries that use different filters and search text. | Must | P2 | T16, T22 |
| NFR-003 | The Overview screen shall display its statistics and charts within 3 seconds of opening for 95% of loads, with 10,000 stored traces. | Timing test with 10,000 seeded traces and 20 loads of the Overview screen, measured with the browser's developer tools. | Must | P2 | T22 |
| NFR-004 | The Collector Service shall respond to a valid trace submission within 1 second for 95% of requests at a rate of 10 requests per second. | Load test of 10 requests per second for 60 seconds against a local Collector Service. | Should | P2 | T22 |

### Safety

| ID | Requirement | How it is verified | Pri | Phase | Task |
|---|---|---|---|---|---|
| NFR-005 | The response that the SDK returns to the Host Application shall be identical in content to the response received from the LLM provider, including error responses. | Automated test that compares the two responses for at least 50 calls, including failed calls, through a stub provider. | Must | P1 | T05 |
| NFR-006 | The documentation shall describe how to back up and restore the database, and restoring a backup shall make all traces in it available again. | Restore test: back up a database with 100 traces, delete it, restore it, and confirm that all 100 traces are present. | Should | P2 | T22 |

### Security

| ID | Requirement | How it is verified | Pri | Phase | Task |
|---|---|---|---|---|---|
| NFR-007 | The Dashboard password shall be stored only as a salted hash. The plaintext password shall not appear in the database, the source code repository or any log. | Code and configuration review, and a search of the repository and logs for the plaintext password. | Must | P2 | T19 |
| NFR-008 | The Collector Service shall require an API key of at least 32 characters on every request, and shall reject requests without a valid key with HTTP 401. | Test requests with no key, a wrong key and the valid key. Only the valid one may store a trace. Check the length of the generated key. | Must | P1 | T03 |
| NFR-009 | LLM provider API keys shall never be stored in traces, logs or the source code repository, and shall never be sent to the browser. Keys used by the TRACKllm server shall be kept in server-side environment configuration. | Code review, a search of the repository for key strings, and inspection of the browser's network responses and downloaded code. | Must | P1 | T05, T07 |
| NFR-010 | A Dashboard session shall expire after 60 minutes of inactivity. | Test: log in, stay inactive for 61 minutes (or shorten the setting for the test), then confirm that the Login screen is shown. | Must | P2 | T19 |
| NFR-011 | The deployed demonstration shall be accessible only over HTTPS. HTTP requests shall be redirected or refused. | Manual test of the deployed address using http://. | Must | P3 | B4 |
| NFR-012 | The system shall reject further log-in attempts for 5 minutes after 5 failed attempts within 10 minutes. | Test: submit 5 wrong passwords, confirm that a correct password is then rejected, and confirm that it is accepted after 5 minutes. | Should | P2 | T19 |

### Reliability and availability

| ID | Requirement | How it is verified | Pri | Phase | Task |
|---|---|---|---|---|---|
| NFR-013 | If the Collector Service is unavailable, an LLM call made through the SDK shall still complete and return its response to the Host Application, with no more additional delay than the limit in NFR-001. | Test: stop the Collector Service and make 50 calls. All must return their responses, with an additional delay of 200 ms or less for 95% of calls. | Must | P1 | T06 |
| NFR-014 | A failure in the rule-based checks or in LLM-as-a-Judge scoring shall not prevent the trace from being stored. | Fault-injection test: force each evaluation step to fail and confirm that the trace is still stored. | Must | P1 | T08 |
| NFR-015 | If the database cannot be written, the Collector Service shall return an HTTP 5xx error and keep running. It shall store the next valid trace once the database can be written again. | Fault-injection test: make the database read-only and submit a trace. Then restore access, submit another trace, and confirm that the Collector Service is still running and stored it. | Should | P1 | T03 |

### Usability

| ID | Requirement | How it is verified | Pri | Phase | Task |
|---|---|---|---|---|---|
| NFR-016 | A Developer shall be able to integrate the SDK into an existing Node.js application by adding or changing no more than 10 lines of code. | Count the lines changed when integrating the SDK into the Demo Application and into one other sample application, following the integration guide. | Must | P2 | T07, T17 |
| NFR-017 | At least 3 first-time users, given only a one-sentence task, shall each be able to find a specified trace using the filters within 2 minutes. | Timed usability test with at least 3 users who have not used the Dashboard before. | Should | P2 | T22 |
| NFR-018 | All text in the Dashboard shall have a contrast ratio of at least 4.5:1 against its background, and no information shall be conveyed by colour alone. | Browser accessibility audit (contrast check) of every screen, and a manual check of the flagged and error states. | Should | P2 | T22 |
| NFR-019 | The Dashboard, its messages and the documentation shall be in English. | Review of all screens, messages and documents. | Must | P1 | all |

### Maintainability, portability and scalability

| ID | Requirement | How it is verified | Pri | Phase | Task |
|---|---|---|---|---|---|
| NFR-020 | Code specific to an LLM provider shall be isolated in a provider adapter, so that adding a provider requires no change to the SDK's capture, cost calculation or sending code. | Code review, and a demonstration that a stub provider adapter can be added without editing the core modules. | Should | P1 | T05 |
| NFR-021 | The SDK and the Collector Service shall run on Windows, Linux and macOS with a current Node.js LTS version. | The automated test suite passes on Windows and Linux. macOS is verified if a macOS machine is available. | Should | P2 | T00, T22 |
| NFR-022 | The Dashboard shall display and work correctly in the latest stable versions of Chrome, Edge and Firefox. | Manual test of every screen and use case in each browser. | Must | P2 | T22 |
| NFR-023 | The system shall store at least 10,000 traces without exceeding the response times in NFR-002 and NFR-003. | Seed 10,000 traces and run the tests for NFR-002 and NFR-003. | Must | P2 | T16, T22 |
| NFR-024 | The database schema shall use only features available in both SQLite and PostgreSQL, so that migrating to PostgreSQL does not require redesigning the schema. | Schema review, and running the schema creation script on a PostgreSQL test instance. | Could | P3 | B4 |

## Totals

P1: 44 requirements. P2: 27. P3: 8. Total: 79.
