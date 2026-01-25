import { NextRequest, NextResponse } from "next/server";
import { analyzeConvexProject, getAnalysisSummary, FileEntry } from "@/lib/analyzer";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const files: FileEntry[] = body.files;

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      );
    }

    // Run the analysis
    const result = analyzeConvexProject(files);
    const summary = getAnalysisSummary(result);

    // Debug logging
    console.log("=== ANALYSIS DEBUG ===");
    console.log("Files analyzed:", files.map(f => f.path));
    console.log("Functions found:", result.functions.length);
    console.log("Calls found:", result.calls.length);
    console.log("Calls:", JSON.stringify(result.calls, null, 2));
    console.log("Errors:", result.errors);
    console.log("======================");

    return NextResponse.json({
      success: true,
      result,
      summary,
    });
  } catch (error) {
    console.error("Analysis error:", error);
    return NextResponse.json(
      {
        error: "Analysis failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
