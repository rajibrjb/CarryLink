# CarrySpace Design System - Modern Glassmorphism Edition

## Overview

CarrySpace now features a modern, glassmorphism-based design system with smooth animations, consistent component patterns, and a fluid user experience across all pages.

## Colors

### Primary Palette
- **Primary Blue:** #2563eb (Sky Blue)
  - Gradient: Blue to Magenta (#2563eb → #7c3aed)
  - Used for: CTAs, active states, primary interactions

- **Secondary Purple:** #7c3aed (Magenta)
  - Used for: Accents, secondary actions

- **Neutral Grays:**
  - bg-slate-50: Ultra light backgrounds
  - bg-slate-100: Light backgrounds
  - bg-slate-600: Medium text
  - bg-slate-900: Dark text

### Semantic Colors
- **Success (Green):** #16a34a
- **Error (Red):** #dc2626
- **Warning (Amber):** #eab308
- **Info (Blue):** #3b82f6

## Glassmorphism Utilities

### CSS Classes
```css
.glass              /* Light glass effect */
.glass-card         /* Card with glass effect */
.glass-header       /* Header with glass blur */
.glass-hover        /* Glass with hover lift */
.bg-gradient-primary    /* Blue to purple gradient */
.bg-gradient-warm       /* Orange gradient */
.bg-gradient-cool       /* Cyan to blue gradient */
```

## Component Library

### Base UI Components

#### Button
```tsx
<Button
  variant="default" | "outline" | "ghost" | "destructive" | "glass"
  size="sm" | "default" | "lg"
  loading={boolean}
  icon={ReactNode}
  iconPosition="left" | "right"
/>
```
Features: Smooth animations, loading state, icon support

#### Input
```tsx
<Input
  variant="default" | "outline" | "ghost"
  size="sm" | "md" | "lg"
  error={boolean}
  success={boolean}
  icon={ReactNode}
  iconPosition="left" | "right"
/>
```
Features: Glassmorphism styling, error/success states, icons

#### Card
```tsx
<Card variant="default" | "glass" | "outlined" hover={boolean}>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>Content</CardContent>
  <CardFooter>Actions</CardFooter>
</Card>
```
Features: Hover lift effect, smooth animations

#### Badge
```tsx
<Badge
  variant="default" | "success" | "warning" | "error" | "info" | "pending"
  glass={boolean}
  icon={ReactNode}
/>
```
Features: Multiple variants, glass effect, animated pulse for pending

#### Avatar
```tsx
<Avatar
  size="xs" | "sm" | "md" | "lg" | "xl"
  src={string}
  alt={string}
  glass={boolean}
  online={boolean}
/>
```
Features: Gradient background, online indicator, fallback to initials

#### StatCard
```tsx
<StatCard
  title={string}
  value={number | string}
  icon={ReactNode}
  trend="up" | "down" | null
  trendPercent={number}
  loading={boolean}
  onClick={() => {}}
/>
```
Features: Count-up animation, trend indicator, click handler

#### Timeline
```tsx
<Timeline
  items={TimelineItem[]}
  variant="vertical" | "horizontal"
  onClick={(item) => {}}
/>
```
Features: Staggered animations, flexible variants

#### EmptyState
```tsx
<EmptyState
  icon={ReactNode}
  title={string}
  description={string}
  action={{ label: string, onClick: () => {} }}
/>
```

### Form Components

#### FormField
```tsx
<FormField
  name={string}
  label={string}
  hint={string}
  required={boolean}
  error={string}
/>
```
Features: Integrated with react-hook-form, automatic error display

#### FormStepper
```tsx
<FormStepper
  steps={string[]}
  currentStep={number}
  onStepClick={(step) => {}}
/>
```
Features: Animated progress, click-through navigation

### Layout Components

#### PageHeader
```tsx
<PageHeader
  title={string}
  description={string}
  breadcrumbs={Array}
  actions={ReactNode}
/>
```

#### SectionContainer
```tsx
<SectionContainer
  variant="default" | "transparent"
  layout="flex" | "grid" | "block"
/>
```

### Dashboard Components

#### StatsOverview
Displays 4 key metrics with count-up animations and trend indicators.

#### QuickActions
Action cards for common tasks (Post Trip, Send Request).

#### ActivityFeed
Timeline of recent activities with click-through details.

#### RecommendedMatches
Carousel of smart recommendations with acceptance actions.

#### EarningsChart
Interactive Recharts visualization with period selector.

#### UserProfileCard
Profile summary with rating, KYC status, and edit actions.

## Animation Patterns

### Keyframes Available
- `fadeIn`: Opacity fade
- `fadeInUp`: Slide up with fade
- `slideInLeft`: Slide from left
- `slideInRight`: Slide from right
- `scaleIn`: Scale from 0.95

### Common Animations
```tsx
// Container with staggered children
<motion.div variants={containerVariants} initial="hidden" animate="visible">
  {items.map((item) => (
    <motion.div key={item.id} variants={itemVariants}>
      {/* Content */}
    </motion.div>
  ))}
</motion.div>

// Hover effects
<motion.button
  whileHover={{ scale: 1.02 }}
  whileTap={{ scale: 0.98 }}
>
  Click me
</motion.button>
```

## Using the Design System

### 1. Replace Hardcoded Styles with Components

❌ Before:
```tsx
<div className="p-6 bg-white rounded-lg shadow-md">
  <h3 className="text-lg font-bold">Title</h3>
</div>
```

✅ After:
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
</Card>
```

### 2. Use Consistent Buttons
❌ Before:
```tsx
<button className="bg-blue-600 text-white px-4 py-2 rounded">Action</button>
```

✅ After:
```tsx
<Button variant="default">Action</Button>
```

### 3. Apply Animations to Lists
❌ Before:
```tsx
<div>{items.map(item => <div key={item.id}>{item.name}</div>)}</div>
```

✅ After:
```tsx
<motion.div variants={containerVariants} initial="hidden" animate="visible">
  {items.map(item => (
    <motion.div key={item.id} variants={itemVariants}>
      {item.name}
    </motion.div>
  ))}
</motion.div>
```

## Pages with Updated Design

✅ **Fully Updated (Glassmorphism):**
- Dashboard (`/app/dashboard/page.tsx`)
- Navbar (all pages)

🔄 **Partially Updated (Needs Component Migration):**
- Trips (`/app/trips/page.tsx`)
- Requests (`/app/requests/page.tsx`)
- Jobs (`/app/jobs/page.tsx`)
- Auth Pages (`/app/(auth)/login/page.tsx`, `/register/page.tsx`)

### How to Update Other Pages

1. **Replace hardcoded card styling:**
   ```tsx
   import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
   ```

2. **Replace hardcoded buttons:**
   ```tsx
   import { Button } from '@/components/ui/button';
   ```

3. **Replace hardcoded badges:**
   ```tsx
   import { Badge } from '@/components/ui/badge';
   ```

4. **Add animations to grids:**
   ```tsx
   import { containerVariants, itemVariants } from '@/lib/animations';
   import { motion } from 'framer-motion';
   ```

5. **Update background:**
   ```tsx
   className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50"
   ```

## Responsive Design

All components are mobile-first and responsive:
- Use Tailwind breakpoints: `sm`, `md`, `lg`, `xl`
- Test on: mobile (375px), tablet (768px), desktop (1280px)
- Verify touch targets are ≥48px

## Accessibility

All components include:
- ARIA labels where needed
- Keyboard navigation support
- Focus visible states
- Screen reader friendly
- Semantic HTML

## Performance Tips

1. **Use `motion.div` sparingly** - Keep animations for critical interactions
2. **Lazy load heavy components** - Use `dynamic()` for below-fold sections
3. **Optimize images** - Use `next/image` for automatic optimization
4. **Memoize components** - Use `React.memo()` for expensive renders

## Customization

### Tailwind Config
Located in `apps/web/tailwind.config.js`:
- Add custom colors to `theme.extend.colors`
- Add animations to `theme.extend.animation`
- Extend spacing, shadows, etc.

### Global Styles
Located in `apps/web/app/globals.css`:
- CSS variables for theme
- Glassmorphism utilities
- Custom animations
- Base element styles

## Dark Mode (Future Enhancement)

Currently light-mode only. To add dark mode:

1. Update CSS variables in `globals.css` with dark variants
2. Add `dark:` classes to components
3. Use Tailwind's built-in dark mode support
4. Add theme toggle in navbar

## Migration Checklist

- [ ] All buttons use `<Button>` component
- [ ] All cards use `<Card>` component
- [ ] All badges use `<Badge>` component
- [ ] All forms use `<FormField>` component
- [ ] All lists have staggered animations
- [ ] All pages have `PageHeader`
- [ ] No hardcoded `bg-white` (use cards or `glass`)
- [ ] All inputs use `<Input>` component
- [ ] All avatars use `<Avatar>` component
- [ ] Verified on mobile (375px width)

## Support & Questions

For component usage examples, see:
- Individual component files in `apps/web/components/`
- Dashboard page (`app/dashboard/page.tsx`) for real usage
- Storybook (if set up): `npm run storybook`

---

**Version:** 1.0 (Modern Glassmorphism Design System)
**Last Updated:** April 2026
**Maintained by:** CarrySpace Design Team
