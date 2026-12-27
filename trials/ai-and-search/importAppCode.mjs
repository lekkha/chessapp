import { registerHooks } from "node:module";

const SOURCE_FOLDER = new URL("../../src/", import.meta.url);

/** Lets Node load the app's own files, which leave out ".ts" and use "@/" for the src folder. */
export function importAppCode(path) {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const isAppImport = context.parentURL?.startsWith(SOURCE_FOLDER.href);
      if (isAppImport && specifier.startsWith("@/")) {
        return nextResolve(new URL(`${specifier.slice(2)}.ts`, SOURCE_FOLDER).href, context);
      }
      if (isAppImport && specifier.startsWith("./")) {
        return nextResolve(`${specifier}.ts`, context);
      }
      return nextResolve(specifier, context);
    },
  });
  return import(new URL(path, SOURCE_FOLDER).href);
}
