/** FR-018: fails when the response contains any configured phrase, ignoring case (plain substring, not a regex). */
export const errorKeyword = {
  name: "error_keyword",
  /**
   * @param {{ response: string | null }} trace
   * @param {{ errorKeywords: string[] }} settings
   * @returns {{ rule: string } | null}
   */
  check(trace, settings) {
    const text = (trace.response ?? "").toLowerCase();
    const found = settings.errorKeywords.some((phrase) => text.includes(phrase.toLowerCase()));
    return found ? { rule: this.name } : null;
  },
};
