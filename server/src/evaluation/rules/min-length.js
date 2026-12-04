/** FR-017: fails when the trimmed response is shorter than `minResponseLength` characters. */
export const minLength = {
  name: "too_short",
  /**
   * @param {{ response: string | null }} trace
   * @param {{ minResponseLength: number }} settings
   * @returns {{ rule: string } | null}
   */
  check(trace, settings) {
    const text = (trace.response ?? "").trim();
    return text.length < settings.minResponseLength ? { rule: this.name } : null;
  },
};
