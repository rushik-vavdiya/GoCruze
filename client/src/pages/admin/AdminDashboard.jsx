import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ArrowRight, CarFront, FileText } from "lucide-react";
import toast from "react-hot-toast";
import * as carApi from "../../api/car.api.js";
import * as authApi from "../../api/auth.api.js";
import * as documentApi from "../../api/document.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { lowestPlan, planLabel } from "../../utils/format.js";

const documentNames = {
  licence: "Driving licence",
  idProof: "ID proof",
  insurance: "Insurance",
  registration: "Registration (RC)",
  pollution: "Pollution (PUC)",
  other: "Other document",
};

const fleetStatuses = [
  { key: "available", label: "Available", bar: "bg-emerald-600" },
  { key: "maintenance", label: "Maintenance", bar: "bg-amber-500" },
  { key: "unavailable", label: "Unavailable", bar: "bg-stone-400" },
  { key: "retired", label: "Retired", bar: "bg-red-600" },
];

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-5">
      <p className="text-[13px] text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900 tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-stone-500">{note}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [cars, setCars] = useState([]);
  const [userStats, setUserStats] = useState(null);
  const [pendingDrivers, setPendingDrivers] = useState([]);
  const [pendingDocuments, setPendingDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const carData = await carApi.getCars();
        setCars(carData.items);

        const stats = await authApi.getAdminStats();
        setUserStats(stats);

        const driverData = await carApi.getDrivers({ verification: "pending" });
        setPendingDrivers(driverData.items);

        const documentData = await documentApi.getDocuments({ reviewStatus: "pending" });
        setPendingDocuments(documentData.items);
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <PageLoader />;
  }

  function countByStatus(status) {
    return cars.filter((car) => car.status === status).length;
  }

  const recentCars = cars.slice(0, 5);

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" description="An overview of your fleet, customers and drivers.">
        <Link
          to="/admin/cars/new"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-stone-900 px-4 text-sm font-medium text-stone-50 transition hover:bg-stone-700"
        >
          <Plus className="size-4" />
          Add car
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total cars" value={cars.length} note={`${countByStatus("available")} ready to rent`} />
        <StatCard label="In maintenance" value={countByStatus("maintenance")} />
        <StatCard label="Customers" value={userStats?.users ?? 0} note={`${userStats?.total ?? 0} accounts in total`} />
        <StatCard
          label="Waiting for review"
          value={pendingDrivers.length + pendingDocuments.length}
          note={`${pendingDrivers.length} drivers · ${pendingDocuments.length} documents`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-lg border border-stone-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h2 className="text-[15px] font-semibold text-stone-900">Recently added cars</h2>
            <Link to="/admin/cars" className="inline-flex items-center gap-1 text-[13px] text-stone-500 hover:text-stone-900">
              View all <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {recentCars.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <CarFront className="size-8 text-stone-300" />
              <p className="mt-3 text-sm font-medium text-stone-900">No cars yet</p>
              <p className="mt-1 text-sm text-stone-500">Add your first car to start renting.</p>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentCars.map((car) => {
                const plan = lowestPlan(car);
                return (
                  <li key={car._id}>
                    <Link to={`/admin/cars/${car._id}/edit`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-stone-50">
                      <div className="h-11 w-16 shrink-0 overflow-hidden rounded bg-stone-100">
                        {car.images[0] && <img src={car.images[0].url} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-stone-900">{car.displayName}</p>
                        <div className="mt-1">
                          <NumberPlate value={car.registration} />
                        </div>
                      </div>
                      <p className="hidden text-sm text-stone-700 tabular-nums sm:block">{plan ? planLabel(plan) : "No price"}</p>
                      <StatusBadge status={car.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-lg border border-stone-200 bg-white p-5">
            <h2 className="text-[15px] font-semibold text-stone-900">Fleet status</h2>
            <div className="mt-4 space-y-4">
              {fleetStatuses.map((item) => {
                const count = countByStatus(item.key);
                const percent = cars.length ? Math.round((count / cars.length) * 100) : 0;
                return (
                  <div key={item.key}>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-stone-600">{item.label}</span>
                      <span className="font-medium text-stone-900 tabular-nums">{count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-stone-100">
                      <div className={`h-1.5 rounded-full ${item.bar}`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-stone-200 bg-white">
            <div className="border-b border-stone-100 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-stone-900">Pending drivers</h2>
            </div>
            {pendingDrivers.length === 0 ? (
              <p className="px-5 py-6 text-sm text-stone-500">No applications waiting.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {pendingDrivers.slice(0, 5).map((driver) => (
                  <li key={driver._id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900">{driver.name}</p>
                      <p className="text-xs text-stone-500">{driver.locationId?.name || "No location"}</p>
                    </div>
                    <StatusBadge status={driver.verification} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-stone-900">Documents to review</h2>
              <Link
                to="/admin/documents?status=pending"
                className="inline-flex items-center gap-1 text-[13px] text-stone-500 hover:text-stone-900"
              >
                Review <ArrowRight className="size-3.5" />
              </Link>
            </div>
            {pendingDocuments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-stone-500">No documents waiting.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {pendingDocuments.slice(0, 5).map((document) => (
                  <li key={document._id}>
                    <Link
                      to="/admin/documents?status=pending"
                      className="flex items-center gap-3 px-5 py-3 transition hover:bg-stone-50"
                    >
                      <FileText className="size-4 shrink-0 text-stone-400" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-stone-900">{documentNames[document.kind]}</p>
                        <p className="truncate text-xs text-stone-500">{document.ownerName}</p>
                      </div>
                      <StatusBadge status={document.reviewStatus} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
