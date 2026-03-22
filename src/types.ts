export type ItemType = 'text' | 'url' | 'file' | 'image';

export interface Item {
  id: string;
  type: ItemType;
  content: string | null;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  created_at: string;
}
