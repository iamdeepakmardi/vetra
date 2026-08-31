import { defineField, defineType } from "sanity";

export const paymentRecord = defineType({
  name: "paymentRecord",
  title: "Payment Record",
  type: "document",
  fields: [
    defineField({
      name: "orgId",
      title: "Organization ID",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "organization",
      title: "Organization",
      type: "reference",
      to: [{ type: "organization" }],
      weak: true,
    }),
    defineField({
      name: "amount",
      title: "Amount",
      type: "number",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "currency",
      title: "Currency",
      type: "string",
      initialValue: "INR",
    }),
    defineField({
      name: "paymentMethod",
      title: "Payment Method",
      type: "string",
      options: {
        list: [
          { title: "UPI (Google Pay / PhonePe / Paytm / BHIM)", value: "upi" },
          {
            title: "Direct Bank Transfer (NEFT / IMPS)",
            value: "bank_transfer",
          },
          { title: "Wire / International", value: "wire" },
          { title: "Cash / Direct", value: "cash" },
        ],
      },
      initialValue: "upi",
    }),
    defineField({
      name: "utrNumber",
      title: "UTR / Transaction Reference Number",
      type: "string",
      description: "12-digit UPI reference number or bank transaction ID",
    }),
    defineField({
      name: "status",
      title: "Verification Status",
      type: "string",
      options: {
        list: [
          { title: "Pending Verification", value: "pending" },
          { title: "Approved", value: "approved" },
          { title: "Rejected", value: "rejected" },
        ],
      },
      initialValue: "pending",
    }),
    defineField({
      name: "billingMonths",
      title: "Billing Extension (Months)",
      type: "number",
      initialValue: 1,
    }),
    defineField({
      name: "submittedBy",
      title: "Submitted By (Name/Email)",
      type: "string",
    }),
    defineField({
      name: "notes",
      title: "Agency / Admin Notes",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "submittedAt",
      title: "Submitted At",
      type: "datetime",
    }),
    defineField({
      name: "verifiedAt",
      title: "Verified At",
      type: "datetime",
    }),
  ],
  preview: {
    select: {
      orgId: "orgId",
      amount: "amount",
      currency: "currency",
      status: "status",
      utr: "utrNumber",
    },
    prepare({ orgId, amount, currency, status, utr }) {
      return {
        title: `${currency} ${amount} (${status})`,
        subtitle: `Org: ${orgId} · UTR: ${utr || "N/A"}`,
      };
    },
  },
});
