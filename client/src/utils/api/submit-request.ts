import type { RequestFormInputs } from "@/types/request";
import { trackLead } from "@/utils/fbpixel";
import api from "./axios";

export async function submitRequest(form: RequestFormInputs, courseName?: string | null) {
  const { name, surname, number, childAge, childLanguage, website } = form;
  const response = await api.post("/requests", {
    name,
    ...(surname && { surname }),
    number,
    childAge,
    childLanguage,
    website,
  });
  // Only a saved request counts. A blocked analytics script must not cause a retry.
  if (response.data?.id) {
    void trackLead(form, courseName).catch(() => undefined);
  }
  return response;
}
