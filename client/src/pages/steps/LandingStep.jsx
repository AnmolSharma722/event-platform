import { useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import ReorderList from '../../components/ReorderList';
import SectionEditor from '../../components/SectionEditor';
import SaveBar from '../../components/SaveBar';
import LandingPage from '../../components/landing/LandingPage';
import { Field } from '../../components/ui';
import { useDraft } from '../../hooks/useDraft';
import { useAuth } from '../../context/AuthContext';
import { FONTS, SECTION_LABELS, TEMPLATES } from '../../utils/constants';
import { newId } from '../../utils/format';

const COLORS = [['primaryColor', 'Accent'], ['backgroundColor', 'Background'], ['textColor', 'Text']];

export default function LandingStep({ event, onSubmit, submitLabel }) {
  const { organization } = useAuth();
  const { highlights = [], sections = [], theme, template, heading, subheading } = event.landingPage;
  const initial = { template, theme, heading, subheading, highlights, sections };

  // Empty highlight lines are dropped before saving.
  const save = (page) => onSubmit({ ...page, highlights: page.highlights.map((h) => h.trim()).filter(Boolean) });
  const { draft, change, message, saving, dirty, submit } = useDraft(initial, save);
  const [openId, setOpenId] = useState(null);
  const [newType, setNewType] = useState('custom');
  const [tab, setTab] = useState('edit'); // small screens show one pane at a time

  const addSection = () => {
    const section = { id: newId(), type: newType, title: SECTION_LABELS[newType], visible: true, content: {} };
    change({ sections: [...draft.sections, section] });
    setOpenId(section.id);
  };

  const previewEvent = { ...event, organization, landingPage: draft };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex gap-2 lg:hidden">
        {['edit', 'preview'].map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`btn btn-sm flex-1 capitalize ${tab === t ? 'btn-primary' : 'btn-secondary'}`}>{t}</button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[26rem_1fr]">
        <div className={`space-y-4 ${tab === 'edit' ? '' : 'hidden lg:block'}`}>
          <div className="card space-y-3">
            <h2 className="font-semibold">Template and style</h2>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map((t) => (
                <button key={t.id} type="button" title={t.hint} aria-pressed={draft.template === t.id} onClick={() => change({ template: t.id })}
                  className={`cursor-pointer rounded-lg border p-2 text-sm font-medium ${draft.template === t.id ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-300'}`}>
                  {t.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {COLORS.map(([key, label]) => (
                <label key={key} className="text-xs font-medium">
                  {label}
                  <input type="color" value={draft.theme[key]} onChange={(e) => change({ theme: { ...draft.theme, [key]: e.target.value } })}
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-slate-300 bg-white" />
                </label>
              ))}
            </div>
            <Field label="Font">
              <select value={draft.theme.font} onChange={(e) => change({ theme: { ...draft.theme, font: e.target.value } })}>
                {FONTS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </Field>
          </div>

          <div className="card space-y-3">
            <h2 className="font-semibold">Headings and highlights</h2>
            <Field label="Page heading" hint="Empty = event name"><input maxLength={150} value={draft.heading} onChange={(e) => change({ heading: e.target.value })} /></Field>
            <Field label="Sub-heading"><input maxLength={300} value={draft.subheading} onChange={(e) => change({ subheading: e.target.value })} /></Field>
            {draft.highlights.map((text, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" maxLength={200} aria-label={`Highlight ${i + 1}`} value={text}
                  onChange={(e) => change({ highlights: draft.highlights.map((h, j) => (j === i ? e.target.value : h)) })} />
                <button type="button" className="icon-btn" aria-label="Remove highlight" onClick={() => change({ highlights: draft.highlights.filter((_, j) => j !== i) })}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" disabled={draft.highlights.length >= 12} onClick={() => change({ highlights: [...draft.highlights, ''] })}>
              <Plus className="size-3" /> Add highlight
            </button>
          </div>

          <div className="space-y-3">
            <h2 className="font-semibold">Sections</h2>
            <ReorderList
              items={draft.sections}
              onChange={(next) => change({ sections: next })}
              renderTitle={(section) => (
                <button type="button" className="flex w-full cursor-pointer items-center gap-1 text-left" onClick={() => setOpenId(openId === section.id ? null : section.id)}>
                  {openId === section.id ? <ChevronDown className="size-4 shrink-0" /> : <ChevronRight className="size-4 shrink-0" />}
                  <span className={`truncate ${section.visible ? '' : 'text-slate-400 line-through'}`}>{section.title || SECTION_LABELS[section.type]}</span>
                </button>
              )}
              renderBody={(section, update) => openId === section.id && (
                <div className="space-y-3 border-t border-slate-100 p-3">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => update({ visible: !section.visible })}>
                    {section.visible ? <><EyeOff className="size-3" /> Hide section</> : <><Eye className="size-3" /> Show section</>}
                  </button>
                  <SectionEditor section={section} onChange={update} />
                </div>
              )}
            />
            <div className="flex gap-2">
              <select className="input" aria-label="Section type" value={newType} onChange={(e) => setNewType(e.target.value)}>
                {Object.entries(SECTION_LABELS).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
              </select>
              <button type="button" className="btn btn-secondary whitespace-nowrap" disabled={draft.sections.length >= 20} onClick={addSection}>
                <Plus className="size-4" /> Add section
              </button>
            </div>
            <p className="text-xs text-slate-500">Sections without content are hidden on the page.</p>
          </div>
        </div>

        <div className={`${tab === 'preview' ? '' : 'hidden lg:block'}`}>
          <div className="overflow-hidden rounded-xl border border-slate-300 bg-white lg:sticky lg:top-20">
            <p className="border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-xs text-slate-500">Live preview</p>
            <div className="h-[70vh] overflow-y-auto">
              {/* inert: nothing in the preview can be focused or clicked by accident */}
              <div inert>
                <LandingPage event={previewEvent} preview />
              </div>
            </div>
          </div>
        </div>
      </div>

      <SaveBar saving={saving} dirty={dirty} message={message} label={submitLabel} />
    </form>
  );
}
