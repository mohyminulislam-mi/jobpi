import { NextResponse } from "next/server";
import { bumpPost } from "@/lib/db";

/** Comment count only for now; comment bodies come with the Social Feed page (Step 4.6). */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const post = await bumpPost(params.id, "comments");
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  return NextResponse.json({ success: true, comments: post.comments });
}
