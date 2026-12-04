import { validationError } from "../errors.js";

function valueAt(input, path) {
  return path.reduce((value, key) => (value == null ? undefined : value[key]), input);
}

function toDetails(issues, location, input) {
  const details = [];
  for (const issue of issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) details.push({ field: [...issue.path, key].join("."), issue: "Unknown field" });
      continue;
    }
    const field = issue.path.join(".") || location;
    const missing = issue.path.length > 0 && valueAt(input, issue.path) === undefined;
    details.push({ field, issue: missing ? "Required" : issue.message });
  }
  return details;
}

/**
 * Express middleware: checks body, query and params with Zod schemas and replaces
 * them with the parsed values. Any failure → 400 VALIDATION_ERROR naming every bad field.
 * @param {{ body?: import("zod").ZodType, query?: import("zod").ZodType, params?: import("zod").ZodType }} schemas
 * @returns {import("express").RequestHandler}
 */
export function validate(schemas) {
  return (req, res, next) => {
    const details = [];
    const parsed = {};
    for (const location of ["body", "query", "params"]) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) parsed[location] = result.data;
      else details.push(...toDetails(result.error.issues, location, req[location]));
    }
    if (details.length > 0) return next(validationError("The request is not valid.", details));

    if ("body" in parsed) req.body = parsed.body;
    if ("params" in parsed) req.params = parsed.params;
    // Express 5 makes req.query a getter, so it has to be redefined instead of assigned.
    if ("query" in parsed) Object.defineProperty(req, "query", { value: parsed.query, writable: true });
    return next();
  };
}
