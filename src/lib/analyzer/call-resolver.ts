import { SourceFile, Node, SyntaxKind } from "ts-morph";
import { FunctionCall, AnalyzedFunction } from "./types";

/**
 * Find all function calls (ctx.runQuery, ctx.runMutation, ctx.runAction, ctx.scheduler)
 * within the analyzed functions
 */
export function findFunctionCalls(
  sourceFile: SourceFile,
  filePath: string,
  functions: AnalyzedFunction[]
): FunctionCall[] {
  const calls: FunctionCall[] = [];

  // Create a map of line ranges for each function
  const functionRanges = functions.map((fn) => ({
    name: fn.name,
    startLine: fn.lineNumber,
    endLine: getEndLine(sourceFile, fn.lineNumber),
  }));

  // Find all call expressions in the file
  sourceFile.forEachDescendant((node) => {
    if (Node.isCallExpression(node)) {
      const expression = node.getExpression();
      const lineNumber = node.getStartLineNumber();

      // Find which function this call belongs to
      const parentFunction = functionRanges.find(
        (range) => lineNumber >= range.startLine && lineNumber <= range.endLine
      );

      if (!parentFunction) return;

      // Check for ctx.runQuery, ctx.runMutation, ctx.runAction
      if (Node.isPropertyAccessExpression(expression)) {
        const objectText = expression.getExpression().getText();
        const methodName = expression.getName();

        // ctx.runQuery(api.xxx.yyy, args) or ctx.runMutation(...)
        if (
          objectText === "ctx" &&
          ["runQuery", "runMutation", "runAction"].includes(methodName)
        ) {
          const args = node.getArguments();
          if (args.length > 0) {
            const targetRef = args[0].getText();
            calls.push({
              from: parentFunction.name,
              to: targetRef,
              type: methodName as "runQuery" | "runMutation" | "runAction",
              filePath,
              lineNumber,
            });
          }
        }

        // ctx.scheduler.runAfter(delay, internal.xxx.yyy, args)
        if (objectText === "ctx.scheduler" && methodName === "runAfter") {
          const args = node.getArguments();
          if (args.length >= 2) {
            const targetRef = args[1].getText();
            calls.push({
              from: parentFunction.name,
              to: targetRef,
              type: "scheduler",
              filePath,
              lineNumber,
            });
          }
        }

        // ctx.scheduler.runAt(timestamp, internal.xxx.yyy, args)
        if (objectText === "ctx.scheduler" && methodName === "runAt") {
          const args = node.getArguments();
          if (args.length >= 2) {
            const targetRef = args[1].getText();
            calls.push({
              from: parentFunction.name,
              to: targetRef,
              type: "scheduler",
              filePath,
              lineNumber,
            });
          }
        }
      }

      // Check for nested property access: ctx.scheduler.runAfter
      if (Node.isPropertyAccessExpression(expression)) {
        const fullText = expression.getText();

        if (
          fullText === "ctx.scheduler.runAfter" ||
          fullText === "ctx.scheduler.runAt"
        ) {
          const args = node.getArguments();
          if (args.length >= 2) {
            const targetRef = args[1].getText();
            calls.push({
              from: parentFunction.name,
              to: targetRef,
              type: "scheduler",
              filePath,
              lineNumber,
            });
          }
        }
      }
    }
  });

  return calls;
}

/**
 * Get the end line of a function definition
 */
function getEndLine(sourceFile: SourceFile, startLine: number): number {
  // Find the node at the start line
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

    // Found the end of the function
    if (started && braceCount === 0) {
      return i + 1;
    }
  }

  return lines.length;
}

/**
 * Resolve a function reference (e.g., "api.users.get" or "internal.notifications.create")
 * to a normalized function identifier
 */
export function resolveFunctionReference(ref: string): {
  module: string;
  functionName: string;
  isInternal: boolean;
} | null {
  // Match patterns like:
  // - api.users.get
  // - internal.notifications.create
  // - api.posts.listPublished

  const apiMatch = ref.match(/^api\.(\w+)\.(\w+)$/);
  if (apiMatch) {
    return {
      module: apiMatch[1],
      functionName: apiMatch[2],
      isInternal: false,
    };
  }

  const internalMatch = ref.match(/^internal\.(\w+)\.(\w+)$/);
  if (internalMatch) {
    return {
      module: internalMatch[1],
      functionName: internalMatch[2],
      isInternal: true,
    };
  }

  return null;
}
