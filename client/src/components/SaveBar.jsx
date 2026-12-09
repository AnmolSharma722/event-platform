import { Alert, Button } from './ui';

export default function SaveBar({ saving, dirty, message, label }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-1 space-y-2 border-t border-slate-200 bg-slate-50/95 px-1 py-3 backdrop-blur">
      <Alert>{message}</Alert>
      <div className="flex items-center justify-end gap-3">
        {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
        <Button type="submit" loading={saving}>{label}</Button>
      </div>
    </div>
  );
}
