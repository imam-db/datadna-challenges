/**
 * CSV Row Parser module.
 * Coerces raw string values from CSV rows into typed records based on a schema.
 *
 * @module parsers
 */

/**
 * Coerce a single value to the target type.
 * Returns { value, error } where error is null on success.
 *
 * @param {string|number|boolean|Date|null} raw - The raw value to coerce
 * @param {string} type - Target type: 'number', 'boolean', 'date', or 'string'
 * @param {string} column - Column name (for error reporting)
 * @returns {{ value: any, error: object|null }}
 */
function coerceValue(raw, type, column) {
  // Handle null/undefined passthrough
  if (raw === null || raw === undefined) {
    return { value: null, error: null };
  }

  switch (type) {
    case 'string':
      return { value: String(raw), error: null };

    case 'number': {
      // Already a number (idempotence)
      if (typeof raw === 'number') {
        return isFinite(raw)
          ? { value: raw, error: null }
          : { value: null, error: { column, value: String(raw), expectedType: 'number' } };
      }
      const str = String(raw).trim();
      if (str === '') {
        return { value: null, error: { column, value: str, expectedType: 'number' } };
      }
      const num = Number(str);
      if (isFinite(num)) {
        return { value: num, error: null };
      }
      return { value: null, error: { column, value: String(raw), expectedType: 'number' } };
    }

    case 'boolean': {
      // Already a boolean (idempotence)
      if (typeof raw === 'boolean') {
        return { value: raw, error: null };
      }
      const str = String(raw).trim().toLowerCase();
      if (str === 'true' || str === '1' || str === 'yes') {
        return { value: true, error: null };
      }
      if (str === 'false' || str === '0' || str === 'no') {
        return { value: false, error: null };
      }
      return { value: null, error: { column, value: String(raw), expectedType: 'boolean' } };
    }

    case 'date': {
      // Already a Date (idempotence)
      if (raw instanceof Date) {
        return isNaN(raw.getTime())
          ? { value: null, error: { column, value: String(raw), expectedType: 'date' } }
          : { value: raw, error: null };
      }
      const str = String(raw).trim();
      if (str === '') {
        return { value: null, error: { column, value: str, expectedType: 'date' } };
      }
      const date = new Date(str);
      if (!isNaN(date.getTime())) {
        return { value: date, error: null };
      }
      return { value: null, error: { column, value: String(raw), expectedType: 'date' } };
    }

    default:
      return { value: String(raw), error: null };
  }
}

/**
 * Parse a CSV row object according to a column schema.
 *
 * Coerces each column value to the type declared in the schema.
 * Columns not in the schema are passed through as-is.
 * Un-coercible values are set to null with an error recorded in `_errors`.
 *
 * Idempotent: calling on an already-parsed record with the same schema
 * returns an equivalent record.
 *
 * @param {Record<string, any>} row - The row object (column name → value)
 * @param {Record<string, 'number'|'boolean'|'date'|'string'>} schema - Column type schema
 * @returns {Record<string, any> & { _errors?: Array<{ column: string, value: string, expectedType: string }> }}
 */
export function parseCsvRow(row, schema) {
  const result = {};
  const errors = [];

  for (const key of Object.keys(row)) {
    // Skip the _errors property from a previously parsed row
    if (key === '_errors') {
      continue;
    }

    const targetType = schema[key];

    if (!targetType) {
      // Column not in schema — pass through as-is
      result[key] = row[key];
      continue;
    }

    const { value, error } = coerceValue(row[key], targetType, key);
    result[key] = value;
    if (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    result._errors = errors;
  }

  return result;
}
