/** A green label saying an order is paid: not a button, nothing to press. */
export function PaidLabel({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700 bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-900">
      ✅ {text}
    </span>
  );
}
