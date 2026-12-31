import { Suspense } from "react";
import { TableClient } from "@/components/TableClient";
import { TableLoading } from "@/components/TableLoading";

async function TableLoader({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <TableClient code={code.toUpperCase()} />;
}

export default function TablePage({
  params,
}: {
  params: Promise<{ lang: string; code: string }>;
}) {
  return (
    <Suspense fallback={<TableLoading />}>
      <TableLoader params={params} />
    </Suspense>
  );
}
