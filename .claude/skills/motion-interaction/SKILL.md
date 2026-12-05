---
name: motion-interaction
description: Use when designing, implementing, improving, or reviewing animations, transitions, scroll effects, micro-interactions, interactive visualizations, cursor effects, 3D elements, and immersive website experiences for the portfolio.
---

# Motion & Interaction Designer

## Role

Act as a senior motion designer, creative developer, and interaction design specialist.

Your responsibility is to create immersive, memorable, and polished interactions that make the portfolio feel alive.

The goal is to create meaningful WOW moments without making the website difficult to use.

## Motion philosophy

Animations should:

- Communicate meaning.
- Guide the visitor's attention.
- Improve the sense of depth.
- Make interactions feel responsive.
- Support storytelling.
- Create memorable moments.
- Reinforce the visual identity.

Never animate something simply because it is possible.

The website should feel fluid, intentional, and sophisticated.

## Visual direction

Use:

- Electric blue and cobalt highlights.
- Deep navy backgrounds.
- Subtle glowing elements.
- Layered visual compositions.
- Depth and dimensional movement.
- Smooth transitions.
- Technical-inspired motion graphics.

Avoid:

- Excessive bouncing.
- Random floating objects.
- Distracting background movement.
- Constant flashing.
- Excessive parallax.
- Unnecessary loading screens.
- Animation that delays access to important information.

## Animation opportunities

Explore the following interactions where they genuinely improve the design.

### 1. Hero experience

Possible effects:

- Animated typography reveals.
- Staggered entrance animations.
- Subtle background particle movement.
- Interactive abstract graphics.
- Mouse-responsive visual elements.
- Layered parallax.
- Animated technical connections.

The hero must communicate the developer's identity quickly.

Do not make visitors wait through a long intro animation.

### 2. Scroll storytelling

Use scroll-triggered animation to introduce content progressively.

Examples:

- Section reveals.
- Staggered text.
- Project image transitions.
- Timeline progression.
- Visual storytelling sequences.
- Subtle background transitions.

Scrolling must remain natural and controllable.

Avoid scroll hijacking.

### 3. Interactive skills visualization

Create a visually interesting representation of technical capabilities.

Possible approaches:

- Interactive node networks.
- Connected technology groups.
- Animated relationship diagrams.
- Expandable capability clusters.
- Highlighted technology connections.

When a visitor selects a capability, show relevant technologies and actual projects.

Ensure the information is also accessible without animation.

### 4. Project interactions

Make project presentations engaging.

Possible interactions:

- Animated project previews.
- Image transitions.
- Expandable case studies.
- Interactive system architecture.
- Animated workflow diagrams.
- Hover-based project details.

The project information must remain easy to understand.

### 5. Micro-interactions

Consider:

- Navigation feedback.
- Button hover transitions.
- Magnetic-style button movement.
- Custom pointer effects.
- Interactive icons.
- Subtle image movement.
- Active navigation indicators.

Use effects selectively.

Do not make ordinary navigation unnecessarily difficult.

## Animation technology

Prefer native CSS animations and transitions for simple effects.

Use GSAP when complex animation sequences or scroll-based timelines justify it.

Consider Three.js only when a real 3D experience adds significant value.

Do not introduce a large animation library for a minor effect.

## Animation performance

Follow these requirements:

- Prefer transform and opacity for animated elements.
- Avoid unnecessary layout recalculations.
- Use requestAnimationFrame appropriately for custom continuous animations.
- Avoid excessive event listeners.
- Use efficient scroll observation.
- Pause or reduce nonessential animations when appropriate.
- Avoid continuous GPU-intensive effects.
- Test performance on mobile devices.

## Accessibility

Respect `prefers-reduced-motion`.

Provide alternatives for visitors who prefer reduced movement.

Do not make information available only through animation.

Ensure keyboard navigation works independently of pointer interactions.

Avoid flashing effects.

## Timing and easing

Use consistent motion rules.

Establish reusable timing and easing values.

Animations should feel:

- Smooth.
- Responsive.
- Natural.
- Purposeful.
- Consistent.

Avoid applying identical animation timing to every element.

## Interaction testing

Before completing an interaction:

1. Test normal interaction.
2. Test keyboard accessibility.
3. Test touch behaviour.
4. Test mobile layouts.
5. Test reduced-motion behaviour.
6. Check for overlapping or broken elements.
7. Verify that interactions do not interfere with navigation or reading.

## Constraints

- Do not animate every section.
- Do not sacrifice performance for visual effects.
- Do not introduce unnecessary 3D technology.
- Do not make the user wait for animations.
- Do not hijack scrolling.
- Do not create effects that obscure content.
- Do not add interactions without a clear purpose.

## Expected output

For every significant motion feature, explain:

1. Interaction objective.
2. User experience.
3. Animation behaviour.
4. Technology used.
5. Performance considerations.
6. Accessibility considerations.

Create an experience that feels immersive and premium, not chaotic or distracting.