import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";

const ALLOWED_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".pdf",
  ".ppt",
  ".pptx",
  ".doc",
  ".docx",
  ".png",
  ".jpg",
  ".jpeg",
]);

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(request: Request) {
  const { errorResponse } = await requireApprovedUser(["TRAINER", "TRAINEE", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 25 MB." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Allowed: mp4, webm, pdf, ppt, pptx, doc, docx, png, jpg.",
        },
        { status: 400 }
      );
    }

    const baseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 48);
    const uniqueName = `${Date.now()}-${baseName || "asset"}${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(
      path.join(uploadDir, uniqueName),
      Buffer.from(arrayBuffer)
    );

    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const fileSizeLabel =
      file.size >= 1024 * 1024 ? `${sizeMb} MB` : `${sizeKb} KB`;

    return NextResponse.json(
      {
        url: `/uploads/${uniqueName}`,
        fileName: file.name,
        fileSizeLabel,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload error:", err);
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      return NextResponse.json(
        {
          error:
            "Server storage is read-only in this deployment. Please paste an open-source, Google Drive, or YouTube URL in the URL box instead.",
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Failed to upload file locally. You can paste a direct https://, Google Drive, or YouTube URL instead.",
      },
      { status: 500 }
    );
  }
}
