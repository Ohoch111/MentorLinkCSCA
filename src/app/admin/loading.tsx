import { PageSkeleton } from "@/components/PageSkeleton";

export default function AdminLoading() {
  return <PageSkeleton maxWidth="max-w-5xl" cards={2} withTable />;
}
