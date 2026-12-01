/** Load public reference code only; the browser shares the module, never queries. */
export const loadNameCatalogue = () => import("@/data/names");
