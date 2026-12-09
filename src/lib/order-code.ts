// Order codes are MK- + 6 digits (e.g. MK-483920). Uniqueness is enforced
// by the DB unique constraint; the create route retries on collision.
export function generateOrderCode(): string {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `MK-${n}`;
}
