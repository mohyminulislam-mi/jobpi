import { NextRequest, NextResponse } from "next/server";
import { bumpPost } from "@/lib/db";

/** React to a post. Body (optional): { undo: true } to remove the reaction. */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json().catch(() => ({}));
  const post = await bumpPost(params.id, "reactions", body?.undo ? -1 : 1);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  return NextResponse.json({ success: true, reactions: post.reactions });
}
