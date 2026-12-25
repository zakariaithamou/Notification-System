import { NextResponse } from "next/server";

export function handleErrorResponse(error: unknown) {
  if (
    error instanceof SyntaxError ||
    (error instanceof Error &&
      ["ZodError", "ValidationError", "CastError"].includes(error.name))
  )
    return NextResponse.json(
      { success: false, error: "Check the fields and try again." },
      { status: 400 },
    );
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  )
    return NextResponse.json(
      { success: false, error: "A record with these details already exists." },
      { status: 409 },
    );

  // 1. Safely extract the error message from the 'unknown' type
  let errorMessage = "An unexpected error occurred.";
  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === "string") {
    errorMessage = error;
  }

  // Map known error types
  if (errorMessage.includes("VALIDATION_ERROR")) {
    return NextResponse.json(
      { success: false, error: errorMessage.replace("VALIDATION_ERROR: ", "") },
      { status: 400 },
    );
  }

  if (errorMessage.includes("DUPLICATE_ERROR")) {
    return NextResponse.json(
      { success: false, error: errorMessage.replace("DUPLICATE_ERROR: ", "") },
      { status: 409 },
    );
  }
  if (errorMessage.includes("NOT_FOUND_ERROR")) {
    return NextResponse.json(
      { success: false, error: errorMessage.replace("NOT_FOUND_ERROR: ", "") },
      { status: 404 },
    );
  }

  if (errorMessage.includes("UNAUTHORIZED")) {
    return NextResponse.json(
      { success: false, error: errorMessage.replace("UNAUTHORIZED: ", "") },
      { status: 401 },
    );
  }

  // 3. Default catch-all for 500 Server Errors
  return NextResponse.json(
    { success: false, error: "Internal server error." },
    { status: 500 },
  );
}
