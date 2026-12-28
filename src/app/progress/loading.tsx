import { PageSkeleton } from "@/components/PageSkeleton";

export default function ProgressLoading() {
  return <PageSkeleton maxWidth="max-w-4xl" cards={3} withTable />;
}
