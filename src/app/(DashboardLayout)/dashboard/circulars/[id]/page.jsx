import CircularForm from "@/components/dashboard/CircularForm";

export const metadata = { title: "Edit Govt Circular · Admin" };

// Edit Govt Circular (design 34).
export default async function EditCircularPage(props) {
  const params = await props.params;
  return <CircularForm id={params.id} />;
}
