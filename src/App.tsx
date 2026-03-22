import { useEffect, useState, useCallback } from 'react';
import { supabase } from './lib/supabase';
import type { Item } from './types';
import InputArea from './components/InputArea';
import ItemList from './components/ItemList';
import DropZone from './components/DropZone';

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [connected, setConnected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  const loadItems = useCallback(async () => {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error(error);
      return;
    }
    setItems(data as Item[]);
  }, []);

  useEffect(() => {
    loadItems();

    const channel = supabase
      .channel('items')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setItems((prev) => [payload.new as Item, ...prev]);
          } else if (payload.eventType === 'DELETE') {
            setItems((prev) => prev.filter((i) => i.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setItems((prev) =>
              prev.map((i) => (i.id === (payload.new as Item).id ? (payload.new as Item) : i)),
            );
          }
        },
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadItems]);

  async function handleDeleteAll() {
    const fileItems = items.filter((i) => i.type === 'file' || i.type === 'image');
    for (const item of fileItems) {
      if (item.file_url) {
        const url = new URL(item.file_url);
        const pathParts = url.pathname.split('/object/public/files/');
        if (pathParts[1]) {
          await supabase.storage.from('files').remove([decodeURIComponent(pathParts[1])]);
        }
      }
    }
    const { error } = await supabase
      .from('items')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) {
      showToast('削除に失敗しました');
      console.error(error);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
            ClipShare
          </h1>
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <span
              className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-400 animate-pulse'}`}
            />
            <span className="text-gray-500 dark:text-gray-400">
              {connected ? '同期中' : '接続中...'}
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 flex flex-col gap-6">
        <InputArea onToast={showToast} />
        <ItemList items={items} onToast={showToast} />
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {items.length} 件のアイテム
          </span>
          {items.length > 0 && (
            <button
              onClick={handleDeleteAll}
              className="text-xs text-red-500 hover:text-red-600 dark:text-red-400 font-medium transition-colors"
            >
              すべて削除
            </button>
          )}
        </div>
      </footer>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 dark:bg-gray-700 text-white text-sm px-4 py-2 rounded-full shadow-lg z-50">
          {toast}
        </div>
      )}

      <DropZone onToast={showToast} />
    </div>
  );
}
