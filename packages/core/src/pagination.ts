/** Cursor-based list request (APIs and repositories). */
export type PageParams = {
  cursor?: string;
  limit: number;
};

/** Cursor-based list response metadata. */
export type PageMeta = {
  nextCursor: string | null;
  hasMore: boolean;
};
