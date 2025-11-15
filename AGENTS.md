### Project Overview

Nuxt.js (v4) TypeScript application with SQLite database and Nuxt UI 4

**Tech Stack:**
- **Framework:** Nuxt.js v4 + TypeScript + Nuxt UI 4
- **Database:** SQLite + Drizzle ORM  
- **Auth:** basic auth
- **State:** `@tanstack/vue-query` + Zod validation
- **Tools:** ESLint, Lucide Icons
- **Package Manager:** pnpm

### Coding Style & Patterns

#### Directory Structure

Standard Nuxt.js structure:
- `app/`: Frontend (components/, composables/, pages/, assets/, utils/)
- `server/`: Backend (api/, database/, utils/)  
- `shared/`: Shared types & schemas (available to both frontend/backend)

#### Frontend Patterns

**Vue Query (Required):**
- Use `useQuery` with `suspense` + `onServerPrefetch` for data fetching
- Use `useMutation` for create/update/delete operations  
- Global error handling configured in `app/plugins/vue-query.ts`
- **Import vue-query functions explicitly**: `import { useQuery, useMutation } from "@tanstack/vue-query"`

```typescript
// Data fetching pattern
import { useQuery } from "@tanstack/vue-query";

const { data, suspense, isLoading } = useQuery({
  queryKey: ["projects", page, search],
  queryFn: () => getProjectList({ page: page.value, search: search.value }),
});
onServerPrefetch(async () => await suspense());

// Mutation pattern  
import { useMutation } from "@tanstack/vue-query";

const { mutate: createProject, isPending } = useMutation({
  mutationFn: (data: ProjectCreateBody) => createProject(data),
  onSuccess: (data) => {
    toast.add({ title: "Success", color: "success" });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  },
});
```
**Routing:**
- Use `useRouteQuery("page", 1, { transform: Number })` instead of `route.query`
- Use `useRouteParams<string>("slug")` instead of `route.params`  
- Use named routes: `navigateTo({ name: "projects" })` instead of hardcoded paths
- **🚨 CRITICAL: Nested Page Layouts** - In Nuxt's nested page system, folder names automatically act as layouts
  ```typescript
  // ❌ Wrong - Don't define layout in nested pages
  // app/pages/dashboard/photoshoots/create.vue
  definePageMeta({
    layout: "dashboard", // ❌ Redundant - dashboard folder already acts as layout
  });
  
  // ✅ Correct - Let Nuxt handle nested layouts automatically
  // app/pages/dashboard/photoshoots/create.vue
  // No definePageMeta needed - dashboard folder automatically provides layout
  ```
**Composables & Error Handling:**
```typescript
// Composable pattern with type exports
export const useCompanies = (query?: PublicCompanyListQuery) => {
  return $fetch("/api/companies", { query });
};
export type CompaniesResponse = Awaited<ReturnType<typeof useCompanies>>;

// API error handling
if (!item) throw createError({ statusCode: 404, statusMessage: "Not found" });
```


**Other Key Patterns:**
- **Validation:** Use `getValidatedQuery(event, Schema.parse)` and `readValidatedBody(event, Schema.parse)` (NOT `getValidatedBody`)
- **Database:** Use `dbid()`, `timestamps`, proper indexing in Drizzle schemas
- **Auth:** `useUserSession()` (client), use `event.context.userId` (server) - middleware handles auth verification
- **UI Config:** Configure global UI settings in `app.config.ts`
- **Props:** Use TypeScript interfaces with `withDefaults(defineProps<Props>(), {...})`
- **Auto-Imports:** Composables, Nuxt utilities, and shared schemas are auto-imported - avoid manual imports unless necessary
- **Server Context:** Access `userId` and `websiteId` from `event.context` instead of calling `requireUserSession()` in protected routes
- **Template Refs:** Use `useTemplateRef("refName")` instead of `ref()` for template references (Vue 3.5+)
- **v-model:** Use `defineModel()` instead of `modelValue` prop + `update:modelValue` emit (Vue 3.4+)

### v-model with defineModel Pattern

**🚨 CRITICAL: Always use `defineModel()` for component v-model, never the old `modelValue` prop + `update:modelValue` emit pattern**

**Modern Pattern (Vue 3.4+):**
```vue
<script setup lang='ts'>
// ✅ Correct - Use defineModel for v-model
const model = defineModel<YourType>();

// Access and modify the model value
function updateValue() {
  model.value = newValue;
}
</script>

<template>
  <div>{{ model }}</div>
</template>
```

**Parent Usage:**
```vue
<template>
  <MyComponent v-model="myData" />
</template>
```

**Old Pattern (Deprecated):**
```vue
<script setup lang='ts'>
// ❌ Wrong - Don't use this pattern
const props = defineProps<{
  modelValue: YourType;
}>();

const emits = defineEmits<{
  "update:modelValue": [YourType];
}>();

function updateValue() {
  emits("update:modelValue", newValue);
}
</script>
```

**Key Benefits:**
- **Cleaner Code**: Eliminates verbose prop/emit boilerplate
- **Better TypeScript**: Improved type inference and safety
- **Modern Vue**: Following Vue 3.4+ best practices
- **Automatic Binding**: Vue handles two-way synchronization
- **Simplified Parent**: No need for manual event handlers

### Form Patterns

**Required Structure:** Use `UForm` with `reactive` state + separate mutations for create/update.

```typescript
import { useMutation } from "@tanstack/vue-query";
import type { FormSubmitEvent } from "@nuxt/ui";

// State management
const state = reactive<Partial<CreateBody | UpdateBody>>({
  name: props.item?.name || "",
  tags: props.item?.tags || [],
});

// Separate mutations  
const { mutate: createItem, isPending: isCreating } = useMutation({
  mutationFn: (data: CreateBody) => useItemCreate(props.projectId, data),
  onSuccess: () => {
    toast.add({ title: "Created", color: "success" });
    queryClient.invalidateQueries({ queryKey: ["items", props.projectId] });
  },
});

// Form submission
const onSubmit = (event: FormSubmitEvent<CreateBody | UpdateBody>) => {
  props.item ? updateItem(event.data) : createItem(event.data);
};
```

**Template:** Use `UFormField` (not `UFormGroup`) within `UForm`
```vue
<UForm :state="state" @submit="onSubmit">
  <UFormField label="Name" required>
    <UInput v-model="state.name" required />
  </UFormField>
</UForm>
```

**Key Rules:**
- Always use `UForm` + `FormSubmitEvent<Type>` with proper typing
- Import `FormSubmitEvent` from `@nuxt/ui`: `import type { FormSubmitEvent } from "@nuxt/ui"`
- Use `reactive` state (not `useForm`)
- Separate create/update mutations
- Use `UFormField` within `UForm`
- Import vue-query functions explicitly: `import { useQuery, useMutation } from "@tanstack/vue-query"`


### API & Database Patterns

**API Response:** Consistent pagination structure
```typescript
return { results: items, pagination: { page, limit, total } };
```

**Database Queries:** Use Drizzle with proper where clauses
```typescript
const where = and(
  term ? ilike(tables.companies.name, `%${term}%`) : undefined
);
const [results, total] = await Promise.all([
  db.select().from(tables.companies).where(where).limit(limit),
  db.$count(tables.companies, where),
]);
```

**Drizzle Common Patterns:**
```typescript
// Filter null values before using inArray to avoid TypeScript errors
const memberWebsiteIds = userWebsiteIds.map(w => w.websiteId).filter((id): id is string => id !== null);

// Conditional where clauses with inArray
const whereClause = memberWebsiteIds.length > 0
  ? or(
      eq(tables.websites.ownerId, userId),
      inArray(tables.websites.id, memberWebsiteIds),
    )
  : eq(tables.websites.ownerId, userId);

// Database transactions for cascading deletes
await db.transaction(async (tx) => {
  await tx.delete(tables.websiteUsers).where(eq(tables.websiteUsers.websiteId, websiteId));
  await tx.delete(tables.domainVerifications).where(eq(tables.domainVerifications.websiteId, websiteId));
  await tx.delete(tables.websites).where(eq(tables.websites.id, websiteId));
});

// Check relations file for correct relation names (use `members` not `websiteUsers` in queries)
with: {
  members: { where: eq(tables.websiteUsers.userId, userId) }, // ✅ Correct
  websiteUsers: { where: ... }, // ❌ Wrong - check relations.ts
}
```

### Common Mistakes to Avoid

**❌ Don't:**
- **🚨 Create custom components without searching Nuxt UI MCP first**
- **🚨 Use hardcoded colors (bg-white, bg-gray-50, text-gray-900) - use semantic tokens (bg-muted, text-highlighted)**
- **🚨 Create custom cards/empty states/containers - use UCard, UEmpty, UContainer**
- **🚨 Define layouts in nested pages (folder names automatically act as layouts)**
- Use direct API calls instead of `useMutation`
- Miss `suspense` + `onServerPrefetch` in `useQuery`
- Use render functions in table columns (use cell slots)
- Use table pagination (use separate `UPagination`)
- Use `UDropdown` (use `UDropdownMenu`)
- Use `UToggle` (use `USwitch`)
- Use `UFormGroup` (use `UFormField`)
- Use `route.query` directly (use `useRouteQuery`)
- Use `any` type assertions (use `as const` or proper typing)
- Use `getValidatedBody` (use `readValidatedBody`)
- Create unused variables (causes linting errors)
- Use `inArray` with potentially null values without filtering first
- Assume relation names in queries (always check `relations.ts`)
- Import auto-imported functions like composables, unless specifically needed
- Use `requireUserSession()` in API routes (use `event.context.userId` instead)
- Manually call `queryClient.invalidateQueries()` (auto-invalidation handles this)
- **Use `ref()` for template references (use `useTemplateRef("name")` instead)**
- **Use `modelValue` prop + `update:modelValue` emit (use `defineModel()` instead)**
- **NEVER** run `pnpm dev` or `pnpm build` (user manages these)
- **NEVER** generate database migrations with `drizzle-kit` (user handles deployment migrations)

**❌ Zod Anti-Patterns:**
- **🚨 NEVER use inline TypeScript union types in database schemas**
  ```typescript
  // ❌ Wrong - inline union types
  status: text().$type<"DRAFT" | "READY" | "GENERATING">().notNull()
  
  // ✅ Correct - use Zod enum
  status: text().$type<PhotoshootStatus>().notNull()
  ```
- **🚨 NEVER duplicate enum definitions across files**
  ```typescript
  // ❌ Wrong - duplicate enum definitions
  // In photoshoots.schema.ts
  status: z.enum(["DRAFT", "READY", "GENERATING"]).optional()
  // In generation.schema.ts  
  status: z.enum(["DRAFT", "READY", "GENERATING"]).optional()
  
  // ✅ Correct - reuse centralized enum
  status: PhotoshootStatusSchema.optional()
  ```
- **🚨 NEVER use `any` types with Zod schemas**
  ```typescript
  // ❌ Wrong - any types
  const schema = z.object({ data: z.any() });
  
  // ✅ Correct - proper typing
  const schema = z.object({ data: z.string() });
  ```
- **🚨 NEVER forget to export both schema and inferred type**
  ```typescript
  // ❌ Wrong - missing type export
  export const UserSchema = z.object({ name: z.string() });
  
  // ✅ Correct - export both
  export const UserSchema = z.object({ name: z.string() });
  export type User = z.infer<typeof UserSchema>;
  ```
- **🚨 NEVER use `getValidatedBody` (use `readValidatedBody`)**
  ```typescript
  // ❌ Wrong - deprecated function
  const body = await getValidatedBody(event, Schema.parse);
  
  // ✅ Correct - use readValidatedBody
  const body = await readValidatedBody(event, Schema.parse);
  ```
### Nuxt UI Component Patterns

**🚨 IMPORTANT:** Always search Nuxt UI MCP before using any component to ensure correct names and usage.

**Tables:** Use cell slots, not render functions. **Always import `TableColumn` type and use proper column definitions with `accessorKey` and `header`.**

```vue
<script setup lang='ts'>
import type { TableColumn } from "@nuxt/ui";

// Define columns with proper typing using inferred types from composables
const columns: TableColumn<ItemType>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'actions', header: '' },
];
</script>

<template>
  <UTable :columns="columns" :data="data">
    <template #name-cell="{ row }">
      <div>{{ row.original.name }}</div>
    </template>
  </UTable>
  <UPagination v-model:page="page" :total="total" />
</template>
```

**Key Rules for Tables:**
- **ALWAYS** import `TableColumn` type: `import type { TableColumn } from "@nuxt/ui"`
- Use `accessorKey` (NOT `key`) for column field names
- Use `header` (NOT `label`) for column headers
- Type columns array: `TableColumn<YourItemType>[]` where `YourItemType` is the inferred item type from composable
- Access row data via `row.original.fieldName` in cell slots
- Example with inferred types from composable:
  ```typescript
  // In composable
  export type ServiceRouteItem = NonNullable<ServiceRoutesResponse>[number];

  // In component
  const columns: TableColumn<ServiceRouteItem>[] = [
    { accessorKey: 'type', header: 'Type' },
  ];
  ```

**Components:**
- Use `UDropdownMenu` (not `UDropdown`)
- Use `USwitch` (not `UToggle`)
- Use `UFormField` within `UForm` (not `UFormGroup`)
- Use `UCard` for card layouts (not custom divs with borders)
- Use `UEmpty` for empty states (not custom empty state HTML)
- Use `UContainer` for page containers (not custom max-width divs)

**🚨 CRITICAL: Dark Mode & Semantic Colors**

This application uses **dark mode only** and all styling must use Nuxt UI semantic color tokens:

**Background Colors:**
- `bg-default` - Default background (auto-adapts to dark mode)
- `bg-muted` - Muted/subtle background (for page backgrounds)
- `bg-elevated` - Elevated surfaces (for cards, modals)
- `bg-accented` - Accented background
- `bg-inverted` - Inverted background

**Text Colors:**
- `text-highlighted` - Primary/heading text
- `text-default` - Body text
- `text-toned` - Slightly muted text
- `text-muted` - Secondary text
- `text-dimmed` - Tertiary/subtle text
- `text-inverted` - Inverted text

**Border Colors:**
- `border-default` - Default borders
- `border-muted` - Muted borders
- `border-accented` - Accented borders
- `border-inverted` - Inverted borders

**Semantic Colors:**
- `text-primary`, `bg-primary` - Primary color
- `text-success`, `bg-success` - Success states
- `text-error`, `bg-error` - Error states
- `text-warning`, `bg-warning` - Warning states
- `text-info`, `bg-info` - Info states
- `text-neutral`, `bg-neutral` - Neutral states

**❌ NEVER use:**
- Hardcoded colors: `bg-white`, `bg-gray-50`, `text-gray-900`, etc.
- Hex colors: `#ffffff`, `#000000`, etc.
- RGB colors without CSS variables
- Custom color classes that don't adapt to dark mode

**✅ ALWAYS use:**
- Nuxt UI semantic color tokens listed above
- Built-in Nuxt UI components (UCard, UEmpty, UContainer, etc.)
- CSS variables for third-party component theming: `rgb(var(--ui-color-neutral-800))`

**Example - Third-Party Component Dark Mode:**
```css
.dark {
  .external-component {
    background: rgb(var(--ui-color-neutral-800));
    border: 1px solid rgb(var(--ui-color-neutral-700));
    color: rgb(var(--ui-color-neutral-200));
  }
}
```

#### Backend Structure

**API Routes:** File-based routing in `server/api/`
- `server/api/users/index.get.ts` → `GET /api/users`
- `server/api/users/[uid]/index.get.ts` → `GET /api/users/:uid`

**Database:** Drizzle ORM with global `db` and `tables` objects
- Schemas in `server/database/schema/` 
- Relations in `server/database/schema/relations.ts`
- Auto-imported in all server files

```typescript
// API route example - use event.context for auth info
export default eventHandler(async (event) => {
  const { userId } = event.context; // Available after middleware auth
  const uid = getRouterParam(event, "uid");
  const [user] = await db.select().from(tables.users).where(eq(tables.users.uid, uid!));
  if (!user) throw createError({ statusCode: 404, statusMessage: "User not found" });
  return user;
});
```

#### TypeScript & Schemas

**Zod Schemas:** Located in `shared/types/`, named as `[Domain][Context][Type]Schema`
- `UserCreateBodySchema`, `UserListQuerySchema`, `AuthSignInBodySchema`
- Types inferred: `export type UserCreateBody = z.infer<typeof UserCreateBodySchema>`

**🚨 CRITICAL: Zod for Everything - Database Enums & Validation**

**Database Enums:** All database enum types MUST be defined as Zod schemas in `shared/types/database.schema.ts`
```typescript
// ✅ Centralized database enums
export const PhotoshootStatusSchema = z.enum([
  "DRAFT", "READY", "GENERATING", "COMPLETED", "FAILED"
]);
export type PhotoshootStatus = z.infer<typeof PhotoshootStatusSchema>;

export const PaymentStatusSchema = z.enum([
  "FREE_TRIAL", "PAYMENT_REQUIRED", "PAID", "FAILED", "REFUNDED"
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
```

**Database Schema Usage:** Use inferred types in Drizzle schemas
```typescript
// ✅ Use Zod-inferred types in database schema
import type { PhotoshootStatus, PaymentStatus } from "../../../shared/types/database.schema";

export const photoshoots = pgTable("photoshoots", {
  status: text().$type<PhotoshootStatus>().notNull().default("DRAFT"),
  paymentStatus: text().$type<PaymentStatus>().notNull().default("FREE_TRIAL"),
});
```

**API Validation:** Use Zod schemas for all validation
```typescript
// ✅ Use Zod schemas for API validation
import { PhotoshootStatusSchema } from "../../../shared/types/database.schema";

export const PhotoshootUpdateBodySchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  status: PhotoshootStatusSchema.optional(), // ✅ Reuse database enum
});
```

**Key Rules:**
- **NEVER** use inline TypeScript union types in database schemas
- **ALWAYS** define database enums as Zod schemas first
- **ALWAYS** use `z.infer<typeof Schema>` for TypeScript types
- **ALWAYS** reuse database enum schemas in API validation
- **ALWAYS** import types from `shared/types/database.schema.ts`

### Zod Schema Patterns & Best Practices

**Schema Organization:**
```
shared/types/
├── database.schema.ts     # All database enums & types
├── auth.schema.ts         # Authentication schemas
├── photoshoots.schema.ts  # Photoshoot domain schemas
├── people.schema.ts       # People domain schemas
├── generation.schema.ts   # Generation domain schemas
└── shared.schema.ts       # Common utilities (pagination, etc.)
```

**Schema Naming Convention:**
```typescript
// ✅ Consistent naming pattern
export const [Domain][Context][Type]Schema = z.object({...});
export type [Domain][Context][Type] = z.infer<typeof [Domain][Context][Type]Schema>;

// Examples:
export const PhotoshootCreateBodySchema = z.object({...});
export type PhotoshootCreateBody = z.infer<typeof PhotoshootCreateBodySchema>;

export const UserListQuerySchema = z.object({...});
export type UserListQuery = z.infer<typeof UserListQuerySchema>;
```

**Database Enum Patterns:**
```typescript
// ✅ Define all database enums in database.schema.ts
export const PhotoshootStatusSchema = z.enum([
  "DRAFT", "READY", "GENERATING", "COMPLETED", "FAILED"
]);
export type PhotoshootStatus = z.infer<typeof PhotoshootStatusSchema>;

// ✅ Use in database schema
import type { PhotoshootStatus } from "../../../shared/types/database.schema";
status: text().$type<PhotoshootStatus>().notNull().default("DRAFT"),

// ✅ Reuse in API validation
import { PhotoshootStatusSchema } from "../../../shared/types/database.schema";
status: PhotoshootStatusSchema.optional(),
```

**API Validation Patterns:**
```typescript
// ✅ Request body validation
export const PhotoshootCreateBodySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  photoshootTypeId: z.uuid("Invalid photoshoot type ID"),
  participants: z.array(ParticipantCreateBodySchema).min(1, "At least one participant required"),
});

// ✅ Query parameter validation
export const PhotoshootListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: PhotoshootStatusSchema.optional(), // ✅ Reuse database enum
  photoshootTypeId: z.uuid().optional(),
});

// ✅ API route usage
export default eventHandler(async (event) => {
  const body = await readValidatedBody(event, PhotoshootCreateBodySchema.parse);
  const query = getValidatedQuery(event, PhotoshootListQuerySchema.parse);
});
```

**Type Inference Patterns:**
```typescript
// ✅ Always export both schema and inferred type
export const UserCreateBodySchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
});
export type UserCreateBody = z.infer<typeof UserCreateBodySchema>;

// ✅ Use in composables with full type safety
export const useUserCreate = (data: UserCreateBody) => {
  return $fetch("/api/users", { 
    method: "POST", 
    body: data 
  });
};
export type UserCreateResponse = Awaited<ReturnType<typeof useUserCreate>>;
```

**Common Zod Patterns:**
```typescript
// ✅ UUID validation
z.uuid("Invalid ID format")

// ✅ Email validation
z.string().email("Valid email is required")

// ✅ Optional with defaults
z.coerce.number().int().min(1).default(1)

// ✅ Array validation
z.array(z.string()).min(1, "At least one item required")

// ✅ Enum validation (reuse database enums)
PhotoshootStatusSchema.optional()

// ✅ Conditional validation
z.object({
  type: z.enum(["FREE", "PAID"]),
  amount: z.number().optional(),
}).refine((data) => {
  return data.type === "FREE" || (data.type === "PAID" && data.amount);
}, {
  message: "Amount is required for paid plans",
  path: ["amount"],
});
```

**Error Handling:**
```typescript
// ✅ Consistent error messages
z.string().min(1, "Name is required")
z.uuid("Invalid ID format")
z.string().email("Valid email is required")

// ✅ Custom validation with clear messages
.refine((data) => data.endDate > data.startDate, {
  message: "End date must be after start date",
  path: ["endDate"],
})
```

**Linting:** ESLint with `@nuxt/eslint`, double quotes + semicolons

### Development Workflow

**Package Manager:** pnpm only
- `pnpm install`, `pnpm add <package>` (ask user first before adding new deps)

**Commit Messages:** Conventional Commits format
```
<type>(<scope>): <subject>

<body>
```

**Types:** feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert

**Example:** `feat(auth): add password reset functionality`

**Scripts:**
- `pnpm dev` - Development server (**NEVER run this - user manages server**)
- `pnpm build` - Production build (**NEVER run this - user manages builds**)
- `pnpm lint:fix` - Fix linting issues (**USE as needed**)
- `pnpm typecheck` - Type checking (**USE as needed - run `pnpm nuxt prepare` first**)
- `pnpm nuxt prepare` - Generate types and imports (**USE when auto-imports are missing**)

**Testing/Debugging Workflow:**
```bash
# Always run after significant API changes
pnpm nuxt prepare  # Generate types first
pnpm typecheck     # Catch TypeScript errors
pnpm lint:fix      # Fix ESLint issues

# Common errors to watch for:
# - "Cannot find module" errors → run pnpm nuxt prepare first
# - "Cannot find name 'getValidatedBody'" → use readValidatedBody
# - "Property 'role' does not exist on type 'never'" → check relations.ts for correct names
# - "No overload matches this call" with inArray → filter null values first
# - "assigned but never used" → remove unused variables
```

**Zod Implementation Workflow:**
```bash
# 1. Define database enums first
# Create/update shared/types/database.schema.ts with all enum schemas

# 2. Update database schemas
# Replace inline union types with Zod-inferred types

# 3. Update API validation schemas  
# Replace inline enums with imported database enum schemas

# 4. Verify type safety
pnpm nuxt prepare  # Generate types
pnpm typecheck     # Verify no TypeScript errors

# 5. Test runtime validation
# Verify Zod schemas work correctly with valid/invalid data
```

**Zod Benefits:**
- **Type Safety**: End-to-end type safety from database to UI
- **Runtime Validation**: Catch invalid data at API boundaries
- **Single Source of Truth**: Centralized enum definitions
- **Auto-Imports**: All schemas available across the application
- **Consistency**: Same validation rules everywhere
- **Developer Experience**: Full IntelliSense and autocomplete
- **Error Prevention**: Invalid enum values caught at runtime

**Database:** Drizzle migrations in `drizzle.config.ts`
- **NEVER** generate database migrations using `drizzle-kit` or commands like `pnpm db:generate`/`pnpm db:migrate`
- User will generate migrations manually when needed for deployment
- Database schema changes are sufficient for development - migrations only needed for production deployment
- Use `pnpm db:push` for rapid prototyping only

**Shared Directory:** `shared/` available to both frontend/backend with full TypeScript support

**Auto-Imports:** Files in `app/components/`, `app/composables/`, `app/utils/`, `server/utils/`, `shared/` are auto-imported
- Component naming: `app/components/User/ActionButton.vue` → `<UserActionButton />`  
- Server utilities from `server/utils/` are auto-imported in server-side code
- Shared utilities and types from `shared/` are auto-imported in both server and app contexts
- Types generated in `.nuxt/` directory
- **Critical**: Run `pnpm nuxt prepare` to regenerate auto-imports after adding new files or when imports are missing
- **Import Errors**: If getting "Cannot find module" errors, always run `pnpm nuxt prepare` first

**Type Inference:** End-to-end type safety from database to UI
- Shared Zod schemas in `shared/types/` generate TypeScript types
- API routes auto-infer return types for `$fetch`
- Composables bridge API and components with full type safety

```typescript
// Composable with type exports
export const useProjectList = (query?: ProjectListQuery) => {
  return $fetch("/api/projects", { query });
};
export type ProjectListResponse = Awaited<ReturnType<typeof useProjectList>>;
export type ProjectListResponseItem = ProjectListResponse["results"][number];
```

### Select Components

**Reusable selects** organized by domain: `app/components/[Domain]/[Entity]Select.vue`

**Two patterns:**

1. **Static options**
```vue
<script setup lang='ts'>
const options = [{ label: "High", value: "HIGH" }];
defineOptions({ inheritAttrs: false });
</script>
<template>
  <USelectMenu :items="options" v-bind="$attrs" class="w-full" />
</template>
```

2. **Dynamic with search**  
```vue
<script setup lang='ts'>
const searchTerm = ref<string>();
const debouncedSearchTerm = useDebounce(searchTerm, 250);
const { data: users, isLoading } = useQuery({
  queryKey: ["users", debouncedSearchTerm],
  queryFn: () => getUsers({ term: debouncedSearchTerm.value }),
});
</script>
<template>
  <USelectMenu v-model:search-term="searchTerm" :items="userOptions" :loading="isLoading" />
</template>
```

**Usage:** `<UserSelect v-model="selectedUser" />`, `<TestCasePrioritySelect v-model="priority" />`

### Icons

**Lucide Icons** with `i-lucide-` prefix. Two usage patterns:

1. **Component `icon` attributes** (preferred): `<UButton icon="i-lucide-plus">Add</UButton>`
2. **Standalone `<UIcon>`** (custom placement): `<UIcon name="i-lucide-user" class="w-5 h-5" />`

**Find icons:** [lucide.dev](https://lucide.dev/)

**Common icons:** `i-lucide-plus`, `i-lucide-pencil`, `i-lucide-trash-2`, `i-lucide-search`, `i-lucide-user`

### Component Reference

**🚨 CRITICAL RULE: Always Search Nuxt UI MCP Before Creating Components**

**BEFORE creating ANY component or primitive:**
1. **Search Nuxt UI MCP first** - Use the available MCP tools to find existing components
2. **Check component availability** - Never assume a component exists or doesn't exist
3. **Verify correct component names** - Many common names are different in Nuxt UI (e.g., `USwitch` not `UToggle`)
4. **Only create custom components as last resort** - When Nuxt UI doesn't provide the functionality

**Component Development Workflow:**
```
🚨 STEP 1: SEARCH NUXT UI MCP FIRST
├── Use mcp__nuxt-ui-remote__search_components_by_category
├── Use mcp__nuxt-ui-remote__list_components
└── Use mcp__nuxt-ui-remote__get_component for details

🚨 STEP 2: VERIFY COMPONENT EXISTS
├── Check exact component names (USwitch, UDropdownMenu, etc.)
├── Verify props, slots, and events match your needs
└── Test with mcp__nuxt-ui-remote__get_component_metadata

🚨 STEP 3: CREATE CUSTOM ONLY IF NECESSARY
├── Only when Nuxt UI doesn't provide the functionality
├── Follow existing Nuxt UI patterns and conventions
└── Document why custom component was needed
```

**Available MCP Tools:**
- `mcp__nuxt-ui-remote__list_components` - Get all available components with categories
- `mcp__nuxt-ui-remote__search_components_by_category` - Filter components by category/search term
- `mcp__nuxt-ui-remote__get_component` - Get component documentation and examples
- `mcp__nuxt-ui-remote__get_component_metadata` - Get detailed props/slots/events info
- `mcp__nuxt-ui-remote__list_templates` - Browse available templates and examples
- `mcp__nuxt-ui-remote__get_example` - Get specific implementation examples

**Common Nuxt UI Component Name Corrections:**
- ❌ `UToggle` → ✅ `USwitch`
- ❌ `UDropdown` → ✅ `UDropdownMenu`
- ❌ `UFormGroup` → ✅ `UFormField`
- ❌ `URadioGroup` → ✅ `URadio`
- ❌ `UCheckboxGroup` → ✅ `UCheckbox`

**Key Rule:** NEVER create a custom component without first checking if Nuxt UI provides the functionality through existing components or primitives. Always search MCP first!

### Self-Contained Component Architecture

**Pattern Overview:** Create components that manage their own state and UI flow internally, communicating with parent components through events for maximum reusability and maintainability.

#### Core Pattern: Button + Form Components

**Structure:** `app/components/[Domain]/[Action]Button.vue` + `app/components/[Domain]/Form.vue`

**Example Implementation:**

1. **Self-Contained Button Component** (`WebsiteCreateButton.vue`):
```vue
<script setup lang='ts'>
const isModalOpen = ref(false);

const emits = defineEmits<{
  success: [WebsiteCreateResponse];
}>();

function handleSuccess(website: WebsiteCreateResponse) {
  emits("success", website);
  isModalOpen.value = false;
}

defineOptions({
  inheritAttrs: false,
});
</script>

<template>
  <UButton 
    label="Create Website"
    icon="i-lucide-plus"
    v-bind="$attrs"
    @click="isModalOpen = true"
  />
  <UModal v-model:open="isModalOpen"
          title="Create Website"
          description="Create a new directory website"
  >
    <template #body>
      <WebsiteForm @success="handleSuccess" />
    </template>
  </UModal>
</template>
```

2. **Reusable Form Component** (`WebsiteForm.vue`):
```vue
<script setup lang='ts'>
const props = defineProps<{
  website?: WebsiteListResponseItem; // Optional for update mode
}>();

const state = reactive<Partial<WebsiteCreateBody | WebsiteUpdateBody>>({
  name: props.website?.name || undefined,
});

const validationSchema = computed(() => {
  return props.website ? WebsiteUpdateBodySchema : WebsiteCreateBodySchema;
});

const emits = defineEmits<{
  success: [WebsiteCreateResponse | WebsiteUpdateResponse];
}>();

const { mutate, isPending } = useMutation({
  mutationFn: (data: WebsiteCreateBody | WebsiteUpdateBody) => {
    return props.website 
      ? updateWebsite(props.website.id, data)
      : createWebsite(data as WebsiteCreateBody);
  },
  onSuccess: (website) => {
    emits("success", website);
  },
});

const onSubmit = (event: FormSubmitEvent<WebsiteCreateBody | WebsiteUpdateBody>) => {
  mutate(event.data);
};
</script>

<template>
  <UForm :state="state" :schema="validationSchema" @submit="onSubmit">
    <UFormField name="name" label="Name" required>
      <UInput v-model="state.name" required />
    </UFormField>
    <UButton 
      type="submit"
      :loading="isPending"
      :label="props.website ? 'Update Website' : 'Create Website'"
    />
  </UForm>
</template>
```

3. **Clean Page Assembly**:
```vue
<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1>Websites</h1>
      <WebsiteCreateButton @success="handleCreateSuccess" />
    </div>
    
    <!-- Table and pagination logic -->
  </div>
</template>
```

#### Key Benefits

**1. Self-Contained State Management:**
- Components manage their own internal state (modal open/close, form state)
- No need for parent components to track modal states or form states
- Reduces complexity in page-level components

**2. Maximum Reusability:**
- Form components work for both create and update operations
- Button components can be placed anywhere without state management
- Easy to compose different combinations of components

**3. Clean Separation of Concerns:**
- **Button Components**: Handle UI triggers and modal display
- **Form Components**: Handle form logic, validation, and API calls  
- **Page Components**: Handle high-level logic (pagination, search, tables)

**4. Event-Driven Communication:**
- Components communicate through clear event interfaces
- Parent components decide what to do on success (navigate, refresh, etc.)
- Predictable data flow and easy testing

#### When to Use This Pattern

**✅ Use for:**
- Create/Update operations that need modal interfaces
- Components that will be reused across multiple pages
- Complex forms with significant logic
- Operations that require multiple steps or states

**❌ Don't use for:**
- Simple one-off actions that don't need reusability
- Components without complex state management needs
- Quick prototypes or temporary implementations

#### Implementation Guidelines

**File Naming:**
- `[Domain][Action]Button.vue` - Self-contained button with modal
- `[Domain]Form.vue` - Reusable form component
- `[Domain][Entity]Select.vue` - Reusable select components

**Component Responsibilities:**
- **Button Components**: Trigger UI, manage modal state, handle success events
- **Form Components**: Handle form state, validation, API mutations, emit events
- **Page Components**: Assemble components, handle page-level state (pagination, search)

**Event Interface:**
```typescript
// Button components should emit success events
const emits = defineEmits<{
  success: [ApiResponse];
}>();

// Form components should focus on the operation result
const emits = defineEmits<{
  success: [CreatedItem | UpdatedItem];
}>();
```

This pattern significantly improves code maintainability, reusability, and testing while keeping page components clean and focused on their primary responsibilities.

### Template References

**🚨 CRITICAL: Always use `useTemplateRef()` for template references, never `ref()` for HTML/component refs**

**Pattern:** Use `useTemplateRef("refName")` to reference HTML elements or components in templates.

#### Basic Usage

```vue
<script setup lang='ts'>
// ✅ Correct - Use useTemplateRef for template references
const inputRef = useTemplateRef("myInput");
const formRef = useTemplateRef("myForm");

onMounted(() => {
  inputRef.value?.focus();
  formRef.value?.submit();
});
</script>

<template>
  <input ref="myInput" />
  <MyForm ref="myForm" />
</template>
```

#### Component References with TypeScript

```vue
<script setup lang='ts'>
// ✅ Component reference with proper typing
const formRef = useTemplateRef<InstanceType<typeof MyForm>>("formRef");

function handleSubmit() {
  formRef.value?.submit();
}
</script>

<template>
  <MyForm ref="formRef" @success="handleSuccess" />
</template>
```

#### Template Refs in v-for

```vue
<script setup lang='ts'>
// ✅ Array of refs for v-for
const itemRefs = useTemplateRef("items");

onMounted(() => {
  // itemRefs.value will be an array of elements
  console.log(itemRefs.value);
});
</script>

<template>
  <div v-for="item in items" :key="item.id" ref="items">
    {{ item.name }}
  </div>
</template>
```

#### Common Patterns

**Form Component References:**
```vue
<script setup lang='ts'>
const formRef = useTemplateRef("formRef");

function handleSubmit() {
  formRef.value?.submit();
}
</script>

<template>
  <div class="flex gap-3">
    <UButton @click="handleSubmit" :loading="formRef?.isPending">
      Save
    </UButton>
  </div>
  <MyForm ref="formRef" @success="handleSuccess" />
</template>
```

**HTML Element References:**
```vue
<script setup lang='ts'>
const dialogRef = useTemplateRef("dialog");
const inputRef = useTemplateRef("input");

function openDialog() {
  dialogRef.value?.showModal();
}

function focusInput() {
  inputRef.value?.focus();
}
</script>

<template>
  <dialog ref="dialog">
    <input ref="input" />
  </dialog>
</template>
```

#### Key Rules

**❌ Don't:**
```vue
<script setup>
// ❌ Wrong - Don't use ref() for template references
const formRef = ref();
const inputRef = ref(null);
</script>
```

**✅ Do:**
```vue
<script setup>
// ✅ Correct - Use useTemplateRef for template references
const formRef = useTemplateRef("formRef");
const inputRef = useTemplateRef("inputRef");
</script>
```

#### Benefits of useTemplateRef

- **Better Semantics:** Clear intent that this is a template reference
- **Type Safety:** Better TypeScript support and inference
- **Official API:** Recommended by Vue 3.5+ official documentation
- **Naming Flexibility:** Variable name doesn't need to match template ref attribute
- **ESLint Support:** `vue/prefer-use-template-ref` rule enforcement
