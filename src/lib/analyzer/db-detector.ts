import { SourceFile, Node } from "ts-morph";
import { DbOperation, AnalyzedFunction } from "./types";

type DbOperationType = "query" | "get" | "insert" | "patch" | "delete" | "replace";

const DB_OPERATIONS: DbOperationType[] = [
  "query",
  "get",
  "insert",
  "patch",
  "delete",
  "replace",
];

/**
 * Find all database operations (ctx.db.*) within the analyzed functions
 */
export function findDbOperations(
  sourceFile: SourceFile,
  filePath: string,
  functions: AnalyzedFunction[]
): DbOperation[] {
  const operations: DbOperation[] = [];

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

      // Find which function this operation belongs to
      const parentFunction = functionRanges.find(
        (range) => lineNumber >= range.startLine && lineNumber <= range.endLine
      );

      if (!parentFunction) return;

      // Check for ctx.db.* operations
      if (Node.isPropertyAccessExpression(expression)) {
        const methodName = expression.getName();
        const objectExpr = expression.getExpression();

        // ctx.db.query("tableName")
        // ctx.db.get(id)
        // ctx.db.insert("tableName", data)
        // ctx.db.patch(id, data)
        // ctx.db.delete(id)
        // ctx.db.replace(id, data)

        if (
          Node.isPropertyAccessExpression(objectExpr) &&
          objectExpr.getText() === "ctx.db" &&
          DB_OPERATIONS.includes(methodName as DbOperationType)
        ) {
          const table = extractTableName(node, methodName as DbOperationType);

          operations.push({
            functionName: parentFunction.name,
            operation: methodName as DbOperationType,
            table,
            filePath,
            lineNumber,
          });
        }
      }
    }
  });

  return operations;
}

/**
 * Try to extract the table name from a db operation
 */
function extractTableName(
  node: Node,
  operation: DbOperationType
): string | undefined {
  if (!Node.isCallExpression(node)) return undefined;

  const args = node.getArguments();
  if (args.length === 0) return undefined;

  // For query and insert, the first argument is the table name as a string
  if (operation === "query" || operation === "insert") {
    const firstArg = args[0];
    if (Node.isStringLiteral(firstArg)) {
      return firstArg.getLiteralValue();
    }
  }

  // For get, patch, delete, replace - we'd need to trace the ID back to its source
  // which is more complex. For now, we'll just note the operation exists.

  return undefined;
}

/**
 * Get the end line of a function definition
 */
function getEndLine(sourceFile: SourceFile, startLine: number): number {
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
