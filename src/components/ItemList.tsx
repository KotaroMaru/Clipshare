import type { Item } from '../types';
import ItemCard from './ItemCard';

interface Props {
  items: Item[];
  onToast: (msg: string) => void;
}

export default function ItemList({ items, onToast }: Props) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 dark:text-gray-500 gap-3">
        <span className="text-5xl">📋</span>
        <p className="text-sm">アイテムがありません</p>
        <p className="text-xs">テキスト・URL を入力するか、ファイルをドロップしてください</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} onToast={onToast} />
      ))}
    </div>
  );
}
