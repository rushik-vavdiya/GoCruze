import { useCallback, useEffect, useState } from "react";
import { FileText, ExternalLink, Check, X, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as documentApi from "../../api/document.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";
import { imageUrl } from "../../utils/image.js";


const tabs = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

const kindLabels = {
  licence: "Driving licence",
  idProof: "ID proof",
  insurance: "Insurance",
  registration: "Registration (RC)",
  pollution: "Pollution (PUC)",
  other: "Other",
};

const ownerLabels = {
  user: "Customer",
  driver: "Driver",
  car: "Car",
};

const control =
  "h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

function isPdf(url = "") {
  return url.toLowerCase().endsWith(".pdf");
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function ExpiryText({ date }) {
  if (!date) return <span className="text-stone-500">—</span>;
  const expired = new Date(date) < new Date();
  return <span className={expired ? "font-medium text-red-700" : "text-stone-700"}>{expired ? "Expired " : ""}{formatDate(date)}</span>;
}

// Admin list of uploaded documents with filters, search, sorting and pages.
export default function DocumentList() {
  const list = useListParams();
  const status = list.get("status");
  const ownerType = list.get("ownerType");
  const kind = list.get("kind");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const queryKey = list.params.toString();

  const loadDocuments = useCallback(() => {
    setLoading(true);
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

  async function handleVerify(document) {
    try {
      await documentApi.verifyDocument(document._id);
      toast.success("Document verified");
      loadDocuments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleReject(event) {
    event.preventDefault();
    if (reason.trim().length < 3) {
      toast.error("Please write a reason");
      return;
    }
    setSaving(true);
    try {
      await documentApi.rejectDocument(rejecting._id, reason.trim());
      toast.success("Document rejected");
      setRejecting(null);
      loadDocuments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(document) {
    if (!window.confirm(`Delete this ${kindLabels[document.kind]?.toLowerCase() || "document"} of ${document.ownerName}? This cannot be undone.`)) return;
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
      render: (document) => (
        <a href={document.file?.url} target="_blank" rel="noreferrer" className="group flex items-center gap-3">
          <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-stone-200 bg-stone-50">
            {isPdf(document.file?.url) ? (
              <span className="text-xs font-bold text-red-700">PDF</span>
            ) : (
              <img loading="lazy" decoding="async" src={imageUrl(document.file?.url, 160)} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div>
            <p className="font-medium text-stone-900 group-hover:underline">{kindLabels[document.kind] || document.kind}</p>
            <p className="inline-flex items-center gap-1 text-xs text-stone-500">Open file <ExternalLink className="size-3" aria-hidden="true" /></p>
          </div>
        </a>
      ),
    },
    {
      key: "ownerName",
      label: "Belongs to",
      sortable: true,
      render: (document) => (
        <div>
          <p className="text-stone-900">{document.ownerName}</p>
          <p className="text-xs text-stone-500">{ownerLabels[document.ownerType]}</p>
        </div>
      ),
    },
    {
      key: "createdAt",
      label: "Dates",
      sortable: true,
      className: "whitespace-nowrap",
      render: (document) => (
        <div>
          <p>Uploaded {formatDate(document.createdAt)}</p>
          <p className="text-xs text-stone-500">by {document.uploadedBy?.name || "Unknown"}</p>
          <div className="mt-0.5 text-xs"><ExpiryText date={document.expiresAt} /></div>
        </div>
      ),
    },
    {
      key: "reviewStatus",
      label: "Status",
      sortable: true,
      render: (document) => (
        <div>
          <StatusBadge status={document.reviewStatus} />
          {document.reviewStatus === "rejected" && document.rejectReason && <p className="mt-1 max-w-[180px] text-xs text-stone-500">{document.rejectReason}</p>}
          {document.reviewStatus === "pending" && (
            <div className="mt-2 flex gap-1.5">
              <button type="button" onClick={() => handleVerify(document)} className="inline-flex h-8 items-center gap-1 rounded-full bg-stone-900 px-3 text-xs font-medium text-white hover:bg-stone-700"><Check className="size-3" aria-hidden="true" /> Verify</button>
              <button type="button" onClick={() => { setRejecting(document); setReason(""); }} className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-red-700 hover:bg-red-50"><X className="size-3" aria-hidden="true" /> Reject</button>
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Documents" description="Check licences, ID proofs and car papers uploaded by customers, drivers and admins." />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs label="Document status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <select value={ownerType} onChange={(e) => list.setFilter("ownerType", e.target.value)} className={control} aria-label="Filter by owner">
            <option value="">All owners</option>
            <option value="user">Customers</option>
            <option value="driver">Drivers</option>
            <option value="car">Cars</option>
          </select>
          <select value={kind} onChange={(e) => list.setFilter("kind", e.target.value)} className={control} aria-label="Filter by type">
            <option value="">All types</option>
            {Object.keys(kindLabels).map((key) => (
              <option key={key} value={key}>{kindLabels[key]}</option>
            ))}
          </select>
        </div>
      </div>

      <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by owner, type or uploader" label="Search documents" className="sm:max-w-md" />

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
          { label: "Verify", icon: Check, hidden: document.reviewStatus === "verified", onClick: () => handleVerify(document) },
          { label: "Reject", icon: X, hidden: document.reviewStatus === "rejected", onClick: () => { setRejecting(document); setReason(""); } },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(document) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}

      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} labelledBy="reject-title">
        <h2 id="reject-title" className="text-lg font-semibold text-stone-900">Reject document</h2>
        <p className="mt-1 text-sm text-stone-500">
          {rejecting && `${kindLabels[rejecting.kind]} of ${rejecting.ownerName}. They will see this reason.`}
        </p>
        <form onSubmit={handleReject} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reject-reason" className="mb-1.5 block text-[13px] font-medium text-stone-700">Reason</label>
            <textarea
              id="reject-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="The photo is blurry. Please upload a clear photo of the front side."
              className="block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={saving}>Reject</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
