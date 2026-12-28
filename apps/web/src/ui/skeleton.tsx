export function CardSkeletonGrid({ label, count = 6 }: { label: string; count?: number }) {
  return (
    <>
      <p className="sr" role="status">
        {label}
      </p>
      <div className="luoi" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: khung chờ giống hệt nhau
          <div key={i}>
            <div className="xuong" style={{ aspectRatio: "16/10" }} />
            <div className="xuong" style={{ height: 20, marginTop: 14, width: "80%" }} />
            <div className="xuong" style={{ height: 16, marginTop: 10 }} />
          </div>
        ))}
      </div>
    </>
  );
}
