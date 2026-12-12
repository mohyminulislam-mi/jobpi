import BlogAdmin from "@/components/dashboard/BlogAdmin";

export const metadata = { title: "Blog & Pages · Admin" };

// Blog & Pages (design 35): articles, comments, categories. Editor: /dashboard/blogs/post, /edit/[id].
export default function BlogsPage() {
  return <BlogAdmin />;
}
