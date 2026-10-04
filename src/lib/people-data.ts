import type { PeopleQuery, PeopleResponse, PersonRow, Team } from "@/types/proposed";

// Both people screens read GET /users. Today's server answers with a flat array of { id, name, email }; the
// proposed one pages and adds team, role and progress. `rich` says which one answered, so the UI can hide the
// columns it cannot fill instead of printing blanks.

export type PersonItem = Pick<PersonRow, "id" | "name" | "email"> & Partial<Omit<PersonRow, "id" | "name" | "email">>;
export type PeoplePage = { items: PersonItem[]; total: number; page: number; pageSize: number; rich: boolean };

type AuthFetch = <T>(path: string, init?: { method?: string; body?: unknown }) => Promise<T>;

export async function fetchPeople(authFetch: AuthFetch, { q, teamId, role, page = 1 }: PeopleQuery): Promise<PeoplePage> {
  const params = new URLSearchParams({ page: String(page) });
  if (q) params.set("q", q);
  if (teamId) params.set("teamId", teamId);
  if (role) params.set("role", role);
  const res = await authFetch<PeopleResponse | PersonItem[]>(`/users?${params}`);
  if (!Array.isArray(res)) return { ...res, rich: true };
  const needle = q?.trim().toLowerCase();
  const items = needle ? res.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(needle)) : res;
  return { items, total: items.length, page: 1, pageSize: items.length || 1, rich: false };
}

export async function fetchTeams(authFetch: AuthFetch): Promise<Team[]> {
  const res = await authFetch<Team[] | { items?: Team[] }>("/teams");
  return Array.isArray(res) ? res : (res.items ?? []);
}
