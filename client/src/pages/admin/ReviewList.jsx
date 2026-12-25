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
import Filter from "../../components/ui/Filter.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";

const tabs = [
  { value: "", label: "All" },
  { value: "published", label: "On the website" },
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
      toast.success(next === "hidden" ? "Review hidden" : "Review is on the website");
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
            <p className="font-bold text-stone-900">{review.userId?.name || "Account removed"}</p>
            <p className="text-xs text-stone-500">{showDate(review.createdAt)}</p>
          </div>
        </div>
      ),
    },
    {
      key: "comment",
      label: "Review",
      className: "min-w-[200px]",
      render: (review) => (
        <div>
          <div className="flex items-center gap-0.5" role="img" aria-label={`${review.rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-5 ${n <= review.rating ? "fill-amber-400 text-stone-900" : "text-stone-300"}`} aria-hidden="true" />)}
          </div>
          <p className="mt-1 max-w-xl text-stone-900">{review.comment || "No comment"}</p>
        </div>
      ),
    },
    { key: "status", label: "Status", sortable: true, className: "whitespace-nowrap", render: (review) => <StatusBadge status={review.status} /> },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Reviews"
        description={result ? `${result.averageRating} out of 5 stars, from ${result.publishedCount} reviews on the website.` : "What customers say. Hide a review to take it off the website."}
      />

      <Tabs label="Review status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} />
      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Customer or words in the review" label="Search reviews" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Sort reviews" value={list.sort} onChange={list.setSort} options={[["", "Newest first"], ["createdAt", "Oldest first"], ["-rating", "Best rating first"], ["rating", "Lowest rating first"]]} className="max-sm:!w-full" />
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
            label: review.status === "published" ? "Hide" : "Show",
            main: true,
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
