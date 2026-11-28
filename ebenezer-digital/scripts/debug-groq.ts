import { loadProjectEnv } from "./load-project-env";
loadProjectEnv();
const model = process.env.GROQ_TRANSLATE_MODEL || "openai/gpt-oss-20b";
process.env.GROQ_TRANSLATE_MODEL = model;
console.log("model", model);
import { translateTexts } from "../lib/translate";
async function main() {
  const r = await translateTexts({
    texts: ["Leaders push a new climate funding deal before COP talks."],
    src: "en",
    tgt: "fr",
    format: "text",
    providers: ["groq"],
  });
  console.log(JSON.stringify(r, null, 2));
}
main().catch((e) => { console.error(e); process.exit(1); });
