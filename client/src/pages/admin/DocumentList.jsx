import { useCallback, useEffect, useState } from "react";
import { FileText, ExternalLink, Check, X, Trash2 } from "lucide-react";
import { useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import * as documentApi from "../../api/document.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import Filter from "../../components/ui/Filter.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { documentKinds } from "../../config/documents.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";
import { imageUrl } from "../../utils/image.js";


const tabs = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const ownerLabels = {
  user: "Customer",
  driver: "Driver",
  car: "Car",
};

function isPdf(url = "") {
  return url.toLowerCase().endsWith(".pdf");
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function ExpiryText({ date }) {
  if (!date) return <span className="text-stone-500">No end date</span>;
  const expired = new Date(date) < new Date();
  return <span className={expired ? "font-bold text-red-700" : ""}>{expired ? "Ended " : ""}{formatDate(date)}</span>;
}

// Admin list of uploaded documents with filters, search, sorting and pages.
export default function DocumentList() {
  const list = useListParams();
  const { badges } = useOutletContext();
  const navigate = useNavigate();
  const status = list.get("status");
  const ownerType = list.get("ownerType");
  const kind = list.get("kind");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const queryKey = list.params.toString();

  const loadDocuments = useCallback((quiet) => {
    if (quiet !== true) setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (status) params.reviewStatus = status;
    if (ownerType) params.ownerType = ownerType;
    if (kind) params.kind = kind;
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;

    documentApi
      .getDocuments(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);
  useLive(["documents"], () => loadDocuments(true));

  async function handleVerify(document) {
    try {
      await documentApi.verifyDocument(document._id);
      toast.success("Document approved");
      loadDocuments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete(document) {
    if (!window.confirm(`Delete this ${documentKinds[document.kind]?.toLowerCase() || "document"} of ${document.ownerName}? This cannot be undone.`)) return;
    try {
      await documentApi.deleteDocument(document._id);
      toast.success("Document deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else loadDocuments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    {
      key: "kind",
      label: "Document",
      sortable: true,
      className: "min-w-[200px]",
      render: (document) => (
        <a href={document.file?.url} target="_blank" rel="noreferrer" className="group flex items-center gap-4">
          <div className="relative grid h-[60px] w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-stone-100">
            {isPdf(document.file?.url) ? <span className="font-bold text-red-700">PDF</span> : <img loading="lazy" decoding="async" src={imageUrl(document.file?.url, 200)} alt="" className="absolute inset-0 size-full object-cover" />}
          </div>
          <div>
            <p className="font-bold text-stone-900">{documentKinds[document.kind] || document.kind}</p>
            <p className="inline-flex items-center gap-1 text-xs text-stone-600 underline underline-offset-4 group-hover:text-stone-900">Open <ExternalLink className="size-3.5" aria-hidden="true" /></p>
          </div>
        </a>
      ),
    },
    { key: "ownerName", label: "Belongs to", sortable: true, render: (document) => <div><p className="font-bold text-stone-900">{document.ownerName}</p><p className="text-xs text-stone-600">{ownerLabels[document.ownerType]}</p></div> },
    { key: "createdAt", label: "Sent on", sortable: true, className: "whitespace-nowrap", render: (document) => formatDate(document.createdAt) },
    { key: "expiresAt", label: "Valid until", className: "whitespace-nowrap", render: (document) => <ExpiryText date={document.expiresAt} /> },
    {
      key: "reviewStatus",
      label: "Status",
      sortable: true,
      render: (document) => (
        <div>
          <StatusBadge status={document.reviewStatus} />
          {document.reviewStatus === "rejected" && document.rejectReason && <p className="mt-1 max-w-[200px] text-xs text-stone-600">{document.rejectReason}</p>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Documents" description="Open a document, check that it is clear and valid, then approve or reject it." />

      <Tabs label="Document status" tabs={tabs.map((t) => (t.value === "pending" ? { ...t, waits: badges.documents } : t))} value={status} onChange={(value) => list.setFilter("status", value)} />
      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name of the person or car" label="Search documents" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by owner" value={ownerType} onChange={(v) => list.setFilter("ownerType", v)} options={[["", "Everyone"], ["user", "Customers (old)"], ["driver", "Drivers"], ["car", "Cars"]]} className="max-sm:flex-1" />
        <Filter label="Filter by kind" value={kind} onChange={(v) => list.setFilter("kind", v)} options={[["", "All types"], ...Object.entries(documentKinds)]} className="max-sm:flex-1" />
      </div>

      <DataTable
        label="Documents"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadDocuments}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={FileText}
        emptyTitle="No documents here"
        emptyText="Documents appear when customers, drivers or admins upload them."
        actions={(document) => [
          { label: "Approve", icon: Check, main: document.reviewStatus === "pending", hidden: document.reviewStatus === "verified", onClick: () => handleVerify(document) },
          { label: "Reject", icon: X, hidden: document.reviewStatus === "rejected", onClick: () => navigate(`/admin/documents/${document._id}/reject`) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(document) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
