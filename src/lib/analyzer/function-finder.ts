import { SourceFile, Node, SyntaxKind, CallExpression } from "ts-morph";
import { AnalyzedFunction, ConvexFunctionType } from "./types";

// Map of Convex function factory names to our types
const CONVEX_FUNCTION_TYPES: Record<string, ConvexFunctionType> = {
  query: "query",
  mutation: "mutation",
  action: "action",
  internalQuery: "internalQuery",
  internalMutation: "internalMutation",
  internalAction: "internalAction",
  httpAction: "httpAction",
};

/**
 * Find all Convex function exports in a source file
 */
export function findConvexFunctions(
  sourceFile: SourceFile,
  filePath: string
): AnalyzedFunction[] {
  const functions: AnalyzedFunction[] = [];

  // Get all variable declarations that are exported
  const exportedDeclarations = sourceFile.getExportedDeclarations();

  for (const [name, declarations] of exportedDeclarations) {
    for (const declaration of declarations) {
      // Skip if it's the default export of a schema or http router
      if (name === "default") {
        continue;
      }

      // Check if it's a variable declaration
      if (Node.isVariableDeclaration(declaration)) {
        const initializer = declaration.getInitializer();

        if (initializer && Node.isCallExpression(initializer)) {
          const funcType = getConvexFunctionType(initializer);

          if (funcType) {
            const lineNumber = declaration.getStartLineNumber();
            const code = extractFunctionCode(declaration);
            const args = extractArgs(initializer);
            const returns = extractReturnType(initializer);

            functions.push({
              name,
              type: funcType,
              filePath,
              lineNumber,
              code,
              args,
              returns,
            });
          }
        }
      }
    }
  }

  return functions;
}

/**
 * Determine the Convex function type from a call expression
 */
function getConvexFunctionType(
  callExpr: CallExpression
): ConvexFunctionType | null {
  const expression = callExpr.getExpression();
  const text = expression.getText();

  // Direct call: query({ ... })
  if (CONVEX_FUNCTION_TYPES[text]) {
    return CONVEX_FUNCTION_TYPES[text];
  }

  return null;
}

/**
 * Extract the full function code
 */
function extractFunctionCode(node: Node): string {
  // Get the parent variable statement to include 'export const'
  const parent = node.getParent();
  if (parent) {
    const grandparent = parent.getParent();
    if (grandparent && Node.isVariableStatement(grandparent)) {
      return grandparent.getText();
    }
  }
  return node.getText();
}

/**
 * Extract the args validator from a Convex function
 */
function extractArgs(callExpr: CallExpression): string | undefined {
  const args = callExpr.getArguments();
  if (args.length === 0) return undefined;

  const firstArg = args[0];
  if (Node.isObjectLiteralExpression(firstArg)) {
    // Find the 'args' property
    const argsProperty = firstArg.getProperty("args");
    if (argsProperty && Node.isPropertyAssignment(argsProperty)) {
      const initializer = argsProperty.getInitializer();
      if (initializer) {
        return initializer.getText();
      }
    }
  }

  return undefined;
}

/**
 * Try to extract the return type from the handler
 */
function extractReturnType(callExpr: CallExpression): string | undefined {
  const args = callExpr.getArguments();
  if (args.length === 0) return undefined;

  const firstArg = args[0];
  if (Node.isObjectLiteralExpression(firstArg)) {
    const handlerProperty = firstArg.getProperty("handler");
    if (handlerProperty && Node.isPropertyAssignment(handlerProperty)) {
      const handler = handlerProperty.getInitializer();
      if (handler) {
        // Try to get the return type annotation
        if (
          Node.isArrowFunction(handler) ||
          Node.isFunctionExpression(handler)
        ) {
          const returnType = handler.getReturnType();
          const typeText = returnType.getText();
          // Simplify Promise<T> to just T for readability
          if (typeText.startsWith("Promise<") && typeText.endsWith(">")) {
            return typeText.slice(8, -1);
          }
          return typeText;
        }
      }
    }
  }

  return undefined;
}
