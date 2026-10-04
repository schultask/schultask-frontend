"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Course } from "@/types/shared";
import type { CreateAssignmentRequestV2, Team } from "@/types/proposed";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { fetchPeople, fetchTeams, type PersonItem } from "@/lib/people-data";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StateButton } from "@/components/ui/state-button";
import { cn } from "@/lib/utils";

// Figma "Assign course" dialog (38:1770): a course, who has to take it, an optional due date and a reminder.
// The body sends teams and the reminder flag (proposed); today's server takes only userIds and rejects the rest.

type Pick = { kind: "team"; id: string; label: string; count: number } | { kind: "person"; id: string; label: string; teamId: string | null };

const field = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** People reached by the picks. A person inside a picked team is already counted with that team. */
export function reachCount(picks: Pick[]) {
  const teamIds = new Set(picks.flatMap((p) => (p.kind === "team" ? [p.id] : [])));
  return picks.reduce((n, p) => n + (p.kind === "team" ? p.count : p.teamId && teamIds.has(p.teamId) ? 0 : 1), 0);
}

const personPick = (p: PersonItem): Pick => ({ kind: "person", id: p.id, label: p.name, teamId: p.team?.id ?? null });

export function AssignDialog({
  open,
  onOpenChange,
  onAssigned,
  initialPeople = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssigned: () => void;
  initialPeople?: PersonItem[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-130 gap-5 p-6 sm:max-w-130"
        // Escape first closes the open people list; only a second press closes the dialog.
        onEscapeKeyDown={(e) => document.querySelector("[role=listbox][aria-label='People and teams']") && e.preventDefault()}
      >
        <Body onClose={() => onOpenChange(false)} onAssigned={onAssigned} initialPeople={initialPeople} />
      </DialogContent>
    </Dialog>
  );
}

function Body({ onClose, onAssigned, initialPeople }: { onClose: () => void; onAssigned: () => void; initialPeople: PersonItem[] }) {
  const { authFetch } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [picks, setPicks] = useState<Pick[]>(() => initialPeople.map(personPick));
  const [people, setPeople] = useState<PersonItem[]>([]);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [due, setDue] = useState("");
  const [remind, setRemind] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    // The server refuses drafts, so only published courses are offered.
    authFetch<Course[]>("/courses")
      .then((all) => {
        const published = all.filter((c) => c.status === "published");
        setCourses(published);
        setCourseId((id) => id || published[0]?.id || "");
      })
      .catch(() => {});
    fetchTeams(authFetch).then(setTeams).catch(() => {});
  }, [authFetch]);

  useEffect(() => {
    let stale = false;
    const t = setTimeout(() => {
      fetchPeople(authFetch, { q: query.trim() })
        .then((r) => !stale && setPeople(r.items))
        .catch(() => !stale && setPeople([]));
    }, 200);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [authFetch, query]);

  const options = useMemo<Pick[]>(() => {
    const taken = new Set(picks.map((p) => `${p.kind}:${p.id}`));
    const needle = query.trim().toLowerCase();
    const t: Pick[] = teams
      .filter((x) => !taken.has(`team:${x.id}`) && x.name.toLowerCase().includes(needle))
      .map((x) => ({ kind: "team", id: x.id, label: x.name, count: x.memberCount }));
    const p = people.filter((x) => !taken.has(`person:${x.id}`)).map(personPick);
    return [...t, ...p];
  }, [teams, people, picks, query]);

  const add = (o: Pick) => {
    setPicks((all) => [...all, o]);
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
  };
  const remove = (o: Pick) => setPicks((all) => all.filter((p) => !(p.kind === o.kind && p.id === o.id)));

  const reach = reachCount(picks);
  const submit = useFeedbackAction(
    useCallback(async () => {
      const body: CreateAssignmentRequestV2 = {
        courseId,
        ...(due && { dueDate: due }),
        userIds: picks.flatMap((p) => (p.kind === "person" ? [p.id] : [])),
        teamIds: picks.flatMap((p) => (p.kind === "team" ? [p.id] : [])),
        remindDaysBefore: due && remind ? 3 : null,
      };
      if (!body.userIds?.length) delete body.userIds;
      if (!body.teamIds?.length) delete body.teamIds;
      await authFetch("/assignments", { method: "POST", body });
      onAssigned();
    }, [authFetch, courseId, due, picks, remind, onAssigned]),
  );
  async function send() {
    if (await submit.run()) setTimeout(onClose, 1200);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setListOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && listOpen && options[active]) {
      e.preventDefault();
      add(options[active]);
    } else if (e.key === "Escape" && listOpen) {
      setListOpen(false);
    } else if (e.key === "Backspace" && !query && picks.length) {
      setPicks((all) => all.slice(0, -1));
    }
  }

  const reason = !courseId ? "Pick a course first." : picks.length === 0 ? "Add at least one person or team." : undefined;
  const apiMessage = submit.error instanceof ApiError ? submit.error.message : submit.error ? "Couldn’t assign the course." : null;

  return (
    <>
      <DialogHeader className="gap-1 text-left">
        <DialogTitle className="text-lg font-semibold">Assign course</DialogTitle>
        <DialogDescription>Choose a course and who has to take it.</DialogDescription>
      </DialogHeader>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Course
        <select className={field} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          {courses.length === 0 && <option value="">No published courses</option>}
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${listId}-input`} className="text-sm font-medium text-foreground">
          Assign to
        </label>
        <div className="relative">
          <div
            className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card p-2 focus-within:ring-[3px] focus-within:ring-ring/50"
            onClick={() => inputRef.current?.focus()}
          >
            {picks.map((p) => (
              <span key={`${p.kind}:${p.id}`} className="flex items-center gap-1 rounded-md bg-secondary py-1 pr-1.5 pl-2 text-[13px] text-foreground">
                {p.kind === "team" ? `Team · ${p.label}` : p.label}
                <button type="button" onClick={() => remove(p)} aria-label={`Remove ${p.label}`} className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            <input
              ref={inputRef}
              id={`${listId}-input`}
              role="combobox"
              aria-expanded={listOpen}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={listOpen && options[active] ? `${listId}-${active}` : undefined}
              value={query}
              placeholder={picks.length ? "" : "Add people or teams…"}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
                setListOpen(true);
              }}
              onFocus={() => setListOpen(true)}
              onBlur={() => setListOpen(false)}
              onKeyDown={onKeyDown}
              className="min-w-32 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          {listOpen && (
            <ul id={listId} role="listbox" aria-label="People and teams" className="absolute z-10 mt-1 max-h-36 w-full overflow-auto rounded-lg border border-border bg-card p-1 shadow-lg">
              {options.length === 0 && <li className="px-3 py-2 text-[13px] text-muted-foreground">No match.</li>}
              {options.map((o, i) => (
                <li
                  key={`${o.kind}:${o.id}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault(); // keep focus in the input
                    add(o);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={cn("flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-[13px] text-foreground", i === active && "bg-accent")}
                >
                  {o.kind === "team" ? (
                    <>
                      Team · {o.label}
                      <span className="text-muted-foreground">{o.count} people</span>
                    </>
                  ) : (
                    o.label
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Due date <span className="sr-only">(optional)</span>
        <input type="date" className={field} value={due} min={today} onChange={(e) => setDue(e.target.value)} />
      </label>

      <label className={cn("flex items-center gap-2.5 text-sm text-foreground", !due && "text-muted-foreground")}>
        <input type="checkbox" className="size-4.5 accent-primary" checked={Boolean(due) && remind} disabled={!due} onChange={(e) => setRemind(e.target.checked)} />
        {due ? "Send an email reminder 3 days before the due date" : "Set a due date to send a reminder"}
      </label>

      {submit.state === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {apiMessage}
        </p>
      )}

      <div className="flex items-center justify-end gap-3">
        {reason && <p className="mr-auto text-xs text-muted-foreground">{reason}</p>}
        <button type="button" onClick={onClose} className="h-9 rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Cancel
        </button>
        <StateButton
          className="w-45"
          state={submit.state}
          disabled={Boolean(reason)}
          labels={{ idle: reach > 0 ? `Assign to ${reach} ${reach === 1 ? "person" : "people"}` : "Assign", loading: "Assigning…", success: "Assigned" }}
          onClick={send}
        />
      </div>
    </>
  );
}
