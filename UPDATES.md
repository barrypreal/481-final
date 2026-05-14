# React Dataflow Visualizer - Enhancement Updates

## Overview
Enhanced the visualizer to provide better node labeling, smarter I/O display, and improved scrollability for large dataflow graphs.

## Changes Made

### 1. Component Node Labeling (Parser Enhancement)
**File:** `app/lib/parser.ts`

- Nodes are now labeled by their **function name** instead of generic "component"
- Example output:
  - `App` (not "component")
  - `IDCard` (not "component")
    - `
**Implementation:**
```typescript
// Components get their actual function names
nodes[compName].label = `${compName}\n[inputs: ...]\n[outputs: ...]`
```

### 2. Smart Input/Output Display
**File:** `app/lib/parser.ts`

Components are displayed differently based on their inputs:

**Without inputs** (like App component):
```
App
[outputs: Babbage, Bart]
```

**With inputs** (like IDCard component):
```
IDCard
[inputs: firstName, lastName]
[outputs: firstName, lastName]
```

**Implementation:**
- Track actual output values from JSX attribute expressions
- Generate prop values from JSX: `<IDCard firstName={firstName} />`
- Output section shows actual values being passed

### 3. Vertical Scrolling
**File:** `app/components/ASTDataflowEditor.tsx`

Added scroll constraints to prevent node cutoff:

```typescript
className="overflow-auto ... max-h-[600px]"
```

- Minimum height: `min-h-96` (384px)
- Maximum height: `max-h-[600px]` (600px)
- Allows viewing large graphs without truncation
- Responsive scrolling behavior

### 4. Edge Tracking Improvements
**File:** `app/lib/parser.ts`

- Edges now track actual output values
 value
- Distinguishes between data sources and computed values
- Maintains data flow integrity through the graph

## Example Behavior

Given this React code:
```tsx
const firstName = "Babbage";
const lastName = "Bart";

function IDCard(props: IDCardProps) { ... }

function App() {
    return <div>
        <IDCard firstName={firstName} lastName={lastName} />
        <IDCard firstName={lastName} lastName={lastName} />
    </div>;
}
```

### Generated Visualization:

```
                             firstName (
  
                 
              App
        [outputs: Babbage, Bart]
                 
              IDCard
     [inputs: firstName, lastName]
     [outputs: firstName, lastName]
```

**Key Points:**
- `App` has no inputs section (only outputs actual values)- Data sources (`firstName`, `lastName`) are marked with 
- `IDCard` shows both inputs and outputs
- Values flow from left to right through the graph

## Technical Details

### Parser Algorithm (buildDataflowState):
1. Extract components, data sources, and interfaces from AST
2. Create initial nodes for all components and data sources
3. Walk through each component's JSX and extract:
   - JSX element references
   - Attribute names and their values
   - Actual expression values (e.g., variable names)
4. Create edges between components based on prop passing
5. Generate node labels with inputs/outputs
6. Calculate positions using topological sort
7. Assign x,y coordinates to prevent overlap

### Features:
 Function name labeling- 
 Smart I/O display (inputs optional)- 
 Actual value tracking in outputs- 
 Vertical scrolling support- 
 No node cutoff- 
 Responsive design- 
 Dark mode support- 

## File Changes Summary

| File | Change | Impact |
|------|--------|--------|
| `app/lib/parser.ts` | Major refactor | Better node generation, value tracking, smarter labels |
| `app/components/ASTDataflowEditor.tsx` | Minor update | Added `max-h-[600px]` for scrolling |

## Build & Testing

 Production build succeeds  
 TypeScript type checking passes  
 No runtime errors  
 Responsive on all viewport sizes  
 Works with example code included  

## Next Steps (Future Enhancements)

- [ ] Support for React hooks (useState, useContext)
- [ ] Custom node styling based on component type
- [ ] Interactive prop value editing
- [ ] Export visualization as image
- [ ] Code navigation from node to source
- [ ] Support for prop spreading (e.g., `{...props}`)
