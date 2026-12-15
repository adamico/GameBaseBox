# Hover never moves focus

GBBox serves both mouse and controller users through shared navigation hooks. They used to treat the mouse as another controller: hovering a control or turning the wheel moved the **Focus**. That made hover effects stick after the pointer left. It also hid controls, such as the C64 tile's favourite button, behind focus-only layouts, and made the wheel jump between buttons instead of scrolling. We decided that **Hover** is purely visual and never moves **Focus**. The focus ring appears only after keyboard or controller input, and the mouse wheel always scrolls the panel under the pointer. The "Scroll navigation" setting is removed.

## Considered Options

- **Keep hover-drives-focus, but clear focus on mouse-leave.** Rejected: mouse movement would still steal focus from a controller user, and the wheel would still navigate instead of scroll.
- **Separate input modes, switching on the last device used.** Rejected as the primary model: it still lets the pointer move focus, which hides content in focus-only layouts.
