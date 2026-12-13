import ContactFormFloat from "@/components/views/landing/single-course/contact-form-float";
import CourseHero from "@/components/views/landing/single-course/course-hero";
import CoursesSlider from "@/components/views/landing/single-course/courses-slider";
import Breadcrumbs from "@/components/views/landing/bread-crumbs/bread-crumbs";
import FaqSection from "@/components/views/landing/faq/faq-section";
import { Locale } from "@/i18n/request";
import { getAllCourses, getCourseDetails } from "@/utils/api/course";
import { getFaqByPage } from "@/utils/api/faq";
import { getPageMeta } from "@/utils/api/page-meta";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { permanentRedirect } from "next/navigation";
import BreadcrumbContextWrapper from "@/hooks/BreadcrumbContextWrapper";
import TeamSection from "@/components/views/landing/about/team-section";
import CourseProjects from "@/components/views/landing/single-course/course-projects";
import CourseReviews from "@/components/views/landing/single-course/course-reviews";
import { isDisplayablePublicReview } from "@/utils/displayable-review";
import { PUBLIC_API_BASE } from "@/constants/public-api-base";
import { StudentReview } from "@/types/student-reviews";
import { Project } from "@/types/student-projects";
import { CONTENT_ISR_SECONDS } from "@/constants/content-isr";
import { trimMetaTitle, trimMetaDescription, buildHreflangUrl, buildLocaleAlternates } from "@/utils/seo";
import JsonLd from "@/components/seo/json-ld";
import { cache } from "react";

const cachedGetCourseDetails = cache((slug: string) => getCourseDetails(slug));

const fetchProjects = cache(async () => {
  try {
    const response = await fetch(
      `${PUBLIC_API_BASE}/student-projects?limit=10&sortBy=order&order=desc`,
      { next: { revalidate: 120 } },
    );
    if (!response.ok) return { items: [] };
    return (await response.json()) ?? { items: [] };
  } catch {
    return { items: [] };
  }
});

const fetchReviews = cache(async (courseId: string) => {
  try {
    const response = await fetch(
      `${PUBLIC_API_BASE}/student-reviews?limit=50&sortBy=order&order=desc&courseId=${encodeURIComponent(courseId)}`,
      { next: { revalidate: 120 } },
    );
    if (!response.ok) return { items: [] };
    return (await response.json()) ?? { items: [] };
  } catch {
    return { items: [] };
  }
});

interface ISingleCoursePageProps {
  params: {
    slug: string;
    locale: string;
  };
}

export default async function SingleCoursePage({ params }: ISingleCoursePageProps) {
  try {
    const locale = params.locale as Locale;
    setRequestLocale(locale);
    const [data, t, courses, projectsData] = await Promise.all([
      cachedGetCourseDetails(params.slug),
      getTranslations("singleCoursePage"),
      getAllCourses({}),
      fetchProjects(),
    ]);

    const projects: Project[] = projectsData?.items ?? [];
    const reviewsData = (data as any)?.id ? await fetchReviews(String((data as any).id)) : { items: [] };
    const reviews: StudentReview[] = (reviewsData?.items ?? []).filter((r: StudentReview) =>
      isDisplayablePublicReview(r)
    );

    if (!data) permanentRedirect(`/${locale}/courses`);

    // FAQ page key həmişə AZ slug ilə saxlanılır, buna görə AZ slug istifadə edirik
    const faqSlug = data.slug?.az || params.slug;
    const faqItems = await getFaqByPage(`course:${faqSlug}`);

    const courseTitle = data.title[params.locale];
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://jetschool.az").replace(/\/+$/, "");
    const courseUrl = `${baseUrl}/${locale}/course/${params.slug}`;
    const descriptionText = data.description?.[locale]
      ? String(data.description[locale]).replace(/<[^>]*>/g, "").slice(0, 300)
      : undefined;


    const otherLocale = locale === "az" ? "ru" : "az";
    const otherSlug = data.slug?.[otherLocale] || params.slug;

    const instructors = data.teachers?.map((t: any) => {
      const name = t.teacher?.fullName?.[locale] || t.teacher?.name?.[locale] || t.fullName?.[locale] || t.name?.[locale] || "";
      return name ? { "@type": "Person", "name": name } : null;
    }).filter(Boolean);

    const isRobotics = (data.slug?.az || params.slug || "").startsWith("robototexnika");
    const dynamicCourseMode = isRobotics ? "Onsite" : "Blended";
    const rawCourseImage: string | undefined = data.imageUrl || undefined;
    const courseImageUrl = rawCourseImage
      ? (/^https?:\/\//i.test(rawCourseImage)
          ? rawCourseImage
          : `https://api.jetschool.az/uploads/${rawCourseImage.split("/").map(encodeURIComponent).join("/")}`)
      : undefined;

    const schemaGraph = {
      "@context": "https://schema.org",
      "@type": "Course",
      "name": courseTitle,
      "description": descriptionText,
      "provider": {
        "@type": "EducationalOrganization",
        "name": "JET School",
        "sameAs": "https://jetschool.az",
        "url": baseUrl
      },
      "url": courseUrl,
      "image": courseImageUrl,
      "inLanguage": locale,
      "audience": {
        "@type": "EducationalAudience",
        "educationalRole": "student",
        "audienceType": data.ageRange ? (data.ageRange.includes('yaş') || data.ageRange.includes('лет') ? data.ageRange : `${data.ageRange} ${locale === 'az' ? 'yaş' : 'лет'}`) : undefined
      },
      "hasCourseInstance": [
        {
          "@type": "CourseInstance",
          "courseMode": dynamicCourseMode,
          "duration": data.duration ? `P${data.duration}M` : undefined,
          "location": {
            "@type": "Place",
            "name": "JET School",
            "address": {
              "@type": "PostalAddress",
              "streetAddress": locale === "az" ? "Olimpiya küçəsi 6A" : "ул. Олимпия 6А",
              "addressLocality": locale === "az" ? "Bakı" : "Баку",
              "addressCountry": "AZ"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": "40.398557774992405",
              "longitude": "49.85549367964268"
            }
          },
          ...(instructors?.length ? { instructor: instructors.length === 1 ? instructors[0] : instructors } : {})
        }
      ],
      ...(locale === "az" 
        ? {
            "workTranslation": {
              "@type": "Course",
              "url": `${baseUrl}/${otherLocale}/course/${otherSlug}`,
              "inLanguage": otherLocale
            }
          }
        : {
            "translationOfWork": {
              "@type": "Course",
              "url": `${baseUrl}/${otherLocale}/course/${otherSlug}`,
              "inLanguage": otherLocale
            }
          }
      )
    };

    return (
      <BreadcrumbContextWrapper title={courseTitle}>
        <JsonLd data={schemaGraph} />
        <div className="[overflow-x:clip] w-full">
          <div className="container mx-auto px-4 pt-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 3xl:px-28 4xl:px-32 [@media(min-width:2500px)]:!px-[111px] [@media(min-width:3500px)]:px-32">
            <Breadcrumbs dynamicTitle={courseTitle} />
          </div>
          <div className="container mx-auto w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 3xl:px-28 4xl:px-32 my-10 md:my-16 lg:my-10 4xl:my-24 [@media(min-width:2500px)]:!px-[111px] [@media(min-width:3500px)]:px-32">

            <div className="mb-16 flex flex-col gap-12 lg:gap-16 2xl:gap-20 w-full min-w-0">
              {/* Top Block: Hero & Form */}
              <div className="flex flex-col lg:flex-row gap-12 lg:gap-8 xl:gap-12 items-start relative w-full min-w-0">
                <div className="flex-1 min-w-0 flex flex-col gap-12 lg:gap-16 2xl:gap-20 w-full">
                  {/* 1. Kurs Haqqında (Course Hero) */}
                  <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-8 xl:gap-10 2xl:gap-12 min-w-0 w-full">
                    <div className="min-w-0 w-full flex-1">
                      <CourseHero
                        title={data.title[locale]}
                        tags={data.newTags[locale]}
                        description={data.description[locale]}
                        params={params}
                        data={data}
                        locale={locale}
                      />
                    </div>
                  </div>
                </div>

                {/* 7. Qeydiyyat formu (Sticky Desktop) */}
                <div className="block w-full lg:w-[350px] xl:w-[400px] shrink-0 lg:sticky lg:top-28 xl:top-36 z-10 mt-8 lg:mt-0 min-w-0">
                  <ContactFormFloat courseName={courseTitle} />
                </div>
              </div>

              {/* Bottom Block: Full width sections */}
              <div className="flex flex-col gap-12 lg:gap-16 2xl:gap-20 w-full">
                {/* 3. Təlimçi */}
                <TeamSection
                  title={t("teachers")}
                  teamMembers={data.teachers ?? []}
                  isCoursePage
                />

                {/* 4. Rəylər */}
                {reviews.length > 0 && (
                  <CourseReviews reviews={reviews} locale={locale} />
                )}

                {/* 5. Layihələr */}
                {projects.length > 0 && (
                  <CourseProjects projects={projects} locale={locale} />
                )}

                {/* 6. FAQ */}
                {faqItems.length > 0 && (
                  <div className="flex flex-col lg:flex-row gap-12 lg:gap-8 xl:gap-12 items-start relative">
                    <div className="flex-1 min-w-0 w-full">
                      <FaqSection items={faqItems} locale={locale} />
                    </div>
                    <div className="hidden lg:block w-[350px] xl:w-[400px] shrink-0 sticky top-28 lg:top-32 xl:top-36 z-10 mt-6 sm:mt-8 lg:mt-10">
                      <ContactFormFloat courseName={courseTitle} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <CoursesSlider courses={courses} locale={locale} />
          </div>
        </div>
      </BreadcrumbContextWrapper>
    );
  } catch (error: any) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    permanentRedirect(`/${params.locale}/courses`);
  }
}

export async function generateMetadata({ params }: ISingleCoursePageProps): Promise<Metadata> {
  try {
    const [data, meta] = await Promise.all([
      cachedGetCourseDetails(params.slug),
      getPageMeta(`course:${params.slug}`, params.locale),
    ]);
    const locale = params.locale as Locale;

    if (!data) {
      return { title: "Not Found", description: "The requested course was not found", robots: { index: false } };
    }

    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://jetschool.az").replace(/\/+$/, "");
    const canonicalUrl = buildHreflangUrl(baseUrl, locale, `course/${params.slug}`);

    const title = data.metaTitle?.[locale]
      ? trimMetaTitle(data.metaTitle[locale])
      : meta?.title
        ? trimMetaTitle(meta.title)
        : trimMetaTitle(data.title[locale]);

    const descriptionText = data.metaDescription?.[locale]
      ? data.metaDescription[locale]
      : meta?.description
        ? meta.description
        : data.description[locale]
          ? data.description[locale].replace(/<[^>]*>/g, "")
          : "";
    const description = descriptionText ? trimMetaDescription(descriptionText) : undefined;
    const keywords = data.metaKeywords?.[locale] || undefined;

    const openGraph: Metadata["openGraph"] = {
      title,
      description: description ?? undefined,
      url: canonicalUrl,
      type: "website",
      locale: locale === "az" ? "az_AZ" : "ru_RU",
      alternateLocale: locale === "az" ? "ru_RU" : "az_AZ",
    };
    return {
      title,
      description,
      keywords,
      alternates: {
        canonical: canonicalUrl,
        languages: buildLocaleAlternates(baseUrl, "course", {
          az: data.title?.az ? data.slug?.az : null,
          ru: data.title?.ru ? data.slug?.ru : null,
        }),
      },
      openGraph,
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
      robots:
        data.published === false
          ? { index: false, follow: true }
          : {
              index: true,
              follow: true,
              googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
            },
    };
  } catch {
    return { title: "Error", description: "Failed to load course details", robots: { index: false } };
  }
}

export const revalidate = CONTENT_ISR_SECONDS;
