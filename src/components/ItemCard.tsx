import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Item } from '../types';

interface Props {
  item: Item;
  onToast: (msg: string) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ItemCard({ item, onToast }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleDelete() {
    if (item.type === 'file' || item.type === 'image') {
      if (item.file_url) {
        const url = new URL(item.file_url);
        const pathParts = url.pathname.split('/object/public/files/');
        if (pathParts[1]) {
          await supabase.storage.from('files').remove([decodeURIComponent(pathParts[1])]);
        }
      }
    }
    const { error } = await supabase.from('items').delete().eq('id', item.id);
    if (error) {
      onToast('削除に失敗しました');
      console.error(error);
    }
  }

  const typeLabel: Record<string, string> = {
    text: 'テキスト',
    url: 'URL',
    file: 'ファイル',
    image: '画像',
  };

  const typeBadge: Record<string, string> = {
    text: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
    url: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300',
    file: 'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300',
    image: 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-300',
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeBadge[item.type]}`}>
          {typeLabel[item.type]}
        </span>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          {new Date(item.created_at).toLocaleString('ja-JP', {
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>

      {item.type === 'text' && (
        <p className="text-sm text-gray-700 dark:text-gray-200 break-all whitespace-pre-wrap leading-relaxed">
          {item.content}
        </p>
      )}

      {item.type === 'url' && (
        <a
          href={item.content ?? '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-blue-500 hover:text-blue-600 dark:text-blue-400 break-all underline"
        >
          {item.content}
        </a>
      )}

      {item.type === 'file' && (
        <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
          <span className="text-lg">📄</span>
          <div className="min-w-0">
            <p className="font-medium truncate">{item.file_name}</p>
            {item.file_size != null && (
              <p className="text-xs text-gray-400">{formatSize(item.file_size)}</p>
            )}
          </div>
        </div>
      )}

      {item.type === 'image' && (
        <div className="flex flex-col gap-2">
          <img
            src={item.file_url ?? ''}
            alt={item.file_name ?? '画像'}
            className="max-h-48 w-auto rounded-lg object-contain border border-gray-100 dark:border-gray-700"
          />
          {item.file_name && (
            <p className="text-xs text-gray-400 truncate">{item.file_name}</p>
          )}
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {(item.type === 'text' || item.type === 'url') && (
          <button
            onClick={() => handleCopy(item.content ?? '')}
            className="text-xs bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 text-gray-700 px-3 py-1.5 rounded-lg transition-colors font-medium"
          >
            {copied ? 'コピーした！' : 'コピー'}
          </button>
        )}
        {item.type === 'url' && (
          <a
            href={item.content ?? '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 dark:text-blue-300 text-blue-600 px-3 py-1.5 rounded-lg transition-colors font-medium"
          >
            開く
          </a>
        )}
        {(item.type === 'file' || item.type === 'image') && (
          <a
            href={item.file_url ?? '#'}
            download={item.file_name ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 text-gray-700 px-3 py-1.5 rounded-lg transition-colors font-medium"
          >
            ダウンロード
          </a>
        )}
        <button
          onClick={handleDelete}
          className="text-xs bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-500 dark:text-red-400 px-3 py-1.5 rounded-lg transition-colors font-medium ml-auto"
        >
          削除
        </button>
      </div>
    </div>
  );
}
