# Acceptance criteria

Given / When / Then criteria from **SRS Section 8**. Write one test per criterion, with the requirement ID in the test name. Non-functional requirements are accepted by the measure listed for each one in `docs/REQUIREMENTS.md`.

Verification: **Test** = automated test, **Demo** = shown in the running system, **Inspection** = code or screen review.

| Req. ID | Acceptance criterion | Verification |
|---|---|---|
| FR-001 | Given the SDK is installed and configured, when the Host Application calls the SDK function with an LLM request, then the request reaches the LLM provider and a response is returned, without the Host Application calling the provider directly. | Test |
| FR-002 | Given a Host Application calling through the SDK, when the provider returns a response or an error, then the Host Application receives the same response or error content that the provider sent. | Test (stub provider) |
| FR-003 | Given a successful call through the SDK, when the trace is stored, then it contains the prompt, response, model name, timestamp and latency in milliseconds. | Test |
| FR-004 | Given the provider reports token usage, when the trace is stored, then its input, output and total token counts equal the reported values. | Test |
| FR-005 | Given a price per token is configured for a model, when a call completes, then the stored cost equals the token count multiplied by the price. Given no price is configured, then the cost is recorded as unavailable. | Test |
| FR-006 | Given a successful call, then the trace status is "success". Given a failed call, then the status is "error" and the error message is stored. | Test |
| FR-007 | Given the Collector Service is made to respond 2 seconds late, when the Host Application makes a call, then the response is returned without waiting for the trace to be sent. | Test |
| FR-008 | Given an API key is configured, when the SDK sends a trace, then the request received by the Collector Service contains that key. | Test |
| FR-009 | Given the Collector address, API key and prices are configured, then traces are sent to that address with that key and the prices are used. Given the address or key is missing, then the SDK logs a configuration message and LLM calls still return responses without traces. | Test |
| FR-010 | Given a valid OpenAI API key, when a call is made through the SDK with an OpenAI model, then a response is returned and a trace is recorded. | Test, Demo |
| FR-011 | Given a valid trace in JSON, when it is submitted to the Collector Service over HTTPS, then the Collector Service returns a success response. | Test |
| FR-012 | Given a request with a missing or invalid API key, when it is submitted, then the Collector Service returns HTTP 401 and stores nothing. | Test |
| FR-013 | Given a submission with a required field missing, then the Collector Service returns HTTP 400 naming the missing fields and stores nothing. | Test |
| FR-014 | Given 100 valid submissions, then all 100 traces are in the database and every trace ID is different. | Test |
| FR-015 | Given 100 stored traces, when the Collector Service is restarted, then all 100 traces can still be retrieved. | Test |
| FR-016 | Given a response that is empty or contains only whitespace, when its trace is stored, then the trace is flagged and the failed check "empty response" is recorded. | Test |
| FR-017 | Given a minimum length of N characters, when a response shorter than N is stored, then the trace is flagged for "too short". A response of N or more characters is not flagged by this check. | Test |
| FR-018 | Given an error keyword is configured, when a response containing it in any letter case is stored, then the trace is flagged for that check. | Test |
| FR-019 | Given a trace that fails two checks, then both are recorded with it. Given a trace with status "error", then the checks are skipped and no failures are recorded. | Test |
| FR-020 | Given a trace that passes all checks, when a user flags it manually, then it is flagged. Given a trace that fails a check and has no manual flag, then it is flagged. | Test |
| FR-021 | Given the default configuration, then no scoring requests are sent. Given scoring is enabled, then a scoring request is sent for each new successful trace. | Test |
| FR-022 | Given scoring is enabled and a successful trace is stored, then the trace has a stored score that is an integer from 1 to 5 and a non-empty explanation. | Test, Demo |
| FR-023 | Given scoring is enabled and the scoring call fails (simulated), then the trace is stored without a score and marked "scoring failed". | Test |
| FR-024 | Given no active session, when a user requests any Dashboard screen or trace data, then only the Login screen is shown and no trace data is returned. | Test |
| FR-025 | Given configured credentials, when the correct username and password are submitted, then a session starts. When either is wrong, then no session starts. | Test |
| FR-026 | Given invalid credentials, then "Incorrect username or password" is shown, with the same message whether the username or the password was wrong. | Test |
| FR-027 | Given a logged-in user, when they select "Log out" on any screen other than the Login screen, then the session ends, the Login screen is shown, and the old session can no longer retrieve trace data. | Test |
| FR-028 | Given a logged-in user who has been inactive for the period in NFR-010, when they act next, then the Login screen is shown with "Your session has expired". | Test |
| FR-029 | Given traces from at least two models, when the user filters by one model, then only traces of that model are listed. | Test |
| FR-030 | Given traces from different dates, when a date range is set, then only traces within the range, including its end dates, are listed. | Test |
| FR-031 | Given traces with different costs, when a cost range is set, then only traces whose cost is within the range are listed. | Test |
| FR-032 | Given traces with different latencies, when a latency range is set, then only traces whose latency is within the range are listed. | Test |
| FR-033 | Given traces with status "success" and "error" and some flagged, when the user filters by "error", then only error traces are listed. When the user filters by "flagged", then only flagged traces are listed. | Test |
| FR-034 | Given a trace whose prompt contains "refund", when the user searches for "REFUND", then that trace is listed. The same applies to text in a response. | Test |
| FR-035 | Given a model filter and search text are both set, then only traces that match both are listed. When "Clear filters" is selected, then all filters and the search text are reset and the full list is shown. | Test |
| FR-036 | Given more traces than fit on one page, then they are shown newest first, in pages, with the total number of matching traces displayed. | Test |
| FR-037 | Given traces exist, when the Trace List is opened, then each row shows the timestamp, model, prompt preview, response preview, latency, cost, token count, status, flag indicator and judge score. | Demo, Inspection |
| FR-038 | Given a response longer than the preview length, then the list shows it truncated with an ellipsis and the full text is shown on the Trace Detail screen. | Demo |
| FR-039 | Given a trace is selected, then the Trace Detail screen shows its full prompt and response, model, timestamp, latency, token counts, cost and status. For a trace with status "error", the error message is shown instead of the response. When "Back to list" is selected, the Trace List is shown with its previous filters. | Demo |
| FR-040 | Given a trace with failed checks, a judge score and a manual flag, then the Trace Detail screen shows all three. Given no judge score, then it shows "Not scored". | Demo |
| FR-041 | Given N traces in the selected range, then the Overview screen shows N total requests. Given none, then it shows "No data for this period". | Test |
| FR-042 | Given traces with known costs, then the total cost and the average cost per request shown equal the values calculated by hand. | Test |
| FR-043 | Given traces with known latencies, then the average latency shown equals the value calculated by hand. | Test |
| FR-044 | Given 10 traces of which 2 have status "error", then the error rate shown is 20%. | Test |
| FR-045 | Given traces over several days, then the cost chart shows cost per time interval matching the stored data, and hovering over a data point shows its exact value. | Test, Demo |
| FR-046 | Given traces over several days, then the latency chart shows latency per time interval matching the stored data, and hovering over a data point shows its exact value. | Test, Demo |
| FR-047 | Given traces over several days, then the error-rate chart shows the error rate per time interval matching the stored data, and hovering over a data point shows its exact value. | Test, Demo |
| FR-048 | Given the Overview screen is opened, then the last 7 days are selected. When another range is selected, then all statistics and charts update to that range. | Test |
| FR-049 | Given a new trace is stored after the Overview screen loaded, when "Refresh" is selected, then the statistics include the new trace. | Test |
| FR-050 | Given a logged-in user on a Trace Detail screen, when they flag the trace with a 200-character note, then it is saved. With a 201-character note, then an error is shown and nothing is saved. | Test |
| FR-051 | Given a manually flagged trace, when the user removes the flag, then the flag and its note are removed. | Test |
| FR-052 | Given a manual flag has been saved, then it is shown in the Trace List and on the Trace Detail screen, including after the page is reloaded. | Test |
| FR-053 | Given the chat page, when a user enters a message and submits it, then the LLM's response appears in the conversation. When the message is empty, then it is not sent. | Demo |
| FR-054 | Given the Demo Application is used to send 10 messages, then 10 traces are in the database, and a code review finds no LLM call that bypasses the SDK. | Test, Inspection |
| FR-055 | Given an LLM call fails (simulated), then the Demo Application shows "Something went wrong, please try again". | Test |
| NFR-001 to NFR-024 | Each non-functional requirement is accepted when the measure stated for it in Section 5 is met, and the result is recorded in the test report. | As stated in Section 5 |
