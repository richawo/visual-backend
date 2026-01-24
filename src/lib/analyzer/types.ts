// Types for the analysis engine

export type ConvexFunctionType =
  | "query"
  | "mutation"
  | "action"
  | "internalQuery"
  | "internalMutation"
  | "internalAction"
  | "httpAction"
  | "helper";

export interface FileEntry {
  path: string;
  content: string;
}

export interface AnalyzedFunction {
  name: string;
  type: ConvexFunctionType;
  filePath: string;
  lineNumber: number;
  code: string;
  args?: string;
  returns?: string;
}

export interface FunctionCall {
  from: string; // Function name that makes the call
  to: string; // Function being called (e.g., "api.users.get" or "internal.notifications.create")
  type: "runQuery" | "runMutation" | "runAction" | "scheduler" | "direct";
  filePath: string;
  lineNumber: number;
}

export interface DbOperation {
  functionName: string;
  operation: "query" | "get" | "insert" | "patch" | "delete" | "replace";
  table?: string;
  filePath: string;
  lineNumber: number;
}

export interface AnalysisResult {
  functions: AnalyzedFunction[];
  calls: FunctionCall[];
  dbOperations: DbOperation[];
  errors: string[];
}
