import { defineField, defineType } from "sanity";

/**
 * Agency / Client Organization document.
 * Document _id convention: `org.<orgId>` (e.g. `org.org_demo` or `org.org_2t...`).
 * The raw orgId string on every document remains the tenant-isolation key.
 */
export const organization = defineType({
  name: "organization",
  title: "Agency Workspace",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Agency / Workspace Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Workspace Slug",
      type: "string",
      description: "Identifier e.g. 'vertex-talent'",
    }),
    defineField({
      name: "clerkOrgId",
      title: "Legacy / System Org ID",
      type: "string",
      description: "Identifier matching document _id suffix (org.<id>)",
    }),
    defineField({
      name: "imageUrl",
      title: "Logo URL",
      type: "url",
    }),
    defineField({
      name: "plan",
      title: "Subscription Plan",
      type: "string",
      options: {
        list: [
          { title: "Starter / Free", value: "free" },
          { title: "Pro Desk", value: "pro" },
          { title: "Scale Agency", value: "scale" },
          { title: "Custom Enterprise", value: "enterprise" },
        ],
      },
      initialValue: "pro",
    }),
    defineField({
      name: "subscriptionStatus",
      title: "Subscription Status",
      type: "string",
      options: {
        list: [
          { title: "Active", value: "active" },
          { title: "Expired (Awaiting UPI Payment)", value: "expired" },
          { title: "Suspended by Agency", value: "suspended" },
          { title: "Trial", value: "trial" },
        ],
      },
      initialValue: "active",
    }),
    defineField({
      name: "validUntil",
      title: "Subscription Valid Until",
      type: "datetime",
      description: "Date until which workspace has active access",
    }),
    defineField({
      name: "featureFlags",
      title: "Granular Feature Flags",
      type: "object",
      fields: [
        defineField({
          name: "ai_agent",
          title: "AI Talent Agent (Vetra)",
          type: "boolean",
          initialValue: true,
        }),
        defineField({
          name: "unlimited_jobs",
          title: "Unlimited Open Jobs",
          type: "boolean",
          initialValue: true,
        }),
        defineField({
          name: "unlimited_candidates",
          title: "Unlimited Candidates",
          type: "boolean",
          initialValue: true,
        }),
      ],
    }),
    defineField({
      name: "quotas",
      title: "Workspace Quotas & Limits",
      type: "object",
      fields: [
        defineField({
          name: "maxJobs",
          title: "Max Jobs Limit (if not unlimited)",
          type: "number",
        }),
        defineField({
          name: "maxCandidates",
          title: "Max Candidates Limit (if not unlimited)",
          type: "number",
        }),
        defineField({
          name: "maxSeats",
          title: "Max Recruiter Seats",
          type: "number",
          initialValue: 5,
        }),
        defineField({
          name: "maxStorageMb",
          title: "Storage Limit (MB)",
          type: "number",
          initialValue: 1000,
        }),
      ],
    }),
    defineField({
      name: "notes",
      title: "Agency Admin Internal Notes",
      type: "text",
      rows: 3,
    }),
    defineField({ name: "createdAt", title: "Created at", type: "datetime" }),
    defineField({ name: "deletedAt", title: "Deleted at", type: "datetime" }),
    defineField({ name: "syncedAt", title: "Last updated", type: "datetime" }),
  ],
  preview: {
    select: { title: "name", subtitle: "plan", status: "subscriptionStatus" },
    prepare({ title, subtitle, status }) {
      return {
        title,
        subtitle: `${subtitle?.toUpperCase() || "PLAN"} · ${status || "active"}`,
      };
    },
  },
});
