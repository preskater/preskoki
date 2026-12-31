import { Suspense } from "react";
import Link from "next/link";
import { TableClient } from "@/components/TableClient";

function TableLoading() {
  return (
    <div className="app-shell">
      <header className="table-header">
        <Link href="/" className="brand" aria-label="PreskOki home">
          <span className="brand-mark">P</span>
          <span className="brand-word">
            Presk<span>Oki</span>
          </span>
        </Link>
      </header>
      <div className="loading-screen">
        <div className="spinner" />
        <p>Warming up the table…</p>
      </div>
    </div>
  );
}

async function TableLoader({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <TableClient code={code.toUpperCase()} />;
}

export default function TablePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense fallback={<TableLoading />}>
      <TableLoader params={params} />
    </Suspense>
  );
}
