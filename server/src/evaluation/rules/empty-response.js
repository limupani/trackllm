/** FR-016: fails when the response is null, empty or only whitespace. */
export const emptyResponse = {
  name: "empty_response",
  /**
   * @param {{ response: string | null }} trace
   * @returns {{ rule: string } | null}
   */
  check(trace) {
    const text = trace.response ?? "";
    return text.trim() === "" ? { rule: this.name } : null;
  },
};
