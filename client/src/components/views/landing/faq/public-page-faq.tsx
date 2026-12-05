import type { Locale } from "@/i18n/request";
import { getFaqByPage } from "@/utils/api/faq";
import FaqSection from "./faq-section";

export default async function PublicPageFaq({
  pageKey,
  locale,
}: {
  pageKey: string;
  locale: Locale;
}) {
  const items = await getFaqByPage(pageKey);
  return items.length > 0 ? <FaqSection items={items} locale={locale} /> : null;
}
