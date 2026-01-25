import { Project } from "ts-morph";
import { findConvexFunctions } from "./function-finder";
import { findFunctionCalls } from "./call-resolver";
import { findDbOperations } from "./db-detector";
import { parseFrontendFiles } from "./frontend-parser";
import { FileEntry, AnalysisResult } from "./types";

/**
 * Analyze a collection of TypeScript files from a Convex backend
 * Also parses frontend files to find useQuery/useMutation/useAction calls
 */
export function analyzeConvexProject(files: FileEntry[]): AnalysisResult {
  const result: AnalysisResult = {
    functions: [],
    calls: [],
    dbOperations: [],
    components: [],
    componentCalls: [],
    errors: [],
  };

  // Create a ts-morph project with in-memory file system
  const project = new Project({
    useInMemoryFileSystem: true,
    compilerOptions: {
      target: 99, // ESNext
      module: 99, // ESNext
      strict: true,
      esModuleInterop: true,
      skipLibCheck: true,
      allowJs: true,
    },
  });

  // Add all files to the project
  for (const file of files) {
    // Normalize the path to just the convex-relative part
    const normalizedPath = normalizeFilePath(file.path);

    // Skip _generated files
    if (normalizedPath.includes("_generated")) {
      continue;
    }

    try {
      project.createSourceFile(normalizedPath, file.content);
    } catch (error) {
      result.errors.push(
        `Failed to parse ${normalizedPath}: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // Analyze each source file in the convex folder
  for (const sourceFile of project.getSourceFiles()) {
    const filePath = sourceFile.getFilePath();

    try {
      // Find all Convex function exports
      const functions = findConvexFunctions(sourceFile, filePath);
      result.functions.push(...functions);

      // Find function calls within these functions
      const calls = findFunctionCalls(sourceFile, filePath, functions);
      result.calls.push(...calls);

      // Find database operations
      const dbOps = findDbOperations(sourceFile, filePath, functions);
      result.dbOperations.push(...dbOps);
    } catch (error) {
      result.errors.push(
        `Error analyzing ${filePath}: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // Parse frontend files to find UI -> Backend connections
  try {
    const frontendResult = parseFrontendFiles(project, files);
    result.components.push(...frontendResult.components);
    result.componentCalls.push(...frontendResult.componentCalls);
  } catch (error) {
    result.errors.push(
      `Error parsing frontend files: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }

  return result;
}

/**
 * Normalize file paths to a consistent format
 * e.g., "sample-app/convex/users.ts" -> "convex/users.ts"
 */
function normalizeFilePath(path: string): string {
  // Find the convex folder in the path
  const convexIndex = path.indexOf("convex/");
  if (convexIndex !== -1) {
    return path.slice(convexIndex);
  }

  // If path starts with convex, return as-is
  if (path.startsWith("convex/")) {
    return path;
  }

  // Otherwise, just return the path
  return path;
}

/**
 * Get a summary of the analysis result
 */
export function getAnalysisSummary(result: AnalysisResult): {
  totalFunctions: number;
  byType: Record<string, number>;
  totalCalls: number;
  totalDbOperations: number;
  totalComponents: number;
  totalComponentCalls: number;
  files: string[];
} {
  const byType: Record<string, number> = {};
  const files = new Set<string>();

  for (const fn of result.functions) {
    byType[fn.type] = (byType[fn.type] || 0) + 1;
    files.add(fn.filePath);
  }

  return {
    totalFunctions: result.functions.length,
    byType,
    totalCalls: result.calls.length,
    totalDbOperations: result.dbOperations.length,
    totalComponents: result.components?.length || 0,
    totalComponentCalls: result.componentCalls?.length || 0,
    files: Array.from(files),
  };
}

// Re-export types
export * from "./types";
