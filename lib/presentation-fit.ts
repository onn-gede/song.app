export function largestPresentationFont(fits: (size: number) => boolean, maximum = 180) {
  let low = 8,
    high = Math.max(8, Math.floor(maximum)),
    best = 8;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (fits(middle)) {
      best = middle;
      low = middle + 1;
    } else high = middle - 1;
  }
  return best;
}
