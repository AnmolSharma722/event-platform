import { useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { api, fileForm } from '../api/client';
import { useToast } from '../context/ToastContext';

// Uploads the file immediately and gives the parent { url, publicId }.
export default function ImageUpload({ label, url, onChange, className = 'h-32' }) {
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // allow choosing the same file again
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast('Image must be 5 MB or smaller', 'error');

    setUploading(true);
    try {
      onChange(await api.post('/uploads', fileForm(file)));
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <p className="mb-1 text-sm font-medium">{label}</p>
      <label className={`relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-300 ${className}`}>
        {url && <img src={url} alt="" className="absolute inset-0 size-full object-contain" />}
        {uploading && <Loader2 className="relative size-6 animate-spin text-indigo-600" />}
        {!uploading && !url && (
          <span className="flex flex-col items-center gap-1 text-xs text-slate-500">
            <ImagePlus className="size-5" /> Upload image
          </span>
        )}
        <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="sr-only" onChange={handleFile} aria-label={label} />
      </label>
      {url && (
        <button type="button" className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs text-red-600" onClick={() => onChange(null)}>
          <Trash2 className="size-3" /> Remove
        </button>
      )}
    </div>
  );
}
