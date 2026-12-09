// Edit form for the content of one landing page section.
import { Plus, Trash2 } from 'lucide-react';
import ImageUpload from './ImageUpload';

// The inputs each repeating section needs. Adding a field is one line here.
const ITEM_FIELDS = {
  schedule: [['time', 'Time'], ['title', 'Title'], ['description', 'Description', 'textarea']],
  speakers: [['name', 'Name'], ['role', 'Role / company'], ['photo', 'Photo', 'image']],
  sponsors: [['name', 'Name'], ['website', 'Website (https://…)'], ['logo', 'Logo', 'image']],
  faqs: [['question', 'Question'], ['answer', 'Answer', 'textarea']],
};

function Input({ label, type, value = '', onChange }) {
  if (type === 'image') {
    return <ImageUpload label={label} url={value} onChange={(image) => onChange(image?.url || '')} className="h-20" />;
  }
  const props = { className: 'input', placeholder: label, 'aria-label': label, value, onChange: (e) => onChange(e.target.value) };
  return type === 'textarea' ? <textarea rows={2} {...props} /> : <input {...props} />;
}

export default function SectionEditor({ section, onChange }) {
  const content = section.content || {};
  const setContent = (changes) => onChange({ content: { ...content, ...changes } });
  const itemFields = ITEM_FIELDS[section.type];
  const items = content.items || [];

  return (
    <div className="space-y-3">
      <Input label="Section heading" value={section.title} onChange={(title) => onChange({ title })} />

      {['about', 'custom', 'venue', 'contact'].includes(section.type) && (
        <Input
          type="textarea"
          label={section.type === 'about' ? 'Text (empty = event description)' : 'Text'}
          value={content.text}
          onChange={(text) => setContent({ text })}
        />
      )}
      {['about', 'custom', 'venue'].includes(section.type) && (
        <Input type="image" label="Image" value={content.image} onChange={(image) => setContent({ image })} />
      )}
      {section.type === 'venue' && <Input label="Map link (https://…)" value={content.mapLink} onChange={(mapLink) => setContent({ mapLink })} />}
      {section.type === 'contact' && (
        <>
          <Input label="Email (empty = event contact)" value={content.email} onChange={(email) => setContent({ email })} />
          <Input label="Phone (empty = event contact)" value={content.phone} onChange={(phone) => setContent({ phone })} />
        </>
      )}
      {section.type === 'gallery' && <p className="text-xs text-slate-500">Shows the gallery images from the Media step.</p>}

      {itemFields && (
        <>
          {items.map((item, index) => (
            <div key={index} className="space-y-2 rounded-lg bg-slate-50 p-3">
              {itemFields.map(([key, label, type]) => (
                <Input key={key} label={label} type={type} value={item[key]}
                  onChange={(value) => setContent({ items: items.map((it, i) => (i === index ? { ...it, [key]: value } : it)) })} />
              ))}
              <button type="button" className="inline-flex cursor-pointer items-center gap-1 text-xs text-red-600"
                onClick={() => setContent({ items: items.filter((_, i) => i !== index) })}>
                <Trash2 className="size-3" /> Remove item
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setContent({ items: [...items, {}] })}>
            <Plus className="size-3" /> Add item
          </button>
        </>
      )}
    </div>
  );
}
