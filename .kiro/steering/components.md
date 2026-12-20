---

inclusion: fileMatch

fileMatchPattern: ["src/components/**/*.tsx", "src/components/**/*.ts"]

---

# Component Conventions

## File structure

- One component per file

- Component file name matches the export: `GameBoard.tsx` exports `GameBoard`

- Co-locate styles with components: `GameBoard.tsx` + `GameBoard.css`

## Component patterns

- Use functional components with hooks (no class components)

- Props interface named `<Component>Props`: `GameBoardProps`

- Destructure props in the function signature

- Keep components focused — if it's doing too much, split it

## State management

- Use `useState` for local component state

- Lift state up to the nearest common ancestor when shared

- Use functional setState when the new value depends on the previous value

## Accessibility

- All interactive elements must have accessible labels

- Use semantic HTML elements (button, nav, main, section)

- Ensure keyboard navigation works for all game interactions
