import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, MessageSquare, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Avatar from "../../components/Avatar.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";

const tabs = [
  { value: "", label: "All" },
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
];

function showDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// Admin list of customer reviews with status tabs, search, sorting and pages.
export default function ReviewList() {
  const list = useListParams();
  const status = list.get("status");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const queryKey = list.params.toString();

  const loadReviews = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (status) params.status = status;
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;

    adminApi
      .getReviews(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  async function toggleStatus(review) {
    const next = review.status === "published" ? "hidden" : "published";
    try {
      await adminApi.updateReview(review._id, { status: next });
      toast.success(next === "hidden" ? "Review hidden" : "Review published");
      loadReviews();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete(review) {
    if (!window.confirm(`Delete the review by ${review.userId?.name || "this user"}? This cannot be undone.`)) return;
    try {
      await adminApi.deleteReview(review._id);
      toast.success("Review deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else loadReviews();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    {
      key: "customer",
      label: "Customer",
      className: "whitespace-nowrap",
      render: (review) => (
        <div className="flex items-center gap-3">
          <Avatar user={review.userId} size="sm" />
          <div>
            <p className="font-medium text-stone-900">{review.userId?.name || "User removed"}</p>
            <p className="text-xs text-stone-500">{showDate(review.createdAt)}</p>
          </div>
        </div>
      ),
    },
    {
      key: "comment",
      label: "Review",
      className: "min-w-[280px]",
      render: (review) => (
        <div>
          <div className="flex items-center gap-0.5" role="img" aria-label={`${review.rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= review.rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} aria-hidden="true" />)}
          </div>
          <p className="mt-1 max-w-xl text-stone-600">{review.comment || "No comment"}</p>
        </div>
      ),
    },
    { key: "status", label: "Status", sortable: true, className: "whitespace-nowrap", render: (review) => <StatusBadge status={review.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description={result ? `Average rating ${result.averageRating} from ${result.publishedCount} published reviews.` : "See and moderate customer reviews."}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs label="Review status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by customer or comment" label="Search reviews" className="sm:w-72" />
          <select value={list.sort} onChange={(e) => list.setSort(e.target.value)} aria-label="Sort reviews" className="h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none focus:border-stone-900">
            <option value="">Newest first</option>
            <option value="createdAt">Oldest first</option>
            <option value="-rating">Highest rating</option>
            <option value="rating">Lowest rating</option>
          </select>
        </div>
      </div>

      <DataTable
        label="Reviews"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadReviews}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={MessageSquare}
        emptyTitle="No reviews found"
        emptyText={list.get("search") || status ? "Try a different search or status." : "Reviews written by customers will appear here."}
        actions={(review) => [
          {
            label: review.status === "published" ? "Hide" : "Publish",
            icon: review.status === "published" ? EyeOff : Eye,
            onClick: () => toggleStatus(review),
          },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(review) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
