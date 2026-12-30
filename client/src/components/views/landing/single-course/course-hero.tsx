import React from "react";
import Image from "next/image";
import { MdCalendarToday, MdPeople, MdSignalCellular4Bar } from "react-icons/md";
import LazyHtmlContent from "@/components/shared/lazy-html-content";
import CourseContent from "./course-content";
import { deferEmbedsInHtml } from "@/utils/deferEmbedsInHtml";
import { BLUR_PLACEHOLDER_YELLOW } from "@/utils/imagePlaceholder";
import { buildImageUrl } from "@/utils/imageUrl";
import { Locale } from "@/i18n/request";
import { getTranslations } from "next-intl/server";

interface CourseHeroProps {
  title: string;
  description: string;
  tags?: string[];
  locale: Locale;
  data: any;
  params: {
    slug: string;
    locale: string;
  };
}

export default async function CourseHero({
  title,
  description,
  tags = [],
  locale,
  data,
}: CourseHeroProps) {
  const t = await getTranslations("singleCoursePage");

  return (
    <div className="w-full min-w-0 flex flex-col gap-4 sm:gap-5 lg:gap-6 animate-fadeIn">
      <h1 className="font-bold leading-relaxed text-pretty text-jsblack text-[clamp(20px,2.2vw,34px)] lg:text-[clamp(28px,2vw,40px)] [@media(min-width:2500px)]:!text-5xl [@media(min-width:3500px)]:!text-6xl break-words">
        {title}
      </h1>

      <div className="flex flex-wrap gap-3 sm:gap-4 items-center mt-2 w-full min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2 bg-[#fef7eb] border border-jsyellow/40 text-jsblack rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 max-w-full">
          <MdPeople className="text-jsyellow w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span className="text-[clamp(13px,1.2vw,16px)] truncate">
            <strong className="font-bold">{locale === 'az' ? 'Yaş:' : 'Возраст:'}</strong> <span className="font-medium">{data?.ageRange || "-"}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 bg-[#fef7eb] border border-jsyellow/40 text-jsblack rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 max-w-full">
          <MdSignalCellular4Bar className="text-jsyellow w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span className="text-[clamp(13px,1.2vw,16px)] truncate">
            <strong className="font-bold">{locale === 'az' ? 'Səviyyə:' : 'Уровень:'}</strong> <span className="font-medium">{data?.level?.[locale] || "-"}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 bg-[#fef7eb] border border-jsyellow/40 text-jsblack rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 max-w-full">
          <MdCalendarToday className="text-jsyellow w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span className="text-[clamp(13px,1.2vw,16px)] truncate">
            <strong className="font-bold">{locale === 'az' ? 'Müddət:' : 'Длительность:'}</strong> <span className="font-medium">{data?.duration || "0"} {locale === 'az' ? 'ay' : 'месяцев'}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-6 w-full min-w-0">
        <div
          className="relative bg-[#fef7eb]/60 border border-jsyellow rounded-xl sm:rounded-2xl lg:rounded-[32px] p-3 sm:p-4 lg:p-6 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg w-full min-w-0 min-h-[200px] overflow-hidden break-words"
        >
          {data?.imageUrl && (
            <Image
              src={buildImageUrl(data.imageUrl)}
              alt={title || "Course"}
              title={title || undefined}
              fill
              priority
              quality={85}
              placeholder="blur"
              blurDataURL={BLUR_PLACEHOLDER_YELLOW}
              className="object-cover rounded-xl sm:rounded-2xl lg:rounded-[32px] opacity-5"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 70vw, 800px"
              fetchPriority="high"
              decoding="async"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-white/20 rounded-xl sm:rounded-2xl lg:rounded-[32px]" />
          <div className="relative z-10 w-full overflow-hidden">
            <LazyHtmlContent
              html={deferEmbedsInHtml(description)}
              className="prose prose-xs sm:prose-sm lg:prose-base max-w-none w-full break-words text-[clamp(14px,1.35vw,18px)] font-normal leading-relaxed text-jsblack/90 [&_p]:font-normal [&_p]:!whitespace-normal [&_li]:font-normal [&_strong]:font-semibold [&_*]:!max-w-full [&_*]:!whitespace-normal [@media(min-width:2500px)]:!text-2xl [@media(min-width:3500px)]:!text-3xl"
              skipClean
            />
          </div>
        </div>

        <div className="w-full min-w-0">
          <CourseContent title={t("courseModules")} locale={locale} modules={data.modules} />
          
          {tags && tags.length > 0 && (
            <div className="mt-8 relative -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 overflow-hidden max-w-full min-w-0">
              <div className="scrolling-tags flex w-max gap-3" style={{ animationDuration: `${tags.length * 2}s` }}>
                {[...tags, ...tags].map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-5 py-2 rounded-full text-sm font-semibold bg-[#fef7eb] text-jsblack border border-jsyellow/40 transition-all hover:bg-jsyellow/20 hover:scale-105 [@media(min-width:2500px)]:text-xl whitespace-nowrap"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
