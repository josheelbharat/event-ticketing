import { CATEGORIES } from '../types';
import { Field, Select } from './ui';

export const NO_FILTERS = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
  includePast: false,
};

export type Filters = typeof NO_FILTERS;

/** Converts form values into search parameters, dropping the empty ones. */
export function toQuery({ includePast, from, to, ...text }: Filters): Record<string, string> {
  const query = Object.fromEntries(Object.entries(text).filter(([, value]) => value.trim()));
  // Date inputs are calendar days in the visitor's own time zone.
  if (from) query.from = new Date(`${from}T00:00:00`).toISOString();
  if (to) query.to = new Date(`${to}T23:59:59.999`).toISOString();
  if (includePast) query.includePast = 'true';
  return query;
}

export function EventFilters({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
}) {
  const bind = (key: Exclude<keyof Filters, 'includePast'>) => ({
    value: filters[key],
    onChange: (e: { target: { value: string } }) => onChange({ ...filters, [key]: e.target.value }),
  });
  const active = Object.keys(toQuery(filters)).length > 0;

  return (
    <search className="mb-8 block rounded-2xl bg-white p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Field label="Event name" type="search" {...bind('name')} />
        <Field label="Venue" type="search" {...bind('venue')} />
        <Select label="Category" {...bind('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Min price" type="number" min={0} {...bind('minPrice')} />
          <Field label="Max price" type="number" min={0} {...bind('maxPrice')} />
        </div>
        <Field label="From date" type="date" {...bind('from')} />
        <Field label="To date" type="date" {...bind('to')} />
        <label className="col-span-2 flex items-center gap-2 self-end py-2">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={filters.includePast}
            onChange={(e) => onChange({ ...filters, includePast: e.target.checked })}
          />
          Show past events
        </label>
      </div>
      {active && (
        <button type="button" className="btn-quiet mt-3" onClick={() => onChange(NO_FILTERS)}>
          Clear filters
        </button>
      )}
    </search>
  );
}
