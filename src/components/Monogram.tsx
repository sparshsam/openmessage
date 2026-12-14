import { initials } from "../core/utils/format";
import { cn } from "../core/utils/cn";
import type { Person } from "../core/messaging/types";

const sizes = {
  sm: "size-9 text-[11px] rounded-[11px]",
  md: "size-11 text-sm rounded-[14px]",
  lg: "size-14 text-base rounded-[17px]",
} as const;

export function Monogram({
  person,
  size = "md",
  className,
}: {
  person: Person;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center font-semibold tracking-tight text-[#f3eee2]",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: person.tone }}
    >
      {initials(person.name)}
    </span>
  );
}

export function ConversationMark({
  members,
  tone,
  size = "md",
}: {
  members: Person[];
  tone: string;
  size?: "sm" | "md" | "lg";
}) {
  if (members.length <= 2) {
    const other = members.find((member) => member.id !== "you") ?? members[0];
    return <Monogram person={{ ...other, tone }} size={size} />;
  }

  const tile = size === "sm" ? "size-9" : size === "lg" ? "size-14" : "size-11";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 grid-cols-2 gap-[2px] overflow-hidden rounded-[14px] bg-surface p-[3px]",
        tile,
      )}
    >
      {members.slice(0, 4).map((member) => (
        <span
          key={member.id}
          className="grid place-items-center rounded-[5px] text-[9px] font-semibold text-[#f3eee2]"
          style={{ backgroundColor: member.tone }}
        >
          {initials(member.name)}
        </span>
      ))}
    </span>
  );
}
