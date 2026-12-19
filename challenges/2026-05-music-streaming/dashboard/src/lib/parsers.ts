/** Coerces raw string values from a CSV row into typed values based on a schema. */

export type ColumnType = 'number' | 'boolean' | 'date' | 'string';
export type Schema = Record<string, ColumnType | string>;
export interface CoercionError { column: string; value: string; expectedType: string }
export type ParsedRow = Record<string, unknown> & { _errors?: CoercionError[] };

function coerceValue(raw: unknown, type: ColumnType, column: string): { value: unknown; error: CoercionError | null } {
  if (raw === null || raw === undefined) return { value: null, error: null };
  const fail = (v: unknown) => ({ value: null, error: { column, value: String(v), expectedType: type } });

  switch (type) {
    case 'string':
      return { value: String(raw), error: null };
    case 'number': {
      if (typeof raw === 'number') return Number.isFinite(raw) ? { value: raw, error: null } : fail(raw);
      const str = String(raw).trim();
      if (str === '') return fail(str);
      const num = Number(str);
      return Number.isFinite(num) ? { value: num, error: null } : fail(raw);
    }
    case 'boolean': {
      if (typeof raw === 'boolean') return { value: raw, error: null };
      const str = String(raw).trim().toLowerCase();
      if (str === 'true' || str === '1' || str === 'yes') return { value: true, error: null };
      if (str === 'false' || str === '0' || str === 'no') return { value: false, error: null };
      return fail(raw);
    }
    case 'date': {
      if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? fail(raw) : { value: raw, error: null };
      const str = String(raw).trim();
      if (str === '') return fail(str);
      const date = new Date(str);
      return Number.isNaN(date.getTime()) ? fail(raw) : { value: date, error: null };
    }
    default:
      return { value: String(raw), error: null };
  }
}

/** Idempotent: parsing an already-parsed row with the same schema gives an equivalent row. */
export function parseCsvRow(row: Record<string, unknown>, schema: Schema): ParsedRow {
  const result: ParsedRow = {};
  const errors: CoercionError[] = [];
  for (const key of Object.keys(row)) {
    if (key === '_errors') continue;
    const targetType = schema[key];
    if (!targetType) {
      result[key] = row[key];
      continue;
    }
    const { value, error } = coerceValue(row[key], targetType as ColumnType, key);
    result[key] = value;
    if (error) errors.push(error);
  }
  if (errors.length > 0) result._errors = errors;
  return result;
}
