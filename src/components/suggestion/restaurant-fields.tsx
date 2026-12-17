import { ADDRESS_MAX_LENGTH, MAPS_URL_MAX_LENGTH, NAME_MAX_LENGTH } from "@/domain/restaurant/details";
import { ZONES } from "@/domain/restaurant/zone";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { FieldErrors, RestaurantField, RestaurantFieldValues } from "./form-state";
import { FIELD_TEXT, OPTIONAL_LABEL } from "./messages";

type RestaurantFieldsProps = {
  /** Distingue los ids cuando hay varios formularios en la misma página. */
  idPrefix: string;
  values: RestaurantFieldValues;
  errors: FieldErrors;
  disabled?: boolean;
  onChange: (field: RestaurantField, value: string) => void;
};

// text-base evita que iOS haga zoom al enfocar; h-12 cumple la zona táctil de 44px.
const CONTROL = "h-12 rounded-xl border-line-strong bg-white px-3.5 text-base text-ink md:text-base";

/** Nombre, zona, dirección y enlace. Los usan el formulario de sugerir y la revisión del admin. */
export function RestaurantFields({ idPrefix, values, errors, disabled, onChange }: RestaurantFieldsProps) {
  const control = (field: RestaurantField) => {
    const id = `${idPrefix}-${field}`;
    const describedBy = [FIELD_TEXT[field].hint ? `${id}-hint` : null, errors[field] ? `${id}-error` : null];
    return {
      id,
      name: field,
      value: values[field],
      disabled,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": describedBy.filter(Boolean).join(" ") || undefined,
    };
  };
  const textInput = (field: RestaurantField) => ({
    ...control(field),
    placeholder: FIELD_TEXT[field].placeholder,
    autoComplete: "off",
    className: CONTROL,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(field, event.target.value),
  });

  return (
    <div className="grid gap-5">
      <Field idPrefix={idPrefix} field="name" invalid={errors.name}>
        <Input {...textInput("name")} required maxLength={NAME_MAX_LENGTH} />
      </Field>
      <Field idPrefix={idPrefix} field="zone" invalid={errors.zone}>
        <NativeSelect
          {...control("zone")}
          required
          onChange={(event) => onChange("zone", event.target.value)}
          className="w-full [&>select]:h-12 [&>select]:rounded-xl [&>select]:border-line-strong [&>select]:bg-white [&>select]:px-3.5 [&>select]:text-base [&>select]:text-ink"
        >
          <NativeSelectOption value="" disabled>
            {FIELD_TEXT.zone.placeholder}
          </NativeSelectOption>
          {ZONES.map((zone) => (
            <NativeSelectOption key={zone} value={zone}>
              {zone}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field idPrefix={idPrefix} field="address" invalid={errors.address}>
        <Input {...textInput("address")} required maxLength={ADDRESS_MAX_LENGTH} />
      </Field>
      <Field idPrefix={idPrefix} field="mapsUrl" invalid={errors.mapsUrl} optional>
        <Input {...textInput("mapsUrl")} type="url" inputMode="url" maxLength={MAPS_URL_MAX_LENGTH} />
      </Field>
    </div>
  );
}

function Field({
  idPrefix,
  field,
  invalid,
  optional,
  children,
}: {
  idPrefix: string;
  field: RestaurantField;
  invalid?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  const id = `${idPrefix}-${field}`;
  const text = FIELD_TEXT[field];
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-sm font-bold text-ink">
        {text.label}
        {optional ? <span className="font-normal text-ink-muted">{OPTIONAL_LABEL}</span> : null}
      </Label>
      {children}
      {text.hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {text.hint}
        </p>
      ) : null}
      {invalid ? (
        <p id={`${id}-error`} className="text-sm font-semibold text-destructive">
          {text.error}
        </p>
      ) : null}
    </div>
  );
}
