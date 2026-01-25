import { Project, SourceFile, SyntaxKind, Node, CallExpression } from "ts-morph";
import type { AnalyzedComponent, ComponentCall } from "./types";

/**
 * Parse frontend files to find React components that use Convex hooks
 */
export function parseFrontendFiles(
  project: Project,
  files: { path: string; content: string }[]
): { components: AnalyzedComponent[]; componentCalls: ComponentCall[] } {
  const components: AnalyzedComponent[] = [];
  const componentCalls: ComponentCall[] = [];

  // Filter to only frontend files (not in convex folder)
  const frontendFiles = files.filter(
    (f) =>
      !f.path.includes("/convex/") &&
      !f.path.includes("\\convex\\") &&
      (f.path.endsWith(".tsx") || f.path.endsWith(".jsx"))
  );

  for (const file of frontendFiles) {
    try {
      // Create or get source file
      let sourceFile = project.getSourceFile(file.path);
      if (!sourceFile) {
        sourceFile = project.createSourceFile(file.path, file.content, {
          overwrite: true,
        });
      }

      // Find components and their hook calls
      const result = analyzeSourceFile(sourceFile, file.path);
      components.push(...result.components);
      componentCalls.push(...result.calls);
    } catch (error) {
      console.error(`Error parsing frontend file ${file.path}:`, error);
    }
  }

  return { components, componentCalls };
}

/**
 * Analyze a single source file for components and hook calls
 */
function analyzeSourceFile(
  sourceFile: SourceFile,
  filePath: string
): { components: AnalyzedComponent[]; calls: ComponentCall[] } {
  const components: AnalyzedComponent[] = [];
  const calls: ComponentCall[] = [];
  const componentMap = new Map<string, { name: string; lineNumber: number }>();

  // Find all function declarations and arrow functions that could be components
  // React components are functions that:
  // 1. Start with uppercase letter
  // 2. Return JSX

  // Check function declarations
  sourceFile.getFunctions().forEach((func) => {
    const name = func.getName();
    if (name && isComponentName(name)) {
      const lineNumber = func.getStartLineNumber();
      componentMap.set(name, { name, lineNumber });
      components.push({
        name,
        filePath,
        lineNumber,
        type: "component",
      });
    }
  });

  // Check variable declarations with arrow functions (common pattern)
  sourceFile.getVariableDeclarations().forEach((varDecl) => {
    const name = varDecl.getName();
    if (isComponentName(name)) {
      const initializer = varDecl.getInitializer();
      if (initializer && (initializer.getKind() === SyntaxKind.ArrowFunction || initializer.getKind() === SyntaxKind.FunctionExpression)) {
        const lineNumber = varDecl.getStartLineNumber();
        componentMap.set(name, { name, lineNumber });
        components.push({
          name,
          filePath,
          lineNumber,
          type: "component",
        });
      }
    }
  });

  // Check for default export function components
  const defaultExport = sourceFile.getDefaultExportSymbol();
  if (defaultExport) {
    const declarations = defaultExport.getDeclarations();
    for (const decl of declarations) {
      if (Node.isFunctionDeclaration(decl)) {
        const name = decl.getName() || "default";
        if (!componentMap.has(name)) {
          const lineNumber = decl.getStartLineNumber();
          componentMap.set(name, { name, lineNumber });
          components.push({
            name,
            filePath,
            lineNumber,
            type: "component",
          });
        }
      }
    }
  }

  // Find all useQuery, useMutation, useAction calls
  sourceFile.forEachDescendant((node) => {
    if (Node.isCallExpression(node)) {
      const hookCall = parseHookCall(node, filePath, componentMap);
      if (hookCall) {
        calls.push(hookCall);
      }
    }
  });

  return { components, calls };
}

/**
 * Check if a name looks like a React component (starts with uppercase)
 */
function isComponentName(name: string): boolean {
  return /^[A-Z]/.test(name);
}

/**
 * Parse a potential hook call and extract the API reference
 */
function parseHookCall(
  callExpr: CallExpression,
  filePath: string,
  componentMap: Map<string, { name: string; lineNumber: number }>
): ComponentCall | null {
  const expression = callExpr.getExpression();
  const expressionText = expression.getText();

  // Check if it's a Convex hook call
  const hookMatch = expressionText.match(/^(useQuery|useMutation|useAction)$/);
  if (!hookMatch) {
    return null;
  }

  const hookType = hookMatch[1] as "useQuery" | "useMutation" | "useAction";
  const args = callExpr.getArguments();

  if (args.length === 0) {
    return null;
  }

  // Get the first argument (the API reference)
  const firstArg = args[0];
  const apiReference = firstArg.getText();

  // Check if it looks like an API reference (api.something.something)
  if (!apiReference.match(/^api\.\w+\.\w+/)) {
    return null;
  }

  // Find which component this call is inside
  const componentName = findParentComponent(callExpr, componentMap);
  if (!componentName) {
    return null;
  }

  return {
    componentName,
    componentFile: filePath,
    hookType,
    apiReference,
    lineNumber: callExpr.getStartLineNumber(),
  };
}

/**
 * Find the parent component of a node
 */
function findParentComponent(
  node: Node,
  componentMap: Map<string, { name: string; lineNumber: number }>
): string | null {
  let current: Node | undefined = node;

  while (current) {
    // Check function declarations
    if (Node.isFunctionDeclaration(current)) {
      const name = current.getName();
      if (name && componentMap.has(name)) {
        return name;
      }
    }

    // Check variable declarations (arrow function components)
    if (Node.isVariableDeclaration(current)) {
      const name = current.getName();
      if (componentMap.has(name)) {
        return name;
      }
    }

    // Check arrow functions and function expressions
    if (Node.isArrowFunction(current) || Node.isFunctionExpression(current)) {
      const parent = current.getParent();
      if (parent && Node.isVariableDeclaration(parent)) {
        const name = parent.getName();
        if (componentMap.has(name)) {
          return name;
        }
      }
    }

    current = current.getParent();
  }

  // If we couldn't find a specific component, check if there's only one component in the file
  if (componentMap.size === 1) {
    const firstValue = componentMap.values().next().value;
    return firstValue ? firstValue.name : null;
  }

  return null;
}
