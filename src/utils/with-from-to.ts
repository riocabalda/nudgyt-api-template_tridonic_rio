// This will add from and to properties in mongoose paginate v2 result object
export function withFromAndTo(paginatedResult: any) {
  const { paging_counter, limit, current_page, total } =
    paginatedResult;

  const from = paging_counter;
  const to = Math.min(limit * current_page, total);

  return { ...paginatedResult, from, to };
}
