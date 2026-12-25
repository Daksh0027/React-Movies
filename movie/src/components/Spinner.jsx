import { LoaderCircle } from 'lucide-react';

export default function Spinner() {
  return <div role="status" className="spinner">
    <LoaderCircle className="animate-spin" />
    <span className="sr-only">Loading…</span>
  </div>;
}
