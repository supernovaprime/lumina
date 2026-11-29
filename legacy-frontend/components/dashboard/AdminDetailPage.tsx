"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import {
  activateAdminUser,
  cancelAdminBooking,
  deactivateAdminBusiness,
  deactivateAdminUser,
  getAdminBooking,
  getAdminBusiness,
  getAdminUser,
  refundPayment,
  verifyAdminBusiness,
  type AdminBookingDetail,
  type AdminBusinessDetail,
  type AdminUserDetail,
} from "@/lib/api";
import { AdminActionDialog } from "@/components/dashboard/AdminActionDialog";
import { AdminUserFormDialog } from "@/components/dashboard/AdminUserFormDialog";

type DetailKind = "users" | "businesses" | "bookings";

type DetailField = { label: string; value: string };

type DetailRecord = {
  user?: AdminUserDetail;
  business?: AdminBusinessDetail;
  booking?: AdminBookingDetail;
};

type ActionDialogState = {
  title: string;
  description: string;
  confirmLabel?: string;
  requireReason?: boolean;
  destructive?: boolean;
  onConfirm: (reason: string) => Promise<void> | void;
};

function asText(value: unknown, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}

export function AdminDetailPage({ kind, id }: { kind: DetailKind; id: string }) {
  const [fields, setFields] = useState<DetailField[]>([]);
  const [title, setTitle] = useState("Record");
  const [eyebrow, setEyebrow] = useState("DETAIL");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [record, setRecord] = useState<DetailRecord | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionDialog, setActionDialog] = useState<ActionDialogState | null>(null);
  const [userDialog, setUserDialog] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);

    const load = async () => {
      if (kind === "users") {
        const result = await getAdminUser(id);
        const user: AdminUserDetail = result.data;
        setRecord({ user });
        setTitle(user.customer?.firstName ? `${user.customer.firstName} ${user.customer.lastName}` : user.business?.name ?? user.email);
        setEyebrow("USER DETAIL");
        return [
          { label: "Email", value: user.email },
          { label: "Role", value: user.role },
          { label: "Status", value: user.isActive ? "Active" : "Inactive" },
          { label: "Email verified", value: user.emailVerified ? "Yes" : "No" },
          { label: "Last login", value: asText(user.lastLoginAt).slice(0, 16).replace("T", " ") },
          { label: "Joined", value: asText(user.createdAt).slice(0, 10) },
          { label: "Bookings", value: asText(user.customer?.bookingCount ?? user.business?.bookingCount ?? 0) },
          { label: "Vehicles / services", value: asText(user.customer?.vehicleCount ?? user.business?.serviceCount ?? 0) },
        ];
      }
      if (kind === "businesses") {
        const result = await getAdminBusiness(id);
        const business: AdminBusinessDetail = result.data;
        setRecord({ business });
        setTitle(business.name);
        setEyebrow("BUSINESS DETAIL");
        return [
          { label: "Verification", value: business.verificationStatus },
          { label: "Status", value: business.isActive ? "Active" : "Inactive" },
          { label: "Location", value: `${business.city}, ${business.state}` },
          { label: "Address", value: business.address },
          { label: "Phone", value: business.phone },
          { label: "Email", value: business.email },
          { label: "Rating", value: `${Number(business.rating || 0).toFixed(1)} ★` },
          { label: "Total revenue", value: `GH₵ ${Number(business.totalRevenue || 0).toFixed(2)}` },
          { label: "Bookings", value: asText(business._count?.bookings ?? 0) },
          { label: "Services", value: asText(business.services?.length ?? 0) },
        ];
      }
      const result = await getAdminBooking(id);
      const booking: AdminBookingDetail = result.data;
      setRecord({ booking });
      setTitle(booking.service?.name ?? "Booking");
      setEyebrow("BOOKING DETAIL");
      return [
        { label: "Status", value: booking.status },
        { label: "Date", value: asText(booking.date).slice(0, 10) },
        { label: "Time slot", value: asText(booking.timeSlot) },
        { label: "Customer", value: `${booking.customer.firstName} ${booking.customer.lastName}` },
        { label: "Business", value: booking.business.name },
        { label: "Vehicle", value: `${booking.vehicle.make} ${booking.vehicle.model} · ${booking.vehicle.licensePlate}` },
        { label: "Payment", value: booking.payment?.status ?? "No payment" },
        { label: "Total", value: `GH₵ ${Number(booking.totalPrice || 0).toFixed(2)}` },
      ];
    };

    load()
      .then((result) => {
        if (active) setFields(result);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          toast.error("Could not load this record.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, kind, refreshKey]);

  const refresh = () => setRefreshKey((current) => current + 1);
  const user = record?.user;
  const business = record?.business;
  const booking = record?.booking;
  const bookingClosed = booking
    ? ["CANCELLED", "REFUNDED", "COMPLETED"].includes(booking.status)
    : true;
  const canRefund = booking?.payment
    ? ["COMPLETED", "PARTIAL_REFUNDED"].includes(booking.payment.status)
    : false;

  return (
    <>
      <section className="cw-welcome cw-welcome-compact">
        <div>
          <div className="cw-eyebrow cw-eyebrow-dark">{eyebrow}</div>
          <h1>{title}</h1>
          <p>Review the details stored for this record.</p>
        </div>
        <div className="cw-detail-actions">
          {user && (
            <>
              <button className="cw-secondary-button" onClick={() => setUserDialog(true)} type="button">
                Edit user
              </button>
              {user.isActive ? (
                <button
                  className="cw-secondary-button cw-button-danger"
                  onClick={() =>
                    setActionDialog({
                      title: "Deactivate user",
                      description: "This immediately revokes all active sessions for the account.",
                      confirmLabel: "Deactivate user",
                      requireReason: true,
                      destructive: true,
                      onConfirm: async (reason) => {
                        await deactivateAdminUser(user.id, reason);
                        toast.success("User deactivated.");
                        refresh();
                      },
                    })
                  }
                  type="button"
                >
                  Deactivate
                </button>
              ) : (
                <button
                  className="cw-secondary-button"
                  onClick={() =>
                    setActionDialog({
                      title: "Activate user",
                      description: "The user will be able to sign in again immediately.",
                      confirmLabel: "Activate user",
                      onConfirm: async () => {
                        await activateAdminUser(user.id);
                        toast.success("User activated.");
                        refresh();
                      },
                    })
                  }
                  type="button"
                >
                  Activate
                </button>
              )}
            </>
          )}
          {business && (
            <>
              {business.verificationStatus === "PENDING" && (
                <>
                  <button
                    className="cw-secondary-button"
                    onClick={() =>
                      setActionDialog({
                        title: "Approve business",
                        description: "This business will be visible and bookable on Lumina.",
                        confirmLabel: "Approve business",
                        onConfirm: async () => {
                          await verifyAdminBusiness(business.id, { action: "APPROVE" });
                          toast.success("Business approved.");
                          refresh();
                        },
                      })
                    }
                    type="button"
                  >
                    Approve
                  </button>
                  <button
                    className="cw-secondary-button cw-button-danger"
                    onClick={() =>
                      setActionDialog({
                        title: "Reject business",
                        description: "The verification will be marked as rejected.",
                        confirmLabel: "Reject business",
                        requireReason: true,
                        destructive: true,
                        onConfirm: async (reason) => {
                          await verifyAdminBusiness(business.id, { action: "REJECT", reason });
                          toast.success("Business rejected.");
                          refresh();
                        },
                      })
                    }
                    type="button"
                  >
                    Reject
                  </button>
                </>
              )}
              {business.isActive && (
                <button
                  className="cw-secondary-button cw-button-danger"
                  onClick={() =>
                    setActionDialog({
                      title: "Deactivate business",
                      description: "This disables new bookings while preserving historical records.",
                      confirmLabel: "Deactivate business",
                      requireReason: true,
                      destructive: true,
                      onConfirm: async (reason) => {
                        await deactivateAdminBusiness(business.id, reason);
                        toast.success("Business deactivated.");
                        refresh();
                      },
                    })
                  }
                  type="button"
                >
                  Deactivate
                </button>
              )}
            </>
          )}
          {booking && (
            <>
              {!bookingClosed && (
                <button
                  className="cw-secondary-button cw-button-danger"
                  onClick={() =>
                    setActionDialog({
                      title: "Cancel booking",
                      description: "The reserved slot will be released for other customers.",
                      confirmLabel: "Cancel booking",
                      requireReason: true,
                      destructive: true,
                      onConfirm: async (reason) => {
                        await cancelAdminBooking(booking.id, reason);
                        toast.success("Booking cancelled.");
                        refresh();
                      },
                    })
                  }
                  type="button"
                >
                  Cancel booking
                </button>
              )}
              {canRefund && booking.payment && (
                <button
                  className="cw-secondary-button"
                  onClick={() =>
                    setActionDialog({
                      title: "Refund payment",
                      description: "This marks the payment as refunded. Ensure the Stripe refund was issued.",
                      confirmLabel: "Refund payment",
                      requireReason: true,
                      destructive: true,
                      onConfirm: async (reason) => {
                        await refundPayment(booking.payment!.id, { reason });
                        toast.success("Payment marked as refunded.");
                        refresh();
                      },
                    })
                  }
                  type="button"
                >
                  Refund payment
                </button>
              )}
            </>
          )}
          <Link className="cw-primary-button" href={`/admin/${kind}`}>
            <ArrowLeft size={18} />
            <span>Back to list</span>
          </Link>
        </div>
      </section>

      <section className="cw-panel cw-detail-panel">
        <div className="cw-panel-heading">
          <h2>Record details</h2>
        </div>
        {loading ? (
          <p className="cw-empty-inline">Loading record…</p>
        ) : failed ? (
          <p className="cw-empty-inline">This record could not be loaded.</p>
        ) : (
          <div className="cw-detail-grid">
            {fields.map((field) => (
              <div className="cw-detail-item" key={field.label}>
                <span>{field.label}</span>
                <strong>{field.value}</strong>
              </div>
            ))}
          </div>
        )}
        <div className="cw-pagination cw-pagination-single">
          <Link className="cw-view-all" href={`/admin/${kind}`}>
            Return to {kind} <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {actionDialog && (
        <AdminActionDialog
          confirmLabel={actionDialog.confirmLabel}
          destructive={actionDialog.destructive}
          description={actionDialog.description}
          onClose={() => setActionDialog(null)}
          onConfirm={actionDialog.onConfirm}
          requireReason={actionDialog.requireReason}
          title={actionDialog.title}
        />
      )}
      {userDialog && user && (
        <AdminUserFormDialog
          onClose={() => setUserDialog(false)}
          onSaved={refresh}
          user={user}
        />
      )}
    </>
  );
}
