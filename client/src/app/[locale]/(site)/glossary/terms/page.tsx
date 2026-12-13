import { PUBLIC_API_BASE } from "@/constants/public-api-base";
import GlossarySearchFilter from "@/components/views/landing/glossary/glossary-search-filter";
import GlossaryPagination from "@/components/views/landing/glossary/glossary-pagination";
import GlossaryTermList from "@/components/views/landing/glossary/glossary-term-list";
import JsonLd from "@/components/seo/json-ld";

import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getGlossaryPage, GLOSSARY_PAGE_SIZE } from "@/utils/glossary-page";
import { getPageMeta } from "@/utils/api/page-meta";
import { trimMetaTitle, trimMetaDescription, buildHreflangUrl } from "@/utils/seo";

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const glossaryT = await getTranslations({
    locale,
    namespace: "glossary.terms",
  });

  const meta = await getPageMeta("glossary/terms", locale);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://jetschool.az").replace(
    /\/+$/,
    ""
  );

  const canonicalUrl = buildHreflangUrl(baseUrl, locale, "glossary/terms");

  const pageTitle = t("glossaryTermsPageTitle") || "Bütün Terminlər";

  const title = meta?.title
    ? trimMetaTitle(meta.title)
    : trimMetaTitle(pageTitle);
  const description = meta?.description
    ? trimMetaDescription(meta.description)
    : trimMetaDescription(
        glossaryT("description") || "JET School glossariy lüğətində bütün IT terminləri"
      );

  const openGraph: Metadata["openGraph"] = {
    title,
    description,
    url: buildHreflangUrl(baseUrl, locale, "glossary/terms"),
    type: "website",
    locale: locale === "az" ? "az_AZ" : "ru_RU",
    alternateLocale: locale === "az" ? "ru_RU" : "az_AZ",
  };
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        az: buildHreflangUrl(baseUrl, "az", "glossary/terms"),
        ru: buildHreflangUrl(baseUrl, "ru", "glossary/terms"),
        "x-default": buildHreflangUrl(baseUrl, "az", "glossary/terms"),
      },
    },
    openGraph,
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
      },
    },
  };
}

interface SearchParams {
  search?: string;
  category?: string;
  page?: string;
}

async function getGlossaryTerms(search?: string, category?: string, page = 1) {
  const limit = GLOSSARY_PAGE_SIZE;
  try {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());

    if (search) {
      params.append("search", search);
    }
    if (category) {
      params.append("categoryId", category);
    }

    const res = await fetch(
      `${PUBLIC_API_BASE}/glossary?${params.toString()}`,
      {
        next: { revalidate: 120 },
      }
    );

    if (!res.ok) {
      throw new Error("Failed to fetch glossary terms");
    }

    return res.json();
  } catch (error) {
    console.error("Error loading glossary terms:", error);
    return { items: [], meta: { total: 0, page: 1, limit, totalPages: 0 } };
  }
}

async function getGlossaryCategories() {
  try {
    const res = await fetch(
      `${PUBLIC_API_BASE}/glossary-categories`,
      {
        next: { revalidate: 120 },
      }
    );

    if (!res.ok) {
      throw new Error("Failed to fetch glossary categories");
    }

    return res.json();
  } catch (error) {
    console.error("Error loading glossary categories:", error);
    return [];
  }
}

export default async function GlossaryTermsPage({
  params: { locale },
  searchParams,
}: {
  params: { locale: string };
  searchParams: SearchParams;
}) {
  const cookieStore = cookies();
  const language = locale || cookieStore.get("NEXT_LOCALE")?.value || "az";

  const search = typeof searchParams.search === "string" ? searchParams.search : undefined;
  const category = typeof searchParams.category === "string" ? searchParams.category : undefined;
  const page = getGlossaryPage(searchParams.page);
  const suppressIndexedExtras = false; // Always index this page since we removed letter search param blocker if needed

  const [ { items: terms, meta }, categories ] = await Promise.all([
    getGlossaryTerms(search, category, page),
    getGlossaryCategories()
  ]);

  if (page > 1 && page > meta.totalPages) {
    const filters = new URLSearchParams();
    if (search) filters.set("search", search);
    if (category) filters.set("category", category);
    const query = filters.toString();
    redirect(`/${language}/glossary/terms${query ? "?" + query : ""}`);
  }

  if (search && terms && terms.length > 0) {
    const searchLower = search.toLowerCase();
    terms.sort((a: any, b: any) => {
      const aTerm = a.term?.[language]?.toLowerCase() || "";
      const bTerm = b.term?.[language]?.toLowerCase() || "";
      const aStarts = aTerm.startsWith(searchLower) ? -1 : 1;
      const bStarts = bTerm.startsWith(searchLower) ? -1 : 1;
      if (aStarts !== bStarts) {
        return aStarts - bStarts;
      }
      return 0;
    });
  }
  
  const glossaryT = await getTranslations({
    locale: language,
    namespace: "glossary.terms",
  });
  const paginationT = await getTranslations({
    locale: language,
    namespace: "glossary.pagination",
  });

  const title = glossaryT("title");

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://jetschool.az").replace(
    /\/+$/,
    ""
  );
  const termsUrl = `${baseUrl}/${language}/glossary/terms`;

  const schemaGraph = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": `${termsUrl}#termset`,
    "name": title || "JET School Texnoloji Lüğəti",
    "description": glossaryT("description") || "IT və proqramlaşdırma sahəsinə aid terminlərin izahlı lüğəti. Kod, alqoritm və texnologiya terminlərini sadə dildə izah edir.",
    "url": termsUrl,
    "inLanguage": language,
    "publisher": {
      "@id": `${baseUrl}/#organization`
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      {!suppressIndexedExtras ? <JsonLd data={schemaGraph} /> : null}
      <GlossarySearchFilter
        language={language}
        categories={categories}
        searchPlaceholder={glossaryT("searchPlaceholder") || "Termin axtar..."}
        allCategoriesText={glossaryT("allText") || "Hamısı"}
        initialSearch={search}
        initialCategory={category}
      />

      <GlossaryTermList
        terms={terms}
        title={title}
        categoryText={glossaryT("categoryText")}
        language={language}
        emptyText={glossaryT("emptyText")}
      />

      {meta.totalPages > 1 && (
        <GlossaryPagination
          currentPage={page}
          totalPages={meta.totalPages}
          previousText={paginationT("previous")}
          nextText={paginationT("next")}
        />
      )}
    </div>
  );
}
