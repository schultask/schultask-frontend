"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, MoreHorizontal, Plus, Search } from "lucide-react";
import type { InviteRequest, InviteResponse, Role, Team } from "@/types/proposed";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { fetchPeople, fetchTeams, type PeoplePage, type PersonItem } from "@/lib/people-data";
import { Button } from "@/components/ui/button";
import { PageFrame, Reveal } from "@/components/page-frame";
import { TableSkeleton } from "@/components/skeletons";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { AssignDialog } from "./assign-dialog";
import { PctBar, initialsOf, lastActive } from "./parts";
import { SelectField } from "@/components/ui/select-field";

// Figma "Admin · People & teams" (38:1307). The list, filters, tabs and "Invite people" are in the frame; the
// invite dialog, the Teams tab body and the row menu are not, so they stay small. Team, role and progress come
// from the proposed GET /users; against today's flat list those columns are hidden.

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", manager: "Manager", learner: "Learner" };
const COLS = "grid grid-cols-[minmax(220px,300px)_140px_110px_90px_190px_130px_40px] items-center";

function RoleBadge({ role }: { role: Role }) {
  return <span className={cn("inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold", role === "admin" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{ROLE_LABEL[role]}</span>;
}

function InviteDialog({ open, onOpenChange, teams }: { open: boolean; onOpenChange: (o: boolean) => void; teams: Team[] }) {
  const { authFetch } = useAuth();
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState<Exclude<Role, "admin">>("learner");
  const [teamId, setTeamId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InviteResponse | null>(null);

  const list = [...new Set(emails.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const valid = list.length > 0 && list.every((e) => /^\S+@\S+\.\S+$/.test(e));

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const body: InviteRequest = { invites: list.map((email) => ({ email, role, ...(teamId && { teamId }) })) };
      setResult(await authFetch<InviteResponse>("/invites", { method: "POST", body }));
    } catch (e) {
      setError(e instanceof ApiError && e.details.code === "seat_limit" ? "Your plan has no free seats left." : e instanceof ApiError ? e.message : "Couldn’t send the invites.");
    }
    setBusy(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          setEmails("");
          setResult(null);
          setError(null);
        }
      }}
    >
      <DialogContent className="max-w-110 gap-5 p-6 sm:max-w-110">
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-semibold">Invite people</DialogTitle>
          <DialogDescription>They get an email with a link to set up their account.</DialogDescription>
        </DialogHeader>
        {result ? (
          <div className="flex flex-col gap-3" role="status">
            <p className="text-sm font-medium text-foreground">
              {result.sent} {result.sent === 1 ? "invite" : "invites"} sent.
            </p>
            {result.skipped.map((s) => (
              <p key={s.email} className="text-[13px] text-muted-foreground">
                {s.email}: {s.reason === "already_member" ? "already a member" : "no free seat"}
              </p>
            ))}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        ) : (
          <>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Email addresses
              <textarea
                value={emails}
                onChange={(e) => setEmails(e.target.value)}
                rows={3}
                placeholder="name@company.de, another@company.de"
                className="rounded-lg border border-input bg-card px-3 py-2 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                Role
                <SelectField value={role} onChange={(v) => setRole(v as typeof role)} options={[{ value: "learner", label: "Learner" }, { value: "manager", label: "Manager" }]} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                Team
                <SelectField value={teamId} onChange={setTeamId} options={[{ value: "", label: "No team" }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
              </label>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button disabled={!valid || busy} onClick={send}>
                {busy ? "Sending…" : list.length > 1 ? `Send ${list.length} invites` : "Send invite"}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PeopleTable({ page, onAssign }: { page: PeoplePage; onAssign: (p: PersonItem) => void }) {
  const rich = page.rich;
  const cols = rich ? COLS : "grid grid-cols-[minmax(220px,1fr)_40px] items-center";
  return (
    <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
      <div className="min-w-[860px]" style={rich ? undefined : { minWidth: 0 }}>
        <div className={cn(cols, "border-b border-border px-4 py-2.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase")}>
          <span>Person</span>
          {rich && (
            <>
              <span>Team</span>
              <span>Role</span>
              <span>Assigned</span>
              <span>Progress</span>
              <span>Last active</span>
            </>
          )}
          <span className="sr-only">Actions</span>
        </div>
        {page.items.map((p) => (
          <div key={p.id} className={cn(cols, "border-b border-border px-4 py-3 last:border-b-0")}>
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-muted-foreground" aria-hidden>
                {initialsOf(p.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">{p.email}</p>
              </div>
            </div>
            {rich && (
              <>
                <span className="text-sm text-foreground">{p.team?.name ?? "–"}</span>
                <span>{p.role && <RoleBadge role={p.role} />}</span>
                <span className="text-sm text-muted-foreground">{p.assignedCount ? p.assignedCount : "–"}</span>
                <span className="text-sm text-muted-foreground">{p.avgProgressPct == null ? "–" : <PctBar pct={p.avgProgressPct} />}</span>
                <span className="text-sm text-muted-foreground">{p.status === "invited" ? "Invited" : lastActive(p.lastActiveAt)}</span>
              </>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label={`Actions for ${p.name}`} className="flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <MoreHorizontal className="size-4" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onAssign(p)}>Assign a course</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>
    </div>
  );
}

function TeamsTable({ teams }: { teams: Team[] }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-card">
      <div className="grid grid-cols-[1fr_120px] border-b border-border px-4 py-2.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        <span>Team</span>
        <span>People</span>
      </div>
      {teams.map((t) => (
        <div key={t.id} className="grid grid-cols-[1fr_120px] border-b border-border px-4 py-3 text-sm last:border-b-0">
          <span className="font-medium text-foreground">{t.name}</span>
          <span className="text-muted-foreground">{t.memberCount}</span>
        </div>
      ))}
      {teams.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted-foreground">No teams yet. Create one above, then pick it when you invite people.</p>}
    </div>
  );
}

function NewTeamForm({ onCreated }: { onCreated: (t: Team) => void }) {
  const { authFetch } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim();

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      onCreated(await authFetch<Team>("/teams", { method: "POST", body: { name: trimmed } }));
      setName("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t create the team.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={create} className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="New team name, for example Sales"
          aria-label="New team name"
          className="h-10 w-80 max-w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <Button type="submit" className="h-10" disabled={!trimmed || busy}>
          <Plus aria-hidden /> {busy ? "Creating…" : "Create team"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

function PeopleHead({ action }: { action: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-semibold text-foreground">People &amp; teams</h1>
        <p className="text-sm text-muted-foreground">Invite people, organise teams, see who has what assigned.</p>
      </div>
      {action}
    </header>
  );
}

// Same view the page shows while its data loads; also the route's loading.tsx and the sign-in gap.
export function PeopleLoading() {
  return (
    <PageFrame className="gap-6">
      <PeopleHead action={<Button className="h-9" disabled><Plus aria-hidden /> Invite people</Button>} />
      <div className="flex flex-col gap-4">
        <div role="tablist" className="flex gap-6">
          <span className="flex items-center gap-2 border-b-2 border-primary pb-2.5 text-sm font-medium text-foreground">People</span>
          <span className="flex items-center gap-2 border-b-2 border-transparent pb-2.5 text-sm font-medium text-muted-foreground">Teams</span>
        </div>
        <div className="flex h-10 items-center"><div className="skeleton h-10 w-80 max-w-full rounded-lg" /></div>
        <TableSkeleton label="Loading people" />
      </div>
    </PageFrame>
  );
}

export function AdminPeople() {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<"people" | "teams">("people");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [teamId, setTeamId] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [pageNo, setPageNo] = useState(1);
  const [data, setData] = useState<PeoplePage | null>(null);
  const [failed, setFailed] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [assignFor, setAssignFor] = useState<PersonItem | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q.trim());
      setPageNo(1);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData(await fetchPeople(authFetch, { q: term, teamId: teamId || undefined, role: role || undefined, page: pageNo }));
    } catch {
      setData(null);
      setFailed(true);
    }
  }, [authFetch, term, teamId, role, pageNo]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    fetchTeams(authFetch).then(setTeams).catch(() => {});
  }, [authFetch]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const filtered = Boolean(term || teamId || role);
  const tabCls = (on: boolean) => cn("flex items-center gap-2 border-b-2 pb-2.5 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", on ? "border-primary text-foreground" : "border-transparent text-muted-foreground");

  return (
    <PageFrame className="gap-6">
      <PeopleHead action={<Button className="h-9" onClick={() => setInviteOpen(true)}><Plus aria-hidden /> Invite people</Button>} />

      <div className="flex flex-col gap-4">
        <div role="tablist" className="flex gap-6">
          <button role="tab" aria-selected={tab === "people"} className={tabCls(tab === "people")} onClick={() => setTab("people")}>
            People {data && <span className="text-xs font-normal text-muted-foreground">{data.total}</span>}
          </button>
          <button role="tab" aria-selected={tab === "teams"} className={tabCls(tab === "teams")} onClick={() => setTab("teams")}>
            Teams {teams.length > 0 && <span className="text-xs font-normal text-muted-foreground">{teams.length}</span>}
          </button>
        </div>

        {tab === "teams" ? (
          <>
            <NewTeamForm onCreated={(t) => setTeams((prev) => [...prev, t].sort((a, b) => a.name.localeCompare(b.name)))} />
            <TeamsTable teams={teams} />
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex h-10 w-80 max-w-full items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:ring-[3px] focus-within:ring-ring/50">
                <Search className="size-4 text-muted-foreground" aria-hidden />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" aria-label="Search by name or email" className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              </label>
              {teams.length > 0 && (
                <SelectField aria-label="Team" className="w-44" value={teamId} onChange={(v) => (setTeamId(v), setPageNo(1))} options={[{ value: "", label: "All teams" }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
              )}
              {(data?.rich ?? true) && (
                <SelectField aria-label="Role" className="w-40" value={role} onChange={(v) => (setRole(v as Role | ""), setPageNo(1))} options={[{ value: "", label: "All roles" }, ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))]} />
              )}
            </div>

            {failed ? (
              <div role="alert" className="flex flex-col items-center gap-3 rounded-[10px] border border-border bg-card px-6 py-12 text-center">
                <AlertCircle className="size-6 text-destructive" aria-hidden />
                <p className="text-sm text-foreground">People did not load.</p>
                <Button variant="outline" onClick={load}>
                  Try again
                </Button>
              </div>
            ) : (
              <Reveal ready={!!data} skeleton={<TableSkeleton label="Loading people" />}>
                {data && data.items.length === 0 ? (
                  <p className="rounded-[10px] border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
                    {filtered ? "No one matches these filters." : "No one here yet. Invite your first people."}
                  </p>
                ) : (
                  data && <PeopleTable page={data} onAssign={setAssignFor} />
                )}
              </Reveal>
            )}

            {data && pages > 1 && (
              <nav aria-label="Pages" className="flex items-center justify-end gap-3 text-[13px] text-muted-foreground">
                <span>
                  Page {data.page} of {pages}
                </span>
                <Button variant="outline" size="icon" aria-label="Previous page" disabled={data.page <= 1} onClick={() => setPageNo(data.page - 1)}>
                  <ChevronLeft aria-hidden />
                </Button>
                <Button variant="outline" size="icon" aria-label="Next page" disabled={data.page >= pages} onClick={() => setPageNo(data.page + 1)}>
                  <ChevronRight aria-hidden />
                </Button>
              </nav>
            )}
          </>
        )}
      </div>

      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} teams={teams} />
      <AssignDialog open={assignFor !== null} onOpenChange={(o) => !o && setAssignFor(null)} onAssigned={() => void load()} initialPeople={assignFor ? [assignFor] : []} />
    </PageFrame>
  );
}
