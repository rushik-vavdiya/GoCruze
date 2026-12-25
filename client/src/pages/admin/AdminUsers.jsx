import { useCallback, useEffect, useState } from "react";
import { Ban, CircleCheck, ShieldCheck, UserRound, Users } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import * as authApi from "../../api/auth.api.js";
import Avatar from "../../components/Avatar.jsx";
import { ROLES, ROLE_LIST, roleLabel } from "../../config/roles.js";
import { getErrorMessage } from "../../utils/errors.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import Filter from "../../components/ui/Filter.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";

const stats = [
  { key: "total", label: "All accounts" },
  { key: "users", label: "Customers" },
  { key: "drivers", label: "Drivers" },
  { key: "blocked", label: "Blocked" },
];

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
      toast.success("Account type changed");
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
          <Avatar user={user} size="md" />
          <div className="min-w-0">
            <p className="font-bold text-stone-900">
              {user.name} {user.id === me.id && <span className="font-normal text-stone-500">(you)</span>}
            </p>
            <p className="text-xs text-stone-500">
              {user.email}
              {!user.isEmailVerified && <span className="ml-1.5 font-bold text-stone-900">(not confirmed)</span>}
            </p>
          </div>
        </div>
      ),
    },
    { key: "phone", label: "Phone", render: (user) => <span className="whitespace-nowrap tabular-nums">{user.phone || "Not given"}</span> },
    { key: "role", label: "Account type", sortable: true, className: "whitespace-nowrap", render: (user) => (user.role === ROLES.USER ? "Customer" : roleLabel(user.role)) },
    { key: "status", label: "Status", render: (user) => <StatusBadge status={user.isActive ? "active" : "blocked"} /> },
    { key: "createdAt", label: "Joined", sortable: true, className: "whitespace-nowrap", render: (user) => new Date(user.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Accounts" description="Everyone who has signed up. Open the menu on the right to block someone or change the account type." />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-3xl bg-white p-5 sm:p-6 lg:grid-cols-4">
        {stats.map(({ key, label }) => (
          <div key={key}>
            <dt className="text-sm text-stone-600">{label}</dt>
            <dd className="font-display text-[2rem] leading-tight text-stone-900 tabular-nums">{counts?.[key] ?? "–"}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, email or phone" label="Search accounts" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by account type" value={role} onChange={(v) => list.setFilter("role", v)} options={[["", "Every type"], ...ROLE_LIST.map((r) => [r, r === ROLES.USER ? "Customers" : `${roleLabel(r)}s`])]} className="max-sm:flex-1" />
        <Filter label="Filter by status" value={status} onChange={(v) => list.setFilter("status", v)} options={[["", "Any status"], ["active", "Active"], ["blocked", "Blocked"]]} className="max-sm:flex-1" />
      </div>

      <DataTable
        label="Accounts"
        columns={columns}
        rows={result?.items || result?.users || []}
        rowKey={(user) => user.id}
        loading={loading}
        error={error}
        onRetry={load}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={Users}
        emptyTitle="No accounts found"
        emptyText="Try a different search or filter."
        actions={(user) =>
          user.id === me.id
            ? []
            : [
                ...ROLE_LIST.filter((item) => item !== user.role).map((item) => ({
                  label: `Change to ${item === ROLES.USER ? "customer" : roleLabel(item).toLowerCase()}`,
                  icon: item === ROLES.ADMIN ? ShieldCheck : UserRound,
                  onClick: () => { if (window.confirm(`Change ${user.name} to ${item === ROLES.USER ? "customer" : roleLabel(item).toLowerCase()}? They will be logged out of every device.`)) changeRole(user.id, item); },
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
