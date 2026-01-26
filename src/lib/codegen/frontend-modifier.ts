import { generateOverlayComponent } from "./overlay-template";

interface FileEntry {
  path: string;
  content: string;
}

interface ComponentCall {
  componentName: string;
  componentFile: string;
  hookType: string;
  apiReference: string;
  lineNumber: number;
}

interface ModifyContext {
  componentCalls: ComponentCall[];
  projectId: string;
  visualizerBaseUrl: string;
  nodeIdMap?: Record<string, string>; // apiReference -> nodeId
}

/**
 * Modify frontend files to wrap Convex-connected components with the dev overlay.
 * Returns a new array of files including the overlay component and modified sources.
 */
export function modifyFrontendFiles(
  files: FileEntry[],
  context: ModifyContext
): FileEntry[] {
  const result: FileEntry[] = [];

  // Group component calls by file
  const callsByFile = new Map<string, ComponentCall[]>();
  for (const call of context.componentCalls) {
    const key = call.componentFile;
    if (!callsByFile.has(key)) callsByFile.set(key, []);
    callsByFile.get(key)!.push(call);
  }

  // Group by component within each file
  const componentsByFile = new Map<string, Map<string, ComponentCall[]>>();
  for (const [file, calls] of callsByFile) {
    const byComp = new Map<string, ComponentCall[]>();
    for (const call of calls) {
      if (!byComp.has(call.componentName)) byComp.set(call.componentName, []);
      byComp.get(call.componentName)!.push(call);
    }
    componentsByFile.set(file, byComp);
  }

  // Add the overlay component file
  const overlayContent = generateOverlayComponent(context.visualizerBaseUrl);
  result.push({
    path: "__convex-dev-overlay.tsx",
    content: overlayContent,
  });

  // Process each file
  for (const file of files) {
    const components = componentsByFile.get(file.path);

    if (!components || components.size === 0) {
      result.push(file);
      continue;
    }

    let modified = file.content;

    // Add import at the top (after existing imports)
    const overlayRelativePath = getRelativeImportPath(file.path, "__convex-dev-overlay");
    const importStatement = `// [Visual Backend] Dev overlay import\nimport { ConvexDevOverlay } from "${overlayRelativePath}";\n`;

    // Find a good spot to insert the import — after the last import statement
    const lastImportIndex = findLastImportIndex(modified);
    if (lastImportIndex >= 0) {
      modified = modified.slice(0, lastImportIndex) + importStatement + "\n" + modified.slice(lastImportIndex);
    } else {
      modified = importStatement + "\n" + modified;
    }

    // For each component, wrap its JSX return
    for (const [componentName, calls] of components) {
      const hooksJson = JSON.stringify(
        calls.map((c) => ({
          hookType: c.hookType,
          apiReference: c.apiReference,
          nodeId: context.nodeIdMap?.[c.apiReference],
        }))
      );

      // Find the component's return statement and wrap it
      const returnRegex = new RegExp(
        `(return\\s*\\()([\\s\\S]*?)(\\)\\s*;?\\s*\\n\\s*\\})`,
        "g"
      );

      let match;
      let found = false;

      // Try to find the return inside the component function
      const componentRegex = new RegExp(
        `(?:function\\s+${componentName}|const\\s+${componentName}\\s*=)`,
        "g"
      );
      const compMatch = componentRegex.exec(modified);

      if (compMatch) {
        // Find the return statement after the component declaration
        const searchStart = compMatch.index;
        const searchContent = modified.slice(searchStart);

        match = returnRegex.exec(searchContent);
        if (match) {
          const fullMatch = match[0];
          const before = match[1]; // "return ("
          const jsx = match[2]; // the JSX content
          const after = match[3]; // ");\n}"

          const wrapped =
            `${before}` +
            `\n{/* [Visual Backend] Wrapped with dev overlay */}\n` +
            `<ConvexDevOverlay componentName="${componentName}" hooks={${hooksJson}} projectId="${context.projectId}">\n` +
            jsx +
            `\n</ConvexDevOverlay>\n` +
            `${after}`;

          modified =
            modified.slice(0, searchStart + match.index) +
            wrapped +
            modified.slice(searchStart + match.index + fullMatch.length);

          found = true;
        }
      }

      if (!found) {
        // Add a comment noting we couldn't auto-wrap
        modified += `\n// [Visual Backend] Could not auto-wrap ${componentName} — manual wrapping may be needed\n`;
      }
    }

    result.push({ path: file.path, content: modified });
  }

  return result;
}

/**
 * Find the position right after the last import statement.
 */
function findLastImportIndex(content: string): number {
  const lines = content.split("\n");
  let lastImportLine = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("import ") || line.startsWith("import{")) {
      lastImportLine = i;
    }
    // Stop looking after we hit non-import code (not comments/blank lines)
    if (lastImportLine >= 0 && line && !line.startsWith("import") && !line.startsWith("//") && !line.startsWith("/*") && !line.startsWith("*") && line !== "") {
      break;
    }
  }

  if (lastImportLine < 0) return -1;

  // Find the character offset of the end of the last import line
  let offset = 0;
  for (let i = 0; i <= lastImportLine; i++) {
    offset += lines[i].length + 1; // +1 for newline
  }

  return offset;
}

/**
 * Compute a relative import path from sourceFile to targetModule.
 */
function getRelativeImportPath(sourceFile: string, targetModule: string): string {
  const sourceParts = sourceFile.split("/");
  sourceParts.pop(); // Remove filename

  if (sourceParts.length === 0) {
    return `./${targetModule}`;
  }

  const upCount = sourceParts.length;
  const prefix = "../".repeat(upCount);
  return `${prefix}${targetModule}`;
}
