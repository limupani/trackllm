const TOKENS_PER_PRICE_UNIT = 1_000_000;

/**
 * Estimates the cost of one call in USD (BR-01, FR-005).
 * Prices are USD per 1,000,000 tokens (D10).
 *
 * @param {string} model the key to look up in prices
 * @param {number|null|undefined} inputTokens
 * @param {number|null|undefined} outputTokens
 * @param {Record<string, {inputPerMillion: number, outputPerMillion: number}>} prices
 * @returns {number|null} cost rounded to 8 decimals, or null when no price or a token count is missing
 */
export function estimateCost(model, inputTokens, outputTokens, prices) {
  const price = getPrice(prices, model);
  if (!price || !isTokenCount(inputTokens) || !isTokenCount(outputTokens)) {
    return null;
  }
  const cost =
    (inputTokens * price.inputPerMillion + outputTokens * price.outputPerMillion) /
    TOKENS_PER_PRICE_UNIT;
  return Number(cost.toFixed(8));
}

/**
 * Finds the price key for a call. OpenAI often answers with a dated model name
 * (gpt-4o-mini-2024-07-18) while prices are keyed by the base name (gpt-4o-mini).
 * Order: exact response model → requested model → response model without a -YYYY-MM-DD suffix.
 * No general prefix matching: gpt-4o must never price a gpt-4o-mini call (D10).
 *
 * @param {object} prices
 * @param {string|null|undefined} responseModel the model the provider reported
 * @param {string|null|undefined} requestModel the model the Host Application asked for
 * @returns {string|null} the matching key, or null when none has a valid price
 */
export function findPriceKey(prices, responseModel, requestModel) {
  const candidates = [responseModel, requestModel, withoutDateSuffix(responseModel)];
  return candidates.find((candidate) => getPrice(prices, candidate)) ?? null;
}

const DATE_SUFFIX = /-\d{4}-\d{2}-\d{2}$/;

function withoutDateSuffix(model) {
  if (typeof model !== "string" || !DATE_SUFFIX.test(model)) return null;
  return model.replace(DATE_SUFFIX, "");
}

function getPrice(prices, model) {
  if (typeof model !== "string" || !prices || typeof prices !== "object") return null;
  if (!Object.hasOwn(prices, model)) return null;
  const price = prices[model];
  const valid =
    price !== null &&
    typeof price === "object" &&
    isPriceNumber(price.inputPerMillion) &&
    isPriceNumber(price.outputPerMillion);
  return valid ? price : null;
}

function isPriceNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isTokenCount(value) {
  return Number.isInteger(value) && value >= 0;
}
