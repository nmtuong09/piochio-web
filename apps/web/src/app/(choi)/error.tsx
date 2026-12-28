"use client";

import { ErrorView } from "@/app/_shell/error-view";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main>
      <ErrorView retry={retry} />
    </main>
  );
}
