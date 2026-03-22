import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

interface Props {
  onToast: (msg: string) => void;
}

export default function DropZone({ onToast }: Props) {
  const [active, setActive] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    setActive(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent) => {
    if ((e as DragEvent).relatedTarget === null) {
      setActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    async (e: DragEvent) => {
      e.preventDefault();
      setActive(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      setUploading(true);
      for (const file of files) {
        const path = `files/${crypto.randomUUID()}-${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('files')
          .upload(path, file, { contentType: file.type });
        if (uploadError) {
          onToast(`${file.name} のアップロードに失敗しました`);
          console.error(uploadError);
          continue;
        }
        const { data: urlData } = supabase.storage.from('files').getPublicUrl(path);
        const itemType = file.type.startsWith('image/') ? 'image' : 'file';
        const { error } = await supabase.from('items').insert({
          type: itemType,
          file_url: urlData.publicUrl,
          file_name: file.name,
          file_size: file.size,
        });
        if (error) {
          onToast('送信に失敗しました');
          console.error(error);
        }
      }
      setUploading(false);
    },
    [onToast],
  );

  useEffect(() => {
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [handleDragOver, handleDragLeave, handleDrop]);

  if (!active && !uploading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-500/20 backdrop-blur-sm pointer-events-none">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-10 flex flex-col items-center gap-3">
        {uploading ? (
          <>
            <div className="w-10 h-10 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">アップロード中...</p>
          </>
        ) : (
          <>
            <span className="text-4xl">📂</span>
            <p className="text-gray-700 dark:text-gray-200 font-medium">ここにドロップ</p>
          </>
        )}
      </div>
    </div>
  );
}
