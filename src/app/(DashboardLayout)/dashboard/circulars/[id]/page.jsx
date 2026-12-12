import CircularForm from "@/components/dashboard/CircularForm";

export const metadata = { title: "Edit Govt Circular · Admin" };

// Edit Govt Circular (design 34).
export default function EditCircularPage({ params }) {
  return <CircularForm id={params.id} />;
}
