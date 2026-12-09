import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { createPost, listPosts } from "@/lib/db";

/** Feed. Query: hashtag?, author?, page? → Page<PostWithAuthor>. */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  return NextResponse.json(
    await listPosts({
      hashtag: sp.get("hashtag") ?? undefined,
      authorId: sp.get("author") ?? undefined,
      page: Number(sp.get("page")) || 1,
    })
  );
}

/** New post. Body: { content }. Hashtags are read from the text. */
export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  try {
    const { content } = await request.json();
    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }
    const post = await createPost({ authorId: session.id, content: content.trim() });
    return NextResponse.json(post, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}
