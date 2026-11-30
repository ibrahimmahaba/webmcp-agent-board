import { ChevronDown } from 'lucide-react';
import type { ReactNode, SelectHTMLAttributes } from 'react';
import { teamMembers } from '../../services/teamService';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  children: ReactNode;
  hideLabel?: boolean;
}

export function Select({ label, children, hideLabel, ...props }: SelectProps) {
  return (
    <label className="select-field">
      {!hideLabel && <span>{label}</span>}
      <span className="select-control">
        <select aria-label={label} {...props}>
          {children}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </span>
    </label>
  );
}

export function MemberAvatar({ id }: { id: string | null }) {
  const member = teamMembers.find((item) => item.id === id);
  return (
    <span
      className="member-avatar"
      style={{ background: member?.avatarColor }}
      title={member?.name ?? 'Unassigned'}
    >
      {member?.name.slice(0, 1) ?? '–'}
    </span>
  );
}
