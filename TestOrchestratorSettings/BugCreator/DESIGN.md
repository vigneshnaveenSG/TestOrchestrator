---
name: Technical Quality Assurance System
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#c3c6d7'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#8d90a0'
  outline-variant: '#434655'
  surface-tint: '#b4c5ff'
  primary: '#b4c5ff'
  on-primary: '#002a78'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#0053db'
  secondary: '#b7c8e1'
  on-secondary: '#213145'
  secondary-container: '#3a4a5f'
  on-secondary-container: '#a9bad3'
  tertiary: '#ffb596'
  on-tertiary: '#581e00'
  tertiary-container: '#bc4800'
  on-tertiary-container: '#ffede6'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb596'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  h1:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  body-xs:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
  code:
    fontFamily: Space Grotesk
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 12px
  margin: 20px
---

## Brand & Style

The design system is built for high-velocity engineering teams who require precision and clarity over decorative flair. The aesthetic is rooted in the **Developer Tools** movement—prioritizing data density, utility, and technical sophistication. It evokes the feeling of a modern IDE or a mission-control dashboard.

The style is a hybrid of **Minimalism** and **High-Contrast Corporate**, utilizing a rigorous grid and a strictly functional color application. Every visual element serves a purpose: to reduce cognitive load during complex debugging sessions and to highlight critical failure points instantly. The interface remains unobtrusive, allowing the user's automated test data and code to take center stage.

## Colors

This design system utilizes a "Deep Slate" dark mode as its primary canvas to reduce eye strain during long-form technical work. The palette is high-contrast, ensuring that active states and critical statuses are never missed.

*   **Primary Actions:** A vibrant, high-saturation blue is reserved exclusively for primary calls to action and active focus states.
*   **Surface Layers:** Backgrounds use a tiered slate system (0F172A, 1E293B, 334155) to establish hierarchy through value rather than shadow.
*   **Semantic Status:** 
    *   **Emerald (Success):** Used for passing tests and healthy deployments.
    *   **Ruby (Error):** A sharp, aggressive red used for failed assertions and critical system errors.
    *   **Amber (Warning):** Used for flaky tests or deprecation notices.
*   **Borders:** Subtle but crisp slates (475569) define the boundaries of the dense UI components.

## Typography

The design system relies on **Inter** for its exceptional legibility in data-heavy environments. To maintain a high information density, font sizes are slightly smaller than standard consumer applications, paired with generous line-heights to ensure vertical scanning is effortless.

**Space Grotesk** is utilized as a secondary technical font for monospaced requirements, code snippets, and terminal outputs. It provides the necessary geometric precision for reading stack traces and logs. Hierarchy is established through weight and letter-spacing rather than massive scale shifts, keeping the interface compact and professional.

## Layout & Spacing

The design system employs a **Fluid Grid** model built on a 4px baseline increment. This allows for the extreme "compactness" required for QA dashboards.

*   **Rhythm:** Components use an 8px (sm) internal padding for standard density and 4px (xs) for high-density data grids.
*   **Grid:** A 12-column system is used for top-level page structures, while nested content often relies on a flexible flexbox approach to maximize horizontal space for logs and tables.
*   **Information Density:** Whitespace is treated as a functional separator rather than a stylistic luxury. Margins are kept tight (20px) to ensure as much data as possible is visible "above the fold."

## Elevation & Depth

In a technical tool, traditional soft shadows can feel overly "organic." Instead, the design system utilizes **Tonal Layers** and **Low-Contrast Outlines** to communicate depth.

*   **Level 0 (Background):** The darkest slate, used for the main application canvas.
*   **Level 1 (Surface):** A slightly lighter slate for primary containers like sidebars and card backgrounds.
*   **Level 2 (Interaction):** Lighter still, used for hover states and modal overlays.
*   **Borders:** Every container is defined by a 1px solid border. This creates a "blueprint" feel that helps users distinguish between various technical sections without relying on heavy shadows.
*   **Focus States:** Active elements use a 2px blue ring with 0 offset to provide an unmistakable "selected" visual cue.

## Shapes

The design system adopts a **Soft (4px)** roundedness philosophy. This radius is tight enough to maintain a serious, technical appearance while subtly softening the edges to prevent the UI from feeling "sharp" or dated.

*   **Standard Components:** Buttons, Inputs, and Cards all share the 4px (0.25rem) radius.
*   **Tabs & Badges:** Use the same radius to maintain a consistent language.
*   **Outer Containers:** Larger page-level containers may use an 8px radius to frame the inner content.
*   **Code Blocks:** Kept at a strict 4px radius to align with the grid-like nature of monospaced text.

## Components

### Tabs
Tabs are styled as "Segmented Controls" or "Underline" style. Underline tabs are used for primary navigation, featuring a 2px blue bottom border for the active state. Segmented tabs are used within code editors or log viewers to toggle between views (e.g., "Preview" vs "Raw").

### Code Blocks
Code blocks use a secondary background (Slate 900) with a 1px border. They include a header bar displaying the file name and a "Copy" button. Syntax highlighting must follow the system's emerald/ruby/blue/amber color logic for consistency.

### Form Elements
Inputs are "Flush" or "Outlined." In high-density settings, inputs lose their background and only use a bottom border until focused. Error states use a ruby-red border and a small ruby icon to the right of the text.

### Status Badges
Badges are compact and use a "Tinted" style: a low-opacity background of the status color (e.g., 10% Emerald) with high-contrast text and a small leading "dot" icon to indicate the live status.

### Buttons
*   **Primary:** Solid Vibrant Blue with white text.
*   **Secondary:** Ghost style with Slate 300 text and a subtle border.
*   **Destructive:** Solid Ruby with white text for "Delete Test Run" or "Reset Environment."

### Lists & Tables
Data grids are the heart of the system. Rows have a 1px bottom border and a subtle hover highlight (Slate 800). Text is often truncated with an ellipsis, revealing full paths only on hover or click to maintain density.