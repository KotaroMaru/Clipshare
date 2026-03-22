import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface Props {
  onToast: (msg: string) => void;
}

function isUrl(text: string): boolean {
  return text.startsWith('http://') || text.startsWith('https://');
}

export default function InputArea({ onToast }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSending(true);
    const type = isUrl(trimmed) ? 'url' : 'text';
    const { error } = await supabase.from('items').insert({ type, content: trimmed });
    if (error) {
      onToast('送信に失敗しました');
      console.error(error);
    } else {
      setText('');
    }
    setSending(false);
  }

  async function handleClipboard() {
    if (!navigator.clipboard?.read) {
      onToast('このブラウザはClipboard APIに対応していません');
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        for (const mimeType of item.types) {
          if (mimeType.startsWith('image/')) {
            const blob = await item.getType(mimeType);
            const ext = mimeType.split('/')[1] ?? 'png';
            const fileName = `clipboard-image.${ext}`;
            const path = `files/${crypto.randomUUID()}-${fileName}`;
            const { error: uploadError } = await supabase.storage
              .from('files')
              .upload(path, blob, { contentType: mimeType });
            if (uploadError) {
              onToast('画像アップロードに失敗しました');
              console.error(uploadError);
              return;
            }
            const { data: urlData } = supabase.storage.from('files').getPublicUrl(path);
            const { error } = await supabase.from('items').insert({
              type: 'image',
              file_url: urlData.publicUrl,
              file_name: fileName,
              file_size: blob.size,
            });
            if (error) {
              onToast('送信に失敗しました');
              console.error(error);
            } else {
              onToast('画像を送信しました');
            }
            return;
          }
          if (mimeType === 'text/plain') {
            const blob = await item.getType(mimeType);
            const content = await blob.text();
            const trimmed = content.trim();
            if (!trimmed) continue;
            const type = isUrl(trimmed) ? 'url' : 'text';
            const { error } = await supabase.from('items').insert({ type, content: trimmed });
            if (error) {
              onToast('送信に失敗しました');
              console.error(error);
            } else {
              onToast('クリップボードから送信しました');
            }
            return;
          }
        }
      }
      onToast('クリップボードにテキストまたは画像がありません');
    } catch (err) {
      onToast('クリップボードへのアクセスが拒否されました');
      console.error(err);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        className="w-full rounded-lg border border-gray-200 p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
        rows={3}
        placeholder="テキストまたは URL を入力..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
        }}
      />
      <div className="flex gap-2">
        <button
          onClick={handleSubmit}
          disabled={sending || !text.trim()}
          className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors"
        >
          送信
        </button>
        <button
          onClick={handleClipboard}
          className="flex-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100 text-gray-700 text-sm font-medium py-2 px-4 rounded-lg transition-colors"
        >
          クリップボードから送信
        </button>
      </div>
    </div>
  );
}
