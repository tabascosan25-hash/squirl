import { initials } from '../lib/format';

export default function Avatar({ name, solid, small }: { name: string; solid?: boolean; small?: boolean }) {
  return <div className={'avatar' + (solid ? ' solid' : '') + (small ? ' sm' : '')} aria-hidden="true">{initials(name)}</div>;
}
