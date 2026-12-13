"use client";

import { useState } from "react";
import { Language, RequestFormInputs } from "@/types/request";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { SubmitHandler, useForm } from "react-hook-form";
import { toast } from "sonner";
import axios, { AxiosError } from "axios";
import ContactFields from "@/components/shared/contact-fields";
import { submitRequest } from "@/utils/api/submit-request";
import Select from "@/components/ui/select";
import { MdClose, MdOutlineCheck } from "react-icons/md";


const ageOptions = Array.from({ length: 10 }, (_, i) => ({
    value: i + 7,
    label: `${i + 7}`,
}));

const ContactFormForSingle = ({ courseName }: { courseName?: string }) => {
  const t = useTranslations("contact.form");
  const [success, setSuccess] = useState(false);
  const languageOptions = [
    { value: Language.AZ, label: t("childLanguage.options.az") },
    { value: Language.RU, label: t("childLanguage.options.ru") },
  ];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm<RequestFormInputs>();

  const onSubmit: SubmitHandler<RequestFormInputs> = async (data) => {
    try {
      await submitRequest(data, courseName);
      reset();
      setSuccess(true);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const error = err as AxiosError<{ message?: string | string[] }>;
        const raw = error.response?.data?.message;
        const apiMsg = Array.isArray(raw) ? raw[0] : raw;
        toast.error(
          apiMsg === "REQUEST_IP_COOLDOWN"
            ? t("ipCooldown")
            : apiMsg || t("sendError")
        );
      } else {
        toast.error(t("unexpectedError"));
      }
    }
  };

  const handleAgeChange = (value: string | number) => {
    setValue("childAge", Number(value));
  };

  const handleLanguageChange = (value: string | number) => {
    setValue("childLanguage", value as Language);
  };

  return (
    <div className="relative ">
      <motion.form
          className="w-full"
          onSubmit={handleSubmit(onSubmit)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <input
            type="text"
            {...register("website")}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="absolute -left-[9999px] w-px h-px opacity-0 pointer-events-none overflow-hidden"
          />
          <div className="flex flex-col gap-4">
            <ContactFields register={register} errors={errors} />

            <div>
              <Select
                options={ageOptions}
                error={errors.childAge}
                placeholder={t("childAge.placeholder")}
                {...register("childAge", {
                  required: t("childAge.required"),
                })}
                onChange={handleAgeChange}
              />
            </div>
            
            <div>
              <Select
                options={languageOptions}
                error={errors.childLanguage}
                placeholder={t("childLanguage.placeholder")}
                {...register("childLanguage", {
                  required: t("childLanguage.required"),
                })}
                onChange={handleLanguageChange}
              />
            </div>
            
            <div>
              <motion.button
                type="submit"
                className="w-full bg-jsyellow text-white font-semibold py-4 px-8 
                  rounded-[32px] hover:bg-jsyellow/90 [@media(min-width:3500px)]:!text-3xl disabled:opacity-50 
                  transition-all duration-300 ease-in-out shadow-md"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={isSubmitting}
              >
                {isSubmitting ? t("sending") : t("submit")}
              </motion.button>
            </div>
          </div>
        </motion.form>

      <AnimatePresence>
        {success && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSuccess(false)}
          >
            <motion.div
              className="bg-white rounded-[32px] p-6 w-full max-w-[500px] mx-4 space-y-4 relative"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="absolute top-4 right-4 hover:bg-jsyellow/10 p-2 rounded-full"
                onClick={() => setSuccess(false)}
              >
                <MdClose className="text-xl" />
              </motion.button>
              <div className="flex flex-col items-center justify-center space-y-4 pt-4">
                <h2 className="font-semibold [@media(min-width:3500px)]:!text-3xl text-lg text-jsblack text-center">
                  {t("messageSent")}
                </h2>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    delay: 0.2,
                  }}
                  className="bg-green-100 rounded-full p-3"
                >
                  <MdOutlineCheck className="text-green-600 text-3xl" />
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ContactFormForSingle;