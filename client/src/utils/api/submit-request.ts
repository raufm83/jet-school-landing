import type { RequestFormInputs } from "@/types/request";
import { trackLead } from "@/utils/fbpixel";
import api from "./axios";

export async function submitRequest(form: RequestFormInputs, courseName?: string | null) {
  const { name, number, childAge, childLanguage, website } = form;
  const response = await api.post("/requests", {
    name,
    number,
    childAge,
    childLanguage,
    website,
  });
  // Only a saved request counts. A blocked analytics script must not cause a retry.
  if (response.data?.id) {
    void trackLead({ name, number, childAge, childLanguage, website }, courseName).catch(() => undefined);
  }
  return response;
}
