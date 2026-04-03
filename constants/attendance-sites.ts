/** Static site list; coordinates are approximate for distance display. */
export type AttendanceSiteBase = {
  id: string;
  name: string;
  address: string;
  /** Fallback distance (m) when device position is unavailable */
  distance: number;
  latitude: number;
  longitude: number;
};

export const ATTENDANCE_BASE_SITES: AttendanceSiteBase[] = [
  {
    id: "1",
    name: "選択なし",
    address: "品川区大井1-2-3",
    distance: 120,
    latitude: 35.605,
    longitude: 139.734,
  },
  {
    id: "2",
    name: "A邸 内装工事",
    address: "品川区大井1-2-3",
    distance: 120,
    latitude: 35.606,
    longitude: 139.735,
  },
  {
    id: "3",
    name: "B邸 外装工事",
    address: "渋谷区代々木2-5-8",
    distance: 85,
    latitude: 35.684,
    longitude: 139.702,
  },
  {
    id: "4",
    name: "C邸 リフォーム",
    address: "新宿区西新宿1-1-1",
    distance: 150,
    latitude: 35.689,
    longitude: 139.692,
  },
];
