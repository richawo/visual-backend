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
  components: AnalyzedComponent[];
  componentCalls: ComponentCall[];
  errors: string[];
}

// UI Component that uses Convex hooks
export interface AnalyzedComponent {
  name: string;
  filePath: string;
  lineNumber: number;
  type: "component"; // React component
}

// A hook call from a component to a Convex function
export interface ComponentCall {
  componentName: string;
  componentFile: string;
  hookType: "useQuery" | "useMutation" | "useAction";
  apiReference: string; // e.g., "api.users.get"
  lineNumber: number;
}
