import { Trash2 } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';
import SaveBar from '../../components/SaveBar';
import { Field } from '../../components/ui';
import { useDraft } from '../../hooks/useDraft';

export default function MediaStep({ event, onSubmit, submitLabel }) {
  const initial = {
    banner: event.banner ?? null,
    logo: event.logo ?? null,
    gallery: event.gallery ?? [],
    videoUrl: event.videoUrl ?? '',
  };
  const { draft, change, errors, message, saving, dirty, submit } = useDraft(initial, onSubmit);

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="card grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <ImageUpload label="Event banner (wide image)" url={draft.banner?.url} onChange={(banner) => change({ banner })} className="h-44" />
        </div>
        <ImageUpload label="Event logo" url={draft.logo?.url} onChange={(logo) => change({ logo })} className="h-44" />
      </div>

      <div className="card space-y-4">
        <div>
          <p className="text-sm font-medium">Gallery images ({draft.gallery.length}/12)</p>
          <p className="text-xs text-slate-500">Shown on the page when you add a “Photo Gallery” section.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {draft.gallery.map((image) => (
            <div key={image.url} className="relative">
              <img src={image.url} alt="" className="h-28 w-full rounded-lg object-cover" />
              <button type="button" aria-label="Remove image" className="absolute right-1 top-1 cursor-pointer rounded-md bg-white p-1 text-red-600 shadow"
                onClick={() => change({ gallery: draft.gallery.filter((g) => g.url !== image.url) })}>
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {draft.gallery.length < 12 && (
            <ImageUpload label="Add image" url="" onChange={(image) => image && change({ gallery: [...draft.gallery, image] })} className="h-28" />
          )}
        </div>
        <Field label="Promotional video link" error={errors.videoUrl} hint="YouTube or Vimeo links play on the page">
          <input type="url" value={draft.videoUrl} onChange={(e) => change({ videoUrl: e.target.value })} placeholder="https://youtube.com/watch?v=…" />
        </Field>
      </div>
      <SaveBar saving={saving} dirty={dirty} message={message} label={submitLabel} />
    </form>
  );
}
