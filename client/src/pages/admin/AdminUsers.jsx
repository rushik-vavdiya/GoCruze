import { useCallback, useEffect, useState } from "react";
import { Ban, CircleCheck, ShieldCheck, UserRound, Users } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import * as authApi from "../../api/auth.api.js";
import Avatar from "../../components/Avatar.jsx";
import { ROLES, ROLE_INFO, ROLE_LIST, roleLabel } from "../../config/roles.js";
import { getErrorMessage } from "../../utils/errors.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";

const stats = [
  { key: "total", label: "Accounts" },
  { key: "users", label: `${roleLabel(ROLES.USER)}s` },
  { key: "drivers", label: `${roleLabel(ROLES.DRIVER)}s` },
  { key: "verified", label: "Verified" },
  { key: "blocked", label: "Blocked" },
];

const control =
  "h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

// Admin list of user accounts with search, filters, sorting and pages.
export default function AdminUsers() {
  const { user: me } = useAuth();
  const list = useListParams();
  const [counts, setCounts] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const role = list.get("role");
  const status = list.get("status");
  const queryKey = list.params.toString();

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;
    if (role) params.role = role;
    if (status) params.status = status;

    Promise.all([authApi.getAdminStats(), authApi.getAdminUsers(params)])
      .then(([statsData, usersData]) => {
        setCounts(statsData);
        setResult(usersData);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (id, nextRole) => {
    try {
      await authApi.setUserRole(id, nextRole);
      toast.success("Role updated");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleBlock = async (user) => {
    if (user.isActive && !window.confirm(`Block ${user.name}? They will be logged out right away.`)) return;
    try {
      const response = await authApi.setUserStatus(user.id, !user.isActive);
      toast.success(response.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: "name",
      label: "Name",
      sortable: true,
      render: (user) => (
        <div className="flex items-center gap-3">
          <Avatar user={user} size="sm" />
          <div className="min-w-0">
            <p className="font-medium text-stone-900">
              {user.name} {user.id === me.id && <span className="font-normal text-stone-500">· you</span>}
            </p>
            <p className="text-xs text-stone-500">
              {user.email}
              {!user.isEmailVerified && <span className="ml-1.5 text-amber-700">· unverified</span>}
            </p>
          </div>
        </div>
      ),
    },
    { key: "phone", label: "Phone", render: (user) => <span className="whitespace-nowrap tabular-nums">{user.phone || "—"}</span> },
    {
      key: "role",
      label: "Role",
      sortable: true,
      className: "whitespace-nowrap",
      render: (user) => (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${ROLE_INFO[user.role]?.badge || "border-stone-300 text-stone-600"}`}>{roleLabel(user.role)}</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (user) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${user.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-red-50 text-red-700 ring-red-600/20"}`}>
          <span className="size-1.5 rounded-full bg-current opacity-70" />
          {user.isActive ? "Active" : "Blocked"}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Joined",
      sortable: true,
      render: (user) => (
        <span className="whitespace-nowrap text-stone-500">
          {new Date(user.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Every account in one list. Use the ⋮ menu to change a role or block someone. Both log them out of every device."
      />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(({ key, label }) => (
          <div key={key} className="rounded-2xl border border-stone-200/70 bg-white px-5 py-4">
            <dt className="text-xs text-stone-500">{label}</dt>
            <dd className="mt-1 font-display text-3xl text-stone-900 tabular-nums">{counts?.[key] ?? "—"}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name, email or phone" label="Search users" className="flex-1" />
        <select value={role} onChange={(e) => list.setFilter("role", e.target.value)} className={control} aria-label="Filter by role">
          <option value="">All roles</option>
          {ROLE_LIST.map((item) => (
            <option key={item} value={item}>{roleLabel(item)}s</option>
          ))}
        </select>
        <select value={status} onChange={(e) => list.setFilter("status", e.target.value)} className={control} aria-label="Filter by status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      <DataTable
        label="Users"
        columns={columns}
        rows={result?.items || result?.users || []}
        rowKey={(user) => user.id}
        loading={loading}
        error={error}
        onRetry={load}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={Users}
        emptyTitle="No one matches these filters"
        emptyText="Try a different search, role or status."
        actions={(user) =>
          user.id === me.id
            ? []
            : [
                ...ROLE_LIST.filter((item) => item !== user.role).map((item) => ({
                  label: `Make ${roleLabel(item).toLowerCase()}`,
                  icon: item === ROLES.ADMIN ? ShieldCheck : UserRound,
                  onClick: () => { if (window.confirm(`Change ${user.name} to ${roleLabel(item).toLowerCase()}? They will be logged out of every device.`)) changeRole(user.id, item); },
                })),
                {
                  label: user.isActive ? "Block" : "Unblock",
                  icon: user.isActive ? Ban : CircleCheck,
                  danger: user.isActive,
                  onClick: () => toggleBlock(user),
                },
              ]
        }
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
