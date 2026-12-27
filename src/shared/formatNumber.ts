/** Example: "20,000" */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-GB").format(value);
}
