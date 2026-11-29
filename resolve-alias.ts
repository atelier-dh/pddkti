import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");

interface TsConfig {
  compilerOptions?: {
    paths?: Record<string, string[]>;
  };
}

/** Load tsconfig.json */
const tsconfigPath = path.join(ROOT, "tsconfig.json");
const tsconfig: TsConfig = JSON.parse(fs.readFileSync(tsconfigPath, "utf8"));
const paths = tsconfig.compilerOptions?.paths || {};

function resolveAlias(importPath: string, filePath: string): string | null {
  for (const alias in paths) {
    const aliasBase = alias.replace("/*", "");

    if (!importPath.startsWith(aliasBase)) continue;

    const target = paths[alias]![0]!.replace(/\/*\.ts|src\/|\*/g, "");

    const filePathSplitted = filePath.replace(ROOT, "").split(/\/|\\/);
    const buildType = filePathSplitted[2]!;

    const remainder = importPath.substring(aliasBase.length);
    const resolved = path.join(DIST_DIR, buildType, target, remainder);

    return resolved;
  }
  return null;
}

function rewriteFile(filePath: string) {
  const stat = fs.statSync(filePath);
  if (stat.isDirectory()) return;

  const content = fs.readFileSync(filePath, "utf8");
  const newContent = content.replace(
    /(from\s+['"]([^'"]+)['"])|require\(\s*['"]([^'"]+)['"]\s*\)/g,
    (match, fromGroup, fromPath, requirePath) => {
      const importPath = fromPath || requirePath;
      if (!importPath || !importPath.startsWith("@")) return match;

      const resolvedFile = resolveAlias(importPath, filePath);
      if (!resolvedFile) return match;

      const candidates: string[] = [];

      // If the resolved file already has an extension, check it first
      if (path.extname(resolvedFile)) {
        candidates.push(resolvedFile);
      } else {
        // Common runtime/module extensions
        candidates.push(
          resolvedFile + ".js",
          resolvedFile + ".cjs",
          resolvedFile + ".mjs",
        );
        // Type declarations and sources that might be present
        candidates.push(resolvedFile + ".d.ts", resolvedFile + ".ts");
        // Source maps and other artifacts
        candidates.push(resolvedFile + ".js.map", resolvedFile + ".map");
        // index fallbacks
        candidates.push(
          path.join(resolvedFile, "index.js"),
          path.join(resolvedFile, "index.cjs"),
          path.join(resolvedFile, "index.mjs"),
          path.join(resolvedFile, "index.d.ts"),
        );
      }

      // Pick the first existing candidate, otherwise default to .js (keeps previous behavior)
      let picked = candidates.find((p) => fs.existsSync(p));
      if (!picked) {
        picked = resolvedFile.endsWith(".js")
          ? resolvedFile
          : resolvedFile + ".js";
      }

      const relative = path
        .relative(path.dirname(filePath), picked)
        .replace(/\\/g, "/");

      const finalPath = relative.startsWith(".") ? relative : "./" + relative;

      if (fromGroup) {
        return `from "${finalPath}"`;
      } else {
        return `require("${finalPath}")`;
      }
    },
  );

  if (newContent !== content) {
    fs.writeFileSync(filePath, newContent, "utf8");
    console.log(
      `\x1b[2;33m[\x1b[0;33mALIAS\x1b[2;33m]\x1b[0;36m Resolve\x1b[0;1;2;30m: \x1b[0;3;34m${path.relative(ROOT, filePath).replace(/\\/g, "\x1b[0;34m/\x1b[0;3;34m")}\x1b[0m`,
    );
  } else {
    console.log(
      `\x1b[2;33m[\x1b[0;33mALIAS\x1b[2;33m]\x1b[0;32m Skiping\x1b[0;1;2;30m: \x1b[0;3;35m${path.relative(ROOT, filePath).replace(/\\/g, "\x1b[0;35m/\x1b[0;3;35m")}\x1b[0m`,
    );
  }
}

function walk(dir: string): void {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      rewriteFile(full);
    }
  }
}

walk(DIST_DIR);
