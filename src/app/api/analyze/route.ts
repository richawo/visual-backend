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
