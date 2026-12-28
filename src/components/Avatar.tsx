import { initials } from '../lib/format';

export default function Avatar({ name }: { name: string }) {
  return <div className="avatar">{initials(name)}</div>;
}
