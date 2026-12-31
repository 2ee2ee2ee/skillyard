import type { Errors } from "./draft";

export function ErrorText({ id, errors }: { id: string; errors: Errors }) {
  return errors[id] ? (
    <p id={`${id}-error`} className="mt-1.5 text-alert">
      {errors[id]}
    </p>
  ) : null;
}

/** Attributes that tie a control to its error message. */
export const invalid = (id: string, errors: Errors) => ({
  id,
  "aria-invalid": Boolean(errors[id]),
  "aria-describedby": errors[id] ? `${id}-error` : undefined,
});

export function Field({
  id,
  label,
  hint,
  errors,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  errors: Errors;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {label}
        {hint && <span className="block font-normal text-soft [overflow-wrap:anywhere]">{hint}</span>}
      </label>
      {children}
      <ErrorText id={id} errors={errors} />
    </div>
  );
}

/** A box or radio with a sentence beside it, set as one large target. */
export function Tick({
  id,
  type = "checkbox",
  name,
  checked,
  onChange,
  errors = {},
  children,
}: {
  id: string;
  type?: "checkbox" | "radio";
  name?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  errors?: Errors;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="flex min-h-11 items-start gap-3 py-2">
        <input
          type={type}
          name={name}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5"
          {...invalid(id, errors)}
        />
        <span>{children}</span>
      </label>
      <ErrorText id={id} errors={errors} />
    </div>
  );
}
