"use client";
import GlossaryForm from "@/components/views/dashboard/glossary/glossary-form";
import api from "@/utils/api/axios";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { Role } from "@/types/enums";

interface GlossaryFormInputs {
  term: {
    az: string;
    ru: string;
  };
  definition: {
    az: string;
    ru: string;
  };
  slug: {
    az: string;
    ru: string;
  };
  categoryId?: string | null;
  relatedTerms: string[];
  published: boolean;
}

export default function EditGlossaryTermPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAuthor = session?.user?.role === Role.AUTHOR;
  const [isLoading, setIsLoading] = useState(true);
  const [originalData, setOriginalData] = useState<GlossaryFormInputs | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GlossaryFormInputs>();

  useEffect(() => {
    register("relatedTerms");
    register("categoryId");
    register("definition.az", { required: "Tərif (AZ) tələb olunur" });
    register("definition.ru", { required: "Определение (RU) обязательно" });
    register("published");
  }, [register]);

  useEffect(() => {
    const fetchTerm = async () => {
      try {
        const { data } = await api.get(`/glossary/${params.id}`);
        
        // Author üçün yalnız öz terminlərini editləyə bilər (backend-də də kontrol olunur)
        // Əgər backend-dən error gəlsə, burada catch-də tutulacaq
        const categoryId = data.categoryId || data.category?.id || null;
        setOriginalData({ ...data, categoryId });
        reset({
          term: data.term,
          definition: data.definition,
          slug: data.slug,
          categoryId,
          relatedTerms: data.relatedTerms || [],
          published: data.published || false,
        });
      } catch (error: any) {
        console.error("Termin məlumatlarını yükləmə xətası:", error);
        // Backend-dən gələn xəta mesajını göstər
        const errorMessage = error.response?.data?.message || "Termin məlumatları yüklənə bilmədi";
        toast.error(errorMessage);
        router.push("/dashboard/glossary");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTerm();
  }, [params.id, reset, router]);

  const onSubmit = async (formData: GlossaryFormInputs) => {
    try {
      const changedData = getChangedFields(originalData, formData);

    
      if (Object.keys(changedData).length === 0) {
        toast.info("Heç bir dəyişiklik edilmədi");
        router.push("/dashboard/glossary");
        return;
      }

      const response = await api.patch(`/glossary/${params.id}`, changedData);

      if (response.status === 200) {
        if ("categoryId" in changedData &&
            (response.data.categoryId ?? response.data.category?.id ?? null) !== changedData.categoryId) {
          toast.error("Kateqoriya yadda saxlanılmadı. Yenidən cəhd edin.");
          return;
        }
        toast.success("Termin uğurla yeniləndi");
        router.push("/dashboard/glossary");
        router.refresh();
      }
    } catch (error: any) {
      console.error("Yeniləmə xətası:", error);
      toast.error(
        error.response?.data?.message || "Xəta baş verdi. Yenidən cəhd edin"
      );
    }
  };

  const getChangedFields = (
    original: any,
    updated: any
  ): Partial<GlossaryFormInputs> => {
    if (!original) return updated;

    const changes: Partial<GlossaryFormInputs> = {};

    // Compare term fields
    if (
      original.term?.az !== updated.term?.az ||
      original.term?.ru !== updated.term?.ru
    ) {
      changes.term = { ...updated.term };
    }

    if (
      original.definition?.az !== updated.definition?.az ||
      original.definition?.ru !== updated.definition?.ru
    ) {
      changes.definition = { ...updated.definition };
    }

    if (
      original.slug?.az !== updated.slug?.az ||
      original.slug?.ru !== updated.slug?.ru
    ) {
      changes.slug = { ...updated.slug };
    }

    if (updated.categoryId !== undefined && original.categoryId !== updated.categoryId) {
      changes.categoryId = updated.categoryId;
    }

    if (original.published !== updated.published) {
      changes.published = updated.published;
    }

    if (
      JSON.stringify(original.relatedTerms) !==
      JSON.stringify(updated.relatedTerms)
    ) {
      changes.relatedTerms = [...updated.relatedTerms];
    }

    return changes;
  };

  if (isLoading) {
    return (
      <div className="p-6 min-h-screen w-full flex items-center justify-center">
        <p>Yüklənir...</p>
      </div>
    );
  }

  return (
    <GlossaryForm
      mode="edit"
      initialValues={originalData}
      onSubmit={onSubmit}
      register={register}
      errors={errors}
      isSubmitting={isSubmitting}
      handleSubmit={handleSubmit}
      router={router}
      setValue={setValue}
      getValues={getValues}
      watch={watch}
      isAuthor={isAuthor}
    />
  );
}
