import { defineField, defineType } from "sanity";

export const user = defineType({
  name: "user",
  title: "User Account",
  type: "document",
  fields: [
    defineField({
      name: "email",
      title: "Email",
      type: "string",
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: "name",
      title: "Full Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "passwordHash",
      title: "Password Hash",
      type: "string",
      hidden: true,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "string",
      options: {
        list: [
          { title: "Super Admin (Agency)", value: "super_admin" },
          { title: "Client Admin", value: "client_admin" },
          { title: "Client Member", value: "client_member" },
        ],
        layout: "radio",
      },
      initialValue: "client_admin",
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
      name: "orgId",
      title: "Organization ID",
      type: "string",
    }),
    defineField({
      name: "isActive",
      title: "Is Active",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "createdAt",
      title: "Created At",
      type: "datetime",
    }),
  ],
  preview: {
    select: { title: "name", subtitle: "email", role: "role" },
    prepare({ title, subtitle, role }) {
      return {
        title,
        subtitle: `${subtitle} (${role || "user"})`,
      };
    },
  },
});
