export type PostedMediaAsset = {
  id: string;
  uri: string;
  type: "image" | "video";
  /** Byte size when known (from picker or resolved file info). */
  fileSize?: number;
};

/** One submission shown in the 写真一覧 feed */
export type MediaPostRecord = {
  id: string;
  siteId: string;
  siteLabel: string;
  assets: PostedMediaAsset[];
  comment: string;
  createdAt: number;
  authorName: string;
};
