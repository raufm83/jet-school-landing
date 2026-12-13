import { useTranslations } from "next-intl";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { RequestFormInputs } from "@/types/request";

interface ContactFieldsProps {
  register: UseFormRegister<RequestFormInputs>;
  errors: FieldErrors<RequestFormInputs>;
  large?: boolean;
}

const trim = (value = "") => value.trim();
const namePattern = /^[\p{L}\p{M}]+(?:[ '\u2019-]+[\p{L}\p{M}]+)*$/u;

export default function ContactFields({ register, errors, large }: ContactFieldsProps) {
  const t = useTranslations("contact.form");
  const inputClass = [
    "w-full px-4 py-3 rounded-[32px] border border-jsyellow bg-[#fef7eb]",
    "focus:outline-none focus:ring-2 focus:ring-jsyellow shadow-sm transition-shadow",
    large ? "h-16" : "h-12 [@media(min-width:3500px)]:!text-3xl",
  ].join(" ");
  const errorClass = "text-red-500 text-sm pl-2 mt-1";

  return (
    <>
      {(["name", "surname"] as const).map((field) => (
        <div key={field}>
          <input
            type="text"
            autoComplete={field === "name" ? "given-name" : "family-name"}
            aria-label={t(field + ".placeholder")}
            placeholder={t(field + ".placeholder")}
            className={inputClass}
            {...register(field, {
              setValueAs: trim,
              required: field === "name" && t("name.required"),
              minLength: { value: 2, message: t(field + ".minLength") },
              pattern: { value: namePattern, message: t(field + ".invalid") },
            })}
          />
          {errors[field] && <p className={errorClass}>{errors[field]?.message}</p>}
        </div>
      ))}
      <div>
        <input
          type="tel"
          autoComplete="tel"
          aria-label={t("number.placeholder")}
          placeholder={t("number.placeholder")}
          className={inputClass}
          onInput={(event) => {
            const input = event.currentTarget;
            input.value = input.value.replace(/[^0-9+]/g, "");
          }}
          {...register("number", {
            required: t("number.required"),
            pattern: {
              value: /^(?:\+?994|0)?(?:50|51|55|70|77|99|10)\d{7}$/,
              message: t("number.invalid"),
            },
          })}
        />
        {errors.number && <p className={errorClass}>{errors.number.message}</p>}
      </div>
      <div>
        <input
          type="email"
          autoComplete="email"
          aria-label={t("email.placeholder")}
          placeholder={t("email.placeholder")}
          className={inputClass}
          {...register("email", {
            setValueAs: trim,
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t("email.invalid") },
          })}
        />
        {errors.email && <p className={errorClass}>{errors.email.message}</p>}
      </div>
    </>
  );
}
