import path from "path";
export const PC_DIR = process.env.PRICE_COMPARE_DIR || path.join(process.cwd(), "data", "price-compare");
export const PRODUCTS_FILE = path.join(PC_DIR, "products.json");
export const LATEST_FILE = path.join(PC_DIR, "latest.json");
export const HISTORY_DIR = path.join(PC_DIR, "history");
