export function parsePageRange(input: string, total: number): number[] {
  const pages: number[] = [];
  for (const part of input.split(',').map((p) => p.trim()).filter(Boolean)) {
    const range = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const start = Number(range[1]); const end = Number(range[2]);
      const step = start <= end ? 1 : -1;
      for (let page = start; step > 0 ? page <= end : page >= end; page += step) {
        if (page >= 1 && page <= total && !pages.includes(page)) pages.push(page);
      }
    } else {
      const page = Number(part);
      if (Number.isInteger(page) && page >= 1 && page <= total && !pages.includes(page)) pages.push(page);
    }
  }
  return pages;
}
export function bookletOrder(total: number): (number | null)[] {
  const padded = Math.ceil(total / 4) * 4;
  const order: (number | null)[] = [];
  for (let i = 0; i < padded / 2; i += 2) {
    order.push(padded - i <= total ? padded - i : null, i + 1 <= total ? i + 1 : null);
    order.push(i + 2 <= total ? i + 2 : null, padded - i - 1 <= total ? padded - i - 1 : null);
  }
  return order;
}
