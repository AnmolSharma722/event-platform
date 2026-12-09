import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from 'lucide-react';

function move(list, from, to) {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

/**
 * A list that can be reordered by dragging the handle (HTML drag and drop)
 * or with the up/down buttons, which also work on touch screens and keyboards.
 */
export default function ReorderList({ items, onChange, renderTitle, renderBody, canRemove = () => true }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [handleActive, setHandleActive] = useState(false); // so text inside inputs can still be selected

  const drop = (index) => {
    if (dragIndex !== null && dragIndex !== index) onChange(move(items, dragIndex, index));
    setDragIndex(null);
  };

  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li
          key={item.id}
          draggable={handleActive}
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', item.id); // Firefox needs this
            setDragIndex(index);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); drop(index); }}
          onDragEnd={() => { setDragIndex(null); setHandleActive(false); }}
          className={`rounded-xl border border-slate-200 bg-white shadow-sm ${dragIndex === index ? 'opacity-50' : ''}`}
        >
          <div className="flex items-center gap-1 px-2 py-2">
            <span
              className="hidden cursor-grab p-1 text-slate-400 sm:block"
              onMouseDown={() => setHandleActive(true)}
              onMouseUp={() => setHandleActive(false)}
              title="Drag to reorder"
            >
              <GripVertical className="size-4" />
            </span>
            <div className="min-w-0 flex-1 text-sm font-medium">{renderTitle(item, index)}</div>
            <button type="button" className="icon-btn" disabled={index === 0} onClick={() => onChange(move(items, index, index - 1))} aria-label="Move up">
              <ArrowUp className="size-4" />
            </button>
            <button type="button" className="icon-btn" disabled={index === items.length - 1} onClick={() => onChange(move(items, index, index + 1))} aria-label="Move down">
              <ArrowDown className="size-4" />
            </button>
            <button type="button" className="icon-btn" disabled={!canRemove(item)} onClick={() => onChange(items.filter((i) => i.id !== item.id))} aria-label="Remove">
              <Trash2 className="size-4" />
            </button>
          </div>
          {renderBody(item, (changes) => onChange(items.map((i) => (i.id === item.id ? { ...i, ...changes } : i))))}
        </li>
      ))}
    </ul>
  );
}
