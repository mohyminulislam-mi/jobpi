import BlogAdmin from "@/components/dashboard/BlogAdmin";

export const metadata = { title: "Blog & Pages · Admin" };

// Blog & Pages (design 35): articles, comments, categories. Editor: /dashboard/blogs/post, /edit/[id].
export default async function BlogsPage({ searchParams }) {
  const { tab } = await searchParams;
  return <BlogAdmin tab={tab === "comments" || tab === "categories" ? tab : "posts"} />;
}
