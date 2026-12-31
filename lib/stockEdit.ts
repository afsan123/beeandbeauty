/** The stock count the product form should send: only one the admin changed. */
export function stockToSave(loaded: number | undefined, entered: number | ''): number | undefined {
  return entered === '' || entered === loaded ? undefined : entered;
}
