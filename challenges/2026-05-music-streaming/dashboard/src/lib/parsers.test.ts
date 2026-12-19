import { describe, it, expect } from 'vitest';
import { parseCsvRow } from './parsers';

describe('parseCsvRow', () => {
  describe('number coercion', () => {
    it('coerces numeric strings to numbers', () => {
      const row = { amount: '42.5', name: 'test' };
      const schema = { amount: 'number', name: 'string' };
      const result = parseCsvRow(row, schema);
      expect(result.amount).toBe(42.5);
      expect(result.name).toBe('test');
    });

    it('coerces negative numeric strings', () => {
      const row = { value: '-100.25' };
      const schema = { value: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.value).toBe(-100.25);
    });

    it('coerces zero', () => {
      const row = { value: '0' };
      const schema = { value: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.value).toBe(0);
    });

    it('returns null and records error for non-numeric strings', () => {
      const row = { amount: 'abc' };
      const schema = { amount: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.amount).toBeNull();
      expect(result._errors).toEqual([
        { column: 'amount', value: 'abc', expectedType: 'number' },
      ]);
    });

    it('returns null and records error for empty string', () => {
      const row = { amount: '' };
      const schema = { amount: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.amount).toBeNull();
      expect(result._errors).toHaveLength(1);
    });
  });

  describe('boolean coercion', () => {
    it('coerces "true" to true', () => {
      const row = { active: 'true' };
      const schema = { active: 'boolean' };
      expect(parseCsvRow(row, schema).active).toBe(true);
    });

    it('coerces "false" to false', () => {
      const row = { active: 'false' };
      const schema = { active: 'boolean' };
      expect(parseCsvRow(row, schema).active).toBe(false);
    });

    it('coerces "1" to true and "0" to false', () => {
      const schema = { a: 'boolean', b: 'boolean' };
      const result = parseCsvRow({ a: '1', b: '0' }, schema);
      expect(result.a).toBe(true);
      expect(result.b).toBe(false);
    });

    it('coerces "yes" to true and "no" to false (case-insensitive)', () => {
      const schema = { a: 'boolean', b: 'boolean' };
      const result = parseCsvRow({ a: 'YES', b: 'No' }, schema);
      expect(result.a).toBe(true);
      expect(result.b).toBe(false);
    });

    it('returns null and records error for invalid boolean', () => {
      const row = { active: 'maybe' };
      const schema = { active: 'boolean' };
      const result = parseCsvRow(row, schema);
      expect(result.active).toBeNull();
      expect(result._errors).toEqual([
        { column: 'active', value: 'maybe', expectedType: 'boolean' },
      ]);
    });
  });

  describe('date coercion', () => {
    it('coerces ISO date strings to Date objects', () => {
      const row = { created: '2024-01-15' };
      const schema = { created: 'date' };
      const result = parseCsvRow(row, schema);
      expect(result.created).toBeInstanceOf(Date);
      expect((result.created as Date).getFullYear()).toBe(2024);
    });

    it('coerces ISO datetime strings', () => {
      const row = { ts: '2024-01-15T10:30:00Z' };
      const schema = { ts: 'date' };
      const result = parseCsvRow(row, schema);
      expect(result.ts).toBeInstanceOf(Date);
    });

    it('returns null and records error for invalid date', () => {
      const row = { created: 'not-a-date' };
      const schema = { created: 'date' };
      const result = parseCsvRow(row, schema);
      expect(result.created).toBeNull();
      expect(result._errors).toEqual([
        { column: 'created', value: 'not-a-date', expectedType: 'date' },
      ]);
    });

    it('returns null and records error for empty string', () => {
      const row = { created: '' };
      const schema = { created: 'date' };
      const result = parseCsvRow(row, schema);
      expect(result.created).toBeNull();
      expect(result._errors).toHaveLength(1);
    });
  });

  describe('string coercion', () => {
    it('passes strings through unchanged', () => {
      const row = { name: 'hello' };
      const schema = { name: 'string' };
      expect(parseCsvRow(row, schema).name).toBe('hello');
    });

    it('converts non-string values to strings', () => {
      const row = { name: 123 };
      const schema = { name: 'string' };
      expect(parseCsvRow(row, schema).name).toBe('123');
    });
  });

  describe('columns not in schema', () => {
    it('passes through columns not defined in schema', () => {
      const row = { known: '42', unknown: 'extra' };
      const schema = { known: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.known).toBe(42);
      expect(result.unknown).toBe('extra');
    });
  });

  describe('null/undefined handling', () => {
    it('returns null for null values without error', () => {
      const row = { amount: null };
      const schema = { amount: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.amount).toBeNull();
      expect(result._errors).toBeUndefined();
    });

    it('returns null for undefined values without error', () => {
      const row = { amount: undefined };
      const schema = { amount: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.amount).toBeNull();
      expect(result._errors).toBeUndefined();
    });
  });

  describe('_errors array', () => {
    it('does not include _errors when all coercions succeed', () => {
      const row = { a: '1', b: 'true' };
      const schema = { a: 'number', b: 'boolean' };
      const result = parseCsvRow(row, schema);
      expect(result._errors).toBeUndefined();
    });

    it('collects multiple errors', () => {
      const row = { a: 'bad', b: 'nope', c: '42' };
      const schema = { a: 'number', b: 'boolean', c: 'number' };
      const result = parseCsvRow(row, schema);
      expect(result.a).toBeNull();
      expect(result.b).toBeNull();
      expect(result.c).toBe(42);
      expect(result._errors).toHaveLength(2);
    });
  });

  describe('idempotence', () => {
    it('parsing an already-parsed record returns equivalent result', () => {
      const row = { amount: '42.5', active: 'true', created: '2024-01-15', name: 'test' };
      const schema = { amount: 'number', active: 'boolean', created: 'date', name: 'string' };

      const first = parseCsvRow(row, schema);
      const second = parseCsvRow(first, schema);

      expect(second.amount).toBe(first.amount);
      expect(second.active).toBe(first.active);
      expect((second.created as Date).getTime()).toBe((first.created as Date).getTime());
      expect(second.name).toBe(first.name);
      expect(second._errors).toBeUndefined();
    });

    it('idempotent for records with errors', () => {
      const row = { amount: 'bad', name: 'test' };
      const schema = { amount: 'number', name: 'string' };

      const first = parseCsvRow(row, schema);
      const second = parseCsvRow(first, schema);

      expect(second.amount).toBeNull();
      expect(second.name).toBe('test');
      // null stays null without generating a new error
      expect(second._errors).toBeUndefined();
    });

    it('strips _errors from previous parse on re-parse', () => {
      const row = { amount: 'bad' };
      const schema = { amount: 'number' };

      const first = parseCsvRow(row, schema);
      expect(first._errors).toHaveLength(1);

      const second = parseCsvRow(first, schema);
      // null → null is fine, no new error
      expect(second._errors).toBeUndefined();
    });
  });
});
