export type MaterialPage<T> = {
  data: T[];
  meta: { page: number; total_pages: number };
};

export function getNextMaterialPage(lastPage: Pick<MaterialPage<unknown>, "meta">) {
  return lastPage.meta.page < lastPage.meta.total_pages
    ? lastPage.meta.page + 1
    : undefined;
}

export function flattenMaterialPages<T>(
  pages: readonly Pick<MaterialPage<T>, "data">[] | undefined,
) {
  return pages?.flatMap((page) => page.data) ?? [];
}
