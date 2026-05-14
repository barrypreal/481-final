"use client";

import React, { useState, useCallback } from "react";

type CodeEditorProps = {
    code: string;
    onChange: (code: string) => void;
    onReset?: () => void;
    exampleCode: string;
};

export default function CodeEditor({
    code,
    onChange,
    onReset,
    exampleCode,
}: CodeEditorProps) {
    const [isFocused, setIsFocused] = useState(false);

    const handleReset = useCallback(() => {
        onChange(exampleCode);
        if (onReset) {
            onReset();
        }
    }, [exampleCode, onChange, onReset]);

    return (
        <div className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-950">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4 ">
                <div>
                    <h2 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Source Code</h2>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Edit your React component code to see the dataflow update
                    </p>
                </div>
                <button
                    onClick={handleReset}
                    className="rounded-lg bg-zinc-200 px-3 py-1 text-sm font-medium text-zinc-800 hover:bg-zinc-300 transition-colors dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                    Reset to Example
                </button>
            </div>
            <div
                className={`rounded-2xl border-2 transition-colors ${
                    isFocused
                        ? "border-purple-500 dark:border-purple-400"
                        : "border-zinc-200 dark:border-zinc-700"
                } overflow-hidden bg-zinc-50 dark:bg-zinc-900`}
            >
                <textarea
                    value={code}
                    onChange={(e) => onChange(e.target.value)}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    className="w-full h-64 p-4 font-mono text-sm bg-zinc-50 text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50 border-none focus:outline-none resize-none"
                    spellCheck="false"
                    placeholder="Paste your React component code here..."
                />
            </div>
        </div>
    );
}
