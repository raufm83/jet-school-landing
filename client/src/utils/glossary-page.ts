export const GLOSSARY_PAGE_SIZE = 24;
// Keep the API's pagination offset within the signed 32-bit range.
const MAX_PAGE = Math.floor(2_147_483_647 / GLOSSARY_PAGE_SIZE);

export function getGlossaryPage(value?: string) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 && page <= MAX_PAGE ? page : 1;
}
