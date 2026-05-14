"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Editor,
    Kinds,
    EditorState,
    reduce,
    EditorAction,
} from "react-dataflow-editor";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type S = any;

type Props = {
    state: EditorState<S>;
    onCodeChange?: (code: string) => void;
    exampleCode: string;
};

function buildKinds(state: EditorState<S>) {
    const inputKeys = new Set<string>();
    const outputKeys = new Set<string>();
    const components = []
/*
    Object.values(state.nodes).forEach((node) => {
        Object.keys(node.inputs).forEach((key) => inputKeys.add(key));
        Object.keys(node.outputs).forEach((key) => outputKeys.add(key));
    });

    const inputs = Array.from(inputKeys).reduce((acc, key) => {
        acc[key] = null;
        return acc;
    }, {} as Record<string, null>);
    const outputs = Array.from(outputKeys).reduce((acc, key) => {
        acc[key] = null;
        return acc;
    }, {} as Record<string, null>);
*/
    return {
        component: {
            name: "Component",
            inputs: "",
            outputs: "",
            backgroundColor: "rgb(196 181 253)",
        },
    };
}

export default function ASTDataflowEditor({ state, onCodeChange, exampleCode }: Props) {
    const [editorState, setEditorState] = useState<EditorState<S>>(state);
    const stateRef = useRef<EditorState<S>>(editorState);

    // Update editor state when the prop changes
    useEffect(() => {
        setEditorState(state);
    }, [state]);

    useEffect(() => {
        stateRef.current = editorState;
    }, [editorState]);

    const kinds = React.useMemo(() => buildKinds(editorState), [editorState]);

    const dispatch = useCallback((action: EditorAction<S>) => {
        setEditorState(reduce(kinds as Kinds<S>, stateRef.current, action));
    }, [kinds]);

    const handleReset = useCallback(() => {
        if (onCodeChange) {
            onCodeChange(exampleCode);
        }
    }, [exampleCode, onCodeChange]);

    return (
        <div className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-950">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Dataflow Visualization</h2>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Component props and data flow connections
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                        {Object.keys(editorState.nodes).length} nodes · {Object.keys(editorState.edges).length} edges
                    </div>
                    {onCodeChange && (
                        <button
                            onClick={handleReset}
                            className="rounded-lg bg-zinc-200 px-3 py-1 text-sm font-medium text-zinc-800 hover:bg-zinc-300 transition-colors dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>
            <div className="overflow-auto rounded-3xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900 min-h-96 max-h-[600px]">
                <Editor<S> kinds={kinds as Kinds<S>} state={editorState} dispatch={dispatch} />
            </div>
        </div>
    );
}
