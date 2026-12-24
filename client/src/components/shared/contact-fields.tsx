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
      <div>
        <input
          type="text"
          autoComplete="given-name"
          aria-label={t("name.placeholder")}
          placeholder={t("name.placeholder")}
          className={inputClass}
          {...register("name", {
            setValueAs: trim,
            required: t("name.required"),
            minLength: { value: 2, message: t("name.minLength") },
            pattern: { value: namePattern, message: t("name.invalid") },
          })}
        />
        {errors.name && <p className={errorClass}>{errors.name.message}</p>}
      </div>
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
    </>
  );
}
