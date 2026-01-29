import { SourceFile } from "ts-morph";

/**
 * Get the end line of a function definition by counting braces
 */
export function getEndLine(sourceFile: SourceFile, startLine: number): number {
  const text = sourceFile.getFullText();
  const lines = text.split("\n");

  let braceCount = 0;
  let started = false;

  for (let i = startLine - 1; i < lines.length; i++) {
    const line = lines[i];

    for (const char of line) {
      if (char === "{" || char === "(") {
        braceCount++;
        started = true;
      } else if (char === "}" || char === ")") {
        braceCount--;
      }
    }

    if (started && braceCount === 0) {
      return i + 1;
    }
  }

  return lines.length;
}
