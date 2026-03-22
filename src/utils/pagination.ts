import { Type, type Static } from "@sinclair/typebox";

export const PaginationQuery = Type.Object({
  cursor: Type.Optional(Type.String({ description: "Cursor for pagination (ISO timestamp)" })),
  limit: Type.Optional(Type.Number({ minimum: 1, maximum: 100, default: 20 })),
});

export type PaginationQuery = Static<typeof PaginationQuery>;

export function buildPaginationResponse<T>(
  items: T[],
  limit: number,
  getCursor: (item: T) => string
) {
  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, limit) : items;
  const nextCursor = hasMore ? getCursor(data[data.length - 1]) : undefined;

  return { data, nextCursor, hasMore };
}
